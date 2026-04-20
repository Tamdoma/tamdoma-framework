#!/usr/bin/env node
/**
 * browser-core post-install verification.
 *
 * Confirms that both installed locations have the expected payload and that
 * the scaffold self-check returns sane output. Exits 0 on success, 1 on any
 * problem. Designed to run without the repo checkout present.
 */

import { access, readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const TARGETS = [
  join(homedir(), '.claude', 'skills', 'browser-core'),
  join(homedir(), '.codex', 'skills', 'browser-core'),
];

const REQUIRED_FILES = [
  'SKILL.md',
  'scripts/browser-core.mjs',
  'scripts/cdp-core.mjs',
  'scripts/render.mjs',
  'scripts/install.mjs',
  'scripts/uninstall.mjs',
  'scripts/verify-install.mjs',
];

const FRONTMATTER_OPEN = /^---\s*\r?\n/;
const FRONTMATTER_NAME_LINE = /^name:\s*browser-core\s*$/m;

let failures = 0;

/** @param {string} msg */
function pass(msg) {
  console.log(`  PASS  ${msg}`);
}

/** @param {string} msg */
function fail(msg) {
  console.error(`  FAIL  ${msg}`);
  failures++;
}

for (const target of TARGETS) {
  console.log(`[verify] ${target}`);

  for (const rel of REQUIRED_FILES) {
    const abs = join(target, rel);
    try {
      await access(abs);
      pass(rel);
    } catch {
      fail(`missing file: ${rel}`);
    }
  }

  try {
    const skill = await readFile(join(target, 'SKILL.md'), 'utf8');
    const head = skill.slice(0, 600);
    if (FRONTMATTER_OPEN.test(head) && FRONTMATTER_NAME_LINE.test(head)) {
      pass('SKILL.md frontmatter has name: browser-core');
    } else {
      fail('SKILL.md frontmatter missing name: browser-core');
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    fail(`SKILL.md unreadable: ${msg}`);
  }

  const cdpCheck = spawnSync('node', [join(target, 'scripts', 'cdp-core.mjs'), '--self-check'], {
    encoding: 'utf8',
  });
  if (cdpCheck.status === 0 && cdpCheck.stdout.includes('browser-core')) {
    pass(`cdp-core --self-check: ${cdpCheck.stdout.trim()}`);
  } else {
    fail(
      `cdp-core --self-check failed (exit ${cdpCheck.status}): stdout=${cdpCheck.stdout.trim()} stderr=${cdpCheck.stderr.trim()}`
    );
  }

  const adapterCheck = spawnSync('node', [join(target, 'scripts', 'browser-core.mjs'), '--self-check'], {
    encoding: 'utf8',
  });
  if (adapterCheck.status === 0 && adapterCheck.stdout.includes('"adapter":"unified"')) {
    const summary = adapterCheck.stdout.trim().slice(0, 240);
    pass(`browser-core adapter --self-check: ${summary}${adapterCheck.stdout.trim().length > 240 ? '...' : ''}`);
  } else {
    fail(
      `browser-core adapter --self-check failed (exit ${adapterCheck.status}): stdout=${adapterCheck.stdout.trim()} stderr=${adapterCheck.stderr.trim()}`
    );
  }
}

if (failures > 0) {
  console.error(`\n[verify] FAILED: ${failures} problem(s)`);
  process.exit(1);
}
console.log(`\n[verify] OK: browser-core installed at both locations`);
