import getDb, { initializeDatabase } from '../src/lib/db.js';
import seed from '../src/lib/seed.js';

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL required');
}

await initializeDatabase();
await seed();
console.log('✅ seeded');
