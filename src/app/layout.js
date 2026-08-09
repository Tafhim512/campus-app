import './globals.css';

export const metadata = {
  title: 'CAMPUS — Your University, Connected',
  description: 'Find people. Exchange knowledge. Get help. Build things. Discover your university.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
