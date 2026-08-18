'use client';
import { useState, useEffect, useCallback, useRef } from 'react';
import {
  Home, Compass, MapPin, Plus, User as UserIcon, Search, Bell, Settings, Flame, Users,
  GraduationCap, Calendar, Briefcase, Package, ShieldAlert, Moon, Sun, X, Menu,
} from 'lucide-react';
import { auth, ensureProfile } from '@/lib/db';
import { isConfigured, supabase } from '@/lib/supabase';
import { ToastProvider, useToast, Sheet } from '@/components/ui';
import Auth from '@/components/Auth';
import ProfileSetup from '@/components/ProfileSetup';
import HomeView from '@/components/Home';
import Discover from '@/components/Discover';
import Campus from '@/components/Campus';
import Profile from '@/components/Profile';
import Faculty from '@/components/Faculty';
import FacultyDetail from '@/components/FacultyDetail';
import PostDetail from '@/components/PostDetail';
import SearchView from '@/components/Search';
import Notifications from '@/components/Notifications';
import TypeFeed from '@/components/TypeFeed';
import Create from '@/components/Create';
import Admin from '@/components/Admin';
import Clubs from '@/components/Clubs';
import { Avatar } from '@/components/ui';

function Root() {
  const [session, setSession] = useState(undefined);
  const [me, setMe] = useState(null);
  const [status, setStatus] = useState('checking'); // checking | auth | loading | ready | error
  const [fatal, setFatal] = useState(null);
  const statusRef = useRef(status);
  useEffect(() => { statusRef.current = status; }, [status]);

  useEffect(() => {
    const sub = auth.onAuth((s) => setSession(s));
    auth.session().then(({ data }) => setSession(data.session)).catch(() => setSession(null));
    // Safety net: if the session call hangs (bad/missing env, network), never
    // spin forever on the loading screen — surface a real, actionable error.
    const bootTimeout = setTimeout(() => {
      setSession((s) => (s === undefined ? null : s));
      if (statusRef.current === 'checking') {
        setFatal('We couldn’t reach the app service. Check your internet connection, or the app may be misconfigured.');
      }
    }, 10000);
    return () => { sub.unsubscribe(); clearTimeout(bootTimeout); };
  }, []);

  useEffect(() => {
    let active = true;
    if (!session?.user) {
      setMe(null);
      setStatus('auth');
      return;
    }
    setStatus('loading');
    const timeout = setTimeout(() => {
      if (active && status === 'loading') setFatal('Your profile is taking too long to load. Check your connection and retry.');
    }, 12000);
    (async () => {
      try {
        const meta = session.user.user_metadata || {};
        const p = await ensureProfile(session.user.id, {
          name: meta.name || session.user.email?.split('@')[0],
          username: meta.username,
        });
        if (active) {
          setMe(p);
          setStatus('ready');
        }
      } catch (e) {
        if (active) setFatal(e?.message || 'We couldn’t load your profile. Please retry.');
      }
    })();
    return () => { active = false; clearTimeout(timeout); };
  }, [session]);

  const retry = () => {
    setFatal(null);
    setStatus('checking');
    setSession(undefined);
    auth.session().then(({ data }) => setSession(data.session)).catch(() => setSession(null));
  };

  if (fatal) {
    return (
      <div className="app center" style={{ minHeight: '100vh', flexDirection: 'column', gap: 14, padding: 24, textAlign: 'center' }}>
        <div className="brand"><span className="dot">i</span> CAMPUS</div>
        <b style={{ fontSize: '1.05rem' }}>Something went wrong</b>
        <span className="meta" style={{ maxWidth: 320 }}>{fatal}</span>
        <button className="btn btn-primary" onClick={retry}>Retry</button>
      </div>
    );
  }
  if (status === 'checking' || status === 'loading') {
    return (
      <div className="app center" style={{ minHeight: '100vh' }}>
        <span className="spin" style={{ width: 28, height: 28, border: '3px solid var(--border-strong)', borderTopColor: 'var(--accent)', borderRadius: '50%', display: 'inline-block' }} />
      </div>
    );
  }
  if (status === 'auth') return <Auth />;
  if (!me) return <Auth />;
  if (!me.department || !me.name) {
    return <ProfileSetup me={me} onDone={(p) => setMe(p)} />;
  }
  return <App me={me} onMe={setMe} onSignOut={() => { setSession(null); setMe(null); setStatus('auth'); }} />;
}

