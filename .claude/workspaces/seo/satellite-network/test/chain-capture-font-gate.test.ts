// chain-evidence-capture criterion 4: the capture's font gate refuses a
// package whose font file fails to decode in the live browser (manifest sha
// updated so every static check accepts it) and a valid font face the
// page's text never uses — at the real boundary, rendered dist plus
// `blepsis eval` on document.fonts.

import { describe, expect, test } from 'bun:test';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  assessFontEvidence,
  assertSiteFonts,
  type FontFaceEvidence
} from '../../../../workflow/scripts/capture-chain-evidence';
import {
  checkPackageRender,
  parseSitePackage,
  validateSitePackage,
  type SitePackageFont
} from '../../../../skills/_shared/libraries/site-design';
import { CONTACT_FIELD_PROFILES } from '../lib/satellite-vocabulary';
import { renderSitePackage } from '../../../../skills/dev-render-satellite/scripts/site-package-render';
import { serveStatic } from '../../../../skills/_shared/libraries/static-http.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const CHAIN_HOME = join(HERE, 'fixture-network', 'homepage-chain');
const SEED_SITE = join(CHAIN_HOME, 'seed', 'sites', 'site-2');
const SEED_PACKAGE = join(CHAIN_HOME, 'site-packages', 'site-2');
const SITE_ID = 'site-2';
const SITE_ROOT = 'siteRoot';

const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, 'utf8')) as T;

const fontEntry = (family: string, weight = 400, firstScreen = true): SitePackageFont => ({
  family,
  role: 'body',
  licence: 'OFL-1.1',
  licence_path: 'fonts/OFL.txt',
  files: [{ path: `fonts/x-${weight}-normal.woff2`, sha256: 'a'.repeat(64), first_screen: firstScreen, weight, style: 'normal' }]
});

const face = (status: string, family = 'Inter', weight = 400): FontFaceEvidence => ({ family, weight, style: 'normal', status });

describe('assessFontEvidence', () => {
  const fonts = [fontEntry('Inter')];
  test('loaded and used faces pass', () => {
    expect(assessFontEvidence(fonts, { faces: [face('loaded')], used: ['Inter', 'sans-serif'] })).toEqual([]);
  });
  test('a face that failed to decode refuses', () => {
    expect(assessFontEvidence(fonts, { faces: [face('error')], used: ['Inter', 'sans-serif'] }).length).toBeGreaterThan(0);
  });
  test('a face never applied refuses', () => {
    expect(assessFontEvidence(fonts, { faces: [face('unloaded')], used: ['Inter', 'sans-serif'] }).length).toBeGreaterThan(0);
  });
  test('a loaded face whose family no text uses refuses', () => {
    expect(assessFontEvidence(fonts, { faces: [face('loaded')], used: ['serif'] }).length).toBeGreaterThan(0);
  });
});

interface FixtureSite {
  siteRoot: string;
  packageDir: string;
  cleanup: () => void;
}

// One rendered site-2: seed tree plus the committed package, optionally
// rewritten by `mutatePackage` before render. Static package checks must
// pass so only the browser gate can refuse.
const fixtureSite = async (mutatePackage: (packageDir: string) => void): Promise<FixtureSite> => {
  const root = mkdtempSync(join(tmpdir(), 'chain-font-gate-'));
  const siteRoot = join(root, SITE_ROOT);
  cpSync(SEED_SITE, siteRoot, { recursive: true });
  const packageDir = join(siteRoot, '05-design-system', 'site-design');
  cpSync(SEED_PACKAGE, packageDir, { recursive: true });
  writeFileSync(join(siteRoot, '04-content', 'home-display.json'),
    JSON.stringify({ schema_version: 1, headline: { text: 'Font gate home', claims: [] }, lines: [] }) + '\n');
  mutatePackage(packageDir);
  const pkg = parseSitePackage(readFileSync(join(packageDir, 'manifest.json'), 'utf8'));
  const sitemap = readJson<{ pages: Array<{ page_kind: string; contact_pair?: { field_profile: string } }> }>(
    join(siteRoot, '03-ia', 'sitemap.json')
  );
  const contactProfile = CONTACT_FIELD_PROFILES.find(
    (profile) => profile.id === sitemap.pages.find((page) => page.page_kind === 'contact')?.contact_pair?.field_profile
  );
  expect(validateSitePackage(packageDir, [], contactProfile), 'mutated package still passes static checks').toEqual([]);
  expect(checkPackageRender(packageDir, pkg), 'mutated package renders').toEqual([]);
  const out = await renderSitePackage({
    siteId: SITE_ID,
    siteRoot,
    siteUrl: 'https://font-gate.example',
    seed: null,
    rendererVersion: '1.12.1',
    prepare: false
  });
  expect(out.pages.length).toBeGreaterThan(0);
  return { siteRoot, packageDir, cleanup: () => rmSync(root, { recursive: true, force: true }) };
};

