#!/usr/bin/env bun
/**
 * ARCHIVE UNRECORDED SHARED ROOT - shared-pack recovery move
 *
 * Usage: bun .claude/hooks/scripts/archive-unrecorded-shared-root.ts --handoff <handoff-path>
 *
 * The recovery half of a shared-promotion-failed refusal: the handoff's
 * outputs.deliverable_dir derives the canonical shared root, and when that
 * root exists but holds no promotion.yaml record, the whole root is renamed
 * out of the discovery walk to
 * .spec/shared/archived-deliverables/<category>/<name>-<UTC stamp>/ so the
 * recheck can promote the local output cleanly.
 *
 * Report shapes (stdout): 'archived: <repo-relative target>' then
 * 'Recheck: bun .claude/hooks/scripts/recheck-completion.ts --step <step>'
 * exit 0; 'refused: <reason>' naming the shared root exit 1, nothing
 * changed; usage exit 2.
 */

import * as fs from 'fs';
import * as path from 'path';
import { normalizeRepoRelative, rootSpecPath } from '../infrastructure/paths';
import { parseHandoffFile } from '../infrastructure/handoff';
import { deriveSharedDeliverableRoots } from '../infrastructure/shared-promotion';

const USAGE = 'usage: archive-unrecorded-shared-root.ts --handoff <handoff-path>';

function parseArgs(argv: string[]): string | null {
  let handoff: string | null = null;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--handoff') {
      handoff = argv[++i] ?? null;
    } else {
      return null;
    }
  }
  return handoff === null || handoff === '' ? null : handoff;
}

function refuse(reason: string): never {
  console.log(`refused: ${reason}`);
  process.exit(1);
}

function main(): void {
  const handoffPath = parseArgs(process.argv.slice(2));
  if (handoffPath === null) {
    console.log(USAGE);
    process.exit(2);
  }

  const parsed = parseHandoffFile(handoffPath);
  if (parsed === null) {
    refuse(`handoff does not parse: ${handoffPath}; no shared root can be derived`);
  }

  const { handoff } = parsed;
  const deliverable = handoff.outputs?.deliverable_dir;
  if (typeof deliverable !== 'string' || deliverable.trim() === '') {
    refuse(`handoff has no outputs.deliverable_dir: ${handoffPath}; no shared root can be derived`);
  }

  const roots = deriveSharedDeliverableRoots(deliverable);
  if (roots === null) {
    refuse(`handoff deliverable ${deliverable} derives no shared root`);
  }
  const rootName = roots.sharedRootRelative;

  if (!fs.existsSync(roots.sharedRootPath)) {
    refuse(`shared root does not exist: ${rootName}`);
  }
  if (fs.existsSync(path.join(roots.sharedRootPath, 'promotion.yaml'))) {
    refuse(`shared root still holds a promotion record file: ${rootName}`);
  }

  const stamp = new Date().toISOString().replace(/[:.]/g, '');
  const target = rootSpecPath('shared', 'archived-deliverables', roots.category, `${roots.name}-${stamp}`);
  if (fs.existsSync(target)) {
    refuse(`archive target already exists for shared root ${rootName}: ${normalizeRepoRelative(target)}`);
  }

  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.renameSync(roots.sharedRootPath, target);

  const step = typeof handoff.phase === 'string' && handoff.phase !== '' ? handoff.phase : handoff.skill;
  console.log(`archived: ${normalizeRepoRelative(target)}`);
  console.log(`Recheck: bun .claude/hooks/scripts/recheck-completion.ts --step ${step}`);
  process.exit(0);
}

main();
