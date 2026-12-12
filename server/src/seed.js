import { saveDb } from './store.js';
import { seedData } from './seed-data.js';

await saveDb(seedData());
console.log('Database reset with sample data');
