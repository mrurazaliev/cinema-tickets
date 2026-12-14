import { q, transaction } from './db.js';
import {
  hashPassword, checkPassword, publicUser, signAccessToken, signRefreshToken, verifyAccessToken, verifyRefreshToken,
  ACCESS_TTL_SECONDS, REFRESH_TTL_SECONDS, tooManyTries,
} from './auth.js';
import { HttpError } from './http.js';
import { randomBytes } from 'node:crypto';

const HALL_STATUSES = ['normal', 'wip', 'luxury'];

// columns as the web app expects them (camelCase)
// genre: names joined with " • " (as before), genreIds: for the admin form and filters
const MOVIE = `id, title, title_ru AS "titleRu",
  (SELECT coalesce(string_agg(g.name, ' • ' ORDER BY g.id), '') FROM movie_genres mg JOIN genres g ON g.id = mg.genre_id WHERE mg.movie_id = movies.id) AS genre,
  (SELECT coalesce(array_agg(mg.genre_id ORDER BY mg.genre_id), '{}') FROM movie_genres mg WHERE mg.movie_id = movies.id) AS "genreIds",
  year, duration, age_limit AS "ageLimit", rating, poster,
  description, description_ru AS "descriptionRu", director, cast_list AS "cast", tmdb_id AS "tmdbId", trailer`;
const GENRE = `id, name, name_ru AS "nameRu", name_tj AS "nameTj"`;
const HALL = `id, name, rows, seats_per_row AS "seatsPerRow", status, features`;
const SESSION = `id, movie_id AS "movieId", hall_id AS "hallId", starts_at AS "startsAt", price, format, subtitles`;
const BOOKING = `id, session_id AS "sessionId", user_id AS "userId", seats, total, status, payment, notice,
  contact_name AS "name", contact_phone AS "phone",
  created_at AS "createdAt", CASE WHEN payment = '' THEN created_at + interval '1 day' END AS "expiresAt"`;
const PAYMENTS = ['card', 'alif', 'dc', 'cash'];
// paid online: can't be cancelled by the user. 'cash' = pay at the box office, the seats stay booked until the show
const PAID_ONLINE = ['card', 'alif', 'dc'];

// ---------- helpers ----------

// booking + its guest token (never sent to clients, only compared)
async function findGuestable(id) {
  const [item] = await q(`SELECT ${BOOKING}, guest_token AS "guestToken" FROM bookings WHERE id = $1`, [toId(id)]);
  if (!item) throw new HttpError(404, 'Booking not found');
  return item;
}

function toId(id) {
  const n = Number(id);
  return Number.isInteger(n) && n > 0 ? n : 0;
}

async function findOne(table, id, name, db) {
  const [item] = await q(`SELECT ${tables[table].select} FROM ${table} WHERE id = $1`, [toId(id)], db);
  if (!item) throw new HttpError(404, `${name} not found`);
  return item;
}

// unique column clash (e.g. two genres with one name) -> 400 instead of 500
const duplicate = (name) => (error) => {
  if (error.code === '23505') throw new HttpError(400, `${name} already exists`);
  throw error;
};

function required(body, fields) {
  for (const f of fields) {
    if (body[f] === undefined || body[f] === '') throw new HttpError(400, `Field "${f}" is required`);
  }
}

// "3-12" -> { row: 3, num: 12 }. Only this exact form is accepted, so one seat always has one name
// ("03-12", "3-12.0" or "3-12-1" would otherwise slip past the "already taken" check).
function parseSeat(seat, hall) {
  const match = /^([1-9]\d*)-([1-9]\d*)$/.exec(String(seat));
  const row = Number(match?.[1]);
  const num = Number(match?.[2]);
  if (!match || row > hall.rows || num > hall.seatsPerRow) throw new HttpError(400, `Seat ${seat} does not exist`);
  return { row, num };
}

// unpaid reservations older than 1 day free their seats.
// Plain page reads run it at most once a minute (it's a round trip to a far database);
// inside a booking transaction (db given) it always runs, so the seat check sees fresh data.
let lastExpire = 0;
async function expireReservations(db, force = false) {
  if (!db && !force && Date.now() - lastExpire < 60_000) return;
  if (!db) lastExpire = Date.now();
  await q(
    `UPDATE bookings SET status = 'expired'
     WHERE status = 'active' AND payment = '' AND created_at < now() - interval '1 day'`,
    [], db,
  );
}

