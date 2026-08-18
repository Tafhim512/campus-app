import { supabase } from './supabase.js';

const FK_POSTS = 'profiles!posts_user_id_fkey';
const FK_COMMENTS = 'profiles!comments_user_id_fkey';
const FK_REVIEWS = 'profiles!faculty_reviews_user_id_fkey';
const FK_PRESENCE = 'profiles!student_presence_user_id_fkey';

// ─────────────────────────── Auth ───────────────────────────
export const auth = {
  async signUp({ email, password, name, username }) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { name, username: username || undefined } },
    });
    if (error) throw error;
    return data;
  },
  async signIn({ email, password }) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  },
  async signOut() {
    await supabase.auth.signOut();
  },
  onAuth(cb) {
    const { data } = supabase.auth.onAuthStateChange((_e, session) => cb(session));
    return data.subscription;
  },
  session() {
    return supabase.auth.getSession();
  },
};

// ─────────────────────────── Profiles ───────────────────────────
export async function getProfile(id) {
  const { data, error } = await supabase
    .from('profiles')
    .select('*, department:departments(name, short)')
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function saveProfile(id, patch) {
  const { data, error } = await supabase
    .from('profiles')
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

// Ensure a profile row exists for the signed-in user. The auth trigger normally
// creates it, but if that ever fails we create it here so users never get stuck.
export async function ensureProfile(id, meta = {}) {
  const { data: existing } = await supabase
    .from('profiles')
    .select('id')
    .eq('id', id)
    .maybeSingle();
  if (!existing) {
    const name = (meta.name || '').trim() || 'IUBAT Student';
    const { error } = await supabase.from('profiles').insert({
      id,
      name,
      username: meta.username || null,
    });
    if (error) throw error;
  }
  return getProfile(id);
}

// ─────────────────────────── Posts / feed ───────────────────────────
function feedSelect() {
  return [
    '*,',
    `${FK_POSTS}(id,name,username,department,avatar_url,semester),`,
    'comments(count),',
    'reactions(count),',
    'post_interests(count)',
  ].join('');
}

export async function getFeed({ type, author, limit = 15, offset = 0, me } = {}) {
  let q = supabase
    .from('posts')
    .select(feedSelect(), { count: 'exact' })
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);
  if (type && type !== 'all') q = q.eq('type', type);
  if (author) q = q.eq('user_id', author);
  const { data, error, count } = await q;
  if (error) throw error;
  return decoratePosts(data || [], me, { total: count });
}

export async function getPost(id, me) {
  const { data, error } = await supabase
    .from('posts')
    .select(feedSelect())
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const [decorated] = await decoratePosts([data], me);
  return decorated;
}

// Enrich posts with counts + whether *me* reacted/saved/interested.
export async function decoratePosts(rows, me, meta = {}) {
  const ids = rows.map((r) => r.id);
  let myLike = new Set();
  let mySave = new Set();
  let myInterest = new Set();
  if (me && ids.length) {
    const [likeRes, saveRes, intRes] = await Promise.all([
      supabase.from('reactions').select('post_id').eq('user_id', me).in('post_id', ids),
      supabase.from('saved_items').select('post_id').eq('user_id', me).in('post_id', ids),
      supabase.from('post_interests').select('post_id').eq('user_id', me).in('post_id', ids),
    ]);
    (likeRes.data || []).forEach((r) => myLike.add(r.post_id));
    (saveRes.data || []).forEach((r) => mySave.add(r.post_id));
    (intRes.data || []).forEach((r) => myInterest.add(r.post_id));
  }
  const posts = rows.map((r) => ({
    ...r,
    author: r.profiles || null,
    commentsCount: r.comments?.[0]?.count || 0,
    reactionsCount: r.reactions?.[0]?.count || 0,
    interestedCount: r.post_interests?.[0]?.count || 0,
    likedByMe: myLike.has(r.id),
    savedByMe: mySave.has(r.id),
    interestedByMe: myInterest.has(r.id),
  }));
  return { posts, total: meta.total };
}

export async function createPost({ type, title, body, tags = [], is_anonymous = false, extra = {} }) {
  const { data: user } = await supabase.auth.getUser();
  if (!user?.user) throw new Error('Sign in required');
  const row = {
    user_id: user.user.id,
    type,
    title: title.trim(),
    body: body?.trim() || null,
    tags,
    is_anonymous,
    ...extra,
  };
  const { data, error } = await supabase.from('posts').insert(row).select().single();
  if (error) throw error;
  return data;
}

export async function deletePost(id) {
  const { error } = await supabase.from('posts').delete().eq('id', id);
  if (error) throw error;
}

export async function toggleReaction(postId, me, type = 'like') {
  const { data } = await supabase
    .from('reactions')
    .select('id')
    .eq('post_id', postId)
    .eq('user_id', me)
    .eq('type', type)
    .maybeSingle();
  if (data) {
    await supabase.from('reactions').delete().eq('id', data.id);
    return false;
  }
  await supabase.from('reactions').insert({ post_id: postId, user_id: me, type });
  return true;
}

export async function toggleSave(postId, me) {
  const { data } = await supabase
    .from('saved_items')
    .select('post_id')
    .eq('post_id', postId)
    .eq('user_id', me)
    .maybeSingle();
  if (data) {
    await supabase.from('saved_items').delete().eq('post_id', postId).eq('user_id', me);
    return false;
  }
  await supabase.from('saved_items').insert({ post_id: postId, user_id: me });
  return true;
}

export async function toggleInterest(postId, me) {
  const { data } = await supabase
    .from('post_interests')
    .select('post_id')
    .eq('post_id', postId)
    .eq('user_id', me)
    .maybeSingle();
  if (data) {
    await supabase.from('post_interests').delete().eq('post_id', postId).eq('user_id', me);
    return false;
  }
  await supabase.from('post_interests').insert({ post_id: postId, user_id: me });
  return true;
}

// Comments
export async function getComments(postId) {
  const { data, error } = await supabase
    .from('comments')
    .select(`${FK_COMMENTS}(id,name,username,department,avatar_url), *`)
    .eq('post_id', postId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data || []).map((c) => ({ ...c, author: c.profiles || null }));
}

export async function addComment(postId, body, is_anonymous = false) {
  const { data: user } = await supabase.auth.getUser();
  if (!user?.user) throw new Error('Sign in required');
  const { data, error } = await supabase
    .from('comments')
    .insert({ post_id: postId, user_id: user.user.id, body: body.trim(), is_anonymous })
    .select()
    .single();
  if (error) throw error;
  // notify the post author (not yourself)
  try {
    const { data: post } = await supabase.from('posts').select('user_id, title').eq('id', postId).maybeSingle();
    if (post && post.user_id && post.user_id !== user.user.id) {
      await createNotification(post.user_id, 'comment', 'New comment on your post', `"${post.title}"`, `post:${postId}`);
    }
  } catch { /* non-blocking */ }
  return data;
}

export async function deleteComment(id) {
  const { error } = await supabase.from('comments').delete().eq('id', id);
  if (error) throw error;
}

// ─────────────────────────── Discover people ───────────────────────────
export async function listPeople({ department, interest, skill, me } = {}) {
  let q = supabase
    .from('profiles')
    .select('*, department:departments(name, short)')
    .eq('discovery_enabled', true)
    .order('created_at', { ascending: false })
    .range(0, 49);
  if (department) q = q.eq('department', department);
  if (interest) q = q.contains('interests', [interest]);
  if (skill) q = q.contains('skills', [skill]);
  const { data, error } = await q;
  if (error) throw error;
  return computeMutual(data || [], me);
}

function computeMutual(people, me) {
  const myInterests = new Set((me?.interests) || []);
  const mySkills = new Set((me?.skills) || []);
  return people.map((p) => {
    const sharedInterests = (p.interests || []).filter((i) => myInterests.has(i));
    const sharedSkills = (p.skills || []).filter((s) => mySkills.has(s));
    return { ...p, sharedInterests, sharedSkills, mutualCount: sharedInterests.length + sharedSkills.length };
  });
}

export async function isFollowing(fromId, toId) {
  const { data } = await supabase
    .from('connections')
    .select('id')
    .eq('from_user_id', fromId)
    .eq('to_user_id', toId)
    .maybeSingle();
  return Boolean(data);
}

export async function follow(fromId, toId) {
  const { error } = await supabase
    .from('connections')
    .insert({ from_user_id: fromId, to_user_id: toId, status: 'following' });
  if (error) throw error;
  if (toId !== fromId) {
    const { data: u } = await supabase.auth.getUser();
    const name = u?.user ? (u.user.user_metadata?.name || 'Someone') : 'Someone';
    await createNotification(toId, 'follow', `${name} connected with you`, 'Tap to view their profile.', `user:${fromId}`);
  }
}

export async function unfollow(fromId, toId) {
  const { error } = await supabase
    .from('connections')
    .delete()
    .eq('from_user_id', fromId)
    .eq('to_user_id', toId);
  if (error) throw error;
}

// ─────────────────────────── Faculty ───────────────────────────
export async function listFaculty({ q, department, limit = 200, offset = 0 } = {}) {
  let query = supabase
    .from('faculty')
    .select('*, reviews:faculty_reviews(overall_experience)', { count: 'exact' })
    .order('name', { ascending: true })
    .range(offset, offset + limit - 1);
  if (department) query = query.eq('department', department);
  if (q) query = query.or(`name.ilike.%${q}%,college.ilike.%${q}%`);
  const { data, error, count } = await query;
  if (error) throw error;
  const list = (data || []).map((f) => {
    const revs = (f.reviews || []).map((r) => r.overall_experience).filter(Boolean);
    const avg = revs.length ? revs.reduce((a, b) => a + b, 0) / revs.length : null;
    return { ...f, review_count: revs.length, avg_overall: avg ? Number(avg.toFixed(1)) : null };
  });
  return { faculty: list, total: count };
}

export async function getFaculty(id) {
  const { data, error } = await supabase.from('faculty').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return data;
}

export async function facultyStats(id) {
  const { data, error } = await supabase
    .from('faculty_reviews')
    .select('overall_experience, teaching_clarity, communication, workload, assessment')
    .eq('faculty_id', id);
  if (error) throw error;
  const dims = ['overall_experience', 'teaching_clarity', 'communication', 'workload', 'assessment'];
  const stats = {};
  for (const d of dims) {
    const vals = (data || []).map((r) => r[d]).filter(Boolean);
    stats[d] = vals.length ? Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1)) : 0;
  }
  return { count: (data || []).length, stats };
}