const sha = (bytes: Buffer): string => createHash('sha256').update(bytes).digest('hex');

const gateThrows = async (fixture: FixtureSite, matcher: string): Promise<void> => {
  const dist = join(fixture.siteRoot, '07-build', 'dist');
  const server = await serveStatic(dist, null);
  try {
    await expect(assertSiteFonts({
      siteId: SITE_ID,
      packageDir: fixture.packageDir,
      pageUrls: [server.origin + '/']
    })).rejects.toThrow(matcher);
  } finally {
    await server.close();
  }
};

describe('font gate at the browser boundary', () => {
  test('a loaded font missing every visible glyph assigned to it refuses', async () => {
    const fixture = await fixtureSite((packageDir) => {
      const cssPath: string = join(packageDir, 'site.css');
      writeFileSync(cssPath, readFileSync(cssPath, 'utf8')
        + "\nbody, body * { font-family: serif !important; }"
        + "\nh1, h2, h3, h4, h5, h6 { font-family: 'Archivo' !important; }"
        + "\n.font-use-probe { font-family: 'Andada Pro' !important; }"
        + "\nbody::before { content: ' '; font-family: 'Andada Pro' !important; white-space: pre; }\n");
      const chromePath: string = join(packageDir, 'chrome.html');
      writeFileSync(chromePath, readFileSync(chromePath, 'utf8')
        .replace('</body>', '<p class="font-use-probe">汉字</p></body>'));
    });
    try {
      await gateThrows(fixture, 'Andada Pro');
    } finally {
      fixture.cleanup();
    }
  }, 180_000);

  test('a loaded fallback font with no visible text use refuses', async () => {
    const fixture = await fixtureSite((packageDir) => {
      const cssPath: string = join(packageDir, 'site.css');
      writeFileSync(cssPath, readFileSync(cssPath, 'utf8')
        + "\nbody, body * { font-family: serif, 'Andada Pro' !important; }"
        + "\nh1, h2, h3, h4, h5, h6 { font-family: 'Archivo' !important; }"
        + "\nbody::before { content: ' '; font-family: 'Andada Pro' !important; white-space: pre; }\n");
    });
    try {
      await gateThrows(fixture, 'Andada Pro');
    } finally {
      fixture.cleanup();
    }
  }, 180_000);

  test('a valid font the pages use passes the gate', async () => {
    const fixture = await fixtureSite(() => {});
    const dist = join(fixture.siteRoot, '07-build', 'dist');
    const server = await serveStatic(dist, null);
    try {
      await assertSiteFonts({ siteId: SITE_ID, packageDir: fixture.packageDir, pageUrls: [server.origin + '/'] });
    } finally {
      await server.close();
      fixture.cleanup();
    }
  }, 180_000);

  test('corrupt font bytes with a matching manifest sha refuse', async () => {
    const fixture = await fixtureSite((packageDir) => {
      const manifestPath = join(packageDir, 'manifest.json');
      const manifest = readJson<{ fonts: Array<{ files: Array<{ path: string; sha256: string }> }> }>(manifestPath);
      const fontPath = join(packageDir, manifest.fonts[0].files[0].path);
      const corrupt = Buffer.alloc(128, 0xde);
      writeFileSync(fontPath, corrupt);
      (manifest.fonts[0] as { files: Array<{ sha256: string }> }).files[0].sha256 = sha(corrupt);
      writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
    });
    try {
      await gateThrows(fixture, 'font');
    } finally {
      fixture.cleanup();
    }
  }, 180_000);

  test('a valid font face the page text never uses refuses', async () => {
    const fixture = await fixtureSite((packageDir) => {
      const manifestPath = join(packageDir, 'manifest.json');
      const manifest = readJson<{ fonts: unknown[] }>(manifestPath);
      const facePath = join(packageDir, 'fonts', 'unusedsans-latin-700-normal.woff2');
      const source = manifest.fonts[0] as { files: Array<{ path: string }> };
      cpSync(join(packageDir, source.files[0].path), facePath);
      manifest.fonts.push({
        family: 'Unused Sans',
        role: 'body',
        licence: 'OFL-1.1',
        licence_path: 'fonts/OFL.txt',
        files: [{
          path: 'fonts/unusedsans-latin-700-normal.woff2',
          sha256: sha(readFileSync(facePath)),
          weight: 700,
          style: 'normal',
          first_screen: true
        }]
      });
      writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
    });
    try {
      await gateThrows(fixture, 'Unused Sans');
    } finally {
      fixture.cleanup();
    }
  }, 180_000);
});