// "+992 90 123-45-67", "90 123 4567", "992901234567" -> "+992901234567". Other countries: "+" and 9-15 digits.
export function cleanPhone(value) {
  const digits = String(value ?? '').replace(/[\s()-]/g, '');
  if (/^\d{9}$/.test(digits)) return `+992${digits}`;
  if (/^992\d{9}$/.test(digits)) return `+${digits}`;
  if (/^\+\d{9,15}$/.test(digits)) return digits;
  throw new HttpError(400, 'Wrong phone number');
}

function cleanName(value) {
  const name = String(value ?? '').trim().replace(/\s+/g, ' ');
  if (name.length < 2 || name.length > 100) throw new HttpError(400, 'Enter a name');
  return name;
}

// VIP seats: every seat in a luxury hall, plus the last 2 rows of a normal hall (halls with 6+ rows)
export function isVipSeat(hall, row) {
  return hall.status === 'luxury' || (hall.rows >= 6 && row > hall.rows - 2);
}

function seatPrice(session, hall, row = 1) {
  return isVipSeat(hall, row) ? Math.round(session.price * 1.5) : session.price;
}

// adds movie, hall, prices and taken seats to each session (3 queries for the whole list)
async function withDetails(sessions, db) {
  if (!sessions.length) return [];
  await expireReservations(db);
  const ids = sessions.map((s) => s.id);
  // three independent reads at once: the database is far from the API, so every round trip counts
  const [movies, halls, taken] = await Promise.all([
    q(`SELECT ${MOVIE} FROM movies WHERE id = ANY($1)`, [sessions.map((s) => s.movieId)], db),
    q(`SELECT ${HALL} FROM halls WHERE id = ANY($1)`, [sessions.map((s) => s.hallId)], db),
    q(
      `SELECT session_id AS "sessionId", array_agg(seat) AS seats
       FROM bookings, unnest(seats) AS seat
       WHERE session_id = ANY($1) AND status = 'active'
       GROUP BY session_id`,
      [ids], db,
    ),
  ]);

  return sessions.map((session) => {
    const movie = movies.find((m) => m.id === session.movieId) ?? null;
    const hall = halls.find((h) => h.id === session.hallId) ?? null;
    return {
      ...session,
      movie,
      hall,
      finalPrice: hall ? seatPrice(session, hall) : session.price,
      vipPrice: Math.round(session.price * 1.5),
      bookable: hall?.status !== 'wip' && new Date(session.startsAt) > new Date(),
      takenSeats: taken.find((t) => t.sessionId === session.id)?.seats ?? [],
    };
  });
}

// After a hall got smaller: give bookings on seats that are gone the nearest free seats of the same session,
// or cancel the booking when there's no room. Saves a notice for the client either way.
async function moveBookings(hall, bookings, db) {
  const fits = (seat) => {
    const [row, num] = seat.split('-').map(Number);
    return row <= hall.rows && num <= hall.seatsPerRow;
  };
  let moved = 0;
  let cancelled = 0;
  const sessionIds = [...new Set(bookings.map((b) => b.sessionId))];
  for (const sessionId of sessionIds) {
    const list = bookings.filter((b) => b.sessionId === sessionId);
    if (list.every((b) => b.seats.every(fits))) continue;

    // free seats of the new layout = all seats minus seats kept by bookings that still fit
    const taken = new Set(list.flatMap((b) => b.seats.filter(fits)));
    const free = [];
    for (let row = 1; row <= hall.rows; row++) {
      for (let num = 1; num <= hall.seatsPerRow; num++) if (!taken.has(`${row}-${num}`)) free.push({ row, num });
    }

    for (const b of list) {
      const lost = b.seats.filter((s) => !fits(s));
      if (!lost.length) continue;
      if (free.length < lost.length) {
        // no room: cancel, and give its remaining seats to the next bookings
        for (const s of b.seats.filter(fits)) {
          const [row, num] = s.split('-').map(Number);
          free.push({ row, num });
        }
        await q(`UPDATE bookings SET status = 'cancelled', notice = $2 WHERE id = $1`,
          [b.id, { type: 'hall-cancelled', from: lost, at: new Date().toISOString() }], db);
        cancelled++;
        continue;
      }
      const to = lost.map((s) => {
        const [row, num] = s.split('-').map(Number);
        // nearest free seat: closest row first, then closest number
        let best = 0;
        for (let i = 1; i < free.length; i++) {
          const a = free[i], c = free[best];
          const da = Math.abs(a.row - row) * 1000 + Math.abs(a.num - num);
          const dc = Math.abs(c.row - row) * 1000 + Math.abs(c.num - num);
          if (da < dc) best = i;
        }
        const [seat] = free.splice(best, 1);
        return `${seat.row}-${seat.num}`;
      });
      const seats = b.seats.map((s) => (fits(s) ? s : to[lost.indexOf(s)]));
      // the price stays as paid, even if a new seat is VIP
      await q('UPDATE bookings SET seats = $2, notice = $3 WHERE id = $1',
        [b.id, seats, { type: 'hall-moved', from: lost, to, at: new Date().toISOString() }], db);
      moved++;
    }
  }
  return { moved, cancelled };
}

