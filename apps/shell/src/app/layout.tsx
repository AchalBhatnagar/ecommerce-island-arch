// Server Component — no 'use client' directive.
// cookies() requires this to remain a Server Component.
import type { Metadata } from 'next';
import { cookies, headers } from 'next/headers';
import {
  Playfair_Display, Lora,
  DM_Serif_Display, DM_Sans
} from 'next/font/google';
import { EventDelegationInit } from '@/components/EventDelegationInit';
import { ThemeSwitcher }       from '@/components/ThemeSwitcher';
import { ThemeScript }         from '@/components/ThemeScript';
import '../styles/tokens.css';
import '../styles/typography.css';
import './globals.css';

// ---- Font loading (unchanged from theming plan) ----
const playfairDisplay = Playfair_Display({
  subsets: ['latin'], weight: ['400','600','700'],
  style: ['normal','italic'], variable: '--_playfair', display: 'swap',
});
const lora = Lora({
  subsets: ['latin'], weight: ['400','500','600'],
  style: ['normal','italic'], variable: '--_lora', display: 'swap',
});
const dmSerifDisplay = DM_Serif_Display({
  subsets: ['latin'], weight: ['400'],
  style: ['normal','italic'], variable: '--_dm-serif', display: 'swap',
});
const dmSans = DM_Sans({
  subsets: ['latin'], weight: ['300','400','500','600'],
  variable: '--_dm-sans', display: 'swap',
});

export const metadata: Metadata = {
  title: 'RIMSS — YCompany',
  description: 'YCompany Retail Inventory Management',
};

// Valid values — never trust cookie blindly.
const VALID_THEMES = ['theme-classic', 'theme-modern'] as const;
type Theme = typeof VALID_THEMES[number];
const DEFAULT_THEME: Theme = 'theme-classic';
const COOKIE_NAME = 'rimss-theme';

function resolveTheme(): Theme {
  // Primary: read cookie set by middleware or client ThemeSwitcher.
  // cookies() is synchronous in Next.js 14 App Router Server Components.
  const cookieStore = cookies();
  const fromCookie = cookieStore.get(COOKIE_NAME)?.value;

  if (fromCookie && (VALID_THEMES as readonly string[]).includes(fromCookie)) {
    return fromCookie as Theme;
  }

  // Fallback: read the x-rimss-theme header injected by middleware.
  // Covers the edge runtime case where cookies() returns nothing.
  const headerStore = headers();
  const fromHeader = headerStore.get('x-rimss-theme');
  if (fromHeader && (VALID_THEMES as readonly string[]).includes(fromHeader)) {
    return fromHeader as Theme;
  }

  return DEFAULT_THEME;
}

const PLUGIN_SERVER = process.env.PLUGIN_SERVER_URL ?? 'http://localhost:3002';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // Resolved server-side — correct class in the first byte of HTML.
  // No client JS runs before this class is applied. Zero FOUC.
  const theme = resolveTheme();

  const fontVars = [
    playfairDisplay.variable,
    lora.variable,
    dmSerifDisplay.variable,
    dmSans.variable,
  ].join(' ');

  return (
    <html lang="en" className={fontVars}>
      <head>
        {/*
          ThemeScript: inline <script> safety net.
          Runs synchronously before paint on the FIRST visit
          (before middleware sets the cookie, before SSR has a cookie to read).
          On all subsequent visits the SSR body class is already correct —
          ThemeScript detects this and exits in < 0.1ms.
          See Phase F3 for full implementation.
        */}
        <ThemeScript defaultTheme={DEFAULT_THEME} cookieName={COOKIE_NAME} />

        <script
          type="importmap"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              imports: {
                'latest-offers': `${PLUGIN_SERVER}/plugins/latest-offers.js`,
              },
            }),
          }}
        />
        <link rel="modulepreload" href={`${PLUGIN_SERVER}/plugins/latest-offers.js`} />
      </head>

      {/*
        body class is resolved server-side from the cookie.
        Correct on first paint. ThemeSwitcher updates it client-side on toggle.
        The class is the ONLY mechanism — no inline style attributes.
      */}
      <body className={theme}>
        <EventDelegationInit />
        <header className="site-header">
          <h1 className="site-title"><a href="/">YCompany</a></h1>
          <nav>
           <a href="/search">Search Products</a>
          </nav>
          <ThemeSwitcher initialTheme={theme} />
        </header>
        {children}
      </body>
    </html>
  );
}