export async function getFacultyReviews(id, limit = 30) {
  const { data, error } = await supabase
    .from('faculty_reviews')
    .select(`${FK_REVIEWS}(id,name,department,avatar_url), *`)
    .eq('faculty_id', id)
    .eq('status', 'published')
    .order('created_at', { ascending: false })
    .range(0, limit - 1);
  if (error) throw error;
  return (data || []).map((r) => ({ ...r, author: r.profiles || null }));
}

export async function addFacultyReview(facultyId, payload) {
  const { data: user } = await supabase.auth.getUser();
  if (!user?.user) throw new Error('Sign in required');
  const { data, error } = await supabase
    .from('faculty_reviews')
    .insert({ faculty_id: facultyId, user_id: user.user.id, ...payload })
    .select()
    .single();
  if (error) throw error;
  return data;
}

// ─────────────────────────── Campus presence ───────────────────────────
export async function getPresence() {
  const { data, error } = await supabase
    .from('student_presence')
    .select(`${FK_PRESENCE}(id,name,department,avatar_url,interests), lat, lng, user_id, updated_at`)
    .eq('is_visible', true)
    .gt('expires_at', new Date().toISOString());
  if (error) throw error;
  return (data || []).map((p) => ({ ...p, profile: p.profiles || null }));
}

