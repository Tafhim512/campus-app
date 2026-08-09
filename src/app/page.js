'use client';
import { useState, useEffect, useCallback, useRef, createContext, useContext } from 'react';
import {
  Home, Users, Zap, Compass, User, Search, Plus, X, Bell, Moon, Sun,
  MessageCircle, ArrowLeft, Heart, Send, ChevronRight, BookOpen, GraduationCap,
  Calendar, Flag, Shield, Star, Trophy, Sparkles, RefreshCw, ExternalLink,
  ThumbsUp, MessageSquare, Settings, LogOut, Menu, Lightbulb, HelpCircle,
  Award, Clock, MapPin, Hash, BarChart3, Eye, Share2, AlertTriangle, Check,
  Rocket, Code, Palette, Briefcase, Music, Dumbbell, Globe, BookMarked,
  ChevronDown, Filter, TrendingUp, Coffee, Flame, Layers, HandHelping,
  UserPlus, BrainCircuit, Wrench, PartyPopper
} from 'lucide-react';

// ============ CONTEXT ============
const AppContext = createContext();
function useApp() { return useContext(AppContext); }

// ============ API HELPERS ============
async function api(endpoint, options = {}) {
  const res = await fetch(endpoint, { ...options, headers: { 'Content-Type': 'application/json', ...options.headers } });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'API Error');
  return data;
}

// ============ MAIN APP ============
export default function CampusApp() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [theme, setTheme] = useState('dark');
  const [page, setPage] = useState('home');
  const [pageData, setPageData] = useState(null);
  const [toast, setToast] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const showToast = useCallback((msg, type = 'info') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  }, []);

  const navigate = useCallback((pg, data = null) => {
    setPage(pg);
    setPageData(data);
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    api('/api/data?action=me').then(d => {
      setUser(d.user);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!user) return;
    const fetchNotifs = () => {
      api('/api/data?action=notifications').then(d => {
        setNotifications(d.notifications || []);
        setUnreadCount(d.unread || 0);
      }).catch(() => {});
    };
    fetchNotifs();
    const interval = setInterval(fetchNotifs, 30000);
    return () => clearInterval(interval);
  }, [user]);

  const handleLogin = async (email, password) => {
    const data = await api('/api/auth', { method: 'POST', body: JSON.stringify({ action: 'login', email, password }) });
    setUser(data.user);
    showToast('Welcome back! 🎉', 'success');
  };

  const handleRegister = async (formData) => {
    const data = await api('/api/auth', { method: 'POST', body: JSON.stringify({ action: 'register', ...formData }) });
    setUser(data.user);
    showToast('You\'re in! Set up your profile to get found. 🚀', 'success');
  };

  const handleLogout = async () => {
    await api('/api/auth', { method: 'POST', body: JSON.stringify({ action: 'logout' }) });
    setUser(null);
    setPage('home');
    showToast('Logged out');
  };

  const refreshUser = async () => {
    const d = await api('/api/data?action=me');
    setUser(d.user);
  };

  if (loading) return <SplashScreen />;

  return (
    <AppContext.Provider value={{ user, setUser, theme, setTheme, page, navigate, pageData, toast, showToast, handleLogout, notifications, unreadCount, refreshUser }}>
      <div className="page-layout">
        {!user ? (
          <AuthPage onLogin={handleLogin} onRegister={handleRegister} />
        ) : (
          <>
            <DesktopSidebar />
            <div className="page-content">
              {page === 'home' && <HomePage />}
              {page === 'people' && <PeoplePage />}
              {page === 'do' && <IntentPage />}
              {page === 'discover' && <DiscoverPage />}
              {page === 'profile' && <ProfilePage />}
              {page === 'search' && <SearchPage />}
              {page === 'create' && <CreatePage />}
              {page === 'post' && <PostDetailPage />}
              {page === 'user' && <UserProfilePage />}
              {page === 'university' && <UniversityPage />}
              {page === 'community' && <CommunityPage />}
              {page === 'notifications' && <NotificationsPage />}
              {page === 'messages' && <MessagesPage />}
              {page === 'settings' && <SettingsPage />}
            </div>
            <MobileBottomNav />
          </>
        )}
        {toast && (
          <div className="toast-container">
            <div className="toast">
              {toast.type === 'success' ? '✅' : toast.type === 'error' ? '❌' : 'ℹ️'}
              {toast.msg}
            </div>
          </div>
        )}
      </div>
    </AppContext.Provider>
  );
}

// ============ SPLASH ============
function SplashScreen() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100dvh', background: 'var(--bg-base)' }}>
      <div style={{ textAlign: 'center', animation: 'pulse 1.5s infinite' }}>
        <div style={{ fontSize: '2.75rem', fontWeight: 900, background: 'var(--accent-gradient)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', letterSpacing: '-0.03em' }}>CAMPUS</div>
        <div style={{ color: 'var(--text-tertiary)', fontSize: '0.875rem', marginTop: 8 }}>Loading your university...</div>
      </div>
    </div>
  );
}

// ============ AUTH ============
function AuthPage({ onLogin, onRegister }) {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [departments, setDepartments] = useState([]);
  const [deptId, setDeptId] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api('/api/data?action=departments').then(d => setDepartments(d.departments || [])).catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') await onLogin(email, password);
      else await onRegister({ email, password, name, department_id: deptId });
    } catch (err) { setError(err.message); }
    setLoading(false);
  };

  return (
    <div className="auth-wrap">
      <div className="auth-card card">
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <div style={{ fontSize: '2.25rem', fontWeight: 900, background: 'var(--accent-gradient)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', letterSpacing: '-0.03em' }}>CAMPUS</div>
          <div style={{ color: 'var(--text-tertiary)', fontSize: '0.8125rem', letterSpacing: '0.08em', textTransform: 'uppercase', marginTop: 4 }}>IUBAT</div>
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', marginTop: 14 }}>Find people. Swap skills. Build things together.</div>
        </div>
        <form onSubmit={handleSubmit}>
          {mode === 'register' && (
            <>
              <div className="form-group">
                <label>Your name</label>
                <input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Tasnim Rahman" required />
              </div>
              <div className="form-group">
                <label>Department</label>
                <select value={deptId} onChange={e => setDeptId(e.target.value)}>
                  <option value="">Select department</option>
                  {departments.map(d => <option key={d.id} value={d.id}>{d.short_name} — {d.name}</option>)}
                </select>
              </div>
            </>
          )}
          <div className="form-group">
            <label>IUBAT email</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@iubat.edu" required />
          </div>
          <div className="form-group">
            <label>Password</label>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 6 characters" required minLength={6} />
          </div>
          {error && <div className="form-error">{error}</div>}
          <button className="btn btn-primary btn-full btn-lg" type="submit" disabled={loading}>
            {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>
        <div style={{ textAlign: 'center', marginTop: 18 }}>
          <button className="btn btn-ghost" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>
            {mode === 'login' ? "New here? Create an account" : 'Already have an account? Sign in'}
          </button>
        </div>
        <div className="auth-hint">Demo: arif@iubat.edu / demo123 &nbsp;·&nbsp; admin@iubat.edu / admin123</div>
      </div>
    </div>
  );
}

