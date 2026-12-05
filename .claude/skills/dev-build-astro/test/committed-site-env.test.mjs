import { describe, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { createFixtureRoot } from '../../_shared/libraries/fixture-install/index.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const skillDir = path.resolve(here, '..');
const ORIGIN = path.join(here, 'version-migration', 'origin-migrated');
const CANONICAL = 'https://canonical-fixture.example';

const run = (cmd, args, opts = {}) =>
  spawnSync(cmd, args, { encoding: 'utf8', ...opts });

// Replays the project's tracked set through a real git commit + clone so the
// copy carries exactly the files a fresh clone would. `.env.production`
// survives the clone only when the gitignore whitelist admits it.
const gitCloneTrackedFiles = (sourceDir) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'tracked-clone-'));
  const repo = path.join(root, 'repo');
  const clone = path.join(root, 'clone');
  fs.cpSync(sourceDir, repo, { recursive: true });
  for (const args of [
    ['init', '-q'],
    ['add', '-A'],
    ['-c', 'user.email=t@t', '-c', 'user.name=t', 'commit', '-qm', 'seed'],
    ['clone', '-q', repo, clone],
  ]) {
    const res = run('git', args, { cwd: args[0] === 'clone' ? root : repo });
    if (res.status !== 0) {
      throw new Error(`git ${args[0]} failed: ${res.stderr.trim()}`);
    }
  }
  return { root, clone };
};

const envFilesIn = (dir) => {
  const found = [];
  const walk = (cur) => {
    for (const ent of fs.readdirSync(cur, { withFileTypes: true })) {
      if (ent.isDirectory() && (ent.name === 'node_modules' || ent.name === 'dist' || ent.name === '.git')) continue;
      const full = path.join(cur, ent.name);
      if (ent.isDirectory()) walk(full);
      else if (ent.isFile() && (ent.name === '.env' || ent.name.startsWith('.env.'))) found.push(path.relative(dir, full));
    }
  };
  walk(dir);
  return found.sort();
};

const UNIGNORED = '.env.production';

describe('criterion 1: pattern-gitignore whitelists .env.production', () => {
  test('.env.production is unignored while .env/.env.local/.env.production.local stay ignored', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'gitignore-check-'));
    try {
      fs.writeFileSync(path.join(root, '.gitignore'),
        '.env*\n' + fs.readFileSync(path.join(skillDir, 'kit', 'pattern-gitignore'), 'utf8'));
      run('git', ['init', '-q'], { cwd: root });
      for (const file of ['.env', '.env.local', '.env.production.local']) {
        const res = run('git', ['check-ignore', file], { cwd: root });
        expect(`${file} ignored (exit ${res.status})`).toBe(`${file} ignored (exit 0)`);
      }
      const res = run('git', ['check-ignore', UNIGNORED], { cwd: root });
      expect(res.status, `.env.production reported ignored: ${res.stdout.trim()}`).not.toBe(0);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
});

describe('criterion 2 + 3: fresh-clone build and precedence', () => {
  test('a clone holding .env.production builds with the canonical URL; process SITE and CF_PAGES_URL win over the file', () => {
    const fx = createFixtureRoot(ORIGIN);
    try {
      const cloneDir = fx.fixtureDir;
      // A kit site's real ignore set: a broad rule above the kit env section.
      fs.writeFileSync(path.join(cloneDir, '.gitignore'),
        'node_modules/\ndist/\n.astro/\n.env*\n'
        + fs.readFileSync(path.join(skillDir, 'kit', 'pattern-gitignore'), 'utf8'));
      fs.writeFileSync(path.join(cloneDir, '.env.production'), `SITE=${CANONICAL}\n`);
      const { clone } = gitCloneTrackedFiles(cloneDir);
      try {
        expect(fs.existsSync(path.join(clone, '.env.production'))).toBe(true);
        expect(envFilesIn(clone)).toEqual(['.env.production']);
        const install = run('bun', ['install', '--backend=copyfile', '--frozen-lockfile'], { cwd: clone });
        expect(install.status, install.stderr.slice(-800)).toBe(0);

        // Process env and mode files: SITE, CF_PAGES_URL, then .env.production.
        // NODE_ENV is pinned: a leaked NODE_ENV=test would retarget loadEnv at
        // .env.test* instead of the committed production file. Keys are
        // deleted, never set undefined (spawn env drops keys after one).
        const scrubbed = { ...process.env, NODE_ENV: 'production' };
        delete scrubbed.SITE;
        delete scrubbed.CF_PAGES_URL;
        const build = run('bunx', ['astro', 'build'], { cwd: clone, env: scrubbed });
        const out = build.stdout + build.stderr;
        expect(build.status, out.slice(-1500)).toBe(0);
        const sitemap = fs.readFileSync(path.join(clone, 'dist', 'sitemap.xml'), 'utf8');
        for (const loc of sitemap.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)) {
          expect(loc[1].startsWith(CANONICAL)).toBe(true);
        }

        // Precedence at the real resolution boundary: the config's own
        // loadEnv + resolveSiteUrl calls inside the clone.
        const probe = [
          "import { loadEnv } from 'vite';",
          "import { createRequire } from 'node:module';",
          "const resolveSiteUrl = createRequire(import.meta.url)('./site-url.cjs');",
          "console.log(JSON.stringify({ cf: process.env.CF_PAGES_URL ?? null, psite: process.env.SITE ?? null, file: loadEnv('production', process.cwd(), '').SITE || null, resolved: resolveSiteUrl(process.env, loadEnv('production', process.cwd(), '')) }));",
        ].join('\n');
        fs.writeFileSync(path.join(clone, '.probe.mjs'), probe);
        const probeEnv = (over) => {
          const env = { ...process.env, NODE_ENV: 'production' };
          delete env.SITE;
          delete env.CF_PAGES_URL;
          Object.assign(env, over);
          // --no-env-file: bun would otherwise inject the same .env* SITE
          // into process.env, hiding the file-vs-process split under test.
          return run('bun', ['--no-env-file', '.probe.mjs'], { cwd: clone, env });
        };
        const fileWins = JSON.parse(probeEnv({}).stdout);
        expect(fileWins).toEqual({ cf: null, psite: null, file: CANONICAL, resolved: CANONICAL });
        expect(JSON.parse(probeEnv({ SITE: 'https://process.example', CF_PAGES_URL: 'https://pages.example' }).stdout).resolved)
          .toBe('https://process.example');
        expect(JSON.parse(probeEnv({ CF_PAGES_URL: 'https://pages.example' }).stdout).resolved)
          .toBe('https://pages.example');
        // A gitignored .env holding a different SITE never wins over the
        // committed mode file.
        fs.writeFileSync(path.join(clone, '.env'), 'SITE=https://shadowed.example\n');
        expect(JSON.parse(probeEnv({}).stdout).resolved)
          .toBe(CANONICAL);
        fs.rmSync(path.join(clone, '.env'));
      } finally {
        fs.rmSync(path.dirname(clone), { recursive: true, force: true });
      }
    } finally {
      fx.dispose();
    }
  }, 300_000);
});