// adds full session (and user, for admins) to each booking
async function withSession(bookings, { users = false } = {}) {
  const sessions = await withDetails(await q(`SELECT ${SESSION} FROM sessions WHERE id = ANY($1)`, [bookings.map((b) => b.sessionId)]));
  const people = users ? await q('SELECT id, name, email, phone, role FROM users WHERE id = ANY($1)', [bookings.map((b) => b.userId)]) : [];
  return bookings.map((b) => ({
    ...b,
    ...(users && { user: people.find((u) => u.id === b.userId) ?? { id: 0, name: '—', email: '', role: 'user' } }),
    session: sessions.find((s) => s.id === b.sessionId),
  }));
}

// "Authorization: Bearer <access token>" -> the user (read fresh, so a changed role or deleted user counts at once)
async function needUser(req) {
  const token = (req.headers.authorization ?? '').replace(/^Bearer /, '');
  const payload = token ? verifyAccessToken(token) : null;
  const [user] = payload ? await q('SELECT id, name, email, phone, role FROM users WHERE id = $1', [toId(payload.sub)]) : [];
  if (!user) throw new HttpError(401, 'Login required');
  return user;
}

// logged-in user, or null for a guest (a bad/expired token still counts as an error)
async function optionalUser(req) {
  return req.headers.authorization ? needUser(req) : null;
}

// guest bookings: the token from x-guest-token proves the booking belongs to this browser
function guestOwns(req, booking, token) {
  const given = String(token ?? req.headers['x-guest-token'] ?? '');
  return booking.userId === null && given.length >= 32 && given === booking.guestToken;
}

async function needAdmin(req) {
  const user = await needUser(req);
  if (user.role !== 'admin') throw new HttpError(403, 'Admins only');
  return user;
}

// new access + refresh token pair (same shape as the task manager API)
async function login(user, db) {
  await q(`DELETE FROM refresh_tokens WHERE expires_at < now() - interval '1 day'`, [], db); // tidy up old rows
  const [record] = await q(
    `INSERT INTO refresh_tokens (user_id, expires_at) VALUES ($1, now() + make_interval(secs => $2)) RETURNING id`,
    [user.id, REFRESH_TTL_SECONDS], db,
  );
  return {
    access_token: signAccessToken(user.id),
    refresh_token: signRefreshToken(user.id, record.id),
    expires_in: ACCESS_TTL_SECONDS,
    refresh_expires_in: REFRESH_TTL_SECONDS,
    user: publicUser(user),
  };
}

// password guessing: 10 tries a minute per email. (Not per IP: every request comes from the Next.js server,
// so all visitors share one IP here.)
function limit(email) {
  if (tooManyTries(`login|${email}`)) throw new HttpError(429, 'Too many tries, wait a minute');
}

// "https://www.youtube.com/watch?v=abc123DEF45", "youtu.be/abc123DEF45" or just "abc123DEF45" -> "abc123DEF45"
function youtubeId(value) {
  const text = String(value ?? '').trim();
  if (!text) return '';
  const id = text.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/)?.[1] ?? text;
  if (!/^[\w-]{11}$/.test(id)) throw new HttpError(400, 'Trailer must be a YouTube link');
  return id;
}

