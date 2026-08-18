'use client';
import { useState, useEffect } from 'react';
import { Users, Plus } from 'lucide-react';
import { EmptyState, SkPost, useToast } from '@/components/ui';
import { supabase } from '@/lib/supabase';

export default function Clubs({ me, go }) {
  const toast = useToast();
  const [clubs, setClubs] = useState(null);

  useEffect(() => {
    let active = true;
    supabase.from('clubs').select('*').order('name').then(({ data, error }) => {
      if (active) setClubs(error ? [] : (data || []));
    });
    return () => { active = false; };
  }, []);

  return (
    <div>
      <p className="meta mb-3">
        Student clubs and societies at IUBAT. Listings are added only when verified — we don’t invent clubs or leaders.
      </p>
      {clubs === null ? (
        <SkPost />
      ) : clubs.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No clubs listed yet"
          text="When IUBAT clubs are verified, they’ll appear here with their focus areas and how to get involved."
        />
      ) : (
        <div className="list stagger">
          {clubs.map((c) => (
            <div key={c.id} className="card card-pad">
              <div className="row gap-3">
                <span className="ic" style={{ width: 46, height: 46, borderRadius: 14, background: 'var(--accent-soft)', color: 'var(--accent-strong)', display: 'grid', placeItems: 'center' }}>
                  <Users size={22} />
                </span>
                <div className="flex-1">
                  <b className="h2">{c.name}</b>
                  {c.description && <p className="ink-2 mt-2" style={{ fontSize: '0.92rem' }}>{c.description}</p>}
                  {typeof c.member_count === 'number' && (
                    <span className="meta mt-2" style={{ display: 'inline-block' }}>{c.member_count} member{c.member_count === 1 ? '' : 's'}</span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
