import { describe, expect, test } from 'bun:test';
import { pageUrl } from './pattern-page-url.ts';

const SITE = 'https://example.com';

describe('pageUrl', () => {
  test('root index.html with base / becomes site root', () => {
    expect(pageUrl('/index.html', SITE, '/', true)).toBe('https://example.com/');
  });

  test('about.html strips .html at root base', () => {
    expect(pageUrl('/about.html', SITE, '/', true)).toBe('https://example.com/about');
  });

  test('nested .html strips extension', () => {
    expect(pageUrl('/services/cleaning.html', SITE, '/', true)).toBe(
      'https://example.com/services/cleaning',
    );
  });

  test('nested index.html with base / keeps /index', () => {
    expect(pageUrl('/guides/index.html', SITE, '/', true)).toBe(
      'https://example.com/guides/index',
    );
  });

  test('matching non-root base index.html becomes base root', () => {
    expect(pageUrl('/docs/index.html', SITE, '/docs', true)).toBe('https://example.com/docs/');
  });

  test('trailing-slash base normalizes before match', () => {
    expect(pageUrl('/docs/about.html', SITE, '/docs/', true)).toBe(
      'https://example.com/docs/about',
    );
  });

  test('site carrying base path still strips .html', () => {
    expect(pageUrl('/docs/about.html', 'https://example.com/docs/', '/docs', true)).toBe(
      'https://example.com/docs/about',
    );
  });

  test('percent-encoded path keeps encoding', () => {
    expect(pageUrl('/caf%C3%A9/menu.html', SITE, '/', true)).toBe(
      'https://example.com/caf%C3%A9/menu',
    );
  });

  test('uppercase path is kept verbatim', () => {
    expect(pageUrl('/About/Team.html', SITE, '/', true)).toBe(
      'https://example.com/About/Team',
    );
  });

  test('query and hash are stripped before transform', () => {
    expect(pageUrl('/about.html?utm=x#top', SITE, '/', true)).toBe(
      'https://example.com/about',
    );
  });

  test('extensionless path is unchanged', () => {
    expect(pageUrl('/about', SITE, '/', true)).toBe('https://example.com/about');
  });

  test('collision pair: /docs/index.html with base / is not base root', () => {
    expect(pageUrl('/docs/index.html', SITE, '/', true)).toBe(
      'https://example.com/docs/index',
    );
  });

  test('collision pair: /guide.html kept when isBuild is false', () => {
    expect(pageUrl('/guide.html', SITE, '/', false)).toBe('https://example.com/guide.html');
  });

  test('collision pair: /guide.html stripped when isBuild is true', () => {
    expect(pageUrl('/guide.html', SITE, '/', true)).toBe('https://example.com/guide');
  });

  test('empty base normalizes to /', () => {
    expect(pageUrl('/index.html', SITE, '', true)).toBe('https://example.com/');
  });

  test('empty site throws PAGE_URL_SITE_MISSING', () => {
    expect(() => pageUrl('/about', '', '/', true)).toThrow('PAGE_URL_SITE_MISSING');
  });
});
