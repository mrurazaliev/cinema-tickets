import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import { seedData } from './seed-data.js';

const file = process.env.DB_FILE ?? 'data/db.json';

let queue = Promise.resolve();

export async function loadDb() {
  try {
    return JSON.parse(await readFile(file, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') {
      const db = seedData();
      await saveDb(db);
      return db;
    }
    throw error;
  }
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
