'use client';
import { useState, useEffect } from 'react';
import { Pencil, UserPlus, UserCheck, Sparkles, Wrench, BookOpen } from 'lucide-react';
import { Avatar, EmptyState, SkPost, Verified } from '@/components/ui';
import { getProfile, getFeed, isFollowing, follow, unfollow } from '@/lib/db';
import { departments } from '@/lib/iubatData';
import PostCard from '@/components/PostCard';
import ProfileSetup from '@/components/ProfileSetup';

export default function Profile({ me, userId, go, onOpenPost, onOpenUser, onMe }) {
  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState(null);
  const [tab, setTab] = useState('posts');
  const [saved, setSaved] = useState(null);
  const [following, setFollowing] = useState(false);
  const [editing, setEditing] = useState(false);
  const isSelf = userId === me.id;

  useEffect(() => {
    let active = true;
    setProfile(null); setPosts(null); setSaved(null);
    getProfile(userId).then((p) => active && setProfile(p)).catch(() => active && setProfile(null));
    getFeed({ author: userId, limit: 20, me: me.id }).then((r) => active && setPosts(r.posts)).catch(() => {});
    if (!isSelf) isFollowing(me.id, userId).then((f) => active && setFollowing(f)).catch(() => {});
    if (isSelf) {
      supabaseSaved(me.id).then((s) => active && setSaved(s)).catch(() => {});
    }
    return () => { active = false; };
  }, [userId, isSelf, me.id]);

  async function supabaseSaved(uid) {
    const { supabase } = await import('@/lib/supabase');
    const { data } = await supabase.from('saved_items').select('post_id').eq('user_id', uid);
    const ids = (data || []).map((d) => d.post_id);
    if (!ids.length) return [];
    const { data: pdata } = await supabase.from('posts')
      .select('*, profiles!posts_user_id_fkey(id,name,username,department,avatar_url,semester), comments(count), reactions(count), post_interests(count)')
      .in('id', ids);
    const { decoratePosts } = await import('@/lib/db');
    const { posts } = await decoratePosts(pdata || [], uid);
    return posts;
  }

  async function toggleFollow() {
    if (following) { await unfollow(me.id, userId); setFollowing(false); }
    else { await follow(me.id, userId); setFollowing(true); }
  }

  if (!profile) {
    return <>{[0, 1].map((i) => <SkPost key={i} />)}</>;
  }

  const dept = profile.department ? departments.find((d) => d.key === profile.department) : null;

  return (
    <div>
      <div className="card card-pad">
        <div className="row gap-4" style={{ alignItems: 'flex-start' }}>
          <Avatar src={profile.avatar_url} name={profile.name} size={72} ring={isSelf} />
          <div className="flex-1">
            <div className="row gap-2" style={{ alignItems: 'center' }}>
              <b className="h1">{profile.name}</b>
              {profile.role === 'admin' && <span className="pill pill-accent">Admin</span>}
            </div>
            <div className="meta">
              {dept ? `${dept.name} · ` : ''}{profile.semester ? `Semester ${profile.semester}` : 'Student'}
            </div>
            {profile.bio && <p className="ink-2 mt-2" style={{ fontSize: '0.94rem' }}>“{profile.bio}”</p>}
            {profile.looking_for && <div className="row gap-2 mt-2"><Sparkles size={15} style={{ color: 'var(--accent)' }} /><span className="cap">Looking for: {profile.looking_for}</span></div>}
          </div>
          {isSelf ? (
            <button className="btn btn-ghost btn-sm" onClick={() => setEditing(true)}><Pencil size={15} /> Edit</button>
          ) : (
            <button className={`btn btn-sm ${following ? 'btn-ghost' : 'btn-primary'}`} onClick={toggleFollow}>
              {following ? <><UserCheck size={15} /> Following</> : <><UserPlus size={15} /> Connect</>}
            </button>
          )}
        </div>

        <div className="row wrap gap-2 mt-3">
          {(profile.interests || []).map((i) => <span key={i} className="tag">💡 {i}</span>)}
        </div>
        <div className="row wrap gap-2 mt-2">
          {(profile.skills || []).map((s) => <span key={s} className="chip"><Wrench size={13} /> {s}</span>)}
        </div>
        {(profile.clubs || []).length > 0 && (
          <div className="row wrap gap-2 mt-2">
            {(profile.clubs || []).map((c) => <span key={c} className="chip"><BookOpen size={13} /> {c}</span>)}
          </div>
        )}
      </div>

      <div className="segmented" style={{ margin: '18px 0 14px' }}>
        <button className={tab === 'posts' ? 'on' : ''} onClick={() => setTab('posts')}>Posts</button>
        {isSelf && <button className={tab === 'saved' ? 'on' : ''} onClick={() => setTab('saved')}>Saved</button>}
      </div>

      {tab === 'posts' && (
        posts === null ? <SkPost /> :
        posts.length === 0 ? <EmptyState icon={UserPlus} title="No posts yet" text={isSelf ? 'Share something with campus.' : 'This student hasn’t posted yet.'} /> :
        posts.map((p) => <PostCard key={p.id} post={p} me={me} onOpen={onOpenPost} onOpenUser={onOpenUser} />)
      )}

      {tab === 'saved' && isSelf && (
        saved === null ? <SkPost /> :
        saved.length === 0 ? <EmptyState icon={BookOpen} title="Nothing saved" text="Save posts to find them later." /> :
        saved.map((p) => <PostCard key={p.id} post={p} me={me} onOpen={onOpenPost} onOpenUser={onOpenUser} />)
      )}

      {editing && <ProfileSetup me={profile} onDone={(p) => { setEditing(false); setProfile(p); onMe?.(p); }} />}
    </div>
  );
}
