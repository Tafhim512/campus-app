'use client';
import { useState } from 'react';
import { Megaphone, HelpCircle, MessageSquare, Calendar, Briefcase, Users, Search, Sparkles, Send } from 'lucide-react';
import { Sheet, useToast } from '@/components/ui';
import { createPost } from '@/lib/db';

const TYPES = [
  { key: 'text', label: 'Post', icon: Megaphone },
  { key: 'question', label: 'Question', icon: HelpCircle },
  { key: 'discussion', label: 'Discussion', icon: MessageSquare },
  { key: 'event', label: 'Event', icon: Calendar },
  { key: 'opportunity', label: 'Opportunity', icon: Briefcase },
  { key: 'project', label: 'Project', icon: Users },
  { key: 'lostfound', label: 'Lost & Found', icon: Search },
  { key: 'update', label: 'Campus Update', icon: Sparkles },
];

export default function Create({ me, onClose, onCreated }) {
  const toast = useToast();
  const [type, setType] = useState('text');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [tags, setTags] = useState('');
  const [anon, setAnon] = useState(false);
  const [event_date, setEventDate] = useState('');
  const [event_time, setEventTime] = useState('');
  const [location, setLocation] = useState('');
  const [deadline, setDeadline] = useState('');
  const [busy, setBusy] = useState(false);

  const placeholder = {
    text: "What's on your mind?",
    question: 'Ask the campus a question…',
    discussion: 'Start a discussion…',
    event: 'What’s happening? Add a title.',
    opportunity: 'Share an opportunity (internship, competition, scholarship)…',
    project: 'Looking for teammates? Describe your project…',
    lostfound: 'Describe the item and where you lost/found it…',
    update: 'Share a campus update…',
  }[type];

  async function submit() {
    if (!title.trim() && !body.trim()) { toast('Add a title or some text', 'err'); return; }
    setBusy(true);
    const extra = {};
    if (type === 'event') { if (event_date) extra.event_date = event_date; if (event_time) extra.event_time = event_time; }
    if (location) extra.location = location;
    if ((type === 'opportunity' || type === 'project') && deadline) extra.deadline = new Date(deadline).toISOString();
    try {
      const post = await createPost({
        type,
        title: title.trim() || (type === 'lostfound' ? 'Lost & Found' : 'Post'),
        body,
        tags: tags.split(',').map((t) => t.trim().replace(/^#/, '')).filter(Boolean).slice(0, 6),
        is_anonymous: anon,
        extra,
      });
      toast('Posted to campus 🎉', 'ok');
      onCreated(post.id);
    } catch (e) {
      toast(e.message || 'Could not post', 'err');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet open onClose={onClose} title="Create">
      <div className="segmented" style={{ width: '100%', marginBottom: 16, overflowX: 'auto' }}>
        {TYPES.map((t) => (
          <button key={t.key} className={type === t.key ? 'on' : ''} onClick={() => setType(t.key)}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><t.icon size={14} /> {t.label}</span>
          </button>
        ))}
      </div>

      <div className="field">
        <input className="input" placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={140} />
      </div>
      <div className="field">
        <textarea className="textarea" placeholder={placeholder} value={body} onChange={(e) => setBody(e.target.value)} style={{ minHeight: 110 }} />
      </div>

      {type === 'event' && (
        <div className="row gap-2 wrap">
          <input className="input" type="date" value={event_date} onChange={(e) => setEventDate(e.target.value)} style={{ flex: 1, minWidth: 130 }} />
          <input className="input" type="time" value={event_time} onChange={(e) => setEventTime(e.target.value)} style={{ flex: 1, minWidth: 110 }} />
        </div>
      )}
      {(type === 'event' || type === 'opportunity' || type === 'project' || type === 'lostfound') && (
        <div className="field">
          <input className="input" placeholder="Location (e.g. Cafeteria, Library)" value={location} onChange={(e) => setLocation(e.target.value)} />
        </div>
      )}
      {(type === 'opportunity' || type === 'project') && (
        <div className="field">
          <label>Apply by / deadline</label>
          <input className="input" type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
        </div>
      )}

      <div className="field">
        <input className="input" placeholder="Tags (comma separated, e.g. python, hackathon)" value={tags} onChange={(e) => setTags(e.target.value)} />
      </div>

      <label className="row gap-2" style={{ cursor: 'pointer', marginBottom: 16 }}>
        <input type="checkbox" checked={anon} onChange={(e) => setAnon(e.target.checked)} />
        <span className="cap">Post anonymously</span>
      </label>

      <button className="btn btn-primary btn-block btn-lg" onClick={submit} disabled={busy}>
        <Send size={16} /> {busy ? 'Posting…' : 'Post'}
      </button>
    </Sheet>
  );
}
