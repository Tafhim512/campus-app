'use client';
import { useState, useEffect } from 'react';
import { Heart, MessageCircle, Bookmark, Send, Trash2 } from 'lucide-react';
import { Avatar, SkPost, useToast } from '@/components/ui';
import { getPost, getComments, addComment, deleteComment, toggleReaction, toggleSave } from '@/lib/db';
import { timeAgo } from '@/lib/format';

export default function PostDetail({ postId, me, go, onAuthor }) {
  const toast = useToast();
  const [post, setPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [text, setText] = useState('');
  const [liked, setLiked] = useState(false);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    getPost(postId, me.id).then((p) => { if (active) { setPost(p); setLiked(p.likedByMe); setSaved(p.savedByMe); } }).catch(() => active && setPost(null));
    getComments(postId).then((c) => active && setComments(c)).catch(() => {});
    return () => { active = false; };
  }, [postId, me.id]);

  if (post === null) return <SkPost />;
  const author = post.author;

  async function like() {
    const next = !liked; setLiked(next);
    setPost((p) => ({ ...p, reactionsCount: p.reactionsCount + (next ? 1 : -1) }));
    try { await toggleReaction(post.id, me.id); } catch { setLiked(!next); setPost((p) => ({ ...p, reactionsCount: p.reactionsCount + (next ? -1 : 1) })); }
  }
  async function save() {
    const next = !saved; setSaved(next);
    try { await toggleSave(post.id, me.id); } catch { setSaved(!next); }
  }
  async function send() {
    if (!text.trim()) return;
    setBusy(true);
    try {
      await addComment(post.id, text);
      setText('');
      const c = await getComments(post.id);
      setComments(c);
      setPost((p) => ({ ...p, commentsCount: p.commentsCount + 1 }));
    } catch (e) { toast(e.message || 'Could not comment', 'err'); }
    finally { setBusy(false); }
  }

  return (
    <div>
      <article className="post">
        <div className="post-head">
          <button onClick={() => !post.is_anonymous && author && onAuthor?.(author.id)} style={{ border: 0, background: 'transparent', padding: 0, cursor: post.is_anonymous ? 'default' : 'pointer' }}>
            <Avatar src={post.is_anonymous ? null : author?.avatar_url} name={post.is_anonymous ? 'Anon' : author?.name} size={42} />
          </button>
          <div className="meta-line flex-1">
            <span className="nm">{post.is_anonymous ? 'Anonymous' : author?.name}
              {!post.is_anonymous && author?.department && <span className="tag tag-dept">{author.department}</span>}
            </span>
            <span className="meta">{timeAgo(post.created_at)}</span>
          </div>
          <span className={`post-type ${post.type}`}>{post.type}</span>
        </div>
        {post.title && <h3 className="post-title">{post.title}</h3>}
        {post.body && <p className="post-body">{post.body}</p>}
        {post.tags?.length > 0 && <div className="row wrap gap-2" style={{ margin: '6px 0' }}>{post.tags.map((t) => <span key={t} className="tag">#{t}</span>)}</div>}

        <div className="post-foot">
          <button className={`react-btn ${liked ? 'liked' : ''}`} onClick={like}><Heart size={17} fill={liked ? 'currentColor' : 'none'} /> {post.reactionsCount}</button>
          <span className="react-btn"><MessageCircle size={17} /> {post.commentsCount}</span>
          <div style={{ flex: 1 }} />
          <button className={`react-btn ${saved ? 'saved' : ''}`} onClick={save}><Bookmark size={17} fill={saved ? 'currentColor' : 'none'} /></button>
        </div>
      </article>

      <div className="section-title">Comments</div>
      <div className="card card-pad mb-3">
        <div className="row gap-2">
          <Avatar src={me.avatar_url} name={me.name} size={36} />
          <input className="input flex-1" placeholder="Add a comment…" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} />
          <button className="btn btn-primary btn-sm" onClick={send} disabled={busy}><Send size={15} /></button>
        </div>
      </div>

      {comments.length === 0 ? (
        <p className="meta center" style={{ textAlign: 'center', padding: 16 }}>No comments yet. Start the conversation.</p>
      ) : (
        <div className="list">
          {comments.map((c) => (
            <div key={c.id} className="card card-pad">
              <div className="row gap-2" style={{ marginBottom: 6 }}>
                <Avatar src={c.is_anonymous ? null : c.author?.avatar_url} name={c.is_anonymous ? 'Anon' : c.author?.name} size={32} />
                <b style={{ fontSize: '0.9rem' }}>{c.is_anonymous ? 'Anonymous' : c.author?.name || 'Student'}</b>
                <span className="meta">· {timeAgo(c.created_at)}</span>
                {c.user_id === me.id && (
                  <button className="icon-btn" style={{ marginLeft: 'auto' }} onClick={async () => { await deleteComment(c.id); setComments((cs) => cs.filter((x) => x.id !== c.id)); }}><Trash2 size={15} /></button>
                )}
              </div>
              <p className="ink-2" style={{ fontSize: '0.92rem', whiteSpace: 'pre-wrap', margin: 0 }}>{c.body}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
