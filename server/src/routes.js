import { loadDb, updateDb, nextId } from './store.js';
import { hashPassword, checkPassword, newToken, publicUser } from './auth.js';
import { HttpError } from './http.js';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';

export const UPLOADS = process.env.UPLOADS_DIR ?? 'uploads';

const HALL_STATUSES = ['normal', 'wip', 'luxury'];

// ---------- helpers ----------

function findOr404(list, id, name) {
  const item = list.find((x) => x.id === Number(id));
  if (!item) throw new HttpError(404, `${name} not found`);
  return item;
}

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

function withDetails(db, session) {
  const movie = db.movies.find((m) => m.id === session.movieId) ?? null;
  const hall = db.halls.find((h) => h.id === session.hallId) ?? null;
  const takenSeats = db.bookings.filter((b) => b.sessionId === session.id && b.status !== 'cancelled').flatMap((b) => b.seats);
  return {
    ...session,
    movie,
    hall,
    finalPrice: hall ? seatPrice(session, hall) : session.price,
    vipPrice: Math.round(session.price * 1.5),
    bookable: hall?.status !== 'wip' && new Date(session.startsAt) > new Date(),
    takenSeats,
  };
}

async function currentUser(req, db) {
  const header = req.headers.authorization ?? '';
  const token = header.replace('Bearer ', '');
  if (!token) return null;
  const saved = db.tokens.find((t) => t.token === token);
  if (!saved) return null;
  return db.users.find((u) => u.id === saved.userId) ?? null;
}

async function needUser(req) {
  const db = await loadDb();
  const user = await currentUser(req, db);
  if (!user) throw new HttpError(401, 'Login required');
  return user;
}

async function needAdmin(req) {
  const user = await needUser(req);
  if (user.role !== 'admin') throw new HttpError(403, 'Admins only');
  return user;
}

function cleanMovie(body) {
  required(body, ['title']);
  return {
    title: String(body.title),
    genre: String(body.genre ?? ''),
    year: Number(body.year) || new Date().getFullYear(),
    duration: Number(body.duration) || 90,
    ageLimit: String(body.ageLimit ?? '0+'),
    rating: Number(body.rating) || 0,
    poster: String(body.poster ?? ''),
    description: String(body.description ?? ''),
    titleRu: String(body.titleRu ?? ''),
    descriptionRu: String(body.descriptionRu ?? ''),
    director: String(body.director ?? ''),
    cast: String(body.cast ?? ''),
  };
}

function cleanHall(body) {
  required(body, ['name', 'rows', 'seatsPerRow', 'status']);
  if (!HALL_STATUSES.includes(body.status)) throw new HttpError(400, 'Status must be normal, wip or luxury');
  return {
    name: String(body.name),
    rows: Math.max(1, Number(body.rows)),
    seatsPerRow: Math.max(1, Number(body.seatsPerRow)),
    status: body.status,
    features: String(body.features ?? ''),
  };
}

function cleanSession(db, body) {
  required(body, ['movieId', 'hallId', 'startsAt', 'price']);
  findOr404(db.movies, body.movieId, 'Movie');
  findOr404(db.halls, body.hallId, 'Hall');
  const startsAt = new Date(body.startsAt);
  if (isNaN(startsAt)) throw new HttpError(400, 'Wrong date');
  return {
    movieId: Number(body.movieId),
    hallId: Number(body.hallId),
    startsAt: startsAt.toISOString(),
    price: Number(body.price),
    format: String(body.format || '2D'),
    subtitles: body.subtitles === true || body.subtitles === 'on' || body.subtitles === 'true',
  };
}

// CRUD for one table: list, get one, create, update, delete (write = admin only)
function crud(table, name, clean) {
  return {
    [`GET /${table}`]: async () => (await loadDb())[table],
    [`GET /${table}/:id`]: async ({ params }) => findOr404((await loadDb())[table], params.id, name),
    [`POST /${table}`]: async ({ req, body }) => {
      await needAdmin(req);
      return updateDb((db) => {
        const item = { id: nextId(db[table]), ...clean(body, db) };
        db[table].push(item);
        return item;
      });
    },
    [`PUT /${table}/:id`]: async ({ req, params, body }) => {
      await needAdmin(req);
      return updateDb((db) => {
        const item = findOr404(db[table], params.id, name);
        Object.assign(item, clean(body, db));
        return item;
      });
    },
    [`DELETE /${table}/:id`]: async ({ req, params }) => {
      await needAdmin(req);
      return updateDb((db) => {
        const item = findOr404(db[table], params.id, name);
        db[table] = db[table].filter((x) => x.id !== item.id);
        if (table === 'movies') db.sessions = db.sessions.filter((s) => s.movieId !== item.id);
        if (table === 'halls') db.sessions = db.sessions.filter((s) => s.hallId !== item.id);
        if (table !== 'bookings') {
          const ids = new Set(db.sessions.map((s) => s.id));
          db.bookings = db.bookings.filter((b) => ids.has(b.sessionId));
        }
        return { ok: true };
      });
    },
  };
}