function App({ me, onMe, onSignOut }) {
  const toast = useToast();
  const [view, setView] = useState('home');
  const [data, setData] = useState(null);
  const [navKey, setNavKey] = useState('home');
  const [creating, setCreating] = useState(false);
  const [unread, setUnread] = useState(0);
  const [rail, setRail] = useState({ trending: [], faculty: [] });
  const [theme, setTheme] = useState('light');
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => {
    const t = document.documentElement.getAttribute('data-theme') || 'light';
    setTheme(t);
  }, []);

  useEffect(() => {
    if (!me) return;
    supabase
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', me.id)
      .eq('read', false)
      .then(({ count }) => setUnread(count || 0))
      .catch(() => {});
    Promise.all([
      supabase.from('posts').select('id,title,type').eq('status', 'active').in('type', ['question', 'discussion']).order('created_at', { ascending: false }).limit(5),
      supabase.from('faculty').select('id,name').not('verification_status', 'eq', 'needs-verification').limit(4),
    ]).then(([p, f]) => {
      setRail({ trending: p.data || [], faculty: f.data || [] });
    }).catch(() => {});
  }, [me, view]);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('iubat-theme', next);
    setTheme(next);
  };

  const navigate = useCallback((v, d = null) => {
    setData(d);
    setView(v);
    if (['home', 'discover', 'campus', 'profile'].includes(v)) setNavKey(v);
    window.scrollTo(0, 0);
  }, []);

  const openPost = (post) => navigate('post', { postId: post?.id || post });
  const openUser = (id) => navigate('user', { userId: id });
  const openFaculty = (id) => navigate('faculty-detail', { facultyId: id });

  const greet = (() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  })();

  const tabs = [
    { key: 'home', icon: Home, label: 'Home' },
    { key: 'discover', icon: Compass, label: 'Discover' },
    { key: 'campus', icon: MapPin, label: 'Campus' },
    { key: 'profile', icon: UserIcon, label: 'Profile' },
  ];

  return (
    <div className="app">
      <div className="shell">
        {/* Sidebar (desktop) */}
        <aside className="sidebar">
          <div className="brand"><span className="dot">i</span> CAMPUS</div>
          {tabs.map((t) => (
            <button key={t.key} className={`nav-item ${navKey === t.key ? 'active' : ''}`} onClick={() => navigate(t.key)}>
              <t.icon size={20} /> {t.label}
            </button>
          ))}
          <button className={`nav-item ${navKey === 'faculty' ? 'active' : ''}`} onClick={() => navigate('faculty')}>
            <GraduationCap size={20} /> Faculty
          </button>
          <button className={`nav-item ${navKey === 'events' ? 'active' : ''}`} onClick={() => navigate('events')}>
            <Calendar size={20} /> Events
          </button>
          <button className={`nav-item ${navKey === 'opportunities' ? 'active' : ''}`} onClick={() => navigate('opportunities')}>
            <Briefcase size={20} /> Opportunities
          </button>
          <button className={`nav-item ${navKey === 'lostfound' ? 'active' : ''}`} onClick={() => navigate('lostfound')}>
            <Package size={20} /> Lost &amp; Found
          </button>
          <button className={`nav-item ${navKey === 'clubs' ? 'active' : ''}`} onClick={() => navigate('clubs')}>
            <Users size={20} /> Clubs
          </button>

          <div className="sidebar-foot">
            {me.role === 'admin' && (
              <button className={`nav-item ${navKey === 'admin' ? 'active' : ''}`} onClick={() => navigate('admin')}>
                <ShieldAlert size={20} /> Admin
              </button>
            )}
            <button className="nav-item" onClick={toggleTheme}>
              {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />} {theme === 'dark' ? 'Light' : 'Dark'}
            </button>
            <button className="nav-item" onClick={() => { auth.signOut(); onSignOut(); }}>
              <Settings size={20} /> Sign out
            </button>
            <button className="nav-item" onClick={() => navigate('profile', { userId: me.id })} style={{ marginTop: 6 }}>
              <Avatar src={me.avatar_url} name={me.name} size={28} /> <span style={{ fontWeight: 700 }}>{me.name.split(' ')[0]}</span>
            </button>
          </div>
        </aside>

        {/* Main */}
        <main className="main">
          <header className="topbar">
            {view !== 'home' && (
              <button className="icon-btn" onClick={() => navigate('home')} aria-label="Back">
                <X size={18} style={{ transform: 'rotate(45deg)' }} />
              </button>
            )}
            <div className="greet">
              <b>{view === 'home' ? `${greet} 👋` : viewTitle(view)}</b>
              <span>{view === 'home' ? 'IUBAT · Campus' : ''}</span>
            </div>
            <div className="spacer" />
            <button className="icon-btn" onClick={() => navigate('search')} aria-label="Search">
              <Search size={20} />
            </button>
            <button className="icon-btn" onClick={() => navigate('notifications')} aria-label="Notifications" style={{ position: 'relative' }}>
              <Bell size={20} />
              {unread > 0 && <span className="bnav-dot" style={{ position: 'static', marginLeft: -6 }}>{unread > 9 ? '9+' : unread}</span>}
            </button>
          </header>

          <div className="content">
            {!isConfigured && (
              <div className="config-banner">
                Supabase is not configured. Set <b>NEXT_PUBLIC_SUPABASE_URL</b> and{' '}
                <b>NEXT_PUBLIC_SUPABASE_ANON_KEY</b> in <b>.env.local</b>, then run the SQL in{' '}
                <b>supabase/schema.sql</b> and <b>supabase/seed.sql</b>.
              </div>
            )}
            {view === 'home' && <HomeView me={me} go={navigate} onOpenPost={openPost} onOpenUser={openUser} openFaculty={openFaculty} rail={rail} />}
            {view === 'discover' && <Discover me={me} go={navigate} onOpenUser={openUser} />}
            {view === 'campus' && <Campus me={me} go={navigate} onOpenUser={openUser} />}
            {view === 'faculty' && <Faculty me={me} go={navigate} onOpen={openFaculty} />}
            {view === 'faculty-detail' && <FacultyDetail facultyId={data.facultyId} me={me} go={navigate} />}
            {view === 'profile' && <Profile me={me} userId={data?.userId || me.id} go={navigate} onOpenPost={openPost} onOpenUser={openUser} onMe={onMe} />}
            {view === 'user' && <Profile me={me} userId={data.userId} go={navigate} onOpenPost={openPost} onOpenUser={openUser} />}
            {view === 'post' && <PostDetail postId={data.postId} me={me} go={navigate} onAuthor={openUser} />}
            {view === 'search' && <SearchView me={me} go={navigate} onOpenPost={openPost} onOpenUser={openUser} openFaculty={openFaculty} />}
            {view === 'notifications' && <Notifications me={me} go={(v, d) => { setUnread(0); navigate(v, d); }} />}
            {view === 'events' && <TypeFeed type="event" me={me} go={navigate} onOpenPost={openPost} onOpenUser={openUser} />}
            {view === 'opportunities' && <TypeFeed type="opportunity" me={me} go={navigate} onOpenPost={openPost} onOpenUser={openUser} />}
            {view === 'lostfound' && <TypeFeed type="lostfound" me={me} go={navigate} onOpenPost={openPost} onOpenUser={openUser} />}
            {view === 'clubs' && <Clubs me={me} go={navigate} />}
            {view === 'admin' && me.role === 'admin' && <Admin me={me} go={navigate} toast={toast} />}
          </div>
        </main>

        {/* Right rail (desktop) */}
        <aside className="rail">
          <div className="card card-pad">
            <div className="section-title" style={{ margin: '0 0 10px' }}>Trending discussions</div>
            <div className="list" style={{ gap: 8 }}>
              {rail.trending.length === 0 && <span className="meta">No discussions yet — start one!</span>}
              {rail.trending.map((t, i) => (
                <button key={t.id} className="row gap-2" style={{ background: 'transparent', border: 0, textAlign: 'left', cursor: 'pointer', color: 'var(--ink-2)', fontSize: '0.9rem' }} onClick={() => openPost(t.id)}>
                  <span style={{ color: 'var(--accent)', fontWeight: 800 }}>#{i + 1}</span> {t.title}
                </button>
              ))}
            </div>
          </div>
          {rail.faculty.length > 0 && (
            <div className="card card-pad">
              <div className="section-title" style={{ margin: '0 0 10px' }}>Top-rated faculty</div>
              <div className="list" style={{ gap: 10 }}>
                {rail.faculty.map((f) => (
                  <button key={f.id} onClick={() => openFaculty(f.id)} style={{ background: 'transparent', border: 0, textAlign: 'left', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                    <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{f.name}</span>
                    <span style={{ fontWeight: 800, color: 'var(--accent)' }}>★</span>
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="card card-pad" style={{ background: 'var(--accent-soft)', borderColor: 'transparent' }}>
            <div className="row gap-2" style={{ alignItems: 'center' }}>
              <span style={{ fontSize: 22 }}>👋</span>
              <div>
                <b style={{ fontSize: '0.92rem' }}>Why IUBAT Campus?</b>
                <div className="meta">Discover what's happening, who's around, and what students think — all in one place.</div>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Bottom nav (mobile) */}
      <nav className="bottomnav">
        {tabs.slice(0, 2).map((t) => (
          <button key={t.key} className={`bnav-btn ${navKey === t.key ? 'active' : ''}`} onClick={() => navigate(t.key)}>
            <t.icon size={20} />
            {t.label}
          </button>
        ))}
        <button className="bnav-fab" onClick={() => setCreating(true)} aria-label="Create">
          <Plus size={22} />
        </button>
        {tabs.slice(2).map((t) => (
          <button key={t.key} className={`bnav-btn ${navKey === t.key ? 'active' : ''}`} onClick={() => navigate(t.key)}>
            <t.icon size={20} />
            {t.label}
          </button>
        ))}
        <button className={`bnav-btn ${moreOpen ? 'active' : ''}`} onClick={() => setMoreOpen(true)} aria-label="More">
          <Menu size={20} />
          More
        </button>
      </nav>

      {/* More menu (mobile) — everything that lives in the desktop sidebar */}
      {moreOpen && (
        <Sheet open={moreOpen} onClose={() => setMoreOpen(false)} title="Menu">
          <div className="list gap-2">
            <button className="more-item" onClick={() => { setMoreOpen(false); navigate('faculty'); }}>
              <GraduationCap size={18} /> Faculty &amp; Reviews
            </button>
            <button className="more-item" onClick={() => { setMoreOpen(false); navigate('events'); }}>
              <Calendar size={18} /> Events
            </button>
            <button className="more-item" onClick={() => { setMoreOpen(false); navigate('opportunities'); }}>
              <Briefcase size={18} /> Opportunities
            </button>
            <button className="more-item" onClick={() => { setMoreOpen(false); navigate('lostfound'); }}>
              <Package size={18} /> Lost &amp; Found
            </button>
            <button className="more-item" onClick={() => { setMoreOpen(false); navigate('clubs'); }}>
              <Users size={18} /> Clubs
            </button>
            <button className="more-item" onClick={() => { setMoreOpen(false); navigate('profile', { userId: me.id }); }}>
              <UserIcon size={18} /> My profile
            </button>
            <button className="more-item" onClick={() => { setMoreOpen(false); toggleTheme(); }}>
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />} {theme === 'dark' ? 'Light mode' : 'Dark mode'}
            </button>
            <button className="more-item danger" onClick={() => { setMoreOpen(false); auth.signOut(); onSignOut(); }}>
              <Settings size={18} /> Sign out
            </button>
          </div>
        </Sheet>
      )}

      {creating && (
        <Create
          me={me}
          onClose={() => setCreating(false)}
          onCreated={(id) => { setCreating(false); openPost(id); }}
        />
      )}
    </div>
  );
}

function viewTitle(v) {
  const map = {
    discover: 'Discover IUBAT', campus: 'Campus', faculty: 'Faculty', 'faculty-detail': 'Faculty',
    profile: 'Profile', user: 'Profile', post: 'Post', search: 'Search', notifications: 'Notifications',
    events: 'Events', opportunities: 'Opportunities', lostfound: 'Lost & Found', clubs: 'Clubs', admin: 'Admin',
  };
  return map[v] || 'CAMPUS';
}

export default function Page() {
  return (
    <ToastProvider>
      <Root />
    </ToastProvider>
  );
}
