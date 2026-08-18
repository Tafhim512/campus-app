'use client';
import { useState, useEffect } from 'react';
import { GraduationCap, Star, PenLine, ShieldAlert } from 'lucide-react';
import { EmptyState, SkPost, Verified, RatingBars, useToast } from '@/components/ui';
import { getFaculty, facultyStats, getFacultyReviews, addFacultyReview } from '@/lib/db';
import { departments } from '@/lib/iubatData';
import { timeAgo } from '@/lib/format';

const DIMS = [
  { key: 'overall_experience', label: 'Overall experience' },
  { key: 'teaching_clarity', label: 'Teaching clarity' },
  { key: 'communication', label: 'Communication' },
  { key: 'workload', label: 'Workload (lower = lighter)' },
  { key: 'assessment', label: 'Assessment difficulty' },
];

export default function FacultyDetail({ facultyId, me, go }) {
  const toast = useToast();
  const [fac, setFac] = useState(null);
  const [stats, setStats] = useState(null);
  const [reviews, setReviews] = useState(null);
  const [writing, setWriting] = useState(false);

  useEffect(() => {
    let active = true;
    getFaculty(facultyId).then((f) => active && setFac(f)).catch(() => active && setFac(null));
    facultyStats(facultyId).then((s) => active && setStats(s)).catch(() => {});
    getFacultyReviews(facultyId).then((r) => active && setReviews(r)).catch(() => {});
    return () => { active = false; };
  }, [facultyId]);

  if (!fac || !stats) return <SkPost />;
  const dept = fac.department ? departments.find((d) => d.key === fac.department) : null;

  return (
    <div>
      <div className="card card-pad">
        <div className="row gap-4" style={{ alignItems: 'flex-start' }}>
          <span className="ic" style={{ width: 64, height: 64, borderRadius: '50%', background: 'var(--accent-soft)', color: 'var(--accent-strong)', display: 'grid', placeItems: 'center', fontSize: 26 }}>
            <GraduationCap size={30} />
          </span>
          <div className="flex-1">
            <div className="row gap-2" style={{ alignItems: 'center' }}>
              <b className="h1">{fac.name}</b>
              <Verified status={fac.verification_status} />
            </div>
            <div className="meta">{fac.title}{dept ? ` · ${dept.name}` : ''}{fac.college ? ` · ${fac.college}` : ''}</div>
            {fac.role && <div className="cap mt-2" style={{ color: 'var(--accent)' }}>{fac.role}</div>}
          </div>
        </div>
        {fac.bio && <p className="ink-2 mt-3" style={{ fontSize: '0.94rem' }}>{fac.bio}</p>}

        <div className="row gap-4" style={{ marginTop: 16, alignItems: 'center' }}>
          <div style={{ textAlign: 'center' }}>
            <div className="big-score" style={{ color: stats.count ? 'var(--accent)' : 'var(--faint)' }}>
              {stats.count ? stats.stats.overall_experience.toFixed(1) : '—'}
            </div>
            <div className="meta">based on {stats.count} student review{stats.count === 1 ? '' : 's'}</div>
          </div>
          <div className="flex-1">
            <RatingBars stats={stats.stats} dims={DIMS} />
          </div>
        </div>

        <button className="btn btn btn-primary btn-block btn-lg" style={{ marginTop: 16 }} onClick={() => setWriting(true)}>
          <PenLine size={16} /> Write a review
        </button>
        <p className="meta center" style={{ marginTop: 8, textAlign: 'center' }}>
          <ShieldAlert size={12} style={{ verticalAlign: -1 }} /> Reviews are student experiences, not verified fact. Be respectful.
        </p>
      </div>

      <div className="section-title">Student reviews</div>
      {reviews === null ? <SkPost /> :
        reviews.length === 0 ? <EmptyState icon={Star} title="No reviews yet" text="Share your experience to help other students." /> :
        <div className="list stagger">
          {reviews.map((r) => (
            <div key={r.id} className="card card-pad">
              <div className="row gap-2" style={{ marginBottom: 8 }}>
                <b style={{ fontSize: '0.92rem' }}>
                  {r.is_anonymous ? 'Anonymous student' : (r.author?.name || 'Student')}
                </b>
                <span className="meta">· {timeAgo(r.created_at)}</span>
              </div>
              <RatingBars
                stats={{
                  overall_experience: r.overall_experience || 0,
                  teaching_clarity: r.teaching_clarity || 0,
                  communication: r.communication || 0,
                  workload: r.workload || 0,
                  assessment: r.assessment || 0,
                }}
                dims={DIMS}
              />
              {r.comment && <p className="ink-2 mt-3" style={{ fontSize: '0.92rem', whiteSpace: 'pre-wrap' }}>{r.comment}</p>}
            </div>
          ))}
        </div>}

      {writing && <ReviewSheet facultyId={facultyId} onClose={() => setWriting(false)} onDone={() => { setWriting(false); getFacultyReviews(facultyId).then(setReviews); facultyStats(facultyId).then(setStats); }} toast={toast} />}
    </div>
  );
}

