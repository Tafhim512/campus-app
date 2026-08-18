'use client';
import { useState, useEffect, useCallback } from 'react';
import { Flame, MapPin, CalendarDays, MessagesSquare, GraduationCap, Compass, Plus, Users } from 'lucide-react';
import PostCard from '@/components/PostCard';
import { SkPost, EmptyState } from '@/components/ui';
import { getFeed } from '@/lib/db';
import { supabase } from '@/lib/supabase';
import Create from '@/components/Create';

const TYPES = [
  { key: 'all', label: 'All' },
  { key: 'question', label: 'Questions' },
  { key: 'discussion', label: 'Discussions' },
  { key: 'event', label: 'Events' },
  { key: 'opportunity', label: 'Opps' },
  { key: 'project', label: 'Projects' },
  { key: 'lostfound', label: 'Lost' },
];

export default function Home({ me, go, onOpenPost, onOpenUser, openFaculty, rail = { trending: [], faculty: [] } }) {
  const [type, setType] = useState('all');
  const [sort, setSort] = useState('recent');
  const [posts, setPosts] = useState(null);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [activity, setActivity] = useState(null);
  const [creating, setCreating] = useState(false);

  async function loadActivity() {
    const today = new Date().toISOString().slice(0, 10);
    const [pres, events, disc, proj] = await Promise.all([
      supabase.from('student_presence').select('user_id', { count: 'exact', head: true }).eq('is_visible', true).gt('expires_at', new Date().toISOString()),
      supabase.from('posts').select('id', { count: 'exact', head: true }).eq('type', 'event').eq('status', 'active').gte('event_date', today),
      supabase.from('posts').select('id', { count: 'exact', head: true }).eq('status', 'active').in('type', ['question', 'discussion']),
      supabase.from('posts').select('id', { count: 'exact', head: true }).eq('type', 'project').eq('status', 'active'),
    ]);
    setActivity({
      presence: pres.count || 0,
      events: events.count || 0,
      discussions: disc.count || 0,
      projects: proj.count || 0,
    });
  }

  const load = useCallback(async (reset) => {
    const offset = reset ? 0 : page * 12;
    if (reset) setPosts(null);
    let result;
    if (sort === 'following') {
      const { data: conn } = await supabase.from('connections').select('to_user_id').eq('from_user_id', me.id);
      const ids = (conn || []).map((c) => c.to_user_id);
      if (ids.length === 0) { setPosts({ posts: [] }); setHasMore(false); return; }
      const { data } = await supabase
        .from('posts').select('*, profiles!posts_user_id_fkey(id,name,username,department,avatar_url,semester), comments(count), reactions(count), post_interests(count)')
        .eq('status', 'active').in('user_id', ids).order('created_at', { ascending: false }).range(offset, offset + 11);
      result = { posts: data || [] };
    } else {
      result = await getFeed({ type, limit: 12, offset });
    }
    if (reset) setPosts(result);
    else setPosts((p) => ({ ...result, posts: [...(p?.posts || []), ...result.posts] }));
    setHasMore(result.posts.length === 12);
  }, [type, sort, page, me.id]);

  useEffect(() => { loadActivity(); }, []);
  useEffect(() => { setPage(0); load(true); }, [type, sort]);
  useEffect(() => { if (page > 0) load(false); }, [page]);

  const hero = [
    { ic: Flame, label: 'Trending', value: activity ? `${activity.discussions} live` : '—', sub: 'discussions right now', onClick: () => { setType('discussion'); } },
    { ic: MapPin, label: 'Around Campus', value: activity ? `${activity.presence} here` : '—', sub: 'students visible now', onClick: () => go('campus') },
    { ic: CalendarDays, label: 'Happening', value: activity ? `${activity.events} today` : '—', sub: 'events on campus', onClick: () => go('events') },
    { ic: Users, label: 'Projects', value: activity ? `${activity.projects} open` : '—', sub: 'looking for teammates', onClick: () => { setType('project'); } },
    { ic: GraduationCap, label: 'Faculty', value: 'Reviews', sub: 'what students say', onClick: () => go('faculty') },
    { ic: Compass, label: 'Discover', value: 'People', sub: 'across departments', onClick: () => go('discover') },
  ];

  return (
    <div>
      {/* Search shortcut */}
      <button className="home-search" onClick={() => go('search')}>
        <span style={{ color: 'var(--accent)' }}>🔍</span> Search people, faculty, posts…
      </button>

      {/* Activity hero */}
      <div className="section-title">Campus activity</div>
      <div className="hero-grid stagger">
        {hero.map((h) => (
          <button key={h.label} className="hero-card" onClick={h.onClick}>
            <span className="ic"><h.ic size={18} /></span>
            <b>{h.value}</b>
            <span>{h.sub}</span>
          </button>
        ))}
      </div>

      {/* Feed controls */}
      <div className="row between" style={{ marginTop: 22, marginBottom: 6, gap: 8 }}>
        <div className="segmented" style={{ flex: 1 }}>
          {TYPES.map((t) => (
            <button key={t.key} className={type === t.key ? 'on' : ''} onClick={() => setType(t.key)}>{t.label}</button>
          ))}
        </div>
      </div>
      <div className="segmented" style={{ marginBottom: 14 }}>
        <button className={sort === 'recent' ? 'on' : ''} onClick={() => setSort('recent')}>Recent</button>
        <button className={sort === 'trending' ? 'on' : ''} onClick={() => setSort('trending')}>Trending</button>
        <button className={sort === 'following' ? 'on' : ''} onClick={() => setSort('following')}>Following</button>
      </div>

      {/* Feed */}
      {posts === null ? (
        <>{[0, 1, 2].map((i) => <SkPost key={i} />)}</>
      ) : (
        <>
          {posts.posts.length === 0 ? (
            <EmptyState
              icon={MessagesSquare}
              title="Nothing here yet"
              text={type === 'all' ? 'Be the first to post something on campus.' : 'No posts of this type yet.'}
              action={<button className="btn btn-primary" onClick={() => setCreating(true)}><Plus size={16} /> Create a post</button>}
            />
          ) : (
            posts.posts
              .sort((a, b) => sort === 'trending'
                ? (b.reactionsCount + b.commentsCount + b.interestedCount) - (a.reactionsCount + a.commentsCount + a.interestedCount)
                : 0)
              .map((p) => (
                <PostCard key={p.id} post={p} me={me} onOpen={onOpenPost} onOpenUser={onOpenUser} />
              ))
          )}
          {hasMore && (
            <button className="btn btn-ghost btn-block" style={{ marginTop: 8 }} onClick={() => setPage((p) => p + 1)}>
              Load more
            </button>
          )}
        </>
      )}

      {/* Mobile-only: surface the desktop right-rail content */}
      <div className="mobile-rail">
        <div className="card card-pad">
          <div className="section-title" style={{ margin: '0 0 10px' }}>Trending discussions</div>
          <div className="list" style={{ gap: 8 }}>
            {rail.trending.length === 0 && <span className="meta">No discussions yet — start one!</span>}
            {rail.trending.map((t, i) => (
              <button key={t.id} className="row gap-2" style={{ background: 'transparent', border: 0, textAlign: 'left', cursor: 'pointer', color: 'var(--ink-2)', fontSize: '0.9rem' }} onClick={() => onOpenPost(t.id)}>
                <span style={{ color: 'var(--accent)', fontWeight: 800 }}>#{i + 1}</span> {t.title}
              </button>
            ))}
          </div>
        </div>
        {rail.faculty.length > 0 && (
          <div className="card card-pad">
            <div className="section-title" style={{ margin: '0 0 10px' }}>Top-rated faculty</div>
            <div className="list" style={{ gap: 10 }}>
              {rail.faculty.map((f) => (
                <button key={f.id} onClick={() => openFaculty(f.id)} style={{ background: 'transparent', border: 0, textAlign: 'left', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                  <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{f.name}</span>
                  <span style={{ fontWeight: 800, color: 'var(--accent)' }}>★</span>
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="card card-pad" style={{ background: 'var(--accent-soft)', borderColor: 'transparent' }}>
          <div className="row gap-2" style={{ alignItems: 'center' }}>
            <span style={{ fontSize: 22 }}>👋</span>
            <div>
              <b style={{ fontSize: '0.92rem' }}>Why IUBAT Campus?</b>
              <div className="meta">Discover what's happening, who's around, and what students think — all in one place.</div>
            </div>
          </div>
        </div>
      </div>

      {creating && <Create me={me} onClose={() => setCreating(false)} onCreated={(id) => { setCreating(false); onOpenPost(id); }} />}
    </div>
  );
}
