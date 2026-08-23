#!/usr/bin/env bun

import { PAYLOAD_MIRROR_PREFIX, collapsePayloadMirrors, payloadMirrorSource } from '../payload-mirror-inventory';

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(`payload mirror self-test: ${message}`);
}

const CANONICAL = ['issues/.scripts/lifecycle.ts', 'docs/operations.md'];

// Fourteen mirrors, which is the shape a payload sync actually produces: without the collapse the
// inventory a consumer reads is more than twice the change.
const MIRRORS = Array.from({ length: 14 }, (_, index) => `${PAYLOAD_MIRROR_PREFIX}issues/.scripts/module-${index}.ts`);

function digestsFor(matching: boolean): (repoPath: string) => string | undefined {
  return (repoPath) => {
    if (!repoPath.startsWith(PAYLOAD_MIRROR_PREFIX))
      return matching ? `digest:${repoPath}` : `digest:canonical:${repoPath}`;
    return `digest:${payloadMirrorSource(repoPath)}`;
  };
}

function runCollapseSelfTests(): void {
  const untouched = collapsePayloadMirrors({
    changedFiles: CANONICAL,
    contentDigest: digestsFor(true)
  });
  assert(
    untouched.row === undefined && untouched.changedFiles.join(',') === CANONICAL.join(','),
    'expected an inventory with no mirror to be left exactly as it stands'
  );

  const collapsed = collapsePayloadMirrors({
    changedFiles: [...CANONICAL, ...MIRRORS],
    contentDigest: digestsFor(true)
  });
  assert(
    collapsed.changedFiles.length === CANONICAL.length + 1,
    `expected 14 mirrors to render as one row, observed ${JSON.stringify(collapsed.changedFiles)}`
  );
  assert(
    collapsed.changedFiles.slice(0, CANONICAL.length).join(',') === CANONICAL.join(','),
    'expected the canonical siblings to stay itemized'
  );
  assert(
    collapsed.changedFiles[CANONICAL.length] === 'payload-mirrors: 14 files, parity passed',
    `unexpected parity row ${JSON.stringify(collapsed.changedFiles[CANONICAL.length])}`
  );

  const drifted = collapsePayloadMirrors({
    changedFiles: [...CANONICAL, ...MIRRORS],
    contentDigest: digestsFor(false)
  });
  assert(
    drifted.changedFiles[CANONICAL.length] === 'payload-mirrors: 14 files, parity failed',
    'expected a mirror differing from its canonical source to fail parity'
  );

  const absent = collapsePayloadMirrors({
    changedFiles: MIRRORS,
    contentDigest: () => undefined
  });
  assert(
    absent.row?.parity === 'failed',
    'expected a mirror whose canonical source is unreadable to fail parity rather than pass silently'
  );

  const deletedMirror = MIRRORS[0];
  const deletedSource = payloadMirrorSource(deletedMirror);
  const deleted = collapsePayloadMirrors({
    changedFiles: [deletedSource, deletedMirror],
    contentDigest: () => undefined
  });
  assert(deleted.row?.parity === 'passed', 'expected synchronized canonical and mirror deletions to pass parity');
}

function runSourceSelfTests(): void {
  assert(
    payloadMirrorSource(`${PAYLOAD_MIRROR_PREFIX}issues/.scripts/quality.ts`) === 'issues/.scripts/quality.ts',
    'expected the mirror path to map to its canonical source by stripping the payload prefix'
  );
}

export function runPayloadMirrorSelfTests(): void {
  runCollapseSelfTests();
  runSourceSelfTests();
}
