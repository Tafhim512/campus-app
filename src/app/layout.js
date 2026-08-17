import './globals.css';

export const metadata = {
  title: 'CAMPUS — the digital student layer of IUBAT',
  description:
    'People. Discovery. Campus activity. Faculty experience. Events. Community. The living digital campus for IUBAT students.',
  applicationName: 'CAMPUS',
};

export const viewport = {
  themeColor: '#2f5bff',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

const themeScript = `
(function(){
  try {
    var t = localStorage.getItem('iubat-theme');
    if (!t) t = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', t);
  } catch(e){ document.documentElement.setAttribute('data-theme', 'light'); }
})();
`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