export async function upsertPresence({ lat, lng, accuracy, visible }) {
  const { data: user } = await supabase.auth.getUser();
  if (!user?.user) throw new Error('Sign in required');
  const row = {
    user_id: user.user.id,
    lat,
    lng,
    accuracy: accuracy || null,
    is_visible: visible,
    expires_at: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
    updated_at: new Date().toISOString(),
  };
  const { data, error } = await supabase.from('student_presence').upsert(row).select().single();
  if (error) throw error;
  return data;
}

export async function setPresenceVisible(visible) {
  const { data: user } = await supabase.auth.getUser();
  if (!user?.user) throw new Error('Sign in required');
  const row = {
    user_id: user.user.id,
    is_visible: visible,
    expires_at: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
    updated_at: new Date().toISOString(),
  };
  const { data, error } = await supabase.from('student_presence').upsert(row).select().single();
  if (error) throw error;
  return data;
}

// ─────────────────────────── Notifications ───────────────────────────
export async function listNotifications(me, limit = 30) {
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', me)
    .order('created_at', { ascending: false })
    .range(0, limit - 1);
  if (error) throw error;
  return data || [];
}

export async function createNotification(userId, type, title, body, link) {
  // Service-aware: best-effort, ignore failures so core actions never break.
  try {
    await supabase.from('notifications').insert({ user_id: userId, type, title, body, link });
  } catch { /* ignore */ }
}

