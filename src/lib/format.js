// Small presentation helpers.

export function timeAgo(iso) {
  if (!iso) return '';
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return '';
  const diff = Math.max(0, Date.now() - then);
  const s = Math.floor(diff / 1000);
  if (s < 45) return 'just now';
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d ago`;
  const w = Math.floor(d / 7);
  if (w < 5) return `${w}w ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function initials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

// Deterministic pleasant color from a string (for avatar fallback).
const PALETTE = [
  '#2f5bff', '#14b86a', '#f5a524', '#e0457b', '#7c5cff',
  '#0ea5b7', '#ef6c4d', '#3aa0ff', '#b06ab3', '#16a34a',
];
export function colorFor(str = '') {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  return PALETTE[h % PALETTE.length];
}

export function classNames(...xs) {
  return xs.filter(Boolean).join(' ');
}

export const POST_TYPES = {
  text: { label: 'Post', icon: 'Megaphone' },
  question: { label: 'Question', icon: 'HelpCircle' },
  discussion: { label: 'Discussion', icon: 'MessageSquare' },
  event: { label: 'Event', icon: 'Calendar' },
  opportunity: { label: 'Opportunity', icon: 'Briefcase' },
  project: { label: 'Project', icon: 'Users' },
  lostfound: { label: 'Lost & Found', icon: 'Search' },
  update: { label: 'Campus Update', icon: 'Megaphone' },
  club: { label: 'Club', icon: 'Sparkles' },
};