// ---------- routes ----------

export const routes = {
  // auth
  'POST /auth/register': async ({ body }) => {
    required(body, ['name', 'email', 'password']);
    if (String(body.password).length < 6) throw new HttpError(400, 'Password must be at least 6 characters');
    return updateDb((db) => {
      const email = String(body.email).toLowerCase().trim();
      if (db.users.some((u) => u.email === email)) throw new HttpError(400, 'Email already registered');
      const user = { id: nextId(db.users), name: String(body.name), email, role: 'user', password: hashPassword(body.password) };
      db.users.push(user);
      const token = newToken();
      db.tokens.push({ token, userId: user.id });
      return { token, user: publicUser(user) };
    });
  },

  'POST /auth/login': async ({ body }) => {
    required(body, ['email', 'password']);
    const user = (await loadDb()).users.find((u) => u.email === String(body.email).toLowerCase().trim());
    if (!user || !(await checkPassword(String(body.password), user.password))) {
      throw new HttpError(401, 'Wrong email or password');
    }
    return updateDb((db) => {
      const token = newToken();
      db.tokens.push({ token, userId: user.id });
      return { token, user: publicUser(user) };
    });
  },

  'GET /auth/me': async ({ req }) => publicUser(await needUser(req)),

  'POST /auth/logout': async ({ req }) => {
    const token = (req.headers.authorization ?? '').replace('Bearer ', '');
    return updateDb((db) => {
      db.tokens = db.tokens.filter((t) => t.token !== token);
      return { ok: true };
    });
  },

  // movies + halls (CRUD)
  ...crud('movies', 'Movie', cleanMovie),
  ...crud('halls', 'Hall', cleanHall),
  ...crud('sessions', 'Session', (body, db) => cleanSession(db, body)),

  // sessions with movie + hall + taken seats (overrides plain GET from crud)
  'GET /sessions': async ({ query }) => {
    const db = await loadDb();
    let list = db.sessions;
    if (query.movieId) list = list.filter((s) => s.movieId === Number(query.movieId));
    if (query.hallId) list = list.filter((s) => s.hallId === Number(query.hallId));
    if (query.upcoming) list = list.filter((s) => new Date(s.startsAt) > new Date());
    return list
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
      .map((s) => withDetails(db, s));
  },

  'GET /sessions/:id': async ({ params }) => {
    const db = await loadDb();
    return withDetails(db, findOr404(db.sessions, params.id, 'Session'));
  },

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
    const seats = [...new Set(body.seats)];
    if (!Array.isArray(body.seats) || seats.length === 0) throw new HttpError(400, 'Choose at least one seat');

    return updateDb((db) => {
      const session = findOr404(db.sessions, body.sessionId, 'Session');
      const full = withDetails(db, session);
      if (full.hall.status === 'wip') throw new HttpError(400, 'Hall is closed for repair');
      if (!full.bookable) throw new HttpError(400, 'Session already started');

      for (const seat of seats) {
        const [row, num] = String(seat).split('-').map(Number);
        if (!(row >= 1 && row <= full.hall.rows && num >= 1 && num <= full.hall.seatsPerRow)) {
          throw new HttpError(400, `Seat ${seat} does not exist`);
        }
        if (full.takenSeats.includes(seat)) throw new HttpError(409, `Seat ${seat} is already taken`);
      }

      const booking = {
        id: nextId(db.bookings),
        sessionId: session.id,
        userId: user.id,
        seats,
        total: seats.reduce((sum, seat) => sum + seatPrice(session, full.hall, Number(String(seat).split('-')[0])), 0),
        status: 'active',
        createdAt: new Date().toISOString(),
      };
      db.bookings.push(booking);
      return booking;
    });
  },

  'GET /bookings/my': async ({ req }) => {
    const user = await needUser(req);
    const db = await loadDb();
    return db.bookings
      .filter((b) => b.userId === user.id)
      .map((b) => ({ ...b, session: withDetails(db, findOr404(db.sessions, b.sessionId, 'Session')) }))
      .reverse();
  },

  'GET /bookings': async ({ req }) => {
    await needAdmin(req);
    const db = await loadDb();
    return db.bookings
      .map((b) => ({
        ...b,
        user: publicUser(db.users.find((u) => u.id === b.userId) ?? { id: 0, name: '—', email: '', role: 'user' }),
        session: withDetails(db, findOr404(db.sessions, b.sessionId, 'Session')),
      }))
      .reverse();
  },

  // user: cancel (kept as "cancelled"), admin: delete for good
  'DELETE /bookings/:id': async ({ req, params }) => {
    const user = await needUser(req);
    return updateDb((db) => {
      const booking = findOr404(db.bookings, params.id, 'Booking');
      if (user.role === 'admin') {
        db.bookings = db.bookings.filter((b) => b.id !== booking.id);
        return { ok: true };
      }
      if (booking.userId !== user.id) throw new HttpError(403, 'Not your booking');
      booking.status = 'cancelled';
      return { ok: true };
    });
  },
};
