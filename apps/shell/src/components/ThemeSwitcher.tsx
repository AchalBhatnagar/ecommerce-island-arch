'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';

type Theme = 'theme-classic' | 'theme-modern';

const COOKIE_NAME = 'rimss-theme';
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 1 year in seconds

type Props = {
  // Passed from layout.tsx (server-resolved). Used as initial state.
  // Prevents useState(DEFAULT) from guessing wrong on first paint.
  initialTheme: Theme;
};

function writeCookie(theme: Theme): void {
  // httpOnly: false — we write from client intentionally.
  // SameSite=Lax — correct for same-origin navigation.
  // Secure flag set in middleware for production; here we match that.
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = [
    `${COOKIE_NAME}=${theme}`,
    `Path=/`,
    `Max-Age=${COOKIE_MAX_AGE}`,
    `SameSite=Lax`,
    secure,
  ].join('; ');
}

function applyTheme(theme: Theme): void {
  // ONLY DOM operation: swap body class.
  // All visual change is CSS. No style.setProperty().
  document.body.classList.remove('theme-classic', 'theme-modern');
  document.body.classList.add(theme);
}

export function ThemeSwitcher({ initialTheme }: Props) {
  const [theme, setTheme] = useState<Theme>(initialTheme);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const toggle = () => {
    const next: Theme = theme === 'theme-classic' ? 'theme-modern' : 'theme-classic';

    // 1. Immediate visual update — CSS class swap (< 1ms, zero layout thrash).
    applyTheme(next);
    setTheme(next);

    // 2. Persist to cookie — SSR picks this up on next hard navigation.
    writeCookie(next);

    // 3. Soft refresh — re-runs Server Components with the new cookie so
    //    the Next.js router cache reflects the correct theme.
    //    useTransition marks this as non-urgent — UI stays responsive.
    startTransition(() => {
      router.refresh();
    });
  };

  const nextLabel = theme === 'theme-classic' ? 'Modern' : 'Classic';

  return (
    <button
      className="theme-switcher"
      onClick={toggle}
      disabled={isPending}
      aria-label={`Switch to ${nextLabel} theme`}
      title={`Switch to ${nextLabel} theme`}
      aria-busy={isPending}
    >
      <span className="theme-switcher__label t-label-xs">
        {isPending ? '…' : nextLabel}
      </span>
      <span className="theme-switcher__icon" aria-hidden="true">
        {theme === 'theme-classic' ? '◐' : '◑'}
      </span>
    </button>
  );
}