export async function markNotificationsRead(me) {
  await supabase.from('notifications').update({ read: true }).eq('user_id', me).eq('read', false);
}

// ─────────────────────────── Search ───────────────────────────
export async function searchAll(term, me) {
  if (!term || term.trim().length < 2) return { people: [], faculty: [], posts: [] };
  const t = term.trim();
  const [people, faculty, posts] = await Promise.all([
    supabase
      .from('profiles')
      .select('*, department:departments(name, short)')
      .eq('discovery_enabled', true)
      .or(`name.ilike.%${t}%,interests.cs.{${t}},skills.cs.{${t}}`)
      .limit(20),
    supabase.from('faculty').select('*').or(`name.ilike.%${t}%,college.ilike.%${t}%`).limit(20),
    supabase
      .from('posts')
      .select(feedSelect())
      .eq('status', 'active')
      .or(`title.ilike.%${t}%,body.ilike.%${t}%,tags.cs.{${t}}`)
      .order('created_at', { ascending: false })
      .limit(20),
  ]);
  const peopleList = computeMutual((people.data || []), me);
  const { posts: postList } = await decoratePosts(posts.data || [], me);
  return { people: peopleList, faculty: faculty.data || [], posts: postList };
}

// ─────────────────────────── Reports / admin ───────────────────────────
export async function submitReport({ target_type, target_id, reason, description }) {
  const { data: user } = await supabase.auth.getUser();
  if (!user?.user) throw new Error('Sign in required');
  const { error } = await supabase
    .from('reports')
    .insert({ reporter_id: user.user.id, target_type, target_id, reason, description });
  if (error) throw error;
}

export async function listReports() {
  const { data, error } = await supabase
    .from('reports')
    .select('*')
    .eq('status', 'pending')
    .order('created_at', { ascending: false })
    .limit(50);
  if (error) throw error;
  return data || [];
}

export async function resolveReport(id, action) {
  const { error } = await supabase
    .from('reports')
    .update({ status: action === 'dismiss' ? 'dismissed' : 'resolved' })
    .eq('id', id);
  if (error) throw error;
}

export async function deletePostAsAdmin(id) {
  const { error } = await supabase.from('posts').delete().eq('id', id);
  if (error) throw error;
}

export async function verifyFaculty(id) {
  const { error } = await supabase
    .from('faculty')
    .update({ verification_status: 'verified', source_type: 'official' })
    .eq('id', id);
  if (error) throw error;
}
