import { describe, expect, test } from 'bun:test';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';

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

// The per-site design spec design-prep writes at
// <artifact_root>/00-network/homepage-design-specs/<site>.yaml; bookkeeping
// fields are the ones the plant aligns the copied manifest to.
const destSpec = (siteRoot: string, fields: Record<string, unknown>): void => {
  const specsDir = join(dirname(siteRoot), '00-network', 'homepage-design-specs');
  mkdirSync(specsDir, { recursive: true });
  const lines = ['unit: site', `site_id: ${basename(siteRoot)}`];
  for (const [key, value] of Object.entries(fields)) lines.push(`${key}: ${value === null ? 'null' : String(value)}`);
  writeFileSync(join(specsDir, `${basename(siteRoot)}.yaml`), lines.join('\n') + '\n');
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
  writeFileSync(join(pkg, 'fonts', 'licence.txt'), 'SIL OFL 1.1');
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
      family: 'Inter', role: 'body', licence: 'OFL-1.1', licence_path: 'fonts/licence.txt',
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
        'fonts/licence.txt',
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

  test('cycle and repair_cycle_id align to the destination spec when it carries them', () => {
    const dir = mkdtempSync(join(tmpdir(), 'lookalike-'));
    try {
      const src = join(dir, 'site-1');
      const dst = join(dir, 'site-2');
      sourceSite(src);
      destSite(dst, ['home', 'about']);
      // The source manifest is cycle 1 with no stamp; the destination spec
      // is a later-cycle one. The planted manifest must read the spec's
      // values, mirroring the worker contract, or the save check's spec
      // agreement rule would refuse the plant.
      destSpec(dst, { cycle: 5, revision: 1, repairs_used: 0, repair_cycle_id: 'c5' });
      instantiatePlantedLookalike(src, dst);
      const manifest = JSON.parse(readFileSync(join(dst, PACKAGE, 'manifest.json'), 'utf8')) as Record<string, unknown>;
      expect(manifest.cycle).toBe(5);
      expect(manifest.repair_cycle_id).toBe('c5');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('a spec null stamp overwrites the copied stamp; absent keys keep the copied value', () => {
    const dir = mkdtempSync(join(tmpdir(), 'lookalike-'));
    try {
      const src = join(dir, 'site-1');
      const dst = join(dir, 'site-2');
      sourceSite(src);
      // The source spent its repair inside cycle c3: cycle 1 manifest
      // carrying a c3 stamp, the shape a re-planted post-repair package has.
      const srcManifestPath = join(src, PACKAGE, 'manifest.json');
      const srcManifest = JSON.parse(readFileSync(srcManifestPath, 'utf8')) as Record<string, unknown>;
      writeFileSync(srcManifestPath, JSON.stringify({ ...srcManifest, repair_cycle_id: 'c3' }));
      destSite(dst, ['home', 'about']);
      destSpec(dst, { revision: 1, repairs_used: 0, repair_cycle_id: null });
      instantiatePlantedLookalike(src, dst);
      const nulled = JSON.parse(readFileSync(join(dst, PACKAGE, 'manifest.json'), 'utf8')) as Record<string, unknown>;
      expect(nulled.repair_cycle_id).toBeNull();
      // cycle is absent from the spec, so the copied value keeps.
      expect(nulled.cycle).toBe(srcManifest.cycle);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('without a spec the copied cycle and stamp keep unchanged', () => {
    const dir = mkdtempSync(join(tmpdir(), 'lookalike-'));
    try {
      const src = join(dir, 'site-1');
      const dst = join(dir, 'site-2');
      sourceSite(src);
      destSite(dst, ['home', 'about']);
      instantiatePlantedLookalike(src, dst);
      const manifest = JSON.parse(readFileSync(join(dst, PACKAGE, 'manifest.json'), 'utf8')) as Record<string, unknown>;
      const srcManifest = JSON.parse(readFileSync(join(src, PACKAGE, 'manifest.json'), 'utf8')) as Record<string, unknown>;
      expect(manifest.cycle).toBe(srcManifest.cycle);
      expect(manifest.repair_cycle_id).toBeUndefined();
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
