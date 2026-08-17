'use client';
import { useState } from 'react';
import { Mail, Lock, User, AtSign, ArrowRight } from 'lucide-react';
import { auth } from '@/lib/db';
import { useToast } from './ui';

export default function Auth() {
  const toast = useToast();
  const [mode, setMode] = useState('signin');
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ name: '', username: '', email: '', password: '' });

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      if (mode === 'signup') {
        if (form.password.length < 6) throw new Error('Password must be at least 6 characters');
        const { data, error } = await auth.signUp({
          email: form.email.trim(),
          password: form.password,
          name: form.name.trim() || form.email.split('@')[0],
          username: form.username.trim(),
        });
        if (error) throw error;
        if (data?.session) {
          toast('Welcome to IUBAT Campus!', 'ok');
        } else {
          toast('Check your email to confirm your account, then sign in.', 'info');
        }
      } else {
        const { error } = await auth.signIn({ email: form.email.trim(), password: form.password });
        if (error) throw error;
        toast('Welcome back!', 'ok');
      }
    } catch (err) {
      toast(err.message || 'Something went wrong', 'err');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="app">
      <div style={{ maxWidth: 400, width: '100%', padding: 24, display: 'flex', flexDirection: 'column', justifyContent: 'center', minHeight: '100vh' }}>
        <div className="brand" style={{ justifyContent: 'center', padding: 0, marginBottom: 6 }}>
          <span className="dot">i</span> CAMPUS
        </div>
        <p className="meta center" style={{ marginTop: 0, marginBottom: 24, textAlign: 'center' }}>
          The living digital campus for IUBAT students.
        </p>

        <div className="card card-pad">
          <div className="segmented" style={{ width: '100%', marginBottom: 18 }}>
            <button className={mode === 'signin' ? 'on' : ''} style={{ flex: 1 }} onClick={() => setMode('signin')}>
              Sign in
            </button>
            <button className={mode === 'signup' ? 'on' : ''} style={{ flex: 1 }} onClick={() => setMode('signup')}>
              Create account
            </button>
          </div>

          <form onSubmit={submit}>
            {mode === 'signup' && (
              <>
                <div className="field">
                  <label>Full name</label>
                  <div className="search-box" style={{ borderRadius: 12, padding: '0 14px' }}>
                    <User size={16} />
                    <input
                      className="input"
                      style={{ border: 0, background: 'transparent', padding: '12px 0' }}
                      placeholder="e.g. Araf Hossain"
                      value={form.name}
                      onChange={(e) => set('name', e.target.value)}
                    />
                  </div>
                </div>
                <div className="field">
                  <label>Username (optional)</label>
                  <div className="search-box" style={{ borderRadius: 12, padding: '0 14px' }}>
                    <AtSign size={16} />
                    <input
                      className="input"
                      style={{ border: 0, background: 'transparent', padding: '12px 0' }}
                      placeholder="araf"
                      value={form.username}
                      onChange={(e) => set('username', e.target.value.replace(/\s/g, ''))}
                    />
                  </div>
                </div>
              </>
            )}
            <div className="field">
              <label>Email</label>
              <div className="search-box" style={{ borderRadius: 12, padding: '0 14px' }}>
                <Mail size={16} />
                <input
                  className="input"
                  style={{ border: 0, background: 'transparent', padding: '12px 0' }}
                  type="email"
                  placeholder="you@iubat.edu"
                  value={form.email}
                  onChange={(e) => set('email', e.target.value)}
                  required
                />
              </div>
            </div>
            <div className="field">
              <label>Password</label>
              <div className="search-box" style={{ borderRadius: 12, padding: '0 14px' }}>
                <Lock size={16} />
                <input
                  className="input"
                  style={{ border: 0, background: 'transparent', padding: '12px 0' }}
                  type="password"
                  placeholder="••••••••"
                  value={form.password}
                  onChange={(e) => set('password', e.target.value)}
                  required
                />
              </div>
            </div>
            <button className="btn btn-primary btn-block btn-lg" type="submit" disabled={busy}>
              {busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : 'Sign in'}
              {!busy && <ArrowRight size={16} />}
            </button>
          </form>
        </div>

        <p className="meta center" style={{ marginTop: 18, textAlign: 'center', fontSize: 12 }}>
          By continuing you agree to keep IUBAT Campus respectful.<br />
          This is an unofficial student platform.
        </p>
      </div>
    </div>
  );
}
