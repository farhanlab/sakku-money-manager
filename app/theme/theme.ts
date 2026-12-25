import type { ThemeMode } from '../../core/data/api';

export type ResolvedTheme = 'Light' | 'Dark';

export function resolveTheme(theme: ThemeMode, systemPrefersDark: boolean): ResolvedTheme {
  if (theme === 'Dark') return 'Dark';
  if (theme === 'Light') return 'Light';
  return systemPrefersDark ? 'Dark' : 'Light';
}

export function systemPrefersDark(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  );
}

/** Pasang token tema gelap di <html> dan samakan warna browser bar. */
export function applyTheme(
  theme: ThemeMode,
  doc: Document = document,
  prefersDark: boolean = systemPrefersDark(),
): ResolvedTheme {
  const resolved = resolveTheme(theme, prefersDark);
  doc.documentElement.classList.toggle('dark', resolved === 'Dark');
  const meta = doc.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', resolved === 'Dark' ? '#141414' : '#FFF6E5');
  return resolved;
}
