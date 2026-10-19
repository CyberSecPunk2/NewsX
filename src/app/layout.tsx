import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NewsX — Understand what changed. Discover what becomes possible.",
  description:
    "NewsX is a premium global news platform that turns news into practical understanding and actionable opportunities.",
};

// Inline script that runs before React hydrates, so the correct theme
// is applied to <html> on first paint — no light/dark flash.
const themeInitScript = `
(function () {
  try {
    var stored = window.localStorage.getItem('newsx.theme');
    var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    var theme = stored === 'light' || stored === 'dark'
      ? stored
      : (prefersDark ? 'dark' : 'light');
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  } catch (e) { /* no-op */ }
})();
`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-screen bg-base text-ink antialiased">
        {children}
      </body>
    </html>
  );
}