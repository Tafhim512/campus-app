import pg from 'pg';
// Read the Postgres connection string from the environment. Never hardcode
// credentials in source — set DATABASE_URL in a local .env (gitignored).
const conn = process.env.DATABASE_URL;
if (!conn) {
  console.error('Set DATABASE_URL (postgresql://user:pass@host:5432/postgres) to use this script.');
  process.exit(1);
}
const client = new pg.Client({ connectionString: conn, ssl: { rejectUnauthorized: false } });
await client.connect();
try {
  const tables = await client.query(
    `select table_name from information_schema.tables where table_schema='public' order by table_name`
  );
  console.log('TABLES:', tables.rows.map(r => r.table_name).join(', ') || '(none)');
  const fac = await client.query(`select count(*)::int as c from faculty`).catch(() => ({ rows: [{ c: 'n/a' }] }));
  console.log('FACULTY COUNT:', fac.rows[0]?.c);
  const prof = await client.query(`select count(*)::int as c from profiles`).catch(() => ({ rows: [{ c: 'n/a' }] }));
  console.log('PROFILES COUNT:', prof.rows[0]?.c);
  // try to read jwt secret from vault
  for (const q of [
    `select decrypted_secret from vault.decrypted_secrets where name='jwt-secret'`,
    `select decrypted_secret from vault.decrypted_secrets where name='JWT_SECRET'`,
  ]) {
    try {
      const r = await client.query(q);
      if (r.rows[0]?.decrypted_secret) { console.log('JWT_SECRET_FOUND:', r.rows[0].decrypted_secret); break; }
    } catch (e) { /* vault not present */ }
  }
} finally {
  await client.end();
}
