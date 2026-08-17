'use client';
import { useState, useEffect } from 'react';
import { GraduationCap, Star, Search } from 'lucide-react';
import { EmptyState, SkPost, Verified } from '@/components/ui';
import { listFaculty } from '@/lib/db';
import { departments } from '@/lib/iubatData';

export default function Faculty({ me, go, onOpen }) {
  const [q, setQ] = useState('');
  const [dept, setDept] = useState('');
  const [list, setList] = useState(null);

  useEffect(() => {
    let active = true;
    const t = setTimeout(() => {
      listFaculty({ q: q || null, department: dept || null, limit: 200 })
        .then((r) => active && setList(r.faculty)).catch(() => active && setList([]));
    }, 200);
    return () => { clearTimeout(t); active = false; };
  }, [q, dept]);

  return (
    <div>
      <p className="meta mb-3">Student experiences with IUBAT faculty. Based on real student reviews — not official claims.</p>
      <div className="search-box" style={{ marginBottom: 12 }}>
        <Search size={16} />
        <input placeholder="Search faculty or department…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <select className="select" style={{ marginBottom: 14 }} value={dept} onChange={(e) => setDept(e.target.value)}>
        <option value="">All departments</option>
        {departments.map((d) => <option key={d.key} value={d.key}>{d.name} ({d.short})</option>)}
      </select>

      {list === null ? <SkPost /> :
        list.length === 0 ? <EmptyState icon={GraduationCap} title="No faculty found" text="Try a different search." /> :
        <div className="list stagger">
          {list.map((f) => (
            <button key={f.id} className="person" style={{ textAlign: 'left', cursor: 'pointer' }} onClick={() => onOpen(f.id)}>
              <span className="ic" style={{ width: 44, height: 44, borderRadius: '50%', background: 'var(--accent-soft)', color: 'var(--accent-strong)', display: 'grid', placeItems: 'center' }}>
                <GraduationCap size={22} />
              </span>
              <div className="info">
                <span className="nm" style={{ fontSize: '0.98rem' }}>{f.name}</span>
                <div className="meta">{f.title}{f.college ? ` · ${f.college}` : ''}</div>
                <div className="row gap-2 mt-2">
                  {f.avg_overall ? (
                    <span className="row gap-2" style={{ color: 'var(--accent)', fontWeight: 700, fontSize: '0.85rem' }}>
                      <Star size={14} fill="currentColor" /> {f.avg_overall.toFixed(1)}
                      <span className="meta" style={{ color: 'var(--muted)', fontWeight: 500 }}>· {f.review_count} review{f.review_count === 1 ? '' : 's'}</span>
                    </span>
                  ) : <span className="meta">No reviews yet — be the first</span>}
                  <Verified status={f.verification_status} />
                </div>
              </div>
            </button>
          ))}
        </div>}
    </div>
  );
}
