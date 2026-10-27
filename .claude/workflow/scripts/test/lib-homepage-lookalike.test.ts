import { describe, expect, test } from 'bun:test';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Planted look-alike instantiation rule (plan D8): the recorder shares this
// library. Site-1's whole 05-design-system/site-design/ package copies
// byte-for-byte onto site-2; the copied manifest resets revision,
// repairs_used and acceptance while keeping direction and every other field.
import { instantiatePlantedLookalike } from '../lib/homepage-lookalike';

const PACKAGE = join('05-design-system', 'site-design');

// A minimal destination site root: a sitemap declaring the page kinds the
// package must cover (the precondition's input).
const destSite = (root: string, kinds: string[]): void => {
  mkdirSync(join(root, '03-ia'), { recursive: true });
  writeFileSync(join(root, '03-ia', 'sitemap.json'), JSON.stringify({
    pages: kinds.map((kind, index) => ({ slug: 'p' + String(index), url_path: '/' + kind, page_kind: kind })),
  }));
};

// A minimal but schema-valid site design package under <root>/05-design-system/site-design.
const sourceSite = (root: string): void => {
  const pkg = join(root, PACKAGE);
  mkdirSync(join(pkg, 'templates'), { recursive: true });
  mkdirSync(join(pkg, 'fonts'), { recursive: true });
  writeFileSync(join(pkg, 'templates', 'home.html'), '<main><h1>{{page.title}}</h1>{{{body}}}</main>');
  writeFileSync(join(pkg, 'templates', 'about.html'), '<main>{{{body}}}</main>');
  writeFileSync(join(pkg, 'chrome.html'), '<html><body>{{{nav}}}{{{body}}}</body></html>');
  writeFileSync(join(pkg, 'site.css'), 'main { color: var(--ink); }');
  writeFileSync(join(pkg, 'logo.svg'), '<svg viewBox="0 0 10 10"></svg>');
  writeFileSync(join(pkg, 'mark.svg'), '<svg viewBox="0 0 4 4"></svg>');
  writeFileSync(join(pkg, 'licence.txt'), 'SIL OFL 1.1');
  writeFileSync(join(pkg, 'fonts', 'inter-latin-400-normal.woff2'), 'woff2-bytes');
  writeFileSync(join(pkg, 'manifest.json'), JSON.stringify({
    manifest_version: 2,
    cycle: 1,
    revision: 4,
    repairs_used: 1,
    theme_mode: 'light',
    direction: 'fixture direction',
    palette: { light: { surface: { base: '#fafafa' } } },
    fonts: [{
      family: 'Inter', role: 'body', licence: 'OFL-1.1', licence_path: 'licence.txt',
      files: [{ path: 'fonts/inter-latin-400-normal.woff2', sha256: 'abc', first_screen: true }],
    }],
    templates: { home: 'templates/home.html', about: 'templates/about.html' },
    chrome: 'chrome.html',
    stylesheet: 'site.css',
    logo: 'logo.svg',
    mark: 'mark.svg',
    acceptance: { design_hash: 'abc' },
  }));
};

describe('instantiatePlantedLookalike', () => {
  test('byte-copies the package and rewrites revision/repairs_used/acceptance in the copied manifest', () => {
    const dir = mkdtempSync(join(tmpdir(), 'lookalike-'));
    try {
      const src = join(dir, 'site-1');
      const dst = join(dir, 'site-2');
      sourceSite(src);
      destSite(dst, ['home', 'about']);
      const result = instantiatePlantedLookalike(src, dst);
      const srcPkg = join(src, PACKAGE);
      const dstPkg = join(dst, PACKAGE);
      for (const rel of [
        'templates/home.html',
        'templates/about.html',
        'chrome.html',
        'site.css',
        'logo.svg',
        'mark.svg',
        'licence.txt',
        'fonts/inter-latin-400-normal.woff2',
      ]) {
        expect(readFileSync(join(dstPkg, rel), 'utf8')).toBe(readFileSync(join(srcPkg, rel), 'utf8'));
        expect(result.written).toContain(rel);
      }
      expect(result.written).toContain('manifest.json');
      const manifest = JSON.parse(readFileSync(join(dstPkg, 'manifest.json'), 'utf8')) as Record<string, unknown>;
      const srcManifest = JSON.parse(readFileSync(join(srcPkg, 'manifest.json'), 'utf8')) as Record<string, unknown>;
      expect(manifest.revision).toBe(1);
      expect(manifest.repairs_used).toBe(0);
      expect(manifest.acceptance).toBeNull();
      for (const key of Object.keys(srcManifest)) {
        if (key === 'revision' || key === 'repairs_used' || key === 'acceptance') continue;
        expect(manifest[key]).toEqual(srcManifest[key]);
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('honours the caller revision and replaces a stale destination package tree', () => {
    const dir = mkdtempSync(join(tmpdir(), 'lookalike-'));
    try {
      const src = join(dir, 'site-1');
      const dst = join(dir, 'site-2');
      sourceSite(src);
      destSite(dst, ['home']);
      mkdirSync(join(dst, PACKAGE), { recursive: true });
      writeFileSync(join(dst, PACKAGE, 'stale.txt'), 'leftover');
      const result = instantiatePlantedLookalike(src, dst, 3);
      const dstPkg = join(dst, PACKAGE);
      expect((JSON.parse(readFileSync(join(dstPkg, 'manifest.json'), 'utf8')) as { revision: number }).revision).toBe(3);
      expect(result.written).not.toContain('stale.txt');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('refuses when the destination sitemap kinds exceed the source templates, naming the kinds', () => {
    const dir = mkdtempSync(join(tmpdir(), 'lookalike-'));
    try {
      const src = join(dir, 'site-1');
      const dst = join(dir, 'site-2');
      sourceSite(src);
      destSite(dst, ['home', 'topn_list', 'comparison']);
      expect(() => instantiatePlantedLookalike(src, dst)).toThrow('planted precondition');
      expect(() => instantiatePlantedLookalike(src, dst)).toThrow('topn_list');
      expect(() => instantiatePlantedLookalike(src, dst)).toThrow('comparison');
      // Nothing was written: a failed precondition leaves no partial package.
      expect(existsSync(join(dst, PACKAGE, 'manifest.json'))).toBe(false);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
