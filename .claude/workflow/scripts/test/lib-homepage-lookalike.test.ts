import { describe, expect, test } from 'bun:test';
import { createHash } from 'node:crypto';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { dump as dumpYaml } from 'js-yaml';
import Ajv2020 from 'ajv/dist/2020';
import { stampTokensFile } from '../../../skills/design-create-design-system/scripts/verify-token-contrast';
import { parseTokensYaml } from '../../../skills/dev-render-satellite/scripts/tokens-css';

// Planted look-alike instantiation rule (design leaf architecture, S3): the
// command and the spine share this library. Site-1's composition, CSS and
// font bytes are copied verbatim; the palette is replaced by the committed
// override; the manifest resets revision/acceptance. Red until
// lib/homepage-lookalike.ts exists.
import { instantiatePlantedLookalike, ensurePlantedPhotoSlots } from '../lib/homepage-lookalike';

const sha = (content: string): string => createHash('sha256').update(content).digest('hex');

// Minimal destination site root: sitemap with a home slug, one home.md body
// block, an empty photos.json — the seed's shape when the model bound a
// photo slot (G15's {{photo.hero}} failure).
const destSite = (root: string): void => {
  mkdirSync(join(root, '03-ia'), { recursive: true });
  writeFileSync(join(root, '03-ia', 'sitemap.json'), JSON.stringify({
    pages: [
      { slug: 'home', url_path: '/' },
      { slug: 'services', url_path: '/services' },
    ],
  }));
  mkdirSync(join(root, '04-content', 'pages'), { recursive: true });
  writeFileSync(join(root, '04-content', 'pages', 'home.md'),
    '---\nslug: home\nkind: home\nurl_path: /\ntitle: T\nmeta_description: D\n---\n\nBody text here.\n\n## Services\n\nSection text.\n');
  mkdirSync(join(root, '06-images'), { recursive: true });
  writeFileSync(join(root, '06-images', 'photos.json'), JSON.stringify({ _schema_version: '1.0.0', entries: [], _content_hashes: {} }));
};

const sourceDesign = (root: string): void => {
  mkdirSync(join(root, 'fonts'), { recursive: true });
  writeFileSync(join(root, 'home.html'), '<section><h1>{{display.headline}}</h1><p>{{copy.opening}}</p></section>');
  writeFileSync(join(root, 'home.css'), 'section { color: var(--ink); }');
  writeFileSync(join(root, 'fonts', 'inter-400.woff2'), 'woff2-bytes');
  writeFileSync(join(root, 'licence.txt'), 'SIL OFL 1.1');
  writeFileSync(join(root, 'manifest.json'), JSON.stringify({
    manifest_version: 1,
    direction: 'fixture direction',
    palette: { ink: '#111111', paper: '#fafafa' },
    fonts: [{
      family: 'Inter', role: 'body', fallback: 'sans-serif', source: 'fontsource',
      version: 'v1', licence: 'OFL-1.1', licence_path: 'licence.txt',
      files: [{ path: 'fonts/inter-400.woff2', sha256: sha('woff2-bytes') }],
    }],
    revision: 1,
    repairs_used: 0,
    acceptance: { design_hash: 'abc', build_record_hash: 'def', review_record: '08-review/repairs.json' },
  }));
};

