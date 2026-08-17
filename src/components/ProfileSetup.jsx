'use client';
import { useState } from 'react';
import { Check } from 'lucide-react';
import { useToast } from '@/components/ui';
import { saveProfile } from '@/lib/db';
import { departments } from '@/lib/iubatData';

export default function ProfileSetup({ me, onDone }) {
  const toast = useToast();
  const [form, setForm] = useState({
    name: me.name || '',
    department: me.department || '',
    semester: me.semester || '',
    batch: me.batch || '',
    bio: me.bio || '',
    interests: (me.interests || []).join(', '),
    skills: (me.skills || []).join(', '),
    clubs: (me.clubs || []).join(', '),
    looking_for: me.looking_for || '',
    avatar_url: me.avatar_url || '',
  });
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const split = (s) => s.split(',').map((x) => x.trim()).filter(Boolean).slice(0, 12);

  async function save() {
    if (!form.name.trim()) { toast('Please add your name', 'err'); return; }
    if (!form.department) { toast('Please pick your department', 'err'); return; }
    setBusy(true);
    try {
      const updated = await saveProfile(me.id, {
        name: form.name.trim(),
        department: form.department,
        semester: form.semester ? Number(form.semester) : null,
        batch: form.batch.trim() || null,
        bio: form.bio.trim() || null,
        interests: split(form.interests),
        skills: split(form.skills),
        clubs: split(form.clubs),
        looking_for: form.looking_for.trim() || null,
        avatar_url: form.avatar_url.trim() || null,
      });
      toast('Profile saved', 'ok');
      onDone(updated);
    } catch (e) {
      toast(e.message || 'Could not save', 'err');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="app">
      <div style={{ maxWidth: 520, width: '100%', padding: 20, display: 'flex', flexDirection: 'column', justifyContent: 'center', minHeight: '100vh' }}>
        <div className="brand" style={{ justifyContent: 'center', padding: 0, marginBottom: 4 }}>
          <span className="dot">i</span> CAMPUS
        </div>
        <h1 className="h1" style={{ textAlign: 'center', marginBottom: 4 }}>Set up your profile</h1>
        <p className="meta center" style={{ marginTop: 0, marginBottom: 18, textAlign: 'center' }}>
          This is how other IUBAT students will discover you. Only share what you’re comfortable with.
        </p>

        <div className="card card-pad">
          <div className="field">
            <label>Full name</label>
            <input className="input" value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Araf Hossain" />
          </div>
          <div className="row gap-2 wrap">
            <div className="field flex-1" style={{ minWidth: 200 }}>
              <label>Department</label>
              <select className="select" value={form.department} onChange={(e) => set('department', e.target.value)}>
                <option value="">Select…</option>
                {departments.map((d) => <option key={d.key} value={d.key}>{d.name} ({d.short})</option>)}
              </select>
            </div>
            <div className="field" style={{ width: 120 }}>
              <label>Semester</label>
              <input className="input" type="number" min="1" max="16" value={form.semester} onChange={(e) => set('semester', e.target.value)} />
            </div>
          </div>
          <div className="field">
            <label>Batch (optional)</label>
            <input className="input" value={form.batch} onChange={(e) => set('batch', e.target.value)} placeholder="e.g. 51" />
          </div>
          <div className="field">
            <label>Bio (optional)</label>
            <textarea className="textarea" value={form.bio} onChange={(e) => set('bio', e.target.value)} placeholder="Building things and surviving university." style={{ minHeight: 70 }} />
          </div>
          <div className="field">
            <label>Interests (comma separated)</label>
            <input className="input" value={form.interests} onChange={(e) => set('interests', e.target.value)} placeholder="AI, Football, Photography" />
          </div>
          <div className="field">
            <label>Skills (comma separated)</label>
            <input className="input" value={form.skills} onChange={(e) => set('skills', e.target.value)} placeholder="Python, Figma, Public Speaking" />
          </div>
          <div className="field">
            <label>Clubs (comma separated)</label>
            <input className="input" value={form.clubs} onChange={(e) => set('clubs', e.target.value)} placeholder="Robotics Club" />
          </div>
          <div className="field">
            <label>Looking for (optional)</label>
            <input className="input" value={form.looking_for} onChange={(e) => set('looking_for', e.target.value)} placeholder="project teammates, study group" />
          </div>
          <button className="btn btn-primary btn-block btn-lg" onClick={save} disabled={busy}>
            {busy ? 'Saving…' : <><Check size={16} /> Save profile</>}
          </button>
        </div>
      </div>
    </div>
  );
}