// ============ DESKTOP SIDEBAR ============
function DesktopSidebar() {
  const { page, navigate, theme, setTheme, user, handleLogout, unreadCount } = useApp();
  const navItems = [
    { id: 'home', label: 'Home', icon: Home, hint: 'Your start' },
    { id: 'people', label: 'Find People', icon: Users, hint: 'Students & partners' },
    { id: 'do', label: 'Get Help', icon: HandHelping, hint: 'Ask or offer' },
    { id: 'discover', label: 'Discover', icon: Compass, hint: 'What\'s happening' },
    { id: 'university', label: 'IUBAT Info', icon: GraduationCap, hint: 'Courses & faculty' },
  ];
  return (
    <aside className="desktop-sidebar">
      <div className="sidebar-logo" onClick={() => navigate('home')}>
        <span className="text-gradient" style={{ fontSize: '1.25rem', fontWeight: 900, letterSpacing: '-0.03em', cursor: 'pointer' }}>CAMPUS</span>
        <span style={{ fontSize: '0.625rem', color: 'var(--text-tertiary)', letterSpacing: '0.08em', marginTop: 2 }}>IUBAT</span>
      </div>
      <nav className="sidebar-nav">
        {navItems.map(item => (
          <button key={item.id} className={`sidebar-item ${page === item.id ? 'active' : ''}`} onClick={() => navigate(item.id)}>
            <item.icon size={20} />
            <span>{item.label}</span>
          </button>
        ))}
      </nav>
      <div className="sidebar-divider" />
      <button className="sidebar-item" onClick={() => navigate('search')}><Search size={20} /><span>Search</span></button>
      <button className="sidebar-item create-btn" onClick={() => navigate('do')}><Plus size={20} /><span>New Post</span></button>
      <div style={{ flex: 1 }} />
      <button className="sidebar-item" onClick={() => navigate('notifications')} style={{ position: 'relative' }}>
        <Bell size={20} /><span>Notifications</span>
        {unreadCount > 0 && <span className="badge" style={{ position: 'absolute', top: 6, left: 28 }}>{unreadCount}</span>}
      </button>
      <button className="sidebar-item" onClick={() => navigate('messages')}><MessageCircle size={20} /><span>Messages</span></button>
      <div className="sidebar-divider" />
      <button className="sidebar-item" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
        {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}<span>{theme === 'dark' ? 'Light' : 'Dark'} Mode</span>
      </button>
      <button className="sidebar-item" onClick={() => navigate('profile')}>
        <div className="avatar avatar-sm">{user?.name?.[0]}</div>
        <span>{user?.name?.split(' ')[0]}</span>
      </button>

      <style jsx>{`
        .desktop-sidebar {
          position: fixed; top: 0; left: 0; width: var(--sidebar-width); height: 100dvh;
          background: var(--bg-secondary); border-right: 1px solid var(--border-primary);
          display: none; flex-direction: column; padding: 20px 12px; z-index: 100; overflow-y: auto;
        }
        @media (min-width: 769px) { .desktop-sidebar { display: flex; } }
        .sidebar-logo { display: flex; flex-direction: column; padding: 0 12px 18px; }
        .sidebar-nav { display: flex; flex-direction: column; gap: 2px; }
        .sidebar-item {
          display: flex; align-items: center; gap: 12px; padding: 11px 12px; border-radius: var(--radius-md);
          color: var(--text-secondary); font-size: 0.9rem; font-weight: 500; transition: all var(--transition-fast);
          cursor: pointer; width: 100%; text-align: left; border: none; background: none; position: relative;
        }
        .sidebar-item:hover { background: var(--accent-primary-light); color: var(--text-primary); }
        .sidebar-item.active { background: var(--accent-primary-light); color: var(--accent-primary); font-weight: 600; }
        .sidebar-divider { height: 1px; background: var(--border-primary); margin: 8px 12px; }
        .create-btn { background: var(--accent-gradient); color: white; font-weight: 600; }
        .create-btn:hover { opacity: 0.92; color: white; }
      `}</style>
    </aside>
  );
}

// ============ MOBILE BOTTOM NAV ============
function MobileBottomNav() {
  const { page, navigate, user } = useApp();
  const items = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'people', label: 'People', icon: Users },
    { id: 'do', label: 'Post', icon: Plus, primary: true },
    { id: 'discover', label: 'Discover', icon: Compass },
    { id: 'profile', label: 'Profile', icon: User },
  ];
  return (
    <nav className="mobile-nav">
      {items.map(item => (
        <button key={item.id} className={`mobile-nav-item ${page === item.id ? 'active' : ''} ${item.primary ? 'is-primary' : ''}`} onClick={() => navigate(item.id)}>
          {item.primary
            ? <span className="mobile-fab"><item.icon size={22} /></span>
            : <><item.icon size={22} /><span>{item.label}</span></>}
        </button>
      ))}
      <style jsx>{`
        .mobile-nav {
          position: fixed; bottom: 0; left: 0; right: 0; height: var(--bottom-nav-height);
          background: var(--bg-glass); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px);
          border-top: 1px solid var(--border-primary); display: flex; align-items: center; justify-content: space-around;
          z-index: 100; padding-bottom: env(safe-area-inset-bottom, 0);
        }
        @media (min-width: 769px) { .mobile-nav { display: none; } }
        .mobile-nav-item {
          display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 6px 12px;
          border-radius: var(--radius-md); color: var(--text-tertiary); font-size: 0.625rem; font-weight: 600;
          letter-spacing: 0.03em; transition: all var(--transition-fast); border: none; background: none; cursor: pointer;
        }
        .mobile-nav-item:hover, .mobile-nav-item.active { color: var(--accent-primary); }
        .mobile-fab {
          display: flex; align-items: center; justify-content: center; width: 48px; height: 48px; margin-top: -22px;
          border-radius: 16px; background: var(--accent-gradient); color: white; box-shadow: var(--shadow-glow);
        }
      `}</style>
    </nav>
  );
}

