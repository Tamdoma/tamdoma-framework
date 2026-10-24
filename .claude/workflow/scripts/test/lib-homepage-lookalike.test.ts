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
import { instantiatePlantedLookalike } from '../lib/homepage-lookalike';

const sha = (content: string): string => createHash('sha256').update(content).digest('hex');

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
