#!/usr/bin/env node
/**
 * browser-core installer.
 *
 * Copies SKILL.md and scripts/ from this dev home (or a prior installed copy)
 * to both global skill locations:
 *
 *   ~/.claude/skills/browser-core/
 *   ~/.codex/skills/browser-core/
 *
 * Cross-target rollback is best-effort, not transactional. If a later target
 * fails, already-completed targets are removed as rollback cleanup.
 *
 * Per-target atomicity is best-effort. We remove the existing install and
 * copy the payload directly — no stage-and-rename. This avoids Windows
 * rename-lock issues (Defender/OneDrive/indexer holding brief handles on
 * freshly-written directories). The window during which a target is partial
 * is bounded by the time to copy the payload (~6 small files, milliseconds).
 *
 * Payload detection: walks up from this file's directory until it finds a
 * directory containing both SKILL.md and scripts/. Works from the repo dev
 * home and from an already-installed copy (self-reinstall).
 */

import { cp, mkdir, readdir, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const TARGETS = [
  join(homedir(), '.claude', 'skills', 'browser-core'),
  join(homedir(), '.codex', 'skills', 'browser-core'),
];

/**
 * Walk up from `startDir` until we find a directory containing `SKILL.md` and
 * `scripts/`. That directory is the payload root.
 * @param {string} startDir
 * @returns {Promise<string>}
 */
async function findSourceRoot(startDir) {
  let dir = startDir;
  while (dir !== dirname(dir)) {
    const hasSkill = existsSync(join(dir, 'SKILL.md'));
    const hasScripts = existsSync(join(dir, 'scripts'));
    if (hasSkill && hasScripts) return dir;
    dir = dirname(dir);
  }
  throw new Error(
    `browser-core install: could not find SKILL.md + scripts/ walking up from ${startDir}`
  );
}

/**
 * @param {string} source
 * @param {string} dest
 */
async function copyPayload(source, dest) {
  await mkdir(dest, { recursive: true });
  await cp(join(source, 'SKILL.md'), join(dest, 'SKILL.md'));
  await cp(join(source, 'scripts'), join(dest, 'scripts'), { recursive: true });
}

/** @param {string} path */
async function removeIfPresent(path) {
  if (existsSync(path)) await rm(path, { recursive: true, force: true });
}

async function main() {
  const thisFile = fileURLToPath(import.meta.url);
  const source = await findSourceRoot(dirname(thisFile));
  console.log(`[browser-core install] source: ${source}`);

  const scriptsEntries = await readdir(join(source, 'scripts'));
  if (!scriptsEntries.includes('cdp-core.mjs')) {
    throw new Error(
      `browser-core install: source scripts/ missing cdp-core.mjs (found: ${scriptsEntries.join(', ')})`
    );
  }

  /** @type {string[]} */
  const completed = [];
  try {
    for (const target of TARGETS) {
      await removeIfPresent(target);
      await copyPayload(source, target);
      completed.push(target);
      console.log(`[browser-core install] installed: ${target}`);
    }
  } catch (err) {
    for (const target of completed) {
      try {
        await removeIfPresent(target);
        console.error(`[browser-core install] rolled back: ${target}`);
      } catch (cleanupErr) {
        const msg = cleanupErr instanceof Error ? cleanupErr.message : String(cleanupErr);
        console.error(`[browser-core install] rollback failed for ${target}: ${msg}`);
      }
    }
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`[browser-core install] install failed: ${msg}`);
    process.exit(1);
  }

  console.log(`[browser-core install] OK: both locations updated`);
}

main().catch((err) => {
  const msg = err instanceof Error ? err.stack || err.message : String(err);
  console.error(`[browser-core install] unexpected error: ${msg}`);
  process.exit(1);
});
