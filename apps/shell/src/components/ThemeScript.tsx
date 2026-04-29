// Server Component — renders an inline <script> tag.
// No 'use client'. No hooks. Pure SSR output.

type Props = {
  defaultTheme: 'theme-classic' | 'theme-modern';
  cookieName:   string;
};

// This function is serialised to a string and injected as an inline script.
// It MUST be self-contained: no imports, no external references.
// It runs synchronously before first paint — keep it minimal.
function buildThemeScript(defaultTheme: string, cookieName: string): string {
  return `
(function() {
  var VALID = ['theme-classic', 'theme-modern'];
  var DEFAULT = '${defaultTheme}';
  var COOKIE = '${cookieName}';

  // Fast path: SSR already set the correct class — do nothing.
  // This is the path for all return visits.
  var bodyClass = document.body.className;
  if (bodyClass === 'theme-classic' || bodyClass === 'theme-modern') return;

  // Slow path: first visit, no cookie yet, SSR used DEFAULT_THEME.
  // Check localStorage for a previously saved preference.
  var preferred;
  try {
    var stored = localStorage.getItem(COOKIE);
    if (stored && VALID.indexOf(stored) !== -1) preferred = stored;
  } catch(e) {}

  var theme = preferred || DEFAULT;

  // Apply only if different from what SSR rendered.
  if (theme !== bodyClass) {
    document.body.className = theme;
  }
})();
`.trim();
}

export function ThemeScript({ defaultTheme, cookieName }: Props) {
  return (
    <script
      // dangerouslySetInnerHTML is correct here — this is intentional inline JS.
      // The content is fully controlled server-side. No user input reaches this.
      dangerouslySetInnerHTML={{
        __html: buildThemeScript(defaultTheme, cookieName),
      }}
    />
  );
}
