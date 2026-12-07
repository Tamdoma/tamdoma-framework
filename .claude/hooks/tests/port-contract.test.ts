import { describe, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const ASTRO_CONFIGS = [
  ['.claude/skills/dev-build-astro/test/mpa-navigation/playwright.config.ts', 'MPA_BASE_URL', /:4333\b/],
  ['.claude/skills/dev-build-astro/test/lead-trigger/playwright.config.ts', 'LEAD_BASE_URL', /:4334\b/],
  ['.claude/skills/dev-build-astro/test/hero-small-h1/playwright.config.ts', 'HERO_BASE_URL', /:4335\b/],
  ['.claude/skills/dev-build-astro/test/action-activation/playwright.config.ts', 'ACTION_BASE_URL', /:4336\b/],
] as const;

describe('astro playwright configs require an allocated URL', () => {
  for (const [rel, envName, fixedPort] of ASTRO_CONFIGS) {
    test(rel + ' fails without ' + envName + ' and keeps no fixed fallback', () => {
      const env = { ...process.env };
      delete env[envName];
      const res = spawnSync('bun', ['-e', `await import('${path.join(ROOT, rel)}').catch(e => { console.error(e.message); process.exit(7) })`], {
        cwd: ROOT, env, encoding: 'utf8', timeout: 30000,
      });
      const out = (res.stdout ?? '') + (res.stderr ?? '');
      expect(res.status, 'config imported without ' + envName).not.toBe(0);
      expect(out).toContain(envName);
    });
    test(rel + ' exported baseURL equals ' + envName + ' with no fixed port', () => {
      const url = 'http://127.0.0.1:49999';
      const res = spawnSync('bun', ['-e',
        `const m = await import('${path.join(ROOT, rel)}'); console.log(m.default.use.baseURL)`], {
        cwd: ROOT, env: { ...process.env, [envName]: url }, encoding: 'utf8', timeout: 30000,
      });
      const out = (res.stdout ?? '') + (res.stderr ?? '');
      expect(res.status, out).toBe(0);
      expect(out).toContain(url);
      expect(out).not.toMatch(fixedPort);
    });
  }
});
