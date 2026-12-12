import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import { seedData } from './seed-data.js';

const file = process.env.DB_FILE ?? 'data/db.json';

let queue = Promise.resolve();

export async function loadDb() {
  try {
    return withDefaults(JSON.parse(await readFile(file, 'utf8')));
  } catch (error) {
    if (error.code === 'ENOENT') {
      const db = seedData();
      await saveDb(db);
      return db;
    }
    throw error;
  }
}

// A db.json made by an older version misses newer fields: fill them in so pages don't crash.
function withDefaults(db) {
  db.users ??= [];
  db.tokens ??= [];
  db.movies = (db.movies ?? []).map((m) => ({ titleRu: '', descriptionRu: '', director: '', cast: '', ...m }));
  db.halls = (db.halls ?? []).map((h) => ({ features: '', ...h }));
  db.sessions = (db.sessions ?? []).map((s) => ({ format: '2D', subtitles: false, ...s }));
  db.bookings = (db.bookings ?? []).map((b) => ({ status: 'active', ...b }));
  return db;
}

export async function saveDb(db) {
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, JSON.stringify(db, null, 2));
}

// Runs read -> change -> save one at a time, so two bookings can't take the same seat.
export function updateDb(change) {
  const run = queue.then(async () => {
    const db = await loadDb();
    const result = await change(db);
    await saveDb(db);
    return result;
  });
  queue = run.catch(() => {});
  return run;
}

export function nextId(list) {
  return list.length ? Math.max(...list.map((x) => x.id)) + 1 : 1;
}
