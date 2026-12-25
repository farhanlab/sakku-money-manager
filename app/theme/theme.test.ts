import { afterEach, describe, expect, it } from 'vitest';
import { applyTheme, resolveTheme } from './theme';

describe('tema', () => {
  afterEach(() => {
    document.documentElement.classList.remove('dark');
    document.querySelector('meta[name="theme-color"]')?.remove();
  });

  it('resolveTheme mengikuti preferensi pengguna', () => {
    expect(resolveTheme('Light', true)).toBe('Light');
    expect(resolveTheme('Dark', false)).toBe('Dark');
    expect(resolveTheme('System', true)).toBe('Dark');
    expect(resolveTheme('System', false)).toBe('Light');
  });

  it('applyTheme memasang kelas dark dan warna browser bar', () => {
    const meta = document.createElement('meta');
    meta.setAttribute('name', 'theme-color');
    meta.setAttribute('content', '#FFF6E5');
    document.head.appendChild(meta);

    expect(applyTheme('Dark', document, false)).toBe('Dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(meta.getAttribute('content')).toBe('#141414');

    expect(applyTheme('Light', document, true)).toBe('Light');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(meta.getAttribute('content')).toBe('#FFF6E5');
  });
});
