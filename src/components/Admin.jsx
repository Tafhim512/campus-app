'use client';
import { useState, useEffect } from 'react';
import { ShieldAlert, X, Trash2, BadgeCheck } from 'lucide-react';
import { EmptyState, SkPost, useToast } from '@/components/ui';
import { listReports, resolveReport, deletePostAsAdmin, verifyFaculty } from '@/lib/db';

export default function Admin({ me, go, toast }) {
  const [reports, setReports] = useState(null);
  const [busy, setBusy] = useState(null);

  async function load() {
    setReports(null);
    try { const r = await listReports(); setReports(r); } catch { setReports([]); }
  }
  useEffect(() => { load(); /* eslint-disable-next-line */ }, []);

  async function act(id, action) {
    setBusy(id + action);
    try {
      await resolveReport(id, action);
      toast('Report ' + action + 'd', 'ok');
      load();
    } catch (e) { toast(e.message || 'Failed', 'err'); }
    finally { setBusy(null); }
  }
  async function delPost(id, reportId) {
    setBusy('del' + id);
    try { await deletePostAsAdmin(id); await resolveReport(reportId, 'resolved'); toast('Post removed', 'ok'); load(); }
    catch (e) { toast(e.message || 'Failed', 'err'); }
    finally { setBusy(null); }
  }
  async function verify(facId, reportId) {
    setBusy('v' + facId);
    try { await verifyFaculty(facId); await resolveReport(reportId, 'resolved'); toast('Faculty verified', 'ok'); load(); }
    catch (e) { toast(e.message || 'Failed', 'err'); }
    finally { setBusy(null); }
  }

  if (reports === null) return <SkPost />;
  if (reports.length === 0) return <EmptyState icon={ShieldAlert} title="Nothing to review" text="Reports and verification requests will appear here." />;

  return (
    <div>
      <p className="meta mb-3">Moderation queue — keep campus safe and data accurate.</p>
      <div className="list stagger">
        {reports.map((r) => (
          <div key={r.id} className="card card-pad">
            <div className="row between mb-2">
              <b style={{ fontSize: '0.95rem' }}>{r.target_type}</b>
              <span className="pill pill-muted">{r.reason}</span>
            </div>
            <div className="meta mb-2">Target: <code>{r.target_id}</code></div>
            {r.description && <p className="ink-2" style={{ fontSize: '0.9rem' }}>{r.description}</p>}
            <div className="row gap-2 wrap mt-3">
              {r.target_type === 'post' && <button className="btn btn-danger btn-sm" disabled={busy} onClick={() => delPost(r.target_id, r.id)}><Trash2 size={14} /> Remove post</button>}
              {r.target_type === 'faculty' && <button className="btn btn-success btn-sm" disabled={busy} onClick={() => verify(r.target_id, r.id)}><BadgeCheck size={14} /> Verify</button>}
              <button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => act(r.id, 'dismiss')}><X size={14} /> Dismiss</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
