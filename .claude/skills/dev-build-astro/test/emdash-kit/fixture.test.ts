import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'fs';
import path from 'path';
import { ASTRO_BASELINE, EMDASH_BASELINE } from '../../kit/astro-baseline.mjs';

const SITE_ROOT = path.resolve(import.meta.dir, 'site');
const PACKAGE_PATH = path.join(SITE_ROOT, 'package.json');
const LOCK_PATH = path.join(SITE_ROOT, 'bun.lock');
const SEED_FILL_PATH = path.join(SITE_ROOT, 'seed-fill.json');
const APPLIED_SEED_PATH = path.join(SITE_ROOT, 'seed', 'seed.json');

const pkg = JSON.parse(readFileSync(PACKAGE_PATH, 'utf8'));

const seedFill = JSON.parse(readFileSync(SEED_FILL_PATH, 'utf8'));
const appliedSeed = JSON.parse(readFileSync(APPLIED_SEED_PATH, 'utf8'));

describe('applied seed', () => {
  test('seed/seed.json deep-equals seed-fill.json', () => {
    expect(appliedSeed).toEqual(seedFill);
  });
});

// The dependency block the fixture pins: the EmDash baseline plus the astro
// core and the svelte pair the config pattern's svelte() integration needs.
const EXPECTED_DEPENDENCIES = {
  astro: ASTRO_BASELINE.astro,
  '@astrojs/svelte': ASTRO_BASELINE.svelte,
  svelte: ASTRO_BASELINE.svelteFramework,
  emdash: EMDASH_BASELINE.emdash,
  '@emdash-cms/cloudflare': EMDASH_BASELINE.emdashCloudflare,
  '@astrojs/cloudflare': EMDASH_BASELINE.astroCloudflare,
  '@astrojs/react': EMDASH_BASELINE.astroReact,
  react: EMDASH_BASELINE.react,
  'react-dom': EMDASH_BASELINE.reactDom,
  tailwindcss: EMDASH_BASELINE.tailwindcss,
  '@tailwindcss/vite': EMDASH_BASELINE.tailwindcssVite,
  // src/utils/markdown.ts imports marked; declared explicitly at the exact
  // version bun.lock hoists for @emdash-cms/admin rather than left transitive.
  marked: '17.0.6',
} as const;

const EXPECTED_DEV_DEPENDENCIES = {
  wrangler: EMDASH_BASELINE.wrangler,
} as const;

interface BunLockfile {
  workspaces: Record<string, { dependencies?: Record<string, string>; devDependencies?: Record<string, string> }>;
  packages: Record<string, [string, ...unknown[]]>;
}

/** bun.lock is JSONC (comments and trailing commas); parse with the JSON5 reader. */
const lock = Bun.JSON5.parse(readFileSync(LOCK_PATH, 'utf8')) as BunLockfile;

describe('fixture package.json', () => {
  test('dependencies equal the baseline-derived map exactly', () => {
    expect(pkg.dependencies).toEqual(EXPECTED_DEPENDENCIES);
  });

  test('devDependencies equal the baseline-derived map exactly', () => {
    expect(pkg.devDependencies).toEqual(EXPECTED_DEV_DEPENDENCIES);
  });

  test('engines.node equals the baseline', () => {
    expect(pkg.engines.node).toBe(ASTRO_BASELINE.nodeEngine);
  });
});

describe('fixture bun.lock', () => {
  test('workspace manifest mirrors package.json pins', () => {
    const root = lock.workspaces[''];
    expect(root.dependencies).toEqual(EXPECTED_DEPENDENCIES);
    expect(root.devDependencies).toEqual(EXPECTED_DEV_DEPENDENCIES);
  });

  for (const [name, version] of Object.entries(EXPECTED_DEPENDENCIES)) {
    test('lockfile resolves ' + name + ' to exactly ' + version, () => {
      const entry = lock.packages[name];
      expect(entry, name).toBeDefined();
      expect(entry[0], name).toBe(name + '@' + version);
    });
  }

  test('lockfile resolves wrangler to exactly the baseline pin', () => {
    const entry = lock.packages['wrangler'];
    expect(entry).toBeDefined();
    expect(entry[0]).toBe('wrangler@' + EXPECTED_DEV_DEPENDENCIES.wrangler);
  });
});
