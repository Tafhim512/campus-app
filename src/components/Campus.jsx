'use client';
import { useState, useEffect } from 'react';
import { Eye, EyeOff, Radio, Users } from 'lucide-react';
import { Avatar, EmptyState, useToast } from '@/components/ui';
import { getPresence, upsertPresence, setPresenceVisible } from '@/lib/db';
import { supabase } from '@/lib/supabase';

const CAMPUS = { lat: 23.8883, lng: 90.3909 };

// Deterministic spread for an illustrative (approximate) campus map.
function posFor(id) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  const x = 18 + (h % 64);
  const y = 20 + ((h >> 6) % 60);
  return { x, y };
}

export default function Campus({ me, go, onOpenUser }) {
  const toast = useToast();
  const [presence, setPresence] = useState(null);
  const [self, setSelf] = useState(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    const [p, s] = await Promise.all([
      getPresence(),
      supabase.from('student_presence').select('*').eq('user_id', me.id).maybeSingle(),
    ]);
    setPresence(p);
    setSelf(s.data);
  }
  useEffect(() => { load(); /* eslint-disable-next-line */ }, []);

  async function enable() {
    setBusy(true);
    try {
      const jitter = () => (Math.random() - 0.5) * 0.0008;
      await upsertPresence({ lat: CAMPUS.lat + jitter(), lng: CAMPUS.lng + jitter(), accuracy: 50, visible: true });
      toast('You’re now visible on campus', 'ok');
      load();
    } catch (e) { toast(e.message || 'Could not enable', 'err'); }
    finally { setBusy(false); }
  }
  async function disable() {
    setBusy(true);
    try {
      await setPresenceVisible(false);
      toast('You’re hidden now', 'ok');
      load();
    } catch (e) { toast(e.message || 'Could not update', 'err'); }
    finally { setBusy(false); }
  }

  const visible = presence || [];
  const others = visible.filter((p) => p.user_id !== me.id);

  return (
    <div>
      <p className="meta mb-3">
        Optional, opt-in only, and automatically expires after 30 minutes. We never store movement history.
      </p>

      <div className={`vis-opt ${self?.is_visible ? 'on' : ''}`} onClick={self?.is_visible ? disable : enable} style={{ cursor: 'pointer', marginBottom: 14 }}>
        <span className="vis-ic">{self?.is_visible ? <Eye size={18} /> : <EyeOff size={18} />}</span>
        <div className="flex-1">
          <b>{self?.is_visible ? 'You’re visible on campus' : 'Show me on campus'}</b>
          <div className="meta">{self?.is_visible ? 'Tap to hide yourself' : 'Let nearby students discover you'}</div>
        </div>
        {busy && <span className="spin" style={{ width: 18, height: 18, border: '2px solid var(--border-strong)', borderTopColor: 'var(--accent)', borderRadius: '50%' }} />}
      </div>

      <div className="card card-pad mb-3">
        <div className="row between" style={{ marginBottom: 10 }}>
          <b className="h2">Around campus</b>
          <span className="pill pill-live"><Radio size={12} /> {visible.length} nearby</span>
        </div>

        <div className="map-wrap">
          <div className="map-grid" />
          {others.map((p) => {
            const pos = posFor(p.user_id);
            return (
              <button key={p.user_id} className="map-marker" style={{ left: `${pos.x}%`, top: `${pos.y}%` }} onClick={() => onOpenUser(p.user_id)}>
                <span className="dot" />
                <span className="map-label">{p.profile?.name?.split(' ')[0] || 'Student'}</span>
              </button>
            );
          })}
          {self?.is_visible && (
            <div className="map-marker me" style={{ left: '50%', top: '50%' }}>
              <span className="map-pulse" />
              <span className="dot" />
              <span className="map-label">You</span>
            </div>
          )}
          <div className="map-schematic-label">
            Approximate IUBAT campus · {CAMPUS.lat.toFixed(4)}, {CAMPUS.lng.toFixed(4)} · locations are illustrative
          </div>
        </div>

        {visible.length === 0 && (
          <p className="meta center" style={{ marginTop: 14, textAlign: 'center' }}>
            Campus is quiet right now. Enable visibility to let others find you.
          </p>
        )}
      </div>

      {others.length > 0 && (
        <>
          <div className="section-title">Students nearby</div>
          <div className="list stagger">
            {others.map((p) => (
              <button key={p.user_id} className="person" style={{ textAlign: 'left', cursor: 'pointer' }} onClick={() => onOpenUser(p.user_id)}>
                <Avatar src={p.profile?.avatar_url} name={p.profile?.name} size={44} />
                <div className="info">
                  <span className="nm" style={{ fontSize: '0.95rem' }}>{p.profile?.name || 'Student'}</span>
                  <div className="meta">{p.profile?.department ? `${p.profile.department}` : 'IUBAT'}{p.profile?.interests?.[0] ? ` · 💡 ${p.profile.interests[0]}` : ''}</div>
                </div>
                <Users size={16} style={{ color: 'var(--accent)' }} />
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
