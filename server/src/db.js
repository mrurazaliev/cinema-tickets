import pg from 'pg';
import { readFile } from 'node:fs/promises';
import { seedData, genreNames } from './seed-data.js';

export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL ?? 'postgres://postgres:postgres@localhost:5432/cinema',
});

// q(sql, params) -> rows. Pass a client as the 3rd argument inside a transaction.
export async function q(sql, params = [], db = pool) {
  return (await db.query(sql, params)).rows;
}

// Runs work(client) in BEGIN ... COMMIT, rolls back on any error.
export async function transaction(work) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

// Creates missing tables; fills them with sample data when the database is empty.
// reset: true drops everything first (npm run seed).
export async function setupDb({ reset = false } = {}) {
  if (reset) await pool.query('DROP TABLE IF EXISTS uploads, movie_genres, genres, bookings, sessions, halls, movies, refresh_tokens, tokens, users CASCADE');
  await pool.query(await readFile(new URL('./schema.sql', import.meta.url), 'utf8'));
  const [{ count }] = await q('SELECT count(*)::int AS count FROM users');
  if (count === 0) await seed();
  await genresFromText();
}

// Older databases kept genres as text on the movie ("Sci-Fi • Adventure").
// When there are no genres yet, turn that text into genres + links (with ru/tj names we know).
async function genresFromText() {
  const [{ count }] = await q('SELECT count(*)::int AS count FROM genres');
  if (count > 0) return;
  const movies = await q("SELECT id, genre FROM movies WHERE genre <> ''");
  await transaction(async (db) => {
    for (const movie of movies) {
      for (const name of movie.genre.split('•').map((g) => g.trim()).filter(Boolean)) {
        const names = genreNames[name] ?? {};
        const [genre] = (await q('SELECT id FROM genres WHERE name = $1', [name], db)).length
          ? await q('SELECT id FROM genres WHERE name = $1', [name], db)
          : await q('INSERT INTO genres (name, name_ru, name_tj) VALUES ($1, $2, $3) RETURNING id', [name, names.ru ?? '', names.tj ?? ''], db);
        await q('INSERT INTO movie_genres VALUES ($1, $2) ON CONFLICT DO NOTHING', [movie.id, genre.id], db);
      }
    }
  });
}

async function seed() {
  const data = seedData();
  await transaction(async (db) => {
    for (const u of data.users) {
      await q('INSERT INTO users (id, name, email, phone, role, password) VALUES ($1, $2, $3, $4, $5, $6)',
        [u.id, u.name, u.email, u.phone ?? '', u.role, u.password], db);
    }
    for (const m of data.movies) {
      await q(`INSERT INTO movies (id, title, title_ru, genre, year, duration, age_limit, rating, poster,
                 description, description_ru, director, cast_list, tmdb_id, trailer)
               VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)`,
        [m.id, m.title, m.titleRu, m.genre, m.year, m.duration, m.ageLimit, m.rating, m.poster,
          m.description, m.descriptionRu, m.director, m.cast, m.tmdbId, m.trailer ?? ''], db);
    }
    for (const h of data.halls) {
      await q('INSERT INTO halls (id, name, rows, seats_per_row, status, features) VALUES ($1, $2, $3, $4, $5, $6)',
        [h.id, h.name, h.rows, h.seatsPerRow, h.status, h.features], db);
    }
    for (const s of data.sessions) {
      await q(`INSERT INTO sessions (id, movie_id, hall_id, starts_at, price, format, subtitles)
               VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [s.id, s.movieId, s.hallId, s.startsAt, s.price, s.format, s.subtitles], db);
    }
    for (const b of data.bookings) {
      await q('INSERT INTO bookings (id, session_id, user_id, seats, total, status) VALUES ($1, $2, $3, $4, $5, $6)',
        [b.id, b.sessionId, b.userId, b.seats, b.total, b.status], db);
    }
    // we inserted our own ids, so move each id counter past them
    for (const table of ['users', 'movies', 'halls', 'sessions', 'bookings']) {
      await q(`SELECT setval(pg_get_serial_sequence('${table}', 'id'), (SELECT max(id) FROM ${table}))`, [], db);
    }
  });
  console.log('Database filled with sample data');
}
