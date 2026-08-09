import { Pool } from 'pg';
import path from 'path';

let pgPool;
let sqliteDb;
const usePostgres = !!process.env.DATABASE_URL;

export default async function getDb() {
  if (usePostgres) {
    if (!pgPool) {
      pgPool = new Pool({
        connectionString: process.env.DATABASE_URL,
        max: 1,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 10000,
        ssl: { rejectUnauthorized: false },
      });
    }
    return {
      prepare: (sql) => {
        return {
          get: async (...params) => {
            const { text, values } = convertParams(sql, params);
            const res = await pgPool.query(text, values);
            return res.rows[0] || null;
          },
          all: async (...params) => {
            const { text, values } = convertParams(sql, params);
            const res = await pgPool.query(text, values);
            return res.rows;
          },
          run: async (...params) => {
            const { text, values } = convertParams(sql, params);
            const res = await pgPool.query(text, values);
            return res;
          }
        };
      },
      exec: async (sql) => {
        return await pgPool.query(sql);
      }
    };
  } else {
    if (!sqliteDb) {
      const Database = (await import('better-sqlite3')).default;
      sqliteDb = new Database(path.join(process.cwd(), 'campus.db'));
      sqliteDb.pragma('journal_mode = WAL');
    }
    return {
      prepare: (sql) => {
        let sqliteSql = sql;
        return {
          get: async (...params) => sqliteDb.prepare(sqliteSql).get(...params),
          all: async (...params) => sqliteDb.prepare(sqliteSql).all(...params),
          run: async (...params) => sqliteDb.prepare(sqliteSql).run(...params)
        };
      },
      exec: async (sql) => {
        const sqliteFriendlySql = sql
          .replace(/VARCHAR\(\d+\)/g, 'TEXT')
          .replace(/TIMESTAMP/g, 'DATETIME')
          .replace(/DECIMAL/g, 'REAL')
          .replace(/INT/g, 'INTEGER');
        sqliteDb.exec(sqliteFriendlySql);
      }
    };
  }
}

function convertParams(sql, params) {
  let i = 0;
  const text = String(sql).replace(/\?/g, () => '$' + (++i));
  return { text, values: params.slice(0, i) };
}

let readyPromise = null;
export async function ensureReady() {
  if (!readyPromise) {
    // Single in-flight init across all concurrent requests on this instance,
    // with retries to absorb Vercel+Supabase cold-start connection flakiness.
    readyPromise = (async () => {
      let lastErr;
      for (let attempt = 1; attempt <= 5; attempt++) {
        try {
          await initializeDatabase();
          return;
        } catch (err) {
          lastErr = err;
          await new Promise((r) => setTimeout(r, 400 * attempt));
        }
      }
      readyPromise = null; // allow a future retry instead of staying broken
      throw lastErr;
    })();
  }
  return readyPromise;
}