function cleanMovie(body) {
  required(body, ['title']);
  return {
    title: String(body.title),
    year: Number(body.year) || new Date().getFullYear(),
    duration: Number(body.duration) || 90,
    age_limit: String(body.ageLimit ?? '0+'),
    rating: Number(body.rating) || 0,
    poster: String(body.poster ?? ''),
    description: String(body.description ?? ''),
    title_ru: String(body.titleRu ?? ''),
    description_ru: String(body.descriptionRu ?? ''),
    director: String(body.director ?? ''),
    cast_list: String(body.cast ?? ''),
    trailer: youtubeId(body.trailer),
  };
}

function cleanGenre(body) {
  required(body, ['name']);
  return { name: String(body.name).trim(), name_ru: String(body.nameRu ?? ''), name_tj: String(body.nameTj ?? '') };
}

// replace a movie's genres with the given ids
async function setMovieGenres(movieId, ids) {
  if (!Array.isArray(ids)) return;
  await q('DELETE FROM movie_genres WHERE movie_id = $1', [movieId]);
  await q(
    'INSERT INTO movie_genres (movie_id, genre_id) SELECT $1, id FROM genres WHERE id = ANY($2) ON CONFLICT DO NOTHING',
    [movieId, ids.map(Number).filter(Boolean)],
  );
}

function cleanHall(body) {
  required(body, ['name', 'rows', 'seatsPerRow', 'status']);
  if (!HALL_STATUSES.includes(body.status)) throw new HttpError(400, 'Status must be normal, wip or luxury');
  return {
    name: String(body.name),
    rows: Math.max(1, Number(body.rows) || 1),
    seats_per_row: Math.max(1, Number(body.seatsPerRow) || 1),
    status: body.status,
    features: String(body.features ?? ''),
  };
}

async function cleanSession(body) {
  required(body, ['movieId', 'hallId', 'startsAt', 'price']);
  await findOne('movies', body.movieId, 'Movie');
  await findOne('halls', body.hallId, 'Hall');
  const startsAt = new Date(body.startsAt);
  if (isNaN(startsAt)) throw new HttpError(400, 'Wrong date');
  return {
    movie_id: Number(body.movieId),
    hall_id: Number(body.hallId),
    starts_at: startsAt.toISOString(),
    price: Math.round(Number(body.price)) || 0,
    format: String(body.format || '2D'),
    subtitles: body.subtitles === true || body.subtitles === 'on' || body.subtitles === 'true',
  };
}

const tables = {
  movies: { name: 'Movie', select: MOVIE, clean: cleanMovie, after: (id, body) => setMovieGenres(id, body.genreIds) },
  genres: { name: 'Genre', select: GENRE, clean: cleanGenre, order: 'name' },
  halls: { name: 'Hall', select: HALL, clean: cleanHall },
  sessions: { name: 'Session', select: SESSION, clean: cleanSession },
  bookings: { name: 'Booking', select: BOOKING },
};

// CRUD for one table: list, get one, create, update, delete (write = admin only).
// Deleting a movie or hall also deletes its sessions and their bookings (ON DELETE CASCADE).
function crud(table) {
  const { name, select, clean, after, order = 'id' } = tables[table];
  return {
    [`GET /${table}`]: () => q(`SELECT ${select} FROM ${table} ORDER BY ${order}`),
    [`GET /${table}/:id`]: ({ params }) => findOne(table, params.id, name),
    [`POST /${table}`]: async ({ req, body }) => {
      await needAdmin(req);
      const item = await clean(body);
      const columns = Object.keys(item);
      const [row] = await q(
        `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${columns.map((_, i) => `$${i + 1}`).join(', ')}) RETURNING ${select}`,
        Object.values(item),
      ).catch(duplicate(name));
      if (after) await after(row.id, body);
      return after ? findOne(table, row.id, name) : row;
    },
    [`PUT /${table}/:id`]: async ({ req, params, body }) => {
      await needAdmin(req);
      const item = await clean(body);
      const columns = Object.keys(item);
      const [row] = await q(
        `UPDATE ${table} SET ${columns.map((c, i) => `${c} = $${i + 1}`).join(', ')} WHERE id = $${columns.length + 1} RETURNING ${select}`,
        [...Object.values(item), toId(params.id)],
      ).catch(duplicate(name));
      if (!row) throw new HttpError(404, `${name} not found`);
      if (after) await after(row.id, body);
      return after ? findOne(table, row.id, name) : row;
    },
    [`DELETE /${table}/:id`]: async ({ req, params }) => {
      await needAdmin(req);
      const [row] = await q(`DELETE FROM ${table} WHERE id = $1 RETURNING id`, [toId(params.id)]);
      if (!row) throw new HttpError(404, `${name} not found`);
      return { ok: true };
    },
  };
}

