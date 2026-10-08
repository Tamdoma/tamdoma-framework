const { describe, test, expect } = require('bun:test');
const fs = require('fs');
const os = require('os');
const path = require('path');

const { fileRoute, fileUrl, readUrlPolicy, formatPolicy } = require('./index.js');

const POLICY = { site: 'https://example.com', base: '/', trailing_slash: 'never', format: 'file' };

function originDir(record) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'file-route-'));
  if (record !== undefined) {
    fs.writeFileSync(path.join(dir, '.build-origin.json'), record);
  }
  return dir;
}

const VALID_RECORD = JSON.stringify({
  site: 'https://example.com',
  base: '/',
  format: 'file',
  trailing_slash: 'never',
  built_root: 'dist',
  build_id: 'x',
  built_at: '2026-01-01T00:00:00.000Z',
  routes: ['/'],
});

describe('fileRoute', () => {
  test('root index maps to /', () => {
    expect(fileRoute('index.html')).toBe('/');
  });

  test('directory-format file keeps the directory route with its slash', () => {
    expect(fileRoute('x/index.html')).toBe('/x/');
    expect(fileRoute('a/b/index.html')).toBe('/a/b/');
  });

  test('standalone html file keeps its filename route', () => {
    expect(fileRoute('x.html')).toBe('/x.html');
    expect(fileRoute('a/b.html')).toBe('/a/b.html');
  });

  test('backslashes tolerated on input', () => {
    expect(fileRoute('x\\index.html')).toBe('/x/');
  });
});

describe('fileUrl', () => {
  test('root file joins under base', () => {
    expect(fileUrl('index.html', POLICY)).toBe('https://example.com/');
  });

  test('standalone file under base path joins via new URL', () => {
    expect(fileUrl('x.html', { ...POLICY, base: '/docs' })).toBe('https://example.com/docs/x');
    expect(fileUrl('x.html', { ...POLICY, base: '/docs/' })).toBe('https://example.com/docs/x');
    expect(fileUrl('x.html', { ...POLICY, base: 'docs' })).toBe('https://example.com/docs/x');
  });

  test('index.html under a base path keeps the directory root', () => {
    expect(fileUrl('index.html', { ...POLICY, base: '/docs' })).toBe('https://example.com/docs/');
  });

  test('x/index.html shape route is /x/ before slash policy', () => {
    expect(fileUrl('x/index.html', { ...POLICY, trailing_slash: 'always' })).toBe('https://example.com/x/');
    expect(fileUrl('x/index.html', { ...POLICY, trailing_slash: 'ignore' })).toBe('https://example.com/x/');
  });

  test('trailing_slash never collapses /x/ to /x but / survives', () => {
    expect(fileUrl('x/index.html', { ...POLICY, format: 'directory', trailing_slash: 'never' })).toBe('https://example.com/x');
    expect(fileUrl('index.html', { ...POLICY, format: 'directory', trailing_slash: 'never' })).toBe('https://example.com/');
    expect(fileUrl('index.html', { ...POLICY, base: '/docs', format: 'directory', trailing_slash: 'never' })).toBe('https://example.com/docs/');
  });

  test('x.html keeps its shape under always and ignore', () => {
    expect(fileUrl('x.html', { ...POLICY, trailing_slash: 'always' })).toBe('https://example.com/x');
    expect(fileUrl('x.html', { ...POLICY, trailing_slash: 'ignore' })).toBe('https://example.com/x');
  });

  test('format file with never maps x/index.html to /x/index', () => {
    expect(fileUrl('x/index.html', POLICY)).toBe('https://example.com/x/index');
  });

  test('query and hash are stripped before projection', () => {
    expect(fileUrl('x.html?utm=1#top', POLICY)).toBe('https://example.com/x');
  });

  test('format is required and validated', () => {
    expect(() => fileUrl('x.html', { ...POLICY, format: 'bogus' })).toThrow(/invalid format/);
    expect(() => fileUrl('x.html', { ...POLICY, format: undefined })).toThrow(/invalid format/);
    expect(() => fileUrl('x.html', { ...POLICY, trailing_slash: 'sometimes' })).toThrow(/invalid trailing_slash/);
  });
});

describe('readUrlPolicy', () => {
  test('missing record yields SITEMAP_ORIGIN_MISSING', () => {
    const result = readUrlPolicy(originDir(undefined));
    expect(result.error.code).toBe('SITEMAP_ORIGIN_MISSING');
  });

  test('valid record yields the policy', () => {
    const result = readUrlPolicy(originDir(VALID_RECORD));
    expect(result.policy).toEqual({ site: 'https://example.com', base: '/', format: 'file', trailing_slash: 'never' });
  });

  test('bad json is malformed', () => {
    const result = readUrlPolicy(originDir('{ invalid json'));
    expect(result.error.code).toBe('SITEMAP_ORIGIN_MALFORMED');
  });

  test('bad site is malformed', () => {
    const bad = JSON.parse(VALID_RECORD);
    bad.site = 'not a url';
    expect(readUrlPolicy(originDir(JSON.stringify(bad))).error.code).toBe('SITEMAP_ORIGIN_MALFORMED');
    bad.site = 'ftp://example.com';
    expect(readUrlPolicy(originDir(JSON.stringify(bad))).error.code).toBe('SITEMAP_ORIGIN_MALFORMED');
  });

  test('missing format is malformed and names the field', () => {
    const bad = JSON.parse(VALID_RECORD);
    delete bad.format;
    const result = readUrlPolicy(originDir(JSON.stringify(bad)));
    expect(result.error.code).toBe('SITEMAP_ORIGIN_MALFORMED');
    expect(result.error.detail).toContain('format');
  });

  test('invalid format value is malformed', () => {
    const bad = JSON.parse(VALID_RECORD);
    bad.format = 'canonical';
    expect(readUrlPolicy(originDir(JSON.stringify(bad))).error.code).toBe('SITEMAP_ORIGIN_MALFORMED');
    bad.format = 42;
    expect(readUrlPolicy(originDir(JSON.stringify(bad))).error.code).toBe('SITEMAP_ORIGIN_MALFORMED');
  });

  test('missing trailing_slash is malformed and names the field', () => {
    const bad = JSON.parse(VALID_RECORD);
    delete bad.trailing_slash;
    const result = readUrlPolicy(originDir(JSON.stringify(bad)));
    expect(result.error.code).toBe('SITEMAP_ORIGIN_MALFORMED');
    expect(result.error.detail).toContain('trailing_slash');
  });

  test('invalid trailing_slash value is malformed', () => {
    const bad = JSON.parse(VALID_RECORD);
    bad.trailing_slash = 'sometimes';
    expect(readUrlPolicy(originDir(JSON.stringify(bad))).error.code).toBe('SITEMAP_ORIGIN_MALFORMED');
    bad.trailing_slash = null;
    expect(readUrlPolicy(originDir(JSON.stringify(bad))).error.code).toBe('SITEMAP_ORIGIN_MALFORMED');
  });
});

describe('formatPolicy', () => {
  test('exports the closed vocabularies', () => {
    const policy = formatPolicy();
    expect(policy.formats).toEqual(['file', 'directory', 'preserve']);
    expect(policy.slashes).toEqual(['always', 'never', 'ignore']);
  });
});