// ============ REUSABLE COMPONENTS ============
function Avatar({ name, size = 40, url }) {
  const s = { width: size, height: size, minWidth: size, borderRadius: '50%', background: 'var(--accent-gradient)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 700, fontSize: size * 0.35, overflow: 'hidden' };
  if (url) return <div style={s}><img src={url} alt={name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /></div>;
  return <div style={s}>{name?.[0]?.toUpperCase() || '?'}</div>;
}

function PostTypeIcon({ type }) {
  const icons = { project: '🚀', need_help: '🆘', offer_help: '💚', skill_swap: '🔄', event: '📅', discussion: '💬', poll: '📊', idea: '💡', opportunity: '🎯' };
  return <span>{icons[type] || '📝'}</span>;
}

function PostTypeLabel({ type }) {
  const labels = { project: 'Project', need_help: 'Need Help', offer_help: 'Offering Help', skill_swap: 'Skill Swap', event: 'Event', discussion: 'Discussion', poll: 'Poll', idea: 'Idea', opportunity: 'Opportunity' };
  return <span className="tag" style={{ fontSize: '0.6875rem' }}>{labels[type] || type}</span>;
}

function TimeAgo({ date }) {
  const d = new Date(date);
  const now = new Date();
  const diff = Math.floor((now - d) / 1000);
  if (diff < 60) return <span>{diff}s ago</span>;
  if (diff < 3600) return <span>{Math.floor(diff / 60)}m ago</span>;
  if (diff < 86400) return <span>{Math.floor(diff / 3600)}h ago</span>;
  return <span>{Math.floor(diff / 86400)}d ago</span>;
}

function PageHeader({ title, subtitle, back, actions }) {
  const { navigate } = useApp();
  return (
    <div className="page-header">
      <div className="flex items-center gap-md" style={{ marginBottom: subtitle ? 4 : 0 }}>
        {back && <button className="btn btn-ghost btn-icon" onClick={() => navigate(back)}><ArrowLeft size={20} /></button>}
        <h1 className="heading-lg" style={{ flex: 1 }}>{title}</h1>
        {actions}
      </div>
      {subtitle && <p style={{ color: 'var(--text-secondary)', fontSize: '0.9375rem', marginTop: 4, marginLeft: back ? 44 : 0 }}>{subtitle}</p>}
    </div>
  );
}

function MobileTopBar({ title, actions }) {
  const { navigate, unreadCount } = useApp();
  return (
    <div className="flex items-center gap-md" style={{ padding: '12px 16px', position: 'sticky', top: 0, background: 'var(--bg-glass)', backdropFilter: 'blur(20px)', zIndex: 50, borderBottom: '1px solid var(--border-secondary)' }}>
      {title ? <h1 className="heading-md" style={{ flex: 1 }}>{title}</h1>
        : <span className="text-gradient" style={{ fontSize: '1.125rem', fontWeight: 900, letterSpacing: '-0.03em', flex: 1, cursor: 'pointer' }} onClick={() => navigate('home')}>CAMPUS</span>}
      {actions}
      <button className="btn btn-ghost btn-icon" onClick={() => navigate('search')}><Search size={20} /></button>
      <button className="btn btn-ghost btn-icon" onClick={() => navigate('do')}><Plus size={20} /></button>
      <button className="btn btn-ghost btn-icon" onClick={() => navigate('notifications')} style={{ position: 'relative' }}>
        <Bell size={20} />
        {unreadCount > 0 && <span className="badge" style={{ position: 'absolute', top: 2, right: 2 }}>{unreadCount}</span>}
      </button>
    </div>
  );
}

function PostCard({ post, compact = false }) {
  const { navigate } = useApp();
  return (
    <div className="card card-interactive animate-in" onClick={() => navigate('post', { id: post.id })} style={{ cursor: 'pointer' }}>
      <div className="flex items-center gap-md" style={{ marginBottom: 12 }}>
        <PostTypeIcon type={post.type} />
        <div style={{ flex: 1 }}>
          <div className="flex items-center gap-sm">
            <span className="text-sm" style={{ fontWeight: 600 }}>{post.author_name}</span>
            {post.author_dept && <span className="text-xs text-tertiary">{post.author_dept}</span>}
          </div>
        </div>
        <PostTypeLabel type={post.type} />
      </div>
      <h3 className="heading-sm" style={{ marginBottom: 8 }}>{post.title}</h3>
      {!compact && post.description && <p className="text-sm text-secondary line-clamp-2" style={{ marginBottom: 12 }}>{post.description}</p>}
      {post.skill_teach && post.skill_learn && (
        <div className="flex items-center gap-sm" style={{ marginBottom: 12, padding: '8px 12px', background: 'var(--accent-primary-light)', borderRadius: 'var(--radius-md)' }}>
          <span className="tag tag-success" style={{ fontSize: '0.6875rem' }}>{post.skill_teach}</span>
          <RefreshCw size={14} style={{ color: 'var(--accent-primary)' }} />
          <span className="tag" style={{ fontSize: '0.6875rem' }}>{post.skill_learn}</span>
        </div>
      )}
      {post.event_date && (
        <div className="flex items-center gap-sm text-sm text-secondary" style={{ marginBottom: 8 }}>
          <Calendar size={14} /> {post.event_date} {post.event_time && `at ${post.event_time}`}
          {post.location && <><MapPin size={14} /> {post.location}</>}
        </div>
      )}
      <div className="flex items-center gap-md" style={{ flexWrap: 'wrap' }}>
        {post.tags?.slice(0, 3).map(t => <span key={t} className="tag" style={{ fontSize: '0.6875rem' }}>{t}</span>)}
        <div style={{ flex: 1 }} />
        {post.max_people && <span className="text-xs text-tertiary">{post.current_people}/{post.max_people} people</span>}
        {post.interest_count > 0 && <span className="text-xs text-tertiary flex items-center gap-xs"><Heart size={12} /> {post.interest_count}</span>}
      </div>
    </div>
  );
}

function PersonCard({ person, showMatch = false, onConnect }) {
  const { navigate } = useApp();
  return (
    <div className="card card-interactive animate-in" style={{ cursor: 'pointer' }} onClick={() => navigate('user', { id: person.id })}>
      <div className="flex gap-md">
        <Avatar name={person.name} size={48} url={person.avatar_url} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="flex items-center gap-sm">
            <span style={{ fontWeight: 600 }}>{person.name}</span>
            {showMatch && person.matchPercent && (
              <span className="tag" style={{ fontSize: '0.6875rem', background: person.matchPercent > 70 ? 'var(--success-light)' : 'var(--accent-primary-light)', color: person.matchPercent > 70 ? 'var(--success)' : 'var(--accent-primary)' }}>
                {person.matchPercent}% match
              </span>
            )}
          </div>
          <div className="text-sm text-secondary">{person.dept_short} • {person.semester ? `Semester ${person.semester}` : person.year}</div>
          {person.bio && <p className="text-sm text-tertiary line-clamp-2" style={{ marginTop: 4 }}>{person.bio}</p>}
          {showMatch && person.reasons && (
            <div style={{ marginTop: 8, fontSize: '0.8125rem', color: 'var(--accent-primary)' }}>
              {person.reasons.slice(0, 2).map((r, i) => <div key={i}>✦ {r}</div>)}
            </div>
          )}
          <div className="flex gap-xs" style={{ marginTop: 8, flexWrap: 'wrap' }}>
            {person.skills_can?.slice(0, 4).map(s => <span key={s} className="tag" style={{ fontSize: '0.625rem' }}>{s}</span>)}
          </div>
        </div>
      </div>
      {onConnect && (
        <button className="btn btn-primary btn-sm btn-full" style={{ marginTop: 12 }} onClick={e => { e.stopPropagation(); onConnect(person); }}>
          Connect
        </button>
      )}
    </div>
  );
}

function EmptyState({ icon, title, description, action, onAction }) {
  return (
    <div className="empty-state">
      <div className="empty-state-icon">{icon}</div>
      <h3>{title}</h3>
      <p>{description}</p>
      {action && <button className="btn btn-primary" onClick={onAction}>{action}</button>}
    </div>
  );
}

function SkeletonCards({ count = 3 }) {
  return Array.from({ length: count }).map((_, i) => (
    <div key={i} className="skeleton skeleton-card" style={{ animationDelay: `${i * 100}ms` }} />
  ));
}

// ============ HOME PAGE ============
function HomePage() {
  const { navigate, user } = useApp();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api('/api/data?action=feed').then(d => { setPosts(d.posts || []); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  const actions = [
    { id: 'people', icon: Users, label: 'Find a person', desc: 'Classmates, partners, friends', color: '#6366f1' },
    { id: 'do', intent: 'need_help', icon: HandHelping, label: 'Ask for help', desc: 'Stuck? Someone can help', color: '#f59e0b' },
    { id: 'do', intent: 'offer_help', icon: Wrench, label: 'Offer help', desc: 'Share what you know', color: '#10b981' },
    { id: 'do', intent: 'project', icon: Rocket, label: 'Find teammates', desc: 'Build something together', color: '#8b5cf6' },
    { id: 'do', intent: 'skill_swap', icon: RefreshCw, label: 'Swap skills', desc: 'Teach & learn', color: '#ec4899' },
    { id: 'discover', icon: Compass, label: 'Discover', desc: 'See what\'s happening', color: '#06b6d4' },
    { id: 'university', icon: GraduationCap, label: 'IUBAT info', desc: 'Courses, faculty, clubs', color: '#3b82f6' },
    { id: 'messages', icon: MessageCircle, label: 'Messages', desc: 'Talk with students', color: '#14b8a6' },
  ];

  return (
    <>
      <MobileTopBar />
      <div className="page-body">
        <div className="home-hero">
          <h1 className="heading-xl">Hey {user?.name?.split(' ')[0] || 'there'} 👋</h1>
          <p className="text-secondary home-sub">What do you want to do today?</p>
        </div>

        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 12, marginBottom: 36 }}>
          {actions.map((a, i) => (
            <div key={i} className="card card-interactive action-tile animate-in" style={{ animationDelay: `${i * 40}ms` }}
              onClick={() => a.intent ? navigate('do', { type: a.intent }) : navigate(a.id)}>
              <div className="action-icon" style={{ background: a.color + '22', color: a.color }}><a.icon size={22} /></div>
              <div style={{ fontWeight: 700, fontSize: '0.9375rem', marginTop: 10 }}>{a.label}</div>
              <div className="text-xs text-tertiary" style={{ marginTop: 2 }}>{a.desc}</div>
            </div>
          ))}
        </div>

        <div className="section-header">
          <span className="section-title">🟢 Live on campus</span>
        </div>
        <div className="grid" style={{ gridTemplateColumns: '1fr', gap: 12 }}>
          {loading ? <SkeletonCards count={3} /> : posts.length === 0 ? (
            <EmptyState
              icon="🌱"
              title="Nothing here yet"
              description="Be the first student to post a request, a project, or an offer. Your post shows up right here for everyone."
              action="Post something"
              onAction={() => navigate('do')}
            />
          ) : posts.map(p => <PostCard key={p.id} post={p} />)}
        </div>
      </div>
    </>
  );
}

// ============ SEARCH PAGE ============
function SearchPage() {
  const { navigate } = useApp();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef();

  useEffect(() => { inputRef.current?.focus(); }, []);

  const doSearch = useCallback(async (q) => {
    if (!q.trim()) { setResults(null); return; }
    setLoading(true);
    try {
      const d = await api(`/api/data?action=search&q=${encodeURIComponent(q)}`);
      setResults(d.results);
    } catch {}
    setLoading(false);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => doSearch(query), 300);
    return () => clearTimeout(timer);
  }, [query, doSearch]);

  return (
    <>
      <div style={{ padding: '12px 16px', position: 'sticky', top: 0, background: 'var(--bg-glass)', backdropFilter: 'blur(20px)', zIndex: 50, borderBottom: '1px solid var(--border-secondary)' }}>
        <div className="flex items-center gap-md">
          <button className="btn btn-ghost btn-icon" onClick={() => navigate('home')}><ArrowLeft size={20} /></button>
          <div style={{ flex: 1, position: 'relative' }}>
            <input ref={inputRef} value={query} onChange={e => setQuery(e.target.value)} placeholder="Search people, skills, courses..." style={{ paddingLeft: 40 }} />
            <Search size={18} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }} />
          </div>
        </div>
      </div>
      <div className="page-body" style={{ paddingTop: 16 }}>
        {!results && !loading && (
          <EmptyState icon="🔍" title="Search everything" description="Find students by name or skill, look up courses, or search posts across IUBAT." />
        )}
        {loading && <SkeletonCards count={3} />}
        {results && (
          <>
            {results.people?.length > 0 && (
              <>
                <div className="section-header"><span className="section-title">People</span></div>
                <div className="grid" style={{ gridTemplateColumns: '1fr', gap: 8, marginBottom: 24 }}>
                  {results.people.map(p => <PersonCard key={p.id} person={p} />)}
                </div>
              </>
            )}
            {results.posts?.length > 0 && (
              <>
                <div className="section-header"><span className="section-title">Posts</span></div>
                <div className="grid" style={{ gridTemplateColumns: '1fr', gap: 8, marginBottom: 24 }}>
                  {results.posts.map(p => <PostCard key={p.id} post={p} compact />)}
                </div>
              </>
            )}
            {results.courses?.length > 0 && (
              <>
                <div className="section-header"><span className="section-title">Courses</span></div>
                <div className="grid" style={{ gridTemplateColumns: '1fr', gap: 8 }}>
                  {results.courses.map(c => (
                    <div key={c.id} className="card card-interactive" onClick={() => navigate('university')}>
                      <div className="flex items-center gap-md">
                        <BookOpen size={20} style={{ color: 'var(--accent-primary)' }} />
                        <div><div style={{ fontWeight: 600 }}>{c.code}</div><div className="text-sm text-secondary">{c.name}</div></div>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
            {(!results.people?.length && !results.posts?.length && !results.courses?.length) && (
              <EmptyState icon="🤷" title="No results" description={`Nothing found for "${query}". Try a different search.`} />
            )}
          </>
        )}
      </div>
    </>
  );
}

// ============ PEOPLE PAGE ============
function PeoplePage() {
  const { navigate, user, showToast } = useApp();
  const [tab, setTab] = useState('all');
  const [people, setPeople] = useState([]);
  const [matches, setMatches] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [deptFilter, setDeptFilter] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api('/api/data?action=departments').then(d => setDepartments(d.departments || [])).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    if (tab === 'matches') {
      api('/api/data?action=matches').then(d => { setMatches(d.matches || []); setLoading(false); }).catch(() => setLoading(false));
    } else {
      const url = deptFilter ? `/api/data?action=people&department=${deptFilter}` : '/api/data?action=people';
      api(url).then(d => { setPeople(d.users || []); setLoading(false); }).catch(() => setLoading(false));
    }
  }, [tab, deptFilter]);

  const handleConnect = async (person) => {
    try {
      await api('/api/data', { method: 'POST', body: JSON.stringify({ action: 'connect', to_user_id: person.id, context: 'Connected on CAMPUS' }) });
      showToast(`Connected with ${person.name}! 🤝`, 'success');
    } catch (err) { showToast(err.message, 'error'); }
  };

  return (
    <>
      <MobileTopBar title="Find People" />
      <div className="page-body">
        <div className="tabs" style={{ marginBottom: 16 }}>
          <button className={`tab ${tab === 'all' ? 'tab-active' : ''}`} onClick={() => setTab('all')}>All Students</button>
          <button className={`tab ${tab === 'matches' ? 'tab-active' : ''}`} onClick={() => setTab('matches')}>✨ For You</button>
        </div>
        {tab === 'all' && (
          <div style={{ marginBottom: 16, overflowX: 'auto', whiteSpace: 'nowrap', display: 'flex', gap: 8 }}>
            <button className={`btn ${!deptFilter ? 'btn-primary btn-sm' : 'btn-secondary btn-sm'}`} onClick={() => setDeptFilter('')}>All</button>
            {departments.map(d => (
              <button key={d.id} className={`btn ${deptFilter === d.short_name ? 'btn-primary btn-sm' : 'btn-secondary btn-sm'}`} onClick={() => setDeptFilter(d.short_name)}>{d.short_name}</button>
            ))}
          </div>
        )}
        <div className="grid" style={{ gridTemplateColumns: '1fr', gap: 12 }}>
          {loading ? <SkeletonCards count={4} /> : (
            tab === 'matches' ? (
              matches.length === 0 ? <EmptyState icon="✨" title="No matches yet" description="Add your skills and interests in your profile, then we'll find students who fit you." action="Edit Profile" onAction={() => navigate('settings')} /> :
              matches.map(m => <PersonCard key={m.id} person={m} showMatch onConnect={handleConnect} />)
            ) : (
              people.length === 0 ? <EmptyState icon="👥" title="No students found" description={deptFilter ? `No one in ${deptFilter} has joined yet.` : "Be the first to complete your profile!"} /> :
              people.filter(p => p.id !== user?.id).map(p => <PersonCard key={p.id} person={p} onConnect={handleConnect} />)
            )
          )}
        </div>
      </div>
    </>
  );
}

// ============ INTENT PAGE (was DoPage) ============
function IntentPage() {
  const { navigate, pageData } = useApp();
  const [input, setInput] = useState('');

  const intents = [
    { type: 'need_help', icon: HandHelping, label: 'I need help', sub: 'Ask a question or get unstuck', color: '#f59e0b' },
    { type: 'offer_help', icon: Wrench, label: 'I can help', sub: 'Offer your time or knowledge', color: '#10b981' },
    { type: 'skill_swap', icon: RefreshCw, label: 'Swap skills', sub: 'Teach one, learn another', color: '#ec4899' },
    { type: 'project', icon: Rocket, label: 'Start a project', sub: 'Find teammates', color: '#8b5cf6' },
    { type: 'event', icon: Calendar, label: 'Run an event', sub: 'Meet up on campus', color: '#06b6d4' },
    { type: 'discussion', icon: MessageSquare, label: 'Start a discussion', sub: 'Share an idea', color: '#3b82f6' },
  ];

  const prefill = pageData?.type || '';

  return (
    <>
      <MobileTopBar title="Get Help" />
      <div className="page-body">
        <div style={{ textAlign: 'center', padding: '24px 0 20px' }}>
          <h2 className="heading-lg" style={{ marginBottom: 8 }}>What do you want to <span className="text-gradient">do?</span></h2>
          <p className="text-secondary">Pick one. It takes 20 seconds.</p>
        </div>
        {prefill && (
          <div className="intent-banner">
            <Sparkles size={16} /> Great choice — tell us a bit more below.
          </div>
        )}
        <div style={{ maxWidth: 520, margin: '0 auto 24px' }}>
          <textarea value={input} onChange={e => setInput(e.target.value)} placeholder="In one line, what's on your mind? e.g. Need someone for my CSE project..." style={{ minHeight: 72, borderRadius: 'var(--radius-xl)', padding: 18, fontSize: '1rem' }} />
          {input && <button className="btn btn-primary btn-full" style={{ marginTop: 12 }} onClick={() => navigate('create', { type: prefill || 'need_help', prefill: input })}>Continue →</button>}
        </div>
        <div className="section-header"><span className="section-title">Or pick a type</span></div>
        <div className="grid" style={{ gridTemplateColumns: '1fr', gap: 10 }}>
          {intents.map((s, i) => (
            <div key={i} className="card card-interactive animate-in" style={{ animationDelay: `${i * 30}ms` }} onClick={() => navigate('create', { type: s.type })}>
              <div className="flex items-center gap-md">
                <div className="action-icon" style={{ background: s.color + '22', color: s.color }}><s.icon size={20} /></div>
                <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>{s.label}</div>
                <div style={{ flex: 1 }} />
                <ChevronRight size={18} style={{ color: 'var(--text-tertiary)' }} />
              </div>
              <div className="text-sm text-tertiary" style={{ marginLeft: 52, marginTop: 2 }}>{s.sub}</div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

// ============ CREATE PAGE ============
function CreatePage() {
  const { navigate, pageData, showToast } = useApp();
  const [type, setType] = useState(pageData?.type || '');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState(pageData?.prefill || '');
  const [category, setCategory] = useState('');
  const [tags, setTags] = useState('');
  const [maxPeople, setMaxPeople] = useState('');
  const [skillTeach, setSkillTeach] = useState('');
  const [skillLearn, setSkillLearn] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [eventTime, setEventTime] = useState('');
  const [location, setLocation] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [loading, setLoading] = useState(false);

  const headingByType = {
    need_help: 'Ask for help', offer_help: 'Offer help', skill_swap: 'Skill swap',
    project: 'Start a project', event: 'Create an event', discussion: 'Start a discussion',
    poll: 'Create a poll', idea: 'Share an idea', opportunity: 'Post an opportunity'
  };
  const placeholderByType = {
    need_help: 'What do you need help with?', offer_help: 'What can you help with?',
    skill_swap: 'What do you want to teach / learn?', project: 'What are you building?',
    event: 'What\'s the event about?', discussion: 'What do you want to discuss?',
    poll: 'What do you want to ask?', idea: 'What\'s your idea?', opportunity: 'What\'s the opportunity?'
  };

  const handleSubmit = async () => {
    if (!type || !title) { showToast('Add a short title to continue', 'error'); return; }
    setLoading(true);
    try {
      const d = await api('/api/data', { method: 'POST', body: JSON.stringify({
        action: 'create_post', type, title, description, category, tags: tags.split(',').map(t => t.trim()).filter(Boolean),
        max_people: maxPeople ? parseInt(maxPeople) : null, skill_teach: skillTeach, skill_learn: skillLearn,
        event_date: eventDate, event_time: eventTime, location, is_anonymous: isAnonymous
      })});
      showToast('Posted! 🎉', 'success');
      navigate('home');
    } catch (err) { showToast(err.message, 'error'); }
    setLoading(false);
  };

  if (!type) {
    return (
      <>
        <PageHeader title="New Post" subtitle="What are you posting?" back="do" />
        <div className="page-body">
          <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 8 }}>
            {Object.entries(headingByType).map(([t, label], i) => (
              <div key={t} className="card card-interactive animate-in" style={{ textAlign: 'center', padding: 18, animationDelay: `${i * 30}ms` }} onClick={() => setType(t)}>
                <div style={{ fontSize: '1.75rem', marginBottom: 6 }}>{ { need_help: '🆘', offer_help: '💚', skill_swap: '🔄', project: '🚀', event: '📅', discussion: '💬', poll: '📊', idea: '💡', opportunity: '🎯' }[t] }</div>
                <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{label}</div>
              </div>
            ))}
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader title={headingByType[type] || 'Create'} back="do" actions={<button className="btn btn-ghost" onClick={() => setType('')}>Change</button>} />
      <div className="page-body" style={{ maxWidth: 600, margin: '0 auto' }}>
        <div className="form-group">
          <label>Title *</label>
          <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Give it a clear, short title" />
        </div>
        <div className="form-group">
          <label>Details</label>
          <textarea value={description} onChange={e => setDescription(e.target.value)} placeholder={placeholderByType[type] || 'Tell people more...'} />
        </div>
        {type === 'skill_swap' && (
          <div className="grid grid-2">
            <div className="form-group"><label>I can teach</label><input value={skillTeach} onChange={e => setSkillTeach(e.target.value)} placeholder="e.g. Figma" /></div>
            <div className="form-group"><label>I want to learn</label><input value={skillLearn} onChange={e => setSkillLearn(e.target.value)} placeholder="e.g. Python" /></div>
          </div>
        )}
        {type === 'event' && (
          <>
            <div className="grid grid-2">
              <div className="form-group"><label>Date</label><input type="date" value={eventDate} onChange={e => setEventDate(e.target.value)} /></div>
              <div className="form-group"><label>Time</label><input type="time" value={eventTime} onChange={e => setEventTime(e.target.value)} /></div>
            </div>
            <div className="form-group"><label>Location</label><input value={location} onChange={e => setLocation(e.target.value)} placeholder="Where?" /></div>
          </>
        )}
        {['need_help', 'project', 'event'].includes(type) && (
          <div className="form-group"><label>Max people</label><input type="number" value={maxPeople} onChange={e => setMaxPeople(e.target.value)} placeholder="How many?" /></div>
        )}
        <div className="form-group">
          <label>Tags</label>
          <input value={tags} onChange={e => setTags(e.target.value)} placeholder="Comma separated: Python, AI, Design" />
          <span className="form-hint">Helps the right students find it</span>
        </div>
        <div className="form-group">
          <label>Category</label>
          <select value={category} onChange={e => setCategory(e.target.value)}>
            <option value="">Select category</option>
            <option value="Tech">Tech</option><option value="Academic">Academic</option><option value="Creative">Creative</option>
            <option value="Career">Career</option><option value="Sports">Sports</option><option value="Campus">Campus</option>
            <option value="Ideas">Ideas</option><option value="Skills">Skills</option>
          </select>
        </div>
        {['discussion', 'idea', 'poll'].includes(type) && (
          <div className="form-group">
            <label className="flex items-center gap-sm" style={{ cursor: 'pointer' }}>
              <input type="checkbox" checked={isAnonymous} onChange={e => setIsAnonymous(e.target.checked)} style={{ width: 'auto', accentColor: 'var(--accent-primary)' }} />
              Post anonymously
            </label>
          </div>
        )}
        <button className="btn btn-primary btn-full btn-lg" onClick={handleSubmit} disabled={loading}>
          {loading ? 'Publishing...' : 'Publish →'}
        </button>
      </div>
    </>
  );
}

// ============ POST DETAIL ============
function PostDetailPage() {
  const { pageData, navigate, user, showToast } = useApp();
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [comment, setComment] = useState('');

  useEffect(() => {
    if (!pageData?.id) return;
    api(`/api/data?action=post&id=${pageData.id}`).then(d => { setPost(d.post); setLoading(false); }).catch(() => setLoading(false));
  }, [pageData]);

  const handleInterest = async () => {
    try {
      const d = await api('/api/data', { method: 'POST', body: JSON.stringify({ action: 'interest_post', post_id: post.id }) });
      setPost(p => ({ ...p, user_interested: d.interested, interest_count: p.interest_count + (d.interested ? 1 : -1) }));
      showToast(d.interested ? "You're interested! 🙌" : 'Removed interest', 'success');
    } catch (err) { showToast(err.message, 'error'); }
  };

  const handleComment = async () => {
    if (!comment.trim()) return;
    try {
      await api('/api/data', { method: 'POST', body: JSON.stringify({ action: 'comment', post_id: post.id, content: comment }) });
      setComment('');
      const d = await api(`/api/data?action=post&id=${post.id}`);
      setPost(d.post);
      showToast('Comment added! 💬', 'success');
    } catch (err) { showToast(err.message, 'error'); }
  };

  if (loading) return <><PageHeader title="Loading..." back="home" /><div className="page-body"><SkeletonCards count={1} /></div></>;
  if (!post) return <><PageHeader title="Not Found" back="home" /><div className="page-body"><EmptyState icon="🤷" title="Post not found" /></div></>;

  return (
    <>
      <PageHeader title="" back="home" actions={
        <button className="btn btn-ghost btn-icon" onClick={() => {
          if (confirm('Report this post?')) {
            api('/api/data', { method: 'POST', body: JSON.stringify({ action: 'report', target_type: 'post', target_id: post.id, reason: 'inappropriate' }) });
            showToast('Reported. We will review this.', 'success');
          }
        }}><Flag size={18} /></button>
      } />
      <div className="page-body" style={{ maxWidth: 640, margin: '0 auto' }}>
        <div className="card" style={{ marginBottom: 16 }}>
          <div className="flex items-center gap-md" style={{ marginBottom: 16 }}>
            <Avatar name={post.author_name} size={44} />
            <div>
              <div style={{ fontWeight: 600 }}>{post.author_name}</div>
              <div className="text-sm text-secondary">{post.author_dept} • <TimeAgo date={post.created_at} /></div>
            </div>
            <div style={{ flex: 1 }} />
            <PostTypeLabel type={post.type} />
          </div>
          <h2 className="heading-md" style={{ marginBottom: 12 }}>{post.title}</h2>
          {post.description && <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7, marginBottom: 16 }}>{post.description}</p>}
          {post.skill_teach && post.skill_learn && (
            <div style={{ padding: 16, background: 'var(--accent-primary-light)', borderRadius: 'var(--radius-lg)', marginBottom: 16, textAlign: 'center' }}>
              <div className="flex items-center justify-center gap-md">
                <div><div className="text-xs text-tertiary" style={{ marginBottom: 4 }}>TEACHES</div><span className="tag tag-success">{post.skill_teach}</span></div>
                <RefreshCw size={20} style={{ color: 'var(--accent-primary)' }} />
                <div><div className="text-xs text-tertiary" style={{ marginBottom: 4 }}>WANTS</div><span className="tag">{post.skill_learn}</span></div>
              </div>
            </div>
          )}
          {post.event_date && (
            <div className="flex items-center gap-md text-sm" style={{ marginBottom: 16, padding: 12, background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)' }}>
              <Calendar size={16} style={{ color: 'var(--accent-primary)' }} />
              <span>{post.event_date} {post.event_time && `at ${post.event_time}`}</span>
              {post.location && <><MapPin size={16} style={{ color: 'var(--accent-primary)' }} /><span>{post.location}</span></>}
            </div>
          )}
          {post.max_people && (
            <div style={{ marginBottom: 16 }}>
              <div className="flex justify-between text-sm" style={{ marginBottom: 6 }}><span>{post.current_people}/{post.max_people} people</span></div>
              <div className="progress-bar"><div className="progress-bar-fill" style={{ width: `${(post.current_people / post.max_people) * 100}%` }} /></div>
            </div>
          )}
          <div className="flex gap-sm" style={{ flexWrap: 'wrap', marginBottom: 16 }}>
            {post.tags?.map(t => <span key={t} className="tag">{t}</span>)}
          </div>
          <div className="flex gap-sm">
            <button className={`btn ${post.user_interested ? 'btn-primary' : 'btn-secondary'} flex-1`} onClick={handleInterest}>
              <Heart size={16} fill={post.user_interested ? 'white' : 'none'} /> {post.user_interested ? 'Interested!' : "I'm Interested"} ({post.interest_count})
            </button>
          </div>
        </div>

        <div className="section-header"><span className="section-title">💬 Comments ({post.comments?.length || 0})</span></div>
        <div style={{ marginBottom: 16 }} className="flex gap-sm">
          <input value={comment} onChange={e => setComment(e.target.value)} placeholder="Add a comment..." style={{ flex: 1 }} onKeyDown={e => e.key === 'Enter' && handleComment()} />
          <button className="btn btn-primary btn-icon" onClick={handleComment}><Send size={18} /></button>
        </div>
        {post.comments?.length === 0 && <EmptyState icon="💬" title="No comments yet" description="Be the first to share your thoughts!" />}
        {post.comments?.map(c => (
          <div key={c.id} className="card animate-in" style={{ marginBottom: 8, padding: 16 }}>
            <div className="flex items-center gap-sm" style={{ marginBottom: 8 }}>
              <Avatar name={c.author_name} size={28} />
              <span className="text-sm" style={{ fontWeight: 600 }}>{c.author_name}</span>
              {c.author_dept && <span className="text-xs text-tertiary">{c.author_dept}</span>}
              <div style={{ flex: 1 }} />
              <span className="text-xs text-tertiary"><TimeAgo date={c.created_at} /></span>
            </div>
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{c.content}</p>
          </div>
        ))}
      </div>
    </>
  );
}

// ============ USER PROFILE PAGE ============
function UserProfilePage() {
  const { pageData, navigate, user, showToast } = useApp();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!pageData?.id) return;
    api(`/api/data?action=user_profile&id=${pageData.id}`).then(d => { setProfile(d.user); setLoading(false); }).catch(() => setLoading(false));
  }, [pageData]);

  const handleConnect = async () => {
    try {
      await api('/api/data', { method: 'POST', body: JSON.stringify({ action: 'connect', to_user_id: profile.id }) });
      showToast(`Connected with ${profile.name}! 🤝`, 'success');
    } catch (err) { showToast(err.message, 'error'); }
  };

  if (loading) return <><PageHeader title="Loading..." back="people" /><div className="page-body"><SkeletonCards /></div></>;
  if (!profile) return <><PageHeader title="Not Found" back="people" /></>;

  return (
    <>
      <PageHeader title="" back="people" />
      <div className="page-body" style={{ maxWidth: 600, margin: '0 auto' }}>
        <div className="card" style={{ textAlign: 'center', padding: 32, marginBottom: 16 }}>
          <Avatar name={profile.name} size={80} url={profile.avatar_url} />
          <h2 className="heading-md" style={{ marginTop: 16, marginBottom: 4 }}>{profile.name}</h2>
          <div className="text-secondary">{profile.dept_short} • {profile.year || `Semester ${profile.semester}`}</div>
          {profile.bio && <p className="text-sm text-secondary" style={{ marginTop: 8 }}>{profile.bio}</p>}
          {user?.id !== profile.id && <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={handleConnect}>Connect</button>}
        </div>
        {profile.skills_can?.length > 0 && (
          <div className="card" style={{ marginBottom: 12 }}>
            <div className="section-title" style={{ marginBottom: 10 }}>CAN HELP WITH</div>
            <div className="flex gap-sm flex-wrap">{profile.skills_can.map(s => <span key={s} className="tag tag-success">{s}</span>)}</div>
          </div>
        )}
        {profile.skills_want?.length > 0 && (
          <div className="card" style={{ marginBottom: 12 }}>
            <div className="section-title" style={{ marginBottom: 10 }}>WANTS TO LEARN</div>
            <div className="flex gap-sm flex-wrap">{profile.skills_want.map(s => <span key={s} className="tag">{s}</span>)}</div>
          </div>
        )}
        {profile.posts?.length > 0 && (
          <>
            <div className="section-header" style={{ marginTop: 16 }}><span className="section-title">Activity</span></div>
            {profile.posts.map(p => (
              <div key={p.id} className="card card-interactive" style={{ marginBottom: 8, padding: 14 }} onClick={() => navigate('post', { id: p.id })}>
                <div className="flex items-center gap-sm">
                  <PostTypeIcon type={p.type} />
                  <span className="text-sm" style={{ fontWeight: 500 }}>{p.title}</span>
                </div>
              </div>
            ))}
          </>
        )}
      </div>
    </>
  );
}

// ============ DISCOVER PAGE ============
function DiscoverPage() {
  const { navigate, showToast } = useApp();
  const [posts, setPosts] = useState([]);
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [surprise, setSurprise] = useState(null);

  useEffect(() => {
    Promise.all([
      api('/api/data?action=feed'),
      api('/api/data?action=matches'),
    ]).then(([feedData, matchData]) => {
      setPosts(feedData.posts || []);
      setMatches(matchData.matches || []);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const handleSurprise = () => {
    const allItems = [
      ...matches.slice(0, 3).map(m => ({ type: 'person', data: m })),
      ...posts.slice(0, 10).map(p => ({ type: 'post', data: p })),
    ];
    if (allItems.length === 0) { showToast('Nothing to discover yet — post something!', 'info'); return; }
    const random = allItems[Math.floor(Math.random() * allItems.length)];
    setSurprise(random);
    setTimeout(() => setSurprise(null), 5000);
  };

  return (
    <>
      <MobileTopBar title="Discover" />
      <div className="page-body">
        <div className="card surprise-card" onClick={handleSurprise}>
          <div style={{ fontSize: '1.75rem', marginBottom: 6 }}>✨</div>
          <h3 className="heading-md" style={{ color: 'var(--accent-primary)' }}>SURPRISE ME</h3>
          <p className="text-sm text-secondary" style={{ marginTop: 4 }}>Find a student or post you'll like</p>
        </div>
        {surprise && (
          <div className="card animate-up" style={{ marginTop: 12, border: '1px solid var(--accent-primary)', boxShadow: 'var(--shadow-glow)' }}>
            <div className="text-xs text-gradient" style={{ fontWeight: 700, marginBottom: 8 }}>✨ WE FOUND SOMETHING</div>
            {surprise.type === 'person' ? <PersonCard person={surprise.data} showMatch /> : <PostCard post={surprise.data} />}
          </div>
        )}

        {matches.length > 0 && (
          <>
            <div className="section-header" style={{ marginTop: 24 }}><span className="section-title">✨ Students for you</span><button className="btn btn-ghost btn-sm" onClick={() => navigate('people')}>See All</button></div>
            <div style={{ overflowX: 'auto', display: 'flex', gap: 12, paddingBottom: 8, marginBottom: 24 }}>
              {matches.slice(0, 5).map(m => (
                <div key={m.id} style={{ minWidth: 260, flex: 'none' }}><PersonCard person={m} showMatch /></div>
              ))}
            </div>
          </>
        )}

        <div className="section-header"><span className="section-title">🌍 What's happening</span></div>
        {loading ? <SkeletonCards count={4} /> : (
          <div className="grid" style={{ gridTemplateColumns: '1fr', gap: 12 }}>
            {posts.length === 0 ? (
              <EmptyState icon="🔭" title="Quiet for now" description="No student posts yet. Start one and it'll show up here for everyone." action="Post something" onAction={() => navigate('do')} />
            ) : posts.map(p => <PostCard key={p.id} post={p} />)}
          </div>
        )}
      </div>
    </>
  );
}

// ============ UNIVERSITY PAGE ============
function UniversityPage() {
  const [tab, setTab] = useState('courses');
  const [courses, setCourses] = useState([]);
  const [faculty, setFaculty] = useState([]);
  const [clubs, setClubs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        if (tab === 'courses') { const d = await api('/api/data?action=courses'); setCourses(d.courses || []); }
        if (tab === 'faculty') { const d = await api('/api/data?action=faculty'); setFaculty(d.faculty || []); }
        if (tab === 'clubs') { const d = await api('/api/data?action=clubs'); setClubs(d.clubs || []); }
      } catch {}
      setLoading(false);
    };
    fetchData();
  }, [tab]);

  return (
    <>
      <MobileTopBar title="IUBAT Info" />
      <div className="page-body">
        <div className="official-banner">
          <Shield size={16} /> Official IUBAT information
        </div>
        <div className="tabs" style={{ marginBottom: 16 }}>
          {['courses', 'faculty', 'clubs'].map(t => (
            <button key={t} className={`tab ${tab === t ? 'tab-active' : ''}`} onClick={() => setTab(t)}>
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>
        {loading ? <SkeletonCards count={4} /> : (
          <>
            {tab === 'courses' && (
              <div className="grid" style={{ gridTemplateColumns: '1fr', gap: 8 }}>
                {courses.map(c => (
                  <div key={c.id} className="card">
                    <div className="flex items-center gap-md">
                      <div style={{ width: 44, height: 44, borderRadius: 'var(--radius-md)', background: 'var(--accent-primary-light)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <BookOpen size={20} style={{ color: 'var(--accent-primary)' }} />
                      </div>
                      <div><div style={{ fontWeight: 700 }}>{c.code}</div><div className="text-sm text-secondary">{c.name}</div></div>
                      <div style={{ flex: 1 }} />
                      <span className="tag">{c.dept_short}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
            {tab === 'faculty' && (
              <div className="grid" style={{ gridTemplateColumns: '1fr', gap: 8 }}>
                {faculty.map(f => (
                  <div key={f.id} className="card">
                    <div className="flex items-center gap-md">
                      <Avatar name={f.name} size={48} />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 600 }}>{f.name}</div>
                        <div className="text-sm text-secondary">{f.title} • {f.dept_short}</div>
                      </div>
                      {f.review_count > 0 && (
                        <div style={{ textAlign: 'right' }}>
                          <div className="flex items-center gap-xs"><Star size={14} style={{ color: '#f59e0b' }} /> <span className="text-sm" style={{ fontWeight: 600 }}>{f.avg_teaching}</span></div>
                          <div className="text-xs text-tertiary">{f.review_count} reviews</div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
            {tab === 'clubs' && (
              <div className="grid" style={{ gridTemplateColumns: '1fr', gap: 8 }}>
                {clubs.map(c => (
                  <div key={c.id} className="card">
                    <div className="flex items-center gap-md">
                      <div style={{ width: 48, height: 48, borderRadius: 'var(--radius-md)', background: 'var(--accent-gradient)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 700, fontSize: '1.25rem' }}>{c.name[0]}</div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 600 }}>{c.name}</div>
                        <div className="text-sm text-secondary">{c.description}</div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between" style={{ marginTop: 12 }}>
                      <span className="text-sm text-tertiary">{c.member_count} members</span>
                      {c.is_recruiting ? <span className="tag tag-success">Recruiting</span> : <span className="tag">Closed</span>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
        <p className="text-xs text-tertiary" style={{ marginTop: 20, textAlign: 'center' }}>These are official university details. Student posts live on Home & Discover.</p>
      </div>
    </>
  );
}

// ============ COMMUNITY PAGE ============
function CommunityPage() {
  const { navigate } = useApp();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    api('/api/data?action=feed').then(d => {
      const community = (d.posts || []).filter(p => ['discussion', 'poll', 'idea'].includes(p.type));
      setPosts(community);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const filtered = filter === 'all' ? posts : posts.filter(p => p.type === filter);

  return (
    <>
      <MobileTopBar title="Community" />
      <div className="page-body">
        <div className="tabs" style={{ marginBottom: 16 }}>
          {[{ id: 'all', label: 'All' }, { id: 'discussion', label: '💬 Discuss' }, { id: 'poll', label: '📊 Polls' }, { id: 'idea', label: '💡 Ideas' }].map(t => (
            <button key={t.id} className={`tab ${filter === t.id ? 'tab-active' : ''}`} onClick={() => setFilter(t.id)}>{t.label}</button>
          ))}
        </div>
        <div className="grid" style={{ gridTemplateColumns: '1fr', gap: 12 }}>
          {loading ? <SkeletonCards count={3} /> : filtered.length === 0 ? (
            <EmptyState icon="💬" title="No discussions yet" description="Start a conversation and bring the community together!" action="Start Discussion" onAction={() => navigate('create', { type: 'discussion' })} />
          ) : filtered.map(p => <PostCard key={p.id} post={p} />)}
        </div>
      </div>
    </>
  );
}

// ============ PROFILE PAGE ============
function ProfilePage() {
  const { user, navigate, handleLogout, theme, setTheme } = useApp();
  if (!user) return null;
  return (
    <>
      <MobileTopBar title="Profile" />
      <div className="page-body" style={{ maxWidth: 600, margin: '0 auto' }}>
        <div className="card" style={{ textAlign: 'center', padding: 32, marginBottom: 16 }}>
          <Avatar name={user.name} size={80} url={user.avatar_url} />
          <h2 className="heading-md" style={{ marginTop: 16, marginBottom: 4 }}>{user.name}</h2>
          <div className="text-secondary">{user.dept_short} • {user.year || `Semester ${user.semester}`}</div>
          <div className="text-xs text-tertiary" style={{ marginTop: 4 }}>{user.uni_short}</div>
          {user.bio && <p className="text-sm text-secondary" style={{ marginTop: 8 }}>{user.bio}</p>}
          <button className="btn btn-secondary" style={{ marginTop: 16 }} onClick={() => navigate('settings')}><Settings size={16} /> Edit Profile</button>
        </div>
        {user.skills_can?.length > 0 && (
          <div className="card" style={{ marginBottom: 12 }}>
            <div className="section-title" style={{ marginBottom: 10 }}>CAN HELP WITH</div>
            <div className="flex gap-sm flex-wrap">{user.skills_can.map(s => <span key={s} className="tag tag-success">{s}</span>)}</div>
          </div>
        )}
        {user.skills_want?.length > 0 && (
          <div className="card" style={{ marginBottom: 12 }}>
            <div className="section-title" style={{ marginBottom: 10 }}>WANTS TO LEARN</div>
            <div className="flex gap-sm flex-wrap">{user.skills_want.map(s => <span key={s} className="tag">{s}</span>)}</div>
          </div>
        )}
        {user.interests?.length > 0 && (
          <div className="card" style={{ marginBottom: 12 }}>
            <div className="section-title" style={{ marginBottom: 10 }}>INTERESTED IN</div>
            <div className="flex gap-sm flex-wrap">{user.interests.map(i => <span key={i} className="tag tag-warning">{i}</span>)}</div>
          </div>
        )}
        {user.stats && (
          <div className="card" style={{ marginBottom: 12 }}>
            <div className="section-title" style={{ marginBottom: 10 }}>STATS</div>
            <div className="grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)', textAlign: 'center' }}>
              <div><div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--accent-primary)' }}>{user.stats.people_helped}</div><div className="text-xs text-tertiary">Helped</div></div>
              <div><div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--accent-primary)' }}>{user.stats.projects_joined}</div><div className="text-xs text-tertiary">Projects</div></div>
              <div><div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--accent-primary)' }}>{user.stats.skills_taught}</div><div className="text-xs text-tertiary">Taught</div></div>
            </div>
          </div>
        )}
        <div className="card" style={{ marginBottom: 12 }}>
          <button className="sidebar-item" onClick={() => navigate('messages')} style={{ width: '100%', padding: '12px 0', display: 'flex', alignItems: 'center', gap: 12, color: 'var(--text-primary)' }}><MessageCircle size={20} style={{ color: 'var(--text-secondary)' }} /> Messages</button>
          <button className="sidebar-item" onClick={() => navigate('notifications')} style={{ width: '100%', padding: '12px 0', display: 'flex', alignItems: 'center', gap: 12, color: 'var(--text-primary)' }}><Bell size={20} style={{ color: 'var(--text-secondary)' }} /> Notifications</button>
          <button className="sidebar-item" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} style={{ width: '100%', padding: '12px 0', display: 'flex', alignItems: 'center', gap: 12, color: 'var(--text-primary)' }}>
            {theme === 'dark' ? <Sun size={20} style={{ color: 'var(--text-secondary)' }} /> : <Moon size={20} style={{ color: 'var(--text-secondary)' }} />}
            {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
          </button>
        </div>
        <button className="btn btn-secondary btn-full" onClick={handleLogout} style={{ color: 'var(--error)' }}><LogOut size={16} /> Sign Out</button>
      </div>
    </>
  );
}

// ============ SETTINGS / EDIT PROFILE ============
function SettingsPage() {
  const { user, navigate, showToast, refreshUser } = useApp();
  const [name, setName] = useState(user?.name || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [semester, setSemester] = useState(user?.semester || 1);
  const [skillsCan, setSkillsCan] = useState(user?.skills_can?.join(', ') || '');
  const [skillsWant, setSkillsWant] = useState(user?.skills_want?.join(', ') || '');
  const [interests, setInterests] = useState(user?.interests?.join(', ') || '');
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    setLoading(true);
    try {
      await api('/api/data', { method: 'POST', body: JSON.stringify({
        action: 'update_profile', name, bio, semester: parseInt(semester),
        skills_can: skillsCan.split(',').map(s => s.trim()).filter(Boolean),
        skills_want: skillsWant.split(',').map(s => s.trim()).filter(Boolean),
        interests: interests.split(',').map(i => i.trim()).filter(Boolean),
      })});
      await refreshUser();
      showToast('Profile updated! ✨', 'success');
      navigate('profile');
    } catch (err) { showToast(err.message, 'error'); }
    setLoading(false);
  };

  return (
    <>
      <PageHeader title="Edit Profile" back="profile" />
      <div className="page-body" style={{ maxWidth: 600, margin: '0 auto' }}>
        <p className="text-sm text-secondary" style={{ marginBottom: 16 }}>Add your skills and interests — that's how we match you with the right people.</p>
        <div className="form-group"><label>Name</label><input value={name} onChange={e => setName(e.target.value)} /></div>
        <div className="form-group"><label>Bio</label><textarea value={bio} onChange={e => setBio(e.target.value)} placeholder="One line about you" /></div>
        <div className="form-group"><label>Semester</label><input type="number" min={1} max={12} value={semester} onChange={e => setSemester(e.target.value)} /></div>
        <div className="form-group">
          <label>Skills I have</label>
          <input value={skillsCan} onChange={e => setSkillsCan(e.target.value)} placeholder="Python, React, Figma..." />
          <span className="form-hint">Comma separated</span>
        </div>
        <div className="form-group">
          <label>Skills I want to learn</label>
          <input value={skillsWant} onChange={e => setSkillsWant(e.target.value)} placeholder="Machine Learning, Marketing..." />
          <span className="form-hint">Comma separated</span>
        </div>
        <div className="form-group">
          <label>Interests</label>
          <input value={interests} onChange={e => setInterests(e.target.value)} placeholder="AI, Startups, Gaming..." />
          <span className="form-hint">Comma separated</span>
        </div>
        <button className="btn btn-primary btn-full btn-lg" onClick={handleSave} disabled={loading}>
          {loading ? 'Saving...' : 'Save Profile'}
        </button>
      </div>
    </>
  );
}

// ============ NOTIFICATIONS PAGE ============
function NotificationsPage() {
  const { notifications, navigate, showToast } = useApp();
  useEffect(() => {
    api('/api/data', { method: 'POST', body: JSON.stringify({ action: 'read_notifications' }) }).catch(() => {});
  }, []);
  return (
    <>
      <PageHeader title="Notifications" back="home" />
      <div className="page-body">
        {notifications.length === 0 ? (
          <EmptyState icon="🔔" title="No notifications" description="When someone connects, messages you, or reacts to your post, it shows up here." />
        ) : notifications.map(n => (
          <div key={n.id} className="card animate-in" style={{ marginBottom: 8, padding: 16, borderLeft: !n.read ? '3px solid var(--accent-primary)' : 'none' }}>
            <div className="flex items-center gap-md">
              <div style={{ width: 40, height: 40, borderRadius: 'var(--radius-md)', background: 'var(--accent-primary-light)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {n.type === 'interest' ? '❤️' : n.type === 'connection' ? '🤝' : '🔔'}
              </div>
              <div style={{ flex: 1 }}>
                <div className="text-sm" style={{ fontWeight: 600 }}>{n.title}</div>
                <div className="text-sm text-secondary">{n.message}</div>
              </div>
              <span className="text-xs text-tertiary"><TimeAgo date={n.created_at} /></span>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

// ============ MESSAGES PAGE ============
function MessagesPage() {
  const { navigate, user } = useApp();
  const [connections, setConnections] = useState([]);
  const [activeConn, setActiveConn] = useState(null);
  const [messages, setMessages] = useState([]);
  const [msgInput, setMsgInput] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api('/api/data?action=connections').then(d => { setConnections(d.connections || []); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  const openChat = async (conn) => {
    setActiveConn(conn);
    const d = await api(`/api/data?action=messages&connection_id=${conn.id}`);
    setMessages(d.messages || []);
  };

  const sendMsg = async () => {
    if (!msgInput.trim() || !activeConn) return;
    try {
      await api('/api/data', { method: 'POST', body: JSON.stringify({ action: 'send_message', connection_id: activeConn.id, content: msgInput }) });
      setMsgInput('');
      const d = await api(`/api/data?action=messages&connection_id=${activeConn.id}`);
      setMessages(d.messages || []);
    } catch {}
  };

  if (activeConn) {
    const otherName = activeConn.from_user_id === user.id ? activeConn.to_name : activeConn.from_name;
    return (
      <>
        <div style={{ padding: '12px 16px', position: 'sticky', top: 0, background: 'var(--bg-glass)', backdropFilter: 'blur(20px)', zIndex: 50, borderBottom: '1px solid var(--border-secondary)' }}>
          <div className="flex items-center gap-md">
            <button className="btn btn-ghost btn-icon" onClick={() => setActiveConn(null)}><ArrowLeft size={20} /></button>
            <Avatar name={otherName} size={32} />
            <span style={{ fontWeight: 600 }}>{otherName}</span>
          </div>
        </div>
        <div style={{ flex: 1, padding: 16, overflowY: 'auto', maxHeight: 'calc(100dvh - 200px)' }}>
          {messages.length === 0 && <EmptyState icon="💬" title="Say hello!" description="Start the conversation." />}
          {messages.map(m => (
            <div key={m.id} style={{ display: 'flex', justifyContent: m.sender_id === user.id ? 'flex-end' : 'flex-start', marginBottom: 8 }}>
              <div style={{ maxWidth: '75%', padding: '10px 14px', borderRadius: 'var(--radius-lg)', background: m.sender_id === user.id ? 'var(--accent-primary)' : 'var(--bg-tertiary)', color: m.sender_id === user.id ? 'white' : 'var(--text-primary)', fontSize: '0.9375rem' }}>
                {m.content}
              </div>
            </div>
          ))}
        </div>
        <div style={{ padding: '12px 16px', borderTop: '1px solid var(--border-primary)', position: 'sticky', bottom: 'var(--bottom-nav-height)' }} className="flex gap-sm">
          <input value={msgInput} onChange={e => setMsgInput(e.target.value)} placeholder="Type a message..." style={{ flex: 1 }} onKeyDown={e => e.key === 'Enter' && sendMsg()} />
          <button className="btn btn-primary btn-icon" onClick={sendMsg}><Send size={18} /></button>
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Messages" back="home" />
      <div className="page-body">
        {loading ? <SkeletonCards count={3} /> : connections.length === 0 ? (
          <EmptyState icon="💬" title="No messages yet" description="Connect with a student from Find People and your chat starts here." action="Find People" onAction={() => navigate('people')} />
        ) : connections.map(c => {
          const otherName = c.from_user_id === user.id ? c.to_name : c.from_name;
          return (
            <div key={c.id} className="card card-interactive" style={{ marginBottom: 8, padding: 14 }} onClick={() => openChat(c)}>
              <div className="flex items-center gap-md">
                <Avatar name={otherName} size={44} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600 }}>{otherName}</div>
                  <div className="text-sm text-tertiary">{c.context}</div>
                </div>
                <ChevronRight size={18} style={{ color: 'var(--text-tertiary)' }} />
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
