import getDb, { ensureReady } from '@/lib/db';
import { hashPassword, verifyPassword, generateToken, setSessionCookie } from '@/lib/auth';
import { v4 as uuid } from 'uuid';
import { NextResponse } from 'next/server';

export async function POST(request) {
  try {
    await ensureReady();
    const db = await getDb();
    const body = await request.json();
    const { action, ...data } = body;

    if (action === 'register') {
      const { email, password, name, university_id, department_id, semester } = data;
      if (!email || !password || !name) {
        return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
      }
      const existing = await db.prepare('SELECT id FROM users WHERE email = ?').get(email);
      if (existing) {
        return NextResponse.json({ error: 'Email already registered' }, { status: 409 });
      }
      const uni = await db.prepare('SELECT id FROM universities LIMIT 1').get();
      const userId = uuid();
      const hash = hashPassword(password);
      await db.prepare(`INSERT INTO users (id, university_id, department_id, email, password_hash, name, semester, year, role) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
        userId, university_id || uni.id, department_id || null, email, hash, name, semester || 1, '1st Year', 'student'
      );
      await db.prepare('INSERT INTO user_stats (user_id) VALUES (?) ON CONFLICT DO NOTHING').run(userId);
      const user = await db.prepare('SELECT id, email, name, role, university_id FROM users WHERE id = ?').get(userId);
      const token = generateToken(user);
      const cookie = setSessionCookie(token);
      const response = NextResponse.json({ user, token });
      response.cookies.set(cookie);
      return response;
    }

    if (action === 'login') {
      const { email, password } = data;
      const user = await db.prepare('SELECT * FROM users WHERE email = ?').get(email);
      if (!user || !verifyPassword(password, user.password_hash)) {
        return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
      }
      const token = generateToken(user);
      const cookie = setSessionCookie(token);
      const { password_hash, ...safeUser } = user;
      const response = NextResponse.json({ user: safeUser, token });
      response.cookies.set(cookie);
      return response;
    }

    if (action === 'logout') {
      const response = NextResponse.json({ ok: true });
      response.cookies.set({ name: 'campus_token', value: '', maxAge: 0, path: '/' });
      return response;
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (err) {
    console.error('Auth error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