function ReviewSheet({ facultyId, onClose, onDone, toast }) {
  const [vals, setVals] = useState({ overall_experience: 0, teaching_clarity: 0, communication: 0, workload: 0, assessment: 0 });
  const [comment, setComment] = useState('');
  const [anon, setAnon] = useState(true);
  const [busy, setBusy] = useState(false);

  function Rate({ k, label }) {
    return (
      <div className="rating-row">
        <span className="lbl">{label}</span>
        <div className="row gap-2">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} onClick={() => setVals((v) => ({ ...v, [k]: n }))} style={{ border: 0, background: 'transparent', cursor: 'pointer', padding: 0 }} aria-label={`${n}`}>
              <Star size={22} fill={n <= vals[k] ? 'var(--accent)' : 'none'} color={n <= vals[k] ? 'var(--accent)' : 'var(--faint)'} />
            </button>
          ))}
        </div>
      </div>
    );
  }

  async function submit() {
    if (vals.overall_experience === 0) { toast('Please rate the overall experience', 'err'); return; }
    setBusy(true);
    try {
      // The database requires every dimension to be between 1 and 5. If the
      // student only set the overall score, default the rest to it so the
      // review always saves instead of failing the column checks.
      const base = vals.overall_experience;
      const payload = {
        overall_experience: base,
        teaching_clarity: vals.teaching_clarity || base,
        communication: vals.communication || base,
        workload: vals.workload || base,
        assessment: vals.assessment || base,
        comment: comment.trim() || null,
        is_anonymous: anon,
      };
      await addFacultyReview(facultyId, payload);
      toast('Review posted — thank you', 'ok');
      onDone();
    } catch (e) { toast(e.message || 'Could not post review', 'err'); }
    finally { setBusy(false); }
  }

  return (
    <div className="overlay" onMouseDown={onClose}>
      <div className="sheet" onMouseDown={(e) => e.stopPropagation()}>
        <div className="sheet-head"><b className="h2">Your review</b></div>
        <div className="sheet-body">
          <Rate k="overall_experience" label="Overall experience" />
          <Rate k="teaching_clarity" label="Teaching clarity" />
          <Rate k="communication" label="Communication" />
          <Rate k="workload" label="Workload" />
          <Rate k="assessment" label="Assessment difficulty" />
          <div className="field mt-3">
            <label>Comment (optional)</label>
            <textarea className="textarea" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Share specifics that would help other students…" />
          </div>
          <label className="row gap-2" style={{ cursor: 'pointer', marginBottom: 14 }}>
            <input type="checkbox" checked={anon} onChange={(e) => setAnon(e.target.checked)} />
            <span className="cap">Post anonymously</span>
          </label>
          <button className="btn btn-primary btn-block btn-lg" onClick={submit} disabled={busy}>
            {busy ? 'Posting…' : 'Post review'}
          </button>
        </div>
      </div>
    </div>
  );
}
