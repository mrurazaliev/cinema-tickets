import { q, transaction } from './db.js';
import { hashPassword, checkPassword, newToken, publicUser } from './auth.js';
import { HttpError } from './http.js';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';

export const UPLOADS = process.env.UPLOADS_DIR ?? 'uploads';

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
const BOOKING = `id, session_id AS "sessionId", user_id AS "userId", seats, total, status, payment, created_at AS "createdAt"`;
const PAYMENTS = ['card', 'alif', 'dc', 'cash'];

// ---------- helpers ----------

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
  const ids = sessions.map((s) => s.id);
  const movies = await q(`SELECT ${MOVIE} FROM movies WHERE id = ANY($1)`, [sessions.map((s) => s.movieId)], db);
  const halls = await q(`SELECT ${HALL} FROM halls WHERE id = ANY($1)`, [sessions.map((s) => s.hallId)], db);
  const taken = await q(
    `SELECT session_id AS "sessionId", array_agg(seat) AS seats
     FROM bookings, unnest(seats) AS seat
     WHERE session_id = ANY($1) AND status <> 'cancelled'
     GROUP BY session_id`,
    [ids], db,
  );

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

// adds full session (and user, for admins) to each booking
async function withSession(bookings, { users = false } = {}) {
  const sessions = await withDetails(await q(`SELECT ${SESSION} FROM sessions WHERE id = ANY($1)`, [bookings.map((b) => b.sessionId)]));
  const people = users ? await q('SELECT id, name, email, role FROM users WHERE id = ANY($1)', [bookings.map((b) => b.userId)]) : [];
  return bookings.map((b) => ({
    ...b,
    ...(users && { user: people.find((u) => u.id === b.userId) ?? { id: 0, name: '—', email: '', role: 'user' } }),
    session: sessions.find((s) => s.id === b.sessionId),
  }));
}

function tokenOf(req) {
  return (req.headers.authorization ?? '').replace('Bearer ', '');
}

async function needUser(req) {
  const token = tokenOf(req);
  const [user] = token
    ? await q('SELECT u.id, u.name, u.email, u.role FROM tokens t JOIN users u ON u.id = t.user_id WHERE t.token = $1', [token])
    : [];
  if (!user) throw new HttpError(401, 'Login required');
  return user;
}

async function needAdmin(req) {
  const user = await needUser(req);
  if (user.role !== 'admin') throw new HttpError(403, 'Admins only');
  return user;
}

