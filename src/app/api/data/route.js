import getDb, { ensureReady } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { v4 as uuid } from 'uuid';
import { NextResponse } from 'next/server';

export async function GET(request) {
  try {
    await ensureReady();
    const db = await getDb();
    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action');
    const session = await getSession();

    // ─── ME ───
    if (action === 'me') {
      if (!session) return NextResponse.json({ user: null });
      const user = await db.prepare(`
        SELECT u.*, d.short_name as dept_short, d.name as dept_name, un.short_name as uni_short
        FROM users u
        LEFT JOIN departments d ON u.department_id = d.id
        LEFT JOIN universities un ON u.university_id = un.id
        WHERE u.id = ?
      `).get(session.id);
      if (!user) return NextResponse.json({ user: null });
      const { password_hash, ...safe } = user;
      safe.skills_can = (await db.prepare(`SELECT s.name FROM user_skills us JOIN skills s ON us.skill_id = s.id WHERE us.user_id = ? AND us.type = 'can'`).all(session.id)).map(r => r.name);
      safe.skills_want = (await db.prepare(`SELECT s.name FROM user_skills us JOIN skills s ON us.skill_id = s.id WHERE us.user_id = ? AND us.type = 'wants'`).all(session.id)).map(r => r.name);
      safe.interests = (await db.prepare(`SELECT i.name FROM user_interests ui JOIN interests i ON ui.interest_id = i.id WHERE ui.user_id = ?`).all(session.id)).map(r => r.name);
      safe.stats = await db.prepare('SELECT * FROM user_stats WHERE user_id = ?').get(session.id);
      return NextResponse.json({ user: safe });
    }

    // ─── FEED ───
    if (action === 'feed') {
      const posts = await db.prepare(`
        SELECT p.*, u.name as author_name, u.avatar_url as author_avatar, d.short_name as author_dept, u.semester as author_semester
        FROM posts p
        JOIN users u ON p.user_id = u.id
        LEFT JOIN departments d ON u.department_id = d.id
        WHERE p.status = 'active' AND COALESCE(p.is_demo, 0) = 0
        ORDER BY p.created_at DESC
        LIMIT 50
      `).all();
      for (const post of posts) {
        post.tags = (await db.prepare('SELECT tag FROM post_tags WHERE post_id = ?').all(post.id)).map(r => r.tag);
        const countRow = await db.prepare('SELECT COUNT(*) as c FROM post_interests WHERE post_id = ?').get(post.id);
        post.interest_count = Number(countRow?.c) || 0;
        if (post.is_anonymous) {
          post.author_name = 'Anonymous';
          post.author_avatar = null;
          post.author_dept = null;
        }
      }
      return NextResponse.json({ posts });
    }

    // ─── SINGLE POST ───
    if (action === 'post') {
      const id = searchParams.get('id');
      if (!id) return NextResponse.json({ post: null });
      const post = await db.prepare(`
        SELECT p.*, u.name as author_name, u.avatar_url as author_avatar, d.short_name as author_dept, u.semester as author_semester
        FROM posts p
        JOIN users u ON p.user_id = u.id
        LEFT JOIN departments d ON u.department_id = d.id
        WHERE p.id = ?
      `).get(id);
      if (!post) return NextResponse.json({ post: null });
      post.tags = (await db.prepare('SELECT tag FROM post_tags WHERE post_id = ?').all(post.id)).map(r => r.tag);
      const countRow = await db.prepare('SELECT COUNT(*) as c FROM post_interests WHERE post_id = ?').get(post.id);
      post.interest_count = Number(countRow?.c) || 0;
      post.comments = await db.prepare(`
        SELECT c.*, u.name as author_name, d.short_name as author_dept
        FROM comments c
        JOIN users u ON c.user_id = u.id
        LEFT JOIN departments d ON u.department_id = d.id
        WHERE c.post_id = ?
        ORDER BY c.created_at ASC
      `).all(post.id);
      if (session) {
        const interest = await db.prepare('SELECT * FROM post_interests WHERE post_id = ? AND user_id = ?').get(post.id, session.id);
        post.user_interested = !!interest;
      }
      if (post.is_anonymous) {
        post.author_name = 'Anonymous';
        post.author_avatar = null;
        post.author_dept = null;
      }
      return NextResponse.json({ post });
    }

    // ─── PEOPLE ───
    if (action === 'people') {
      const deptFilter = searchParams.get('department');
      let query = `
        SELECT u.id, u.name, u.avatar_url, u.bio, u.semester, u.year, d.short_name as dept_short, d.name as dept_name
        FROM users u
        LEFT JOIN departments d ON u.department_id = d.id
        WHERE u.role = 'student' AND COALESCE(u.is_demo, 0) = 0
      `;
      const params = [];
      if (deptFilter) {
        query += ' AND d.short_name = ?';
        params.push(deptFilter);
      }
      query += ' ORDER BY u.created_at DESC LIMIT 50';
      const users = await db.prepare(query).all(...params);
      for (const u of users) {
        u.skills_can = (await db.prepare(`SELECT s.name FROM user_skills us JOIN skills s ON us.skill_id = s.id WHERE us.user_id = ? AND us.type = 'can'`).all(u.id)).map(r => r.name);
        u.skills_want = (await db.prepare(`SELECT s.name FROM user_skills us JOIN skills s ON us.skill_id = s.id WHERE us.user_id = ? AND us.type = 'wants'`).all(u.id)).map(r => r.name);
        u.interests = (await db.prepare(`SELECT i.name FROM user_interests ui JOIN interests i ON ui.interest_id = i.id WHERE ui.user_id = ?`).all(u.id)).map(r => r.name);
      }
      return NextResponse.json({ users });
    }

    // ─── USER PROFILE ───
    if (action === 'user_profile') {
      const id = searchParams.get('id');
      if (!id) return NextResponse.json({ user: null });
      const profile = await db.prepare(`
        SELECT u.id, u.name, u.avatar_url, u.bio, u.semester, u.year, d.short_name as dept_short, d.name as dept_name, un.short_name as uni_short
        FROM users u
        LEFT JOIN departments d ON u.department_id = d.id
        LEFT JOIN universities un ON u.university_id = un.id
        WHERE u.id = ?
      `).get(id);
      if (!profile) return NextResponse.json({ user: null });
      profile.skills_can = (await db.prepare(`SELECT s.name FROM user_skills us JOIN skills s ON us.skill_id = s.id WHERE us.user_id = ? AND us.type = 'can'`).all(id)).map(r => r.name);
      profile.skills_want = (await db.prepare(`SELECT s.name FROM user_skills us JOIN skills s ON us.skill_id = s.id WHERE us.user_id = ? AND us.type = 'wants'`).all(id)).map(r => r.name);
      profile.interests = (await db.prepare(`SELECT i.name FROM user_interests ui JOIN interests i ON ui.interest_id = i.id WHERE ui.user_id = ?`).all(id)).map(r => r.name);
      profile.stats = await db.prepare('SELECT * FROM user_stats WHERE user_id = ?').get(id);
      profile.posts = await db.prepare(`SELECT id, type, title, created_at FROM posts WHERE user_id = ? AND status = 'active' ORDER BY created_at DESC LIMIT 10`).all(id);
      return NextResponse.json({ user: profile });
    }

    // ─── MATCHES ───
    if (action === 'matches' && session) {
      const myCan = await db.prepare("SELECT skill_id FROM user_skills WHERE user_id = ? AND type = 'can'").all(session.id);
      const myWant = await db.prepare("SELECT skill_id FROM user_skills WHERE user_id = ? AND type = 'wants'").all(session.id);
      const myInterests = await db.prepare("SELECT interest_id FROM user_interests WHERE user_id = ?").all(session.id);
      const canIds = myCan.map(r => r.skill_id);
      const wantIds = myWant.map(r => r.skill_id);
      const intIds = myInterests.map(r => r.interest_id);

      const allUsers = await db.prepare(`
        SELECT u.id, u.name, u.avatar_url, u.bio, u.semester, u.year, d.short_name as dept_short
        FROM users u LEFT JOIN departments d ON u.department_id = d.id
        WHERE u.id != ? AND u.role = 'student' AND COALESCE(u.is_demo, 0) = 0
      `).all(session.id);

      const matches = [];
      for (const u of allUsers) {
        const theirCan = (await db.prepare("SELECT skill_id FROM user_skills WHERE user_id = ? AND type = 'can'").all(u.id)).map(r => r.skill_id);
        const theirWant = (await db.prepare("SELECT skill_id FROM user_skills WHERE user_id = ? AND type = 'wants'").all(u.id)).map(r => r.skill_id);
        const theirInt = (await db.prepare("SELECT interest_id FROM user_interests WHERE user_id = ?").all(u.id)).map(r => r.interest_id);

        let score = 0;
        const reasons = [];

        const learnMatch = wantIds.filter(id => theirCan.includes(id)).length;
        if (learnMatch > 0) { score += learnMatch * 25; reasons.push("Can teach you skills you want"); }

        const teachMatch = canIds.filter(id => theirWant.includes(id)).length;
        if (teachMatch > 0) { score += teachMatch * 25; reasons.push("Wants to learn what you know"); }

        const intMatch = intIds.filter(id => theirInt.includes(id)).length;
        if (intMatch > 0) { score += intMatch * 15; reasons.push("Shares your interests"); }

        if (score > 0) {
          u.matchPercent = Math.min(99, score + 30);
          u.reasons = reasons;
          u.skills_can = (await db.prepare("SELECT s.name FROM user_skills us JOIN skills s ON us.skill_id = s.id WHERE us.user_id = ? AND us.type = 'can'").all(u.id)).map(r => r.name);
          matches.push(u);
        }
      }
      matches.sort((a, b) => b.matchPercent - a.matchPercent);
      return NextResponse.json({ matches: matches.slice(0, 20) });
    }

    // ─── DEPARTMENTS ───
    if (action === 'departments') {
      const uni = await db.prepare('SELECT id FROM universities LIMIT 1').get();
      if (!uni) return NextResponse.json({ departments: [] });
      const depts = await db.prepare('SELECT * FROM departments WHERE university_id = ? ORDER BY name').all(uni.id);
      return NextResponse.json({ departments: depts });
    }

    // ─── NOTIFICATIONS ───
    if (action === 'notifications' && session) {
      const notifs = await db.prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 30').all(session.id);
      const unreadRow = await db.prepare("SELECT COUNT(*) as c FROM notifications WHERE user_id = ? AND read = 0").get(session.id);
      return NextResponse.json({ notifications: notifs, unread: Number(unreadRow?.c) || 0 });
    }

    // ─── CONNECTIONS (for messages) ───
    if (action === 'connections' && session) {
      const conns = await db.prepare(`
        SELECT c.*,
          u1.name as from_name, u1.avatar_url as from_avatar,
          u2.name as to_name, u2.avatar_url as to_avatar
        FROM connections c
        JOIN users u1 ON c.from_user_id = u1.id
        JOIN users u2 ON c.to_user_id = u2.id
        WHERE (c.from_user_id = ? OR c.to_user_id = ?) AND c.status = 'accepted'
        ORDER BY c.created_at DESC
      `).all(session.id, session.id);
      return NextResponse.json({ connections: conns });
    }

    // ─── MESSAGES ───
    if (action === 'messages' && session) {
      const connId = searchParams.get('connection_id');
      if (!connId) return NextResponse.json({ messages: [] });
      const msgs = await db.prepare('SELECT * FROM messages WHERE connection_id = ? ORDER BY created_at ASC').all(connId);
      // mark as read
      await db.prepare("UPDATE messages SET read = 1 WHERE connection_id = ? AND sender_id != ?").run(connId, session.id);
      return NextResponse.json({ messages: msgs });
    }

    // ─── SEARCH ───
    if (action === 'search') {
      const q = searchParams.get('q');
      if (!q) return NextResponse.json({ results: {} });
      const term = `%${q}%`;
      const people = await db.prepare(`
        SELECT u.id, u.name, u.avatar_url, u.bio, u.semester, d.short_name as dept_short
        FROM users u LEFT JOIN departments d ON u.department_id = d.id
        WHERE (u.name LIKE ? OR u.bio LIKE ?) AND u.role = 'student' AND COALESCE(u.is_demo, 0) = 0 LIMIT 8
      `).all(term, term);
      for (const p of people) {
        p.skills_can = (await db.prepare(`SELECT s.name FROM user_skills us JOIN skills s ON us.skill_id = s.id WHERE us.user_id = ? AND us.type = 'can'`).all(p.id)).map(r => r.name);
      }
      const posts = await db.prepare(`
        SELECT p.*, u.name as author_name, d.short_name as author_dept
        FROM posts p JOIN users u ON p.user_id = u.id LEFT JOIN departments d ON u.department_id = d.id
        WHERE (p.title LIKE ? OR p.description LIKE ?) AND p.status = 'active' AND COALESCE(p.is_demo, 0) = 0 LIMIT 10
      `).all(term, term);
      for (const post of posts) {
        post.tags = (await db.prepare('SELECT tag FROM post_tags WHERE post_id = ?').all(post.id)).map(r => r.tag);
      }
      const courses = await db.prepare('SELECT * FROM courses WHERE name LIKE ? OR code LIKE ? LIMIT 5').all(term, term);
      return NextResponse.json({ results: { people, posts, courses } });
    }

    // ─── COURSES ───
    if (action === 'courses') {
      const courses = await db.prepare(`
        SELECT c.*, d.short_name as dept_short
        FROM courses c LEFT JOIN departments d ON c.department_id = d.id
        ORDER BY c.code
      `).all();
      return NextResponse.json({ courses });
    }

    // ─── FACULTY ───
    if (action === 'faculty') {
      const fac = await db.prepare(`
        SELECT f.*, d.short_name as dept_short
        FROM faculty f LEFT JOIN departments d ON f.department_id = d.id
        ORDER BY f.name
      `).all();
      for (const f of fac) {
        const reviews = await db.prepare('SELECT * FROM faculty_reviews WHERE faculty_id = ?').all(f.id);
        f.review_count = reviews.length;
        if (reviews.length > 0) {
          f.avg_teaching = Math.round(reviews.reduce((s, r) => s + (r.teaching_quality || 0), 0) / reviews.length * 10) / 10;
        }
      }
      return NextResponse.json({ faculty: fac });
    }

    // ─── CLUBS ───
    if (action === 'clubs') {
      const clubs = await db.prepare('SELECT * FROM clubs ORDER BY member_count DESC').all();
      return NextResponse.json({ clubs });
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (err) {
    console.error('API GET ERROR:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    await ensureReady();
    const db = await getDb();
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const { action, ...data } = body;

    // ─── CREATE POST ───
    if (action === 'create_post') {
      const { type, title, description, category, tags, max_people, skill_teach, skill_learn, event_date, event_time, location, is_anonymous } = data;
      const postId = uuid();
      const uni = await db.prepare('SELECT university_id FROM users WHERE id = ?').get(session.id);
      await db.prepare(`INSERT INTO posts (id, user_id, university_id, type, title, description, category, max_people, skill_teach, skill_learn, event_date, event_time, location, is_anonymous) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
        postId, session.id, uni.university_id, type, title, description || null, category || null,
        max_people || null, skill_teach || null, skill_learn || null,
        event_date || null, event_time || null, location || null, is_anonymous ? 1 : 0
      );
      for (const tag of (tags || [])) {
        await db.prepare('INSERT INTO post_tags (post_id, tag) VALUES (?, ?) ON CONFLICT DO NOTHING').run(postId, tag);
      }
      return NextResponse.json({ id: postId });
    }

    // ─── CONNECT ───
    if (action === 'connect') {
      const { to_user_id, context, post_id } = data;
      if (to_user_id === session.id) return NextResponse.json({ error: 'Cannot connect to yourself' }, { status: 400 });
      const existing = await db.prepare(`SELECT id, status FROM connections WHERE (from_user_id = ? AND to_user_id = ?) OR (from_user_id = ? AND to_user_id = ?)`).get(session.id, to_user_id, to_user_id, session.id);
      if (existing) return NextResponse.json({ id: existing.id, status: existing.status });
      const connId = uuid();
      // Auto-accept for now so messaging works immediately
      await db.prepare(`INSERT INTO connections (id, from_user_id, to_user_id, status, context, post_id) VALUES (?, ?, ?, 'accepted', ?, ?)`).run(connId, session.id, to_user_id, context || 'Connected via CAMPUS', post_id || null);
      const me = await db.prepare('SELECT name FROM users WHERE id = ?').get(session.id);
      await db.prepare(`INSERT INTO notifications (id, user_id, type, title, message) VALUES (?, ?, 'connection', ?, ?)`).run(uuid(), to_user_id, `${me.name} connected with you`, 'You can now message each other!');
      return NextResponse.json({ id: connId, status: 'accepted' });
    }

    // ─── INTEREST POST ───
    if (action === 'interest_post') {
      const { post_id } = data;
      const existing = await db.prepare('SELECT * FROM post_interests WHERE post_id = ? AND user_id = ?').get(post_id, session.id);
      if (existing) {
        await db.prepare('DELETE FROM post_interests WHERE post_id = ? AND user_id = ?').run(post_id, session.id);
        return NextResponse.json({ interested: false });
      }
      await db.prepare('INSERT INTO post_interests (post_id, user_id) VALUES (?, ?)').run(post_id, session.id);
      const p = await db.prepare('SELECT user_id FROM posts WHERE id = ?').get(post_id);
      if (p && p.user_id !== session.id) {
        const me = await db.prepare('SELECT name FROM users WHERE id = ?').get(session.id);
        await db.prepare(`INSERT INTO notifications (id, user_id, type, title, message) VALUES (?, ?, 'interest', ?, ?)`).run(uuid(), p.user_id, `${me.name} is interested`, 'Someone expressed interest in your post!');
      }
      return NextResponse.json({ interested: true });
    }

    // ─── COMMENT ───
    if (action === 'comment') {
      const { post_id, content } = data;
      if (!content?.trim()) return NextResponse.json({ error: 'Empty comment' }, { status: 400 });
      const commentId = uuid();
      await db.prepare('INSERT INTO comments (id, post_id, user_id, content) VALUES (?, ?, ?, ?)').run(commentId, post_id, session.id, content.trim());
      const p = await db.prepare('SELECT user_id FROM posts WHERE id = ?').get(post_id);
      if (p && p.user_id !== session.id) {
        const me = await db.prepare('SELECT name FROM users WHERE id = ?').get(session.id);
        await db.prepare(`INSERT INTO notifications (id, user_id, type, title, message) VALUES (?, ?, 'comment', ?, ?)`).run(uuid(), p.user_id, `${me.name} commented`, content.trim().substring(0, 80));
      }
      return NextResponse.json({ id: commentId });
    }

    // ─── SEND MESSAGE ───
    if (action === 'send_message') {
      const { connection_id, content } = data;
      if (!content?.trim()) return NextResponse.json({ error: 'Empty message' }, { status: 400 });
      const conn = await db.prepare('SELECT * FROM connections WHERE id = ?').get(connection_id);
      if (!conn) return NextResponse.json({ error: 'Connection not found' }, { status: 404 });
      const msgId = uuid();
      await db.prepare('INSERT INTO messages (id, connection_id, sender_id, content) VALUES (?, ?, ?, ?)').run(msgId, connection_id, session.id, content.trim());
      const recipientId = conn.from_user_id === session.id ? conn.to_user_id : conn.from_user_id;
      const me = await db.prepare('SELECT name FROM users WHERE id = ?').get(session.id);
      await db.prepare(`INSERT INTO notifications (id, user_id, type, title, message) VALUES (?, ?, 'message', ?, ?)`).run(uuid(), recipientId, `Message from ${me.name}`, content.trim().substring(0, 60));
      return NextResponse.json({ id: msgId });
    }

    // ─── READ NOTIFICATIONS ───
    if (action === 'read_notifications') {
      await db.prepare("UPDATE notifications SET read = 1 WHERE user_id = ?").run(session.id);
      return NextResponse.json({ ok: true });
    }

    // ─── UPDATE PROFILE ───
    if (action === 'update_profile') {
      const { name, bio, semester, skills_can, skills_want, interests } = data;
      await db.prepare('UPDATE users SET name = ?, bio = ?, semester = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(name, bio || null, semester || 1, session.id);

      // Update skills
      await db.prepare("DELETE FROM user_skills WHERE user_id = ?").run(session.id);
      for (const skillName of (skills_can || [])) {
        let skill = await db.prepare('SELECT id FROM skills WHERE name = ?').get(skillName);
        if (!skill) {
          const sid = uuid();
          await db.prepare('INSERT INTO skills (id, name) VALUES (?, ?)').run(sid, skillName);
          skill = { id: sid };
        }
        await db.prepare("INSERT INTO user_skills (user_id, skill_id, type) VALUES (?, ?, 'can') ON CONFLICT DO NOTHING").run(session.id, skill.id);
      }
      for (const skillName of (skills_want || [])) {
        let skill = await db.prepare('SELECT id FROM skills WHERE name = ?').get(skillName);
        if (!skill) {
          const sid = uuid();
          await db.prepare('INSERT INTO skills (id, name) VALUES (?, ?)').run(sid, skillName);
          skill = { id: sid };
        }
        await db.prepare("INSERT INTO user_skills (user_id, skill_id, type) VALUES (?, ?, 'wants') ON CONFLICT DO NOTHING").run(session.id, skill.id);
      }

      // Update interests
      await db.prepare("DELETE FROM user_interests WHERE user_id = ?").run(session.id);
      for (const intName of (interests || [])) {
        let interest = await db.prepare('SELECT id FROM interests WHERE name = ?').get(intName);
        if (!interest) {
          const iid = uuid();
          await db.prepare('INSERT INTO interests (id, name) VALUES (?, ?)').run(iid, intName);
          interest = { id: iid };
        }
        await db.prepare("INSERT INTO user_interests (user_id, interest_id) VALUES (?, ?) ON CONFLICT DO NOTHING").run(session.id, interest.id);
      }
      return NextResponse.json({ ok: true });
    }

    // ─── REPORT ───
    if (action === 'report') {
      const { target_type, target_id, reason, description } = data;
      const reportId = uuid();
      await db.prepare('INSERT INTO reports (id, reporter_id, target_type, target_id, reason, description) VALUES (?, ?, ?, ?, ?, ?)').run(reportId, session.id, target_type, target_id, reason, description || null);
      return NextResponse.json({ id: reportId });
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (err) {
    console.error('API POST ERROR:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