describe('instantiatePlantedLookalike', () => {
  test('copies composition/css/fonts verbatim and rewrites palette and acceptance fields', () => {
    const dir = mkdtempSync(join(tmpdir(), 'lookalike-'));
    try {
      const src = join(dir, 'src');
      const dst = join(dir, 'dst');
      sourceDesign(src);
      const palette = { ink: '#222266', paper: '#fffef2' };
      const result = instantiatePlantedLookalike({ srcDesignDir: src, dstDesignDir: dst, paletteOverride: palette, revision: 1 });

      for (const rel of ['home.html', 'home.css', 'fonts/inter-400.woff2', 'licence.txt']) {
        expect(readFileSync(join(dst, rel), 'utf8')).toBe(readFileSync(join(src, rel), 'utf8'));
      }
      const manifest = JSON.parse(readFileSync(join(dst, 'manifest.json'), 'utf8'));
      expect(manifest.palette).toEqual(palette);
      expect(manifest.revision).toBe(1);
      expect(manifest.repairs_used).toBe(0);
      expect(manifest.acceptance).toBeNull();
      expect(manifest.fonts[0].files[0].sha256).toBe(sha('woff2-bytes'));
      expect(result.written.sort()).toEqual(['fonts/inter-400.woff2', 'home.css', 'home.html', 'licence.txt', 'manifest.json'].sort());
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('plants the photo slots the source design binds so the precondition holds', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'lookalike-photo-'));
    try {
      const src = join(dir, 'src');
      sourceDesign(src);
      // The model-bound hero photo site-2 cannot satisfy on its own.
      writeFileSync(join(src, 'home.html'),
        '<section><h1>{{display.headline}}</h1><img src="{{photo.hero}}" alt="{{photo.hero.alt}}"><p>{{copy.opening}}</p></section>');
      const siteRoot = join(dir, 'site-2');
      destSite(siteRoot);
      const { remap, planted } = await ensurePlantedPhotoSlots({ siteRoot, srcDesignDir: src, bindingRemap: {} });
      expect(planted).toEqual(['06-images/pages/home/planted-hero.jpg']);
      expect(remap).toEqual({}); // hero is a legal target everywhere
      const photos = JSON.parse(readFileSync(join(siteRoot, '06-images', 'photos.json'), 'utf8'));
      expect(photos.entries).toEqual([{ file: 'planted-hero.jpg', page: 'home', placement: 'hero-image', target: 'hero', decorative: true }]);
      expect(typeof photos._content_hashes.home).toBe('string');

      // The instantiation now holds: the precondition sees the planted slot.
      const dst = join(dir, 'dst');
      const palette = { ink: '#222266', paper: '#fffef2' };
      const result = instantiatePlantedLookalike({
        srcDesignDir: src,
        dstDesignDir: dst,
        paletteOverride: palette,
        revision: 1,
        bindingRemap: remap,
        precondition: {
          copyGroupIds: [null],
          displayLineCount: 1,
          hasDisplay: true,
          navIds: new Set(['home']),
          routeSlugs: new Set(['home']),
          photoSlots: new Set(['hero']),
        },
      });
      expect(result.written).toContain('home.html');
      expect(readFileSync(join(dst, 'home.html'), 'utf8')).toContain('{{photo.hero}}');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('remaps a bound photo id the destination catalog cannot serve onto hero', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'lookalike-photo-'));
    try {
      const src = join(dir, 'src');
      sourceDesign(src);
      writeFileSync(join(src, 'home.html'),
        '<section><h1>{{display.headline}}</h1><img src="{{photo.foreign-zone}}" alt="x"><p>{{copy.opening}}</p></section>');
      const siteRoot = join(dir, 'site-2');
      destSite(siteRoot);
      const { remap, planted } = await ensurePlantedPhotoSlots({ siteRoot, srcDesignDir: src, bindingRemap: {} });
      expect(remap['photo.foreign-zone']).toBe('photo.hero');
      expect(planted).toEqual(['06-images/pages/home/planted-hero.jpg']);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('is a no-op when the source binds no photo tokens', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'lookalike-photo-'));
    try {
      const src = join(dir, 'src');
      sourceDesign(src);
      const siteRoot = join(dir, 'site-2');
      destSite(siteRoot);
      const { remap, planted } = await ensurePlantedPhotoSlots({ siteRoot, srcDesignDir: src, bindingRemap: { 'copy.opening': 'copy.opening' } });
      expect(planted).toEqual([]);
      expect(remap).toEqual({ 'copy.opening': 'copy.opening' });
      expect(JSON.parse(readFileSync(join(siteRoot, '06-images', 'photos.json'), 'utf8')).entries).toEqual([]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('committed planted palette dump passes the tokens.yaml stamp contract and the renderer drift schema', async () => {
    // site-dist.ts writes tokens.yaml as dumpYaml(manifest.palette); a flat
    // {ink,paper,accent} override HALTs the build (run Xs7s8b), and a dark-only
    // semantic block HALTs the image bootstrap on the renderer's
    // satellite-tokens schema (run XUXsIZ: /semantic/colors must have 'light').
    // The committed override must therefore be a full satellite-tokens object.
    const palettePath = resolve(import.meta.dir, '../../../workspaces/seo/satellite-network/test/fixture-network/homepage-chain/planted/palette.json');
    const palette = JSON.parse(readFileSync(palettePath, 'utf8'));
    const dir = mkdtempSync(join(tmpdir(), 'planted-tokens-'));
    try {
      const tokensPath = join(dir, 'tokens.yaml');
      writeFileSync(tokensPath, dumpYaml(palette, { sortKeys: true, noRefs: true }));
      expect(() => stampTokensFile(tokensPath)).not.toThrow();
      const parsed = parseTokensYaml(readFileSync(tokensPath, 'utf8'));
      expect(['light', 'dark', 'both']).toContain(parsed.themeMode);

      const schemaPath = resolve(import.meta.dir, '../../../workspaces/seo/satellite-network/schemas/satellite-tokens.schema.json');
      const schema = JSON.parse(readFileSync(schemaPath, 'utf8'));
      const ajv = new Ajv2020({ allErrors: true, strict: false });
      const validate = ajv.compile(schema);
      expect(validate(palette)).toBe(true);

      // The audited build no longer halts on the declared pair table (G8
      // fix); the committed palette still satisfies every pair in both
      // schemes, so the negative input stays audit-measurable.
      const { checkSatellitePairs } = await import('../../../skills/test-audit-satellite-network/scripts/contrast-core');
      const { load: loadYaml } = await import('js-yaml');
      const yaml = loadYaml(dumpYaml(palette, { sortKeys: true, noRefs: true })) as import('../../../skills/test-audit-satellite-network/scripts/contrast-core').YamlValue;
      expect(checkSatellitePairs(yaml)).toEqual([]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('rejects an override that equals the source palette', () => {
    const dir = mkdtempSync(join(tmpdir(), 'lookalike-'));
    try {
      const src = join(dir, 'src');
      sourceDesign(src);
      const same = { ink: '#111111', paper: '#fafafa' };
      expect(() => instantiatePlantedLookalike({ srcDesignDir: src, dstDesignDir: join(dir, 'dst'), paletteOverride: same, revision: 1 })).toThrow();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