export async function initializeDatabase() {
  const db = await getDb();
  await db.exec(`
    CREATE TABLE IF NOT EXISTS universities (
      id VARCHAR(255) PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      short_name VARCHAR(50) NOT NULL,
      logo_url VARCHAR(255),
      color VARCHAR(50) DEFAULT '#000000',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS departments (
      id VARCHAR(255) PRIMARY KEY,
      university_id VARCHAR(255) NOT NULL REFERENCES universities(id) ON DELETE CASCADE,
      name VARCHAR(255) NOT NULL,
      short_name VARCHAR(50) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS users (
      id VARCHAR(255) PRIMARY KEY,
      university_id VARCHAR(255) NOT NULL REFERENCES universities(id),
      department_id VARCHAR(255) REFERENCES departments(id),
      email VARCHAR(255) UNIQUE NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      name VARCHAR(255) NOT NULL,
      avatar_url VARCHAR(255),
      bio TEXT,
      semester INT DEFAULT 1,
      year VARCHAR(50),
      role VARCHAR(50) DEFAULT 'student',
      is_anonymous_enabled INT DEFAULT 1,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS skills (
      id VARCHAR(255) PRIMARY KEY,
      name VARCHAR(100) UNIQUE NOT NULL,
      category VARCHAR(100)
    );

    CREATE TABLE IF NOT EXISTS user_skills (
      user_id VARCHAR(255) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      skill_id VARCHAR(255) NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
      type VARCHAR(50) NOT NULL DEFAULT 'can',
      PRIMARY KEY (user_id, skill_id, type)
    );

    CREATE TABLE IF NOT EXISTS interests (
      id VARCHAR(255) PRIMARY KEY,
      name VARCHAR(100) UNIQUE NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_interests (
      user_id VARCHAR(255) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      interest_id VARCHAR(255) NOT NULL REFERENCES interests(id) ON DELETE CASCADE,
      PRIMARY KEY (user_id, interest_id)
    );

    CREATE TABLE IF NOT EXISTS posts (
      id VARCHAR(255) PRIMARY KEY,
      user_id VARCHAR(255) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      university_id VARCHAR(255) NOT NULL REFERENCES universities(id) ON DELETE CASCADE,
      type VARCHAR(50) NOT NULL,
      title VARCHAR(255) NOT NULL,
      description TEXT,
      category VARCHAR(100),
      status VARCHAR(50) DEFAULT 'active',
      is_anonymous INT DEFAULT 0,
      max_people INT,
      current_people INT DEFAULT 1,
      deadline TIMESTAMP,
      location VARCHAR(255),
      event_date VARCHAR(50),
      event_time VARCHAR(50),
      skill_teach VARCHAR(100),
      skill_learn VARCHAR(100),
      upvotes INT DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS post_tags (
      post_id VARCHAR(255) NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
      tag VARCHAR(100) NOT NULL,
      PRIMARY KEY (post_id, tag)
    );

    CREATE TABLE IF NOT EXISTS post_interests (
      post_id VARCHAR(255) NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
      user_id VARCHAR(255) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      status VARCHAR(50) DEFAULT 'interested',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (post_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS comments (
      id VARCHAR(255) PRIMARY KEY,
      post_id VARCHAR(255) NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
      user_id VARCHAR(255) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      content TEXT NOT NULL,
      is_anonymous INT DEFAULT 0,
      parent_id VARCHAR(255),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS connections (
      id VARCHAR(255) PRIMARY KEY,
      from_user_id VARCHAR(255) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      to_user_id VARCHAR(255) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      status VARCHAR(50) DEFAULT 'pending',
      context VARCHAR(255),
      post_id VARCHAR(255),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS messages (
      id VARCHAR(255) PRIMARY KEY,
      connection_id VARCHAR(255) NOT NULL REFERENCES connections(id) ON DELETE CASCADE,
      sender_id VARCHAR(255) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      content TEXT NOT NULL,
      read INT DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id VARCHAR(255) PRIMARY KEY,
      user_id VARCHAR(255) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      type VARCHAR(50) NOT NULL,
      title VARCHAR(255) NOT NULL,
      message TEXT,
      link VARCHAR(255),
      read INT DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS courses (
      id VARCHAR(255) PRIMARY KEY,
      university_id VARCHAR(255) NOT NULL REFERENCES universities(id) ON DELETE CASCADE,
      department_id VARCHAR(255),
      code VARCHAR(50) NOT NULL,
      name VARCHAR(255) NOT NULL,
      credits DECIMAL,
      description TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS faculty (
      id VARCHAR(255) PRIMARY KEY,
      university_id VARCHAR(255) NOT NULL REFERENCES universities(id) ON DELETE CASCADE,
      department_id VARCHAR(255),
      name VARCHAR(255) NOT NULL,
      title VARCHAR(255),
      email VARCHAR(255),
      avatar_url VARCHAR(255),
      bio TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS faculty_reviews (
      id VARCHAR(255) PRIMARY KEY,
      faculty_id VARCHAR(255) NOT NULL REFERENCES faculty(id) ON DELETE CASCADE,
      user_id VARCHAR(255) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      course_id VARCHAR(255),
      teaching_quality INT,
      explanation INT,
      workload INT,
      exam_difficulty INT,
      attendance_strictness INT,
      comment TEXT,
      is_anonymous INT DEFAULT 1,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS clubs (
      id VARCHAR(255) PRIMARY KEY,
      university_id VARCHAR(255) NOT NULL REFERENCES universities(id) ON DELETE CASCADE,
      name VARCHAR(255) NOT NULL,
      description TEXT,
      logo_url VARCHAR(255),
      member_count INT DEFAULT 0,
      is_recruiting INT DEFAULT 1,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS reports (
      id VARCHAR(255) PRIMARY KEY,
      reporter_id VARCHAR(255) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      target_type VARCHAR(50) NOT NULL,
      target_id VARCHAR(255) NOT NULL,
      reason VARCHAR(255) NOT NULL,
      description TEXT,
      status VARCHAR(50) DEFAULT 'pending',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS user_stats (
      user_id VARCHAR(255) PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      people_helped INT DEFAULT 0,
      skills_taught INT DEFAULT 0,
      projects_joined INT DEFAULT 0,
      projects_completed INT DEFAULT 0,
      events_attended INT DEFAULT 0
    );
  `);

  // Demo-data separation: flag seeded sample users/posts so real students never
  // see fictional social activity. Official IUBAT info (courses/faculty/clubs)
  // is always shown. Idempotent across deploys.
  await db.exec(`
    ALTER TABLE users ADD COLUMN IF NOT EXISTS is_demo INT DEFAULT 0;
    ALTER TABLE posts ADD COLUMN IF NOT EXISTS is_demo INT DEFAULT 0;
  `);
  // Idempotent: flag sample data so real students never see fictional activity.
  // Inlined (no import of seed.js) to avoid a circular dependency that breaks
  // the module graph on serverless bundlers.
  try {
    const demoEmails = [
      'arif@iubat.edu', 'sarah@iubat.edu', 'mehedi@iubat.edu', 'fatima@iubat.edu',
      'tanvir@iubat.edu', 'nusrat@iubat.edu', 'rakib@iubat.edu', 'tasnim@iubat.edu',
      'imran@iubat.edu', 'priya@iubat.edu', 'sohel@iubat.edu', 'maliha@iubat.edu',
      'rifat@iubat.edu', 'zara@iubat.edu', 'kabir@iubat.edu', 'admin@iubat.edu'
    ];
    for (const email of demoEmails) {
      await db.prepare('UPDATE users SET is_demo = 1 WHERE email = ?').run(email);
    }
    await db.prepare('UPDATE posts SET is_demo = 1 WHERE user_id IN (SELECT id FROM users WHERE is_demo = 1)').run();
  } catch (e) {
    console.error('backfillDemo skipped:', e.message);
  }
}
