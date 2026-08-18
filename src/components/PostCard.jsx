'use client';
import { useState } from 'react';
import { Heart, MessageCircle, Bookmark, Users, Share2, MoreHorizontal, Trash2, Flag, MapPin, Calendar, Clock } from 'lucide-react';
import { Avatar, Verified, useToast, Sheet } from '@/components/ui';
import { timeAgo } from '@/lib/format';
import { departments } from '@/lib/iubatData';
import { toggleReaction, toggleSave, toggleInterest, deletePost, submitReport } from '@/lib/db';

function typeLabel(t) {
  return ({
    text: 'Post', question: 'Question', discussion: 'Discussion', event: 'Event',
    opportunity: 'Opportunity', project: 'Project', lostfound: 'Lost & Found',
    update: 'Campus Update', club: 'Club',
  }[t] || 'Post');
}

export default function PostCard({ post, me, onOpen, onOpenUser, onReport }) {
  const [liked, setLiked] = useState(post.likedByMe);
  const [likes, setLikes] = useState(post.reactionsCount);
  const [saved, setSaved] = useState(post.savedByMe);
  const [interested, setInterested] = useState(post.interestedByMe);
  const [intCount, setIntCount] = useState(post.interestedCount);
  const [pop, setPop] = useState(false);
  const [menu, setMenu] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Spam');
  const [reportBusy, setReportBusy] = useState(false);
  const toast = useToast();

  async function sendReport() {
    setReportBusy(true);
    try {
      await submitReport({ target_type: 'post', target_id: post.id, reason: reportReason });
      toast('Reported — thank you for keeping campus safe', 'ok');
      setReportOpen(false);
    } catch (e) { toast(e.message || 'Could not report', 'err'); }
    finally { setReportBusy(false); }
  }

  const author = post.author;
  const anon = post.is_anonymous;
  const showInterest = post.type === 'event' || post.type === 'opportunity';

  async function like() {
    const next = !liked;
    setLiked(next);
    setLikes((n) => n + (next ? 1 : -1));
    setPop(true);
    setTimeout(() => setPop(false), 350);
    try { await toggleReaction(post.id, me.id, 'like'); } catch { setLiked(!next); setLikes((n) => n + (next ? -1 : 1)); }
  }
  async function save() {
    const next = !saved; setSaved(next);
    try { await toggleSave(post.id, me.id); } catch { setSaved(!next); }
  }
  async function interest() {
    const next = !interested; setInterested(next);
    setIntCount((n) => n + (next ? 1 : -1));
    try { await toggleInterest(post.id, me.id); } catch { setInterested(!next); setIntCount((n) => n + (next ? -1 : 1)); }
  }

  return (
    <article className="post fade-in">
      <div className="post-head">
        <button onClick={() => !anon && author && onOpenUser?.(author.id)} style={{ border: 0, background: 'transparent', padding: 0, cursor: anon ? 'default' : 'pointer' }}>
          <Avatar src={anon ? null : author?.avatar_url} name={anon ? 'Anon' : author?.name || 'User'} size={42} />
        </button>
        <div className="meta-line flex-1">
          <span className="nm">
            {anon ? 'Anonymous' : author?.name || 'Student'}
            {!anon && author?.department && <span className="tag tag-dept">{(departments.find((d) => d.key === author.department) || {}).short || author.department}</span>}
          </span>
          <span className="meta">{timeAgo(post.created_at)}{post.location ? ` · ${post.location}` : ''}</span>
        </div>
        <span className={`post-type ${post.type}`}>{typeLabel(post.type)}</span>
        <div style={{ position: 'relative' }}>
          <button className="icon-btn" onClick={() => setMenu((m) => !m)} aria-label="More"><MoreHorizontal size={18} /></button>
          {menu && (
            <div style={{ position: 'absolute', right: 0, top: 40, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, boxShadow: 'var(--sh-md)', zIndex: 10, minWidth: 150 }}>
              {!anon && author?.id === me.id && (
                <button className="row gap-2" style={{ width: '100%', border: 0, background: 'transparent', padding: '10px 12px', color: 'var(--live)', fontSize: 14 }} onClick={() => { if (confirm('Delete this post?')) { deletePost(post.id).then(() => window.location.reload()).catch(() => {}); } setMenu(false); }}>
                  <Trash2 size={15} /> Delete
                </button>
              )}
              <button className="row gap-2" style={{ width: '100%', border: 0, background: 'transparent', padding: '10px 12px', color: 'var(--muted)', fontSize: 14 }} onClick={() => { setReportOpen(true); setMenu(false); }}>
                <Flag size={15} /> Report
              </button>
              </div>
            )}
          </div>
        </div>

      {post.title && <h3 className="post-title" style={{ cursor: 'pointer' }} onClick={() => onOpen?.(post)}>{post.title}</h3>}
      {post.body && <p className="post-body" onClick={() => onOpen?.(post)}>{post.body}</p>}

      {(post.event_date || post.location || post.deadline) && (
        <div className="row wrap gap-2" style={{ margin: '4px 0 8px' }}>
          {post.event_date && <span className="chip"><Calendar size={14} /> {post.event_date}{post.event_time ? ` · ${post.event_time}` : ''}</span>}
          {post.location && <span className="chip"><MapPin size={14} /> {post.location}</span>}
          {post.deadline && <span className="chip"><Clock size={14} /> Due {timeAgo(post.deadline)}</span>}
        </div>
      )}

      {post.tags?.length > 0 && (
        <div className="row wrap gap-2" style={{ marginBottom: 4 }}>
          {post.tags.map((t) => <span key={t} className="tag">#{t}</span>)}
        </div>
      )}

      <div className="post-foot">
        <button className={`react-btn ${liked ? 'liked' : ''} ${pop ? 'pop' : ''}`} onClick={like}>
          <Heart size={17} className="ico" fill={liked ? 'currentColor' : 'none'} /> {likes}
        </button>
        <button className="react-btn" onClick={() => onOpen?.(post)}>
          <MessageCircle size={17} /> {post.commentsCount}
        </button>
        {showInterest && (
          <button className={`react-btn ${interested ? 'interested' : ''}`} onClick={interest}>
            <Users size={17} /> {intCount}
          </button>
        )}
        <div style={{ flex: 1 }} />
        <button className={`react-btn ${saved ? 'saved' : ''}`} onClick={save} aria-label="Save">
          <Bookmark size={17} className="ico" fill={saved ? 'currentColor' : 'none'} />
        </button>
        <button className="react-btn" onClick={() => { navigator.clipboard?.writeText(`${location.origin}/?p=${post.id}`).catch(() => {}); }} aria-label="Share">
          <Share2 size={17} />
        </button>
      </div>

      {reportOpen && (
        <Sheet open onClose={() => setReportOpen(false)} title="Report post">
          <p className="meta mb-3">Help us keep IUBAT Campus respectful. Reports are reviewed by moderators.</p>
          <div className="field">
            <label>Reason</label>
            <select className="select" value={reportReason} onChange={(e) => setReportReason(e.target.value)}>
              {['Spam', 'Harassment', 'False information', 'Hate/abuse', 'Privacy violation', 'Other'].map((r) => <option key={r}>{r}</option>)}
            </select>
          </div>
          <button className="btn btn-danger btn-block btn-lg" onClick={sendReport} disabled={reportBusy}>
            <Flag size={16} /> {reportBusy ? 'Sending…' : 'Submit report'}
          </button>
        </Sheet>
      )}
    </article>
  );
}