async function login(user) {
  const token = newToken();
  await q('INSERT INTO tokens (token, user_id) VALUES ($1, $2)', [token, user.id]);
  return { token, user: publicUser(user) };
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
    required(body, ['name', 'email', 'password']);
    if (String(body.password).length < 6) throw new HttpError(400, 'Password must be at least 6 characters');
    const email = String(body.email).toLowerCase().trim();
    const [user] = await q(
      `INSERT INTO users (name, email, role, password) VALUES ($1, $2, 'user', $3)
       ON CONFLICT (email) DO NOTHING RETURNING id, name, email, role`,
      [String(body.name), email, hashPassword(String(body.password))],
    );
    if (!user) throw new HttpError(400, 'Email already registered');
    return login(user);
  },

  'POST /auth/login': async ({ body }) => {
    required(body, ['email', 'password']);
    const [user] = await q('SELECT * FROM users WHERE email = $1', [String(body.email).toLowerCase().trim()]);
    if (!user || !(await checkPassword(String(body.password), user.password))) {
      throw new HttpError(401, 'Wrong email or password');
    }
    return login(user);
  },

  'GET /auth/me': async ({ req }) => needUser(req),

  'POST /auth/logout': async ({ req }) => {
    await q('DELETE FROM tokens WHERE token = $1', [tokenOf(req)]);
    return { ok: true };
  },

  // movies + halls + sessions (CRUD)
  ...crud('movies'),
  ...crud('halls'),
  ...crud('genres'),
  ...crud('sessions'),

  // sessions with movie + hall + taken seats (overrides plain GET from crud)
  'GET /sessions': async ({ query }) => {
    const where = [];
    const params = [];
    if (query.movieId) where.push(`movie_id = $${params.push(toId(query.movieId))}`);
    if (query.hallId) where.push(`hall_id = $${params.push(toId(query.hallId))}`);
    if (query.upcoming) where.push('starts_at > now()');
    const sessions = await q(
      `SELECT ${SESSION} FROM sessions ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY starts_at, id`,
      params,
    );
    return withDetails(sessions);
  },

  'GET /sessions/:id': async ({ params }) => (await withDetails([await findOne('sessions', params.id, 'Session')]))[0],

  // poster upload: { name, data (base64) } -> { url }
  'POST /uploads': async ({ req, body }) => {
    await needAdmin(req);
    required(body, ['name', 'data']);
    const ext = (String(body.name).match(/\.(jpe?g|png|webp|gif)$/i)?.[1] ?? 'jpg').toLowerCase();
    const name = `${Date.now()}-${randomBytes(4).toString('hex')}.${ext}`;
    await mkdir(UPLOADS, { recursive: true });
    await writeFile(join(UPLOADS, name), Buffer.from(String(body.data), 'base64'));
    return { url: `/uploads/${name}` };
  },

  // bookings
  'POST /bookings': async ({ req, body }) => {
    const user = await needUser(req);
    required(body, ['sessionId', 'seats']);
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
        const [row, num] = seat.split('-').map(Number);
        if (!(row >= 1 && row <= full.hall.rows && num >= 1 && num <= full.hall.seatsPerRow)) {
          throw new HttpError(400, `Seat ${seat} does not exist`);
        }
        if (full.takenSeats.includes(seat)) throw new HttpError(409, `Seat ${seat} is already taken`);
      }

      const total = seats.reduce((sum, seat) => sum + seatPrice(session, full.hall, Number(seat.split('-')[0])), 0);
      const [booking] = await q(
        `INSERT INTO bookings (session_id, user_id, seats, total, payment) VALUES ($1, $2, $3, $4, $5) RETURNING ${BOOKING}`,
        [session.id, user.id, seats, total, payment], db,
      );
      return booking;
    });
  },

  'GET /bookings/my': async ({ req }) => {
    const user = await needUser(req);
    return withSession(await q(`SELECT ${BOOKING} FROM bookings WHERE user_id = $1 ORDER BY id DESC`, [user.id]));
  },

  'GET /bookings': async ({ req }) => {
    await needAdmin(req);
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
        `SELECT ${BOOKING} FROM bookings WHERE session_id = $1 AND status <> 'cancelled' AND seats && $2::text[]`,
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
    const user = await needUser(req);
    if (!PAYMENTS.includes(body.payment)) throw new HttpError(400, 'Unknown payment method');
    const booking = await findOne('bookings', params.id, 'Booking');
    if (booking.userId !== user.id) throw new HttpError(403, 'Not your booking');
    if (booking.status === 'cancelled') throw new HttpError(400, 'Booking is cancelled');
    if (booking.payment) throw new HttpError(400, 'Already paid');
    const [session] = await q(`SELECT ${SESSION} FROM sessions WHERE id = $1`, [booking.sessionId]);
    if (new Date(session.startsAt) <= new Date()) throw new HttpError(400, 'Session already started');
    const [paid] = await q(`UPDATE bookings SET payment = $2 WHERE id = $1 RETURNING ${BOOKING}`, [booking.id, body.payment]);
    return paid;
  },

  // user: cancel (kept as "cancelled"), admin: delete for good
  'DELETE /bookings/:id': async ({ req, params }) => {
    const user = await needUser(req);
    const booking = await findOne('bookings', params.id, 'Booking');
    if (user.role === 'admin') {
      await q('DELETE FROM bookings WHERE id = $1', [booking.id]);
      return { ok: true };
    }
    if (booking.userId !== user.id) throw new HttpError(403, 'Not your booking');
    await q(`UPDATE bookings SET status = 'cancelled' WHERE id = $1`, [booking.id]);
    return { ok: true };
  },
};
