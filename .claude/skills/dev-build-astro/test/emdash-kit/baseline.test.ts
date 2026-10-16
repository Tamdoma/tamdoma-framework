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
] as const;

const patternPackage = JSON.parse(readFileSync(PATTERN_PACKAGE_PATH, 'utf8'));
const wranglerPin = readFileSync(WRANGLER_PIN_PATH, 'utf8').trim();

describe('EMDASH_BASELINE', () => {
  test('exposes exactly the seven expected keys', () => {
    expect(Object.keys(EMDASH_BASELINE).sort()).toEqual([...EXPECTED_KEYS].sort());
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

// emdash-header-parity criterion 8: the kit docs attribute security headers
// and preview noindex to the Worker wrapper, and name canonical-host.json as
// the worker's canonical-host source (written by write-profile).
describe('emdash kit header ownership docs', () => {
  const KIT_README = path.join(SKILL_ROOT, 'kit', 'README.md');
  const QUICKREF = path.join(SKILL_ROOT, 'kit', 'quickref.md');

  test('kit README worker section names wrapper-owned headers and the canonical host file', () => {
    const text = readFileSync(KIT_README, 'utf8');
    expect(text).toMatch(/pattern-emdash-worker[\s\S]*?noindex/i);
    expect(text).toContain('canonical-host.json');
    expect(text).toMatch(/middleware[\s\S]{0,800}(media|Cache-Control)/i);
  });

  test('quickref states the worker owns security headers and preview noindex', () => {
    const text = readFileSync(QUICKREF, 'utf8');
    expect(text).toMatch(/worker[^\n]*security headers|security headers[^\n]*worker/i);
    expect(text).toMatch(/noindex/i);
  });
});
