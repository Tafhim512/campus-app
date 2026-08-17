'use client';
import { useState, useEffect } from 'react';
import { Bell, Heart, MessageCircle, Users, Megaphone } from 'lucide-react';
import { EmptyState, SkPost } from '@/components/ui';
import { listNotifications, markNotificationsRead } from '@/lib/db';
import { timeAgo } from '@/lib/format';

const ICON = { like: Heart, comment: MessageCircle, follow: Users, post: Megaphone, system: Bell };

export default function Notifications({ me, go }) {
  const [list, setList] = useState(null);

  useEffect(() => {
    let active = true;
    listNotifications(me.id).then((l) => { if (active) { setList(l); markNotificationsRead(me.id).catch(() => {}); } }).catch(() => active && setList([]));
    return () => { active = false; };
  }, [me.id]);

  function open(n) {
    if (n.link?.startsWith('post:')) go('post', { postId: n.link.slice(5) });
    else if (n.link?.startsWith('user:')) go('user', { userId: n.link.slice(5) });
    else if (n.link?.startsWith('faculty:')) go('faculty-detail', { facultyId: n.link.slice(8) });
  }

  if (list === null) return <SkPost />;
  if (list.length === 0) return <EmptyState icon={Bell} title="You’re all caught up" text="When someone replies, follows you, or an event is near, you’ll see it here." />;

  return (
    <div className="list stagger">
      {list.map((n) => {
        const I = ICON[n.type] || Bell;
        return (
          <button key={n.id} className="person" style={{ textAlign: 'left', cursor: 'pointer' }} onClick={() => open(n)}>
            <span className="ic" style={{ width: 42, height: 42, borderRadius: '50%', background: 'var(--accent-soft)', color: 'var(--accent-strong)', display: 'grid', placeItems: 'center' }}><I size={18} /></span>
            <div className="info">
              <b style={{ fontSize: '0.92rem' }}>{n.title}</b>
              {n.body && <div className="meta">{n.body}</div>}
              <div className="meta">{timeAgo(n.created_at)}</div>
            </div>
            {!n.read && <span className="bnav-dot" style={{ position: 'static' }} />}
          </button>
        );
      })}
    </div>
  );
}
