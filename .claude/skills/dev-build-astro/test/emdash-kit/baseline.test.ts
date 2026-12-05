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
});
