'use client';
import { useState, useEffect } from 'react';
import { Compass, UserPlus, UserCheck, Sparkles } from 'lucide-react';
import { Avatar, EmptyState, SkPost } from '@/components/ui';
import { listPeople, isFollowing, follow, unfollow } from '@/lib/db';
import { departments } from '@/lib/iubatData';

const INTERESTS = ['AI & Machine Learning', 'Startups', 'Gaming', 'Music', 'Robotics', 'Photography', 'Fitness', 'Debate', 'Film', 'Open Source', 'Entrepreneurship', 'Competitive Programming', 'Cyber Security', 'Design Thinking', 'Social Impact', 'Creative Writing'];
const SKILLS = ['Python', 'JavaScript', 'React', 'Next.js', 'Figma', 'UI/UX Design', 'Marketing', 'Public Speaking', 'AWS', 'C++', 'Java', 'Machine Learning', 'Data Science', 'Photography', 'Video Editing', 'Graphic Design', 'Flutter', 'Excel', 'Content Writing', 'SEO'];

export default function Discover({ me, go, onOpenUser }) {
  const [filters, setFilters] = useState({ department: '', interest: '', skill: '' });
  const [people, setPeople] = useState(null);
  const [following, setFollowing] = useState({});

  async function load() {
    setPeople(null);
    const list = await listPeople({
      department: filters.department || null,
      interest: filters.interest || null,
      skill: filters.skill || null,
      me,
    });
    setPeople(list);
    const states = {};
    await Promise.all(list.map(async (p) => { states[p.id] = await isFollowing(me.id, p.id); }));
    setFollowing(states);
  }
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [filters.department, filters.interest, filters.skill]);

  async function toggle(p) {
    if (following[p.id]) { await unfollow(me.id, p.id); setFollowing((s) => ({ ...s, [p.id]: false })); }
    else { await follow(me.id, p.id); setFollowing((s) => ({ ...s, [p.id]: true })); }
  }

  return (
    <div>
      <p className="meta mb-3">Meet students from every department. We surface the ones you’re most likely to click with.</p>

      <div className="row wrap gap-2 mb-3">
        <select className="select" style={{ flex: 1, minWidth: 140 }} value={filters.department} onChange={(e) => setFilters((f) => ({ ...f, department: e.target.value }))}>
          <option value="">All departments</option>
          {departments.map((d) => <option key={d.key} value={d.key}>{d.name} ({d.short})</option>)}
        </select>
        <select className="select" style={{ flex: 1, minWidth: 140 }} value={filters.interest} onChange={(e) => setFilters((f) => ({ ...f, interest: e.target.value }))}>
          <option value="">Any interest</option>
          {INTERESTS.map((i) => <option key={i} value={i}>{i}</option>)}
        </select>
        <select className="select" style={{ flex: 1, minWidth: 140 }} value={filters.skill} onChange={(e) => setFilters((f) => ({ ...f, skill: e.target.value }))}>
          <option value="">Any skill</option>
          {SKILLS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {people === null ? (
        <>{[0, 1, 2, 3].map((i) => <SkPost key={i} />)}</>
      ) : people.length === 0 ? (
        <EmptyState icon={Compass} title="No one matches yet" text="Try widening your filters to discover more of campus." />
      ) : (
        <div className="list stagger">
          {people.map((p) => (
            <div key={p.id} className="person">
              <button onClick={() => onOpenUser(p.id)} style={{ border: 0, background: 'transparent', padding: 0, cursor: 'pointer' }}>
                <Avatar src={p.avatar_url} name={p.name} size={48} />
              </button>
              <div className="info">
                <button className="nm" style={{ border: 0, background: 'transparent', padding: 0, cursor: 'pointer', fontSize: '0.98rem' }} onClick={() => onOpenUser(p.id)}>
                  {p.name}
                   {p.department && <span className="tag tag-dept" style={{ marginLeft: 6 }}>{(departments.find((d) => d.key === p.department) || {}).short || p.department}</span>}
                  {p.mutualCount > 0 && <span className="mutual" style={{ marginLeft: 6 }}>{p.mutualCount} shared</span>}
                </button>
                <div className="meta">{p.semester ? `Semester ${p.semester}` : ''} {p.looking_for ? `· ${p.looking_for}` : ''}</div>
                {p.mutualCount > 0 && (
                  <div className="row wrap gap-2 mt-2">
                    {p.sharedInterests.slice(0, 3).map((i) => <span key={i} className="tag">💡 {i}</span>)}
                    {p.sharedSkills.slice(0, 2).map((s) => <span key={s} className="tag">🛠 {s}</span>)}
                  </div>
                )}
              </div>
              {p.id !== me.id && (
                <button className={`btn btn-sm ${following[p.id] ? 'btn-ghost' : 'btn-primary'}`} onClick={() => toggle(p)}>
                  {following[p.id] ? <><UserCheck size={15} /> Following</> : <><UserPlus size={15} /> Connect</>}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
