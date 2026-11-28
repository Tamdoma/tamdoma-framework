import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'fs';
import path from 'path';
import { ASTRO_BASELINE, EMDASH_BASELINE } from '../../kit/astro-baseline.mjs';

const SKILL_ROOT = path.resolve(import.meta.dir, '..', '..');
const REPO_ROOT = path.resolve(import.meta.dir, '..', '..', '..', '..', '..');

const PATTERN_PACKAGE_PATH = path.join(
  SKILL_ROOT,
  'kit',
  'emdash',
  'pattern-package.emdash.json',
);
const WRANGLER_PIN_PATH = path.join(
  REPO_ROOT,
  '.claude',
  'skills',
  'dev-cf-workers-deploy',
  'data',
  'wrangler-emdash-version.txt',
);

const EXPECTED_KEYS = [
  'emdash',
  'emdashCloudflare',
  'astroCloudflare',
  'astroReact',
  'react',
  'reactDom',
  'wrangler',
  'tailwindcss',
  'tailwindcssVite',
] as const;

const patternPackage = JSON.parse(readFileSync(PATTERN_PACKAGE_PATH, 'utf8'));
const wranglerPin = readFileSync(WRANGLER_PIN_PATH, 'utf8').trim();

describe('EMDASH_BASELINE', () => {
  test('exposes exactly the nine expected keys', () => {
    expect(Object.keys(EMDASH_BASELINE).sort()).toEqual([...EXPECTED_KEYS].sort());
  });

  // production-compare criterion 4: tailwind joins the emdash baseline at
  // the astro baseline versions, so converted sites compile utility css.
  test('tailwind pins equal the astro baseline versions', () => {
    expect(EMDASH_BASELINE.tailwindcss).toBe(ASTRO_BASELINE.tailwindcss);
    expect(EMDASH_BASELINE.tailwindcssVite).toBe(ASTRO_BASELINE.tailwindcssVite);
  });

  test('every pin is an exact version with no range', () => {
    for (const key of EXPECTED_KEYS) {
      expect(EMDASH_BASELINE[key], key).toMatch(/^[0-9]+\.[0-9]+\.[0-9]+$/);
    }
  });

  test('emdash and @emdash-cms/cloudflare pins are equal', () => {
    expect(EMDASH_BASELINE.emdash).toBe(EMDASH_BASELINE.emdashCloudflare);
  });

  test('wrangler pin equals the dev-cf-workers-deploy pin file', () => {
    expect(EMDASH_BASELINE.wrangler).toBe(wranglerPin);
  });
});

describe('pattern-package.emdash.json', () => {
  test('dependency block holds exactly the emdash set at baseline versions', () => {
    expect(patternPackage.dependencies).toEqual({
      astro: ASTRO_BASELINE.astro,
      emdash: EMDASH_BASELINE.emdash,
      '@emdash-cms/cloudflare': EMDASH_BASELINE.emdashCloudflare,
      '@astrojs/cloudflare': EMDASH_BASELINE.astroCloudflare,
      '@astrojs/react': EMDASH_BASELINE.astroReact,
      react: EMDASH_BASELINE.react,
      'react-dom': EMDASH_BASELINE.reactDom,
      tailwindcss: EMDASH_BASELINE.tailwindcss,
      '@tailwindcss/vite': EMDASH_BASELINE.tailwindcssVite,
    });
  });

  test('devDependencies holds exactly wrangler at the baseline version', () => {
    expect(patternPackage.devDependencies).toEqual({
      wrangler: EMDASH_BASELINE.wrangler,
    });
  });

  test('file mentions @astrojs/sitemap nowhere', () => {
    expect(readFileSync(PATTERN_PACKAGE_PATH, 'utf8')).not.toContain('@astrojs/sitemap');
  });
});

// emdash-routes criterion 6 (fixed reference only): the sitemap route
// resolves entry paths from route-collections.json alone; the
// `/${collection}/{slug}` database-pattern fallback is gone.
describe('emdash sitemap record resolution', () => {
  const SITEMAP_PATTERN = path.join(
    SKILL_ROOT,
    'kit',
    'emdash',
    'pattern-emdash-sitemap-route.ts',
  );

  test('the pattern reads route-collections.json and has no collection-prefix fallback', () => {
    const source = readFileSync(SITEMAP_PATTERN, 'utf8');
    expect(source).toContain('route-collections.json');
    expect(source).not.toContain('`/${collection}/{slug}`');
  });
});

// emdash-header-parity criterion 8 (fixed references only; ownership prose
// is judged by human review, not regexes): the kit docs name the generated
// canonical host file the wrapper reads.
describe('emdash kit header ownership docs', () => {
  const KIT_README = path.join(SKILL_ROOT, 'kit', 'README.md');
  const QUICKREF = path.join(SKILL_ROOT, 'kit', 'quickref.md');

  test('kit README and quickref name canonical-host.json', () => {
    expect(readFileSync(KIT_README, 'utf8')).toContain('canonical-host.json');
    expect(readFileSync(QUICKREF, 'utf8')).toContain('canonical-host.json');
  });
});

// production-compare criterion 4: the kit emdash config's vite plugins equal
// the static template's, so a converted site compiles tailwind exactly like
// the static build did.
describe('emdash config vite plugin parity', () => {
  const EMDASH_CONFIG = path.join(SKILL_ROOT, 'kit', 'emdash', 'pattern-emdash-astro-config.mjs');
  const STATIC_TEMPLATE = path.join(SKILL_ROOT, 'kit', 'pattern-astro-config-template.mjs');

  function vitePluginsText(file: string): string {
    const src = readFileSync(file, 'utf8');
    const m = /vite\s*:\s*\{[^}]*plugins\s*:\s*\[([\s\S]*?)\]/.exec(src);
    return m === null ? '' : (m[1] as string).replace(/\s+/g, '');
  }

  test('emdash config vite plugins equal the static template vite plugins', () => {
    const emdashPlugins = vitePluginsText(EMDASH_CONFIG);
    const staticPlugins = vitePluginsText(STATIC_TEMPLATE);
    expect(emdashPlugins.length).toBeGreaterThan(0);
    expect(emdashPlugins).toBe(staticPlugins);
    expect(emdashPlugins).toContain('tailwindcss()');
  });
});
