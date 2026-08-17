'use client';
import { useState, useEffect } from 'react';
import { Search, Users, GraduationCap, MessageSquare, X } from 'lucide-react';
import { Avatar, EmptyState, SkPost } from '@/components/ui';
import { searchAll } from '@/lib/db';

export default function SearchView({ me, go, onOpenPost, onOpenUser, openFaculty }) {
  const [q, setQ] = useState('');
  const [res, setRes] = useState(null);

  useEffect(() => {
    if (q.trim().length < 2) { setRes(null); return; }
    let active = true;
    const t = setTimeout(() => {
      searchAll(q, me).then((r) => active && setRes(r)).catch(() => active && setRes({ people: [], faculty: [], posts: [] }));
    }, 250);
    return () => { clearTimeout(t); active = false; };
  }, [q, me]);

  return (
    <div>
      <div className="search-box" style={{ marginBottom: 16 }}>
        <Search size={16} />
        <input autoFocus placeholder="Search people, faculty, posts…" value={q} onChange={(e) => setQ(e.target.value)} />
        {q && <button className="icon-btn" style={{ width: 28, height: 28 }} onClick={() => setQ('')}><X size={15} /></button>}
      </div>

      {!res && q.trim().length >= 2 && <SkPost />}
      {res && q.trim().length < 2 && <p className="meta">Type at least 2 characters to search across campus.</p>}

      {res && (
        <>
          {res.people.length === 0 && res.faculty.length === 0 && res.posts.length === 0 && (
            <EmptyState icon={Search} title="No results" text={`Nothing matches “${q}”.`} />
          )}

          {res.people.length > 0 && (
            <>
              <div className="section-title"><Users size={14} /> People</div>
              <div className="list">
                {res.people.map((p) => (
                  <button key={p.id} className="person" style={{ textAlign: 'left', cursor: 'pointer' }} onClick={() => onOpenUser(p.id)}>
                    <Avatar src={p.avatar_url} name={p.name} size={42} />
                    <div className="info">
                      <span className="nm" style={{ fontSize: '0.95rem' }}>{p.name}{p.department && <span className="tag tag-dept" style={{ marginLeft: 6 }}>{p.department}</span>}</span>
                      <div className="meta">{p.mutualCount > 0 ? `${p.mutualCount} shared interests` : (p.looking_for || 'IUBAT student')}</div>
                    </div>
                  </button>
                ))}
              </div>
            </>
          )}

          {res.faculty.length > 0 && (
            <>
              <div className="section-title"><GraduationCap size={14} /> Faculty</div>
              <div className="list">
                {res.faculty.map((f) => (
                  <button key={f.id} className="person" style={{ textAlign: 'left', cursor: 'pointer' }} onClick={() => openFaculty(f.id)}>
                    <span className="ic" style={{ width: 42, height: 42, borderRadius: '50%', background: 'var(--accent-soft)', color: 'var(--accent-strong)', display: 'grid', placeItems: 'center' }}><GraduationCap size={20} /></span>
                    <div className="info">
                      <span className="nm" style={{ fontSize: '0.95rem' }}>{f.name}</span>
                      <div className="meta">{f.title}{f.college ? ` · ${f.college}` : ''}</div>
                    </div>
                  </button>
                ))}
              </div>
            </>
          )}

          {res.posts.length > 0 && (
            <>
              <div className="section-title"><MessageSquare size={14} /> Posts</div>
              <div className="list">
                {res.posts.map((p) => (
                  <button key={p.id} className="person" style={{ textAlign: 'left', cursor: 'pointer' }} onClick={() => onOpenPost(p.id)}>
                    <span className={`post-type ${p.type}`} style={{ margin: 0 }}>{p.type}</span>
                    <div className="info">
                      <span className="nm" style={{ fontSize: '0.95rem' }}>{p.title}</span>
                      <div className="meta">{p.body ? p.body.slice(0, 80) + '…' : ''}</div>
                    </div>
                  </button>
                ))}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
