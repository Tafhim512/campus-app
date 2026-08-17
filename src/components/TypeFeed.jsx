'use client';
import { useState, useEffect } from 'react';
import { Calendar, Briefcase, Package, Plus } from 'lucide-react';
import PostCard from '@/components/PostCard';
import { SkPost, EmptyState } from '@/components/ui';
import { getFeed } from '@/lib/db';
import Create from '@/components/Create';

const META = {
  event: { icon: Calendar, title: 'Events', empty: 'No events yet', text: 'Know something happening on campus? Create it.', cta: 'Create event' },
  opportunity: { icon: Briefcase, title: 'Opportunities', empty: 'No opportunities yet', text: 'Internships, competitions, scholarships, jobs.', cta: 'Share opportunity' },
  lostfound: { icon: Package, title: 'Lost & Found', empty: 'Nothing listed', text: 'Lost or found something on campus? Post it.', cta: 'Post item' },
};

export default function TypeFeed({ type, me, go, onOpenPost, onOpenUser }) {
  const [posts, setPosts] = useState(null);
  const [creating, setCreating] = useState(false);
  const meta = META[type];

  useEffect(() => {
    let active = true;
    setPosts(null);
    getFeed({ type, limit: 30, me: me.id })
      .then((r) => active && setPosts(r.posts))
      .catch(() => active && setPosts([]));
    return () => { active = false; };
  }, [type, me.id]);

  const sorted = (posts || []).slice().sort((a, b) => {
    const da = a.event_date || a.deadline || '';
    const db = b.event_date || b.deadline || '';
    return da.localeCompare(db);
  });

  return (
    <div>
      <div className="row between mb-3">
        <p className="meta" style={{ margin: 0 }}>{meta.text}</p>
        <button className="btn btn-primary btn-sm" onClick={() => setCreating(true)}><Plus size={15} /> {meta.cta}</button>
      </div>

      {posts === null ? <>{[0, 1].map((i) => <SkPost key={i} />)}</> :
        sorted.length === 0 ? <EmptyState icon={meta.icon} title={meta.empty} text={meta.text} /> :
        <div className="stagger">
          {sorted.map((p) => <PostCard key={p.id} post={p} me={me} onOpen={onOpenPost} onOpenUser={onOpenUser} />)}
        </div>}

      {creating && <Create me={me} onClose={() => setCreating(false)} onCreated={(id) => { setCreating(false); onOpenPost(id); }} />}
    </div>
  );
}
