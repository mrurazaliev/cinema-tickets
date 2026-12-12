import { pool, setupDb } from './db.js';

// npm run seed: drops all tables and fills them again with sample data
await setupDb({ reset: true });
await pool.end();
console.log('Database reset with sample data');