// ---------- routes ----------

export const routes = {
  // auth
  'POST /auth/register': async ({ body }) => {
    required(body, ['name', 'email', 'phone', 'password']);
    const phone = cleanPhone(body.phone);
    if (String(body.password).length < 6) throw new HttpError(400, 'Password must be at least 6 characters');
    const email = String(body.email).toLowerCase().trim();
    const [user] = await q(
      `INSERT INTO users (name, email, phone, role, password) VALUES ($1, $2, $3, 'user', $4)
       ON CONFLICT (email) DO NOTHING RETURNING id, name, email, phone, role`,
      [cleanName(body.name), email, phone, hashPassword(String(body.password))],
    );
    if (!user) throw new HttpError(400, 'Email already registered');
    return login(user);
  },

  'POST /auth/login': async ({ body }) => {
    required(body, ['email', 'password']);
    const email = String(body.email).toLowerCase().trim();
    limit(email);
    const [user] = await q('SELECT * FROM users WHERE email = $1', [email]);
    if (!user || !(await checkPassword(String(body.password), user.password))) {
      throw new HttpError(401, 'Wrong email or password');
    }
    return login(user);
  },

  'GET /auth/me': async ({ req }) => needUser(req),

  // { refresh_token } -> new pair. The old refresh token is revoked (rotation), so it works only once.
  // 10 s of grace: the browser may open two pages at the same moment with the same old token,
  // and the second one must not log the user out.
  'POST /auth/refresh': async ({ body }) => {
    required(body, ['refresh_token']);
    const payload = verifyRefreshToken(String(body.refresh_token));
    if (!payload?.jti) throw new HttpError(401, 'Invalid or expired refresh token');
    return transaction(async (db) => {
      const [row] = await q(
        `UPDATE refresh_tokens SET revoked_at = coalesce(revoked_at, now())
         WHERE id = $1 AND user_id = $2 AND expires_at > now()
           AND (revoked_at IS NULL OR (revoked_at > now() - interval '10 seconds' AND NOT logged_out))
         RETURNING user_id`,
        [payload.jti, toId(payload.sub)], db,
      );
      if (!row) throw new HttpError(401, 'Refresh token has been revoked or expired');
      const [user] = await q('SELECT id, name, email, phone, role FROM users WHERE id = $1', [row.user_id], db);
      if (!user) throw new HttpError(401, 'Invalid or expired refresh token');
      return login(user, db);
    });
  },

  // { refresh_token } -> revoked. The access token simply runs out (15 min).
  'POST /auth/logout': async ({ body }) => {
    const payload = body.refresh_token ? verifyRefreshToken(String(body.refresh_token)) : null;
    if (payload?.jti) await q('UPDATE refresh_tokens SET revoked_at = coalesce(revoked_at, now()), logged_out = true WHERE id = $1', [payload.jti]);
    return { ok: true };
  },

  // movies + halls + sessions (CRUD)
  ...crud('movies'),
  ...crud('halls'),
  ...crud('genres'),
  ...crud('sessions'),

  // hall edit (overrides plain PUT from crud). Upcoming bookings are protected:
  // - a hall with bookings for upcoming sessions can't be closed for repair (wip)
  // - if the hall gets smaller, bookings on seats that no longer exist move to the nearest free seats;
  //   when there is no room left the booking is cancelled. Either way the client sees a notice in My tickets.
  'PUT /halls/:id': async ({ req, params, body }) => {
    await needAdmin(req);
    const item = cleanHall(body);
    return transaction(async (db) => {
      const [old] = await q(`SELECT ${HALL} FROM halls WHERE id = $1 FOR UPDATE`, [toId(params.id)], db);
      if (!old) throw new HttpError(404, 'Hall not found');
      await expireReservations(db);
      const bookings = await q(
        `SELECT b.id, b.session_id AS "sessionId", b.seats FROM bookings b JOIN sessions s ON s.id = b.session_id
         WHERE s.hall_id = $1 AND s.starts_at > now() AND b.status = 'active' ORDER BY b.id`,
        [old.id], db,
      );
      if (item.status === 'wip' && old.status !== 'wip' && bookings.length) {
        throw new HttpError(400, 'The hall has bookings for upcoming sessions, it can not be closed for repair');
      }

      const [hall] = await q(
        `UPDATE halls SET name = $1, rows = $2, seats_per_row = $3, status = $4, features = $5 WHERE id = $6 RETURNING ${HALL}`,
        [item.name, item.rows, item.seats_per_row, item.status, item.features, old.id], db,
      );
      const changes = await moveBookings(hall, bookings, db);
      return { ...hall, ...changes };
    });
  },

  // sessions with movie + hall + taken seats (overrides plain GET from crud)
  'GET /sessions': async ({ query }) => {
    const where = [];
    const params = [];
    if (query.movieId) where.push(`movie_id = $${params.push(toId(query.movieId))}`);
    if (query.hallId) where.push(`hall_id = $${params.push(toId(query.hallId))}`);
    if (query.upcoming) where.push('starts_at > now()');
    // today's and later shows, including the ones playing right now (started up to 4 hours ago)
    if (query.recent) where.push("starts_at > now() - interval '4 hours'");
    const sessions = await q(
      `SELECT ${SESSION} FROM sessions ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY starts_at, id`,
      params,
    );
    return withDetails(sessions);
  },

  'GET /sessions/:id': async ({ params }) => (await withDetails([await findOne('sessions', params.id, 'Session')]))[0],

  // poster upload: { name, data (base64) } -> { url }. Stored in PostgreSQL, so it survives redeploys.
  'POST /uploads': async ({ req, body }) => {
    await needAdmin(req);
    required(body, ['name', 'data']);
    const ext = (String(body.name).match(/\.(jpe?g|png|webp|gif)$/i)?.[1] ?? 'jpg').toLowerCase();
    const name = `${Date.now()}-${randomBytes(4).toString('hex')}.${ext}`;
    await q('INSERT INTO uploads (name, data) VALUES ($1, $2)', [name, Buffer.from(String(body.data), 'base64')]);
    return { url: `/uploads/${name}` };
  },

  // bookings
  // logged in: the booking is the user's. Guest (no login): name + phone only, the answer carries guestToken
  'POST /bookings': async ({ req, body }) => {
    const user = await optionalUser(req);
    required(body, ['sessionId', 'seats', 'name', 'phone']);
    // who comes to the show (can be someone else than the account owner)
    const name = cleanName(body.name);
    const phone = cleanPhone(body.phone);
    if (!Array.isArray(body.seats) || body.seats.length === 0) throw new HttpError(400, 'Choose at least one seat');
    const seats = [...new Set(body.seats.map(String))];
    // '' = reserved, not paid yet (the user pays later from My tickets)
    const payment = body.payment ?? 'cash';
    if (payment !== '' && !PAYMENTS.includes(payment)) throw new HttpError(400, 'Unknown payment method');

    return transaction(async (db) => {
      // FOR UPDATE locks the session row, so two people can't book the same seat at the same moment
      const [session] = await q(`SELECT ${SESSION} FROM sessions WHERE id = $1 FOR UPDATE`, [toId(body.sessionId)], db);
      if (!session) throw new HttpError(404, 'Session not found');
      const [full] = await withDetails([session], db);
      if (full.hall.status === 'wip') throw new HttpError(400, 'Hall is closed for repair');
      if (!full.bookable) throw new HttpError(400, 'Session already started');

      for (const seat of seats) {
        parseSeat(seat, full.hall);
        if (full.takenSeats.includes(seat)) throw new HttpError(409, `Seat ${seat} is already taken`);
      }

      const total = seats.reduce((sum, seat) => sum + seatPrice(session, full.hall, Number(seat.split('-')[0])), 0);
      const guestToken = user ? null : randomBytes(24).toString('hex');
      const [booking] = await q(
        `INSERT INTO bookings (session_id, user_id, seats, total, payment, contact_name, contact_phone, guest_token)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING ${BOOKING}`,
        [session.id, user?.id ?? null, seats, total, payment, name, phone, guestToken], db,
      );
      // accounts made before phones existed: remember the first one given
      if (user) await q(`UPDATE users SET phone = $2 WHERE id = $1 AND phone = ''`, [user.id, phone], db);
      return guestToken ? { ...booking, guestToken } : booking;
    });
  },

  'GET /bookings/my': async ({ req }) => {
    const user = await needUser(req);
    await expireReservations();
    return withSession(await q(`SELECT ${BOOKING} FROM bookings WHERE user_id = $1 ORDER BY id DESC`, [user.id]));
  },

  // guest: their bookings by the tokens kept in the browser ("?tokens=a,b")
  'GET /bookings/guest': async ({ query }) => {
    const tokens = String(query.tokens ?? '').split(',').filter((x) => x.length >= 32).slice(0, 50);
    if (!tokens.length) return [];
    await expireReservations();
    return withSession(await q(`SELECT ${BOOKING}, guest_token AS "guestToken" FROM bookings WHERE user_id IS NULL AND guest_token = ANY($1) ORDER BY id DESC`, [tokens]));
  },

  'GET /bookings': async ({ req }) => {
    await needAdmin(req);
    await expireReservations();
    return withSession(await q(`SELECT ${BOOKING} FROM bookings ORDER BY id DESC`), { users: true });
  },

  // admin: take seats out of their bookings (a booking left with no seats is deleted)
  'POST /sessions/:id/free-seats': async ({ req, params, body }) => {
    await needAdmin(req);
    if (!Array.isArray(body.seats) || body.seats.length === 0) throw new HttpError(400, 'Choose at least one seat');
    const seats = body.seats.map(String);
    return transaction(async (db) => {
      const [session] = await q(`SELECT ${SESSION} FROM sessions WHERE id = $1 FOR UPDATE`, [toId(params.id)], db);
      if (!session) throw new HttpError(404, 'Session not found');
      const [full] = await withDetails([session], db);
      const bookings = await q(
        `SELECT ${BOOKING} FROM bookings WHERE session_id = $1 AND status = 'active' AND seats && $2::text[]`,
        [session.id, seats], db,
      );
      for (const b of bookings) {
        const left = b.seats.filter((s) => !seats.includes(s));
        if (left.length === 0) await q('DELETE FROM bookings WHERE id = $1', [b.id], db);
        else {
          const total = left.reduce((sum, seat) => sum + seatPrice(session, full.hall, Number(seat.split('-')[0])), 0);
          await q('UPDATE bookings SET seats = $2, total = $3 WHERE id = $1', [b.id, left, total], db);
        }
      }
      return { ok: true, changed: bookings.length };
    });
  },

  // pay a reserved booking later
  'POST /bookings/:id/pay': async ({ req, params, body }) => {
    const user = await optionalUser(req);
    if (!PAYMENTS.includes(body.payment)) throw new HttpError(400, 'Unknown payment method');
    await expireReservations(undefined, true);
    const booking = await findGuestable(params.id);
    if (user ? booking.userId !== user.id : !guestOwns(req, booking, body.guestToken)) throw new HttpError(403, 'Not your booking');
    if (booking.status === 'expired') throw new HttpError(400, 'Reservation expired');
    if (booking.status !== 'active') throw new HttpError(400, 'Booking is cancelled');
    if (booking.payment) throw new HttpError(400, 'Already paid');
    const [session] = await q(`SELECT ${SESSION} FROM sessions WHERE id = $1`, [booking.sessionId]);
    if (new Date(session.startsAt) <= new Date()) throw new HttpError(400, 'Session already started');
    const [paid] = await q(`UPDATE bookings SET payment = $2 WHERE id = $1 AND payment = '' RETURNING ${BOOKING}`, [booking.id, body.payment]);
    if (!paid) throw new HttpError(400, 'Already paid');
    return paid;
  },

  // user: cancel (kept as "cancelled"), admin: delete for good
  'DELETE /bookings/:id': async ({ req, params }) => {
    const user = await optionalUser(req);
    const booking = await findGuestable(params.id);
    if (user?.role === 'admin') {
      await q('DELETE FROM bookings WHERE id = $1', [booking.id]);
      return { ok: true };
    }
    if (user ? booking.userId !== user.id : !guestOwns(req, booking)) throw new HttpError(403, 'Not your booking');
    if (booking.status !== 'active') throw new HttpError(400, 'Booking is not active');
    if (PAID_ONLINE.includes(booking.payment)) throw new HttpError(400, 'A paid booking can not be cancelled');
    const [session] = await q(`SELECT starts_at AS "startsAt" FROM sessions WHERE id = $1`, [booking.sessionId]);
    if (new Date(session.startsAt) <= new Date()) throw new HttpError(400, 'Session already started');
    await q(`UPDATE bookings SET status = 'cancelled' WHERE id = $1`, [booking.id]);
    return { ok: true };
  },
};
