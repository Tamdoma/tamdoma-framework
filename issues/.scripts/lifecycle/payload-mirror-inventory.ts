#!/usr/bin/env bun

// The generated payload tree mirrors canonical sources byte for byte, so a payload sync doubles
// every changed-file inventory a consumer reads: once as the file that changed and once as its
// mirror. A mirror is never a change to reason about — it is either identical to its canonical
// source or a parity failure — so the inventory states it as one parity row and itemizes the
// canonical files only. Pure: the caller supplies the content digests.

export const PAYLOAD_MIRROR_PREFIX = 'skills/init-issues/payload/';

export type PayloadMirrorParity = 'passed' | 'failed';

export interface PayloadMirrorRow {
  mirroredCount: number;
  parity: PayloadMirrorParity;
}

// A mirror's canonical source is the same repo-relative path with the payload prefix stripped: that
// is the whole of the layout `sync-payload` publishes, so the mapping needs no manifest.
export function payloadMirrorSource(mirrorPath: string): string {
  return mirrorPath.slice(PAYLOAD_MIRROR_PREFIX.length);
}

export function isPayloadMirror(changedPath: string): boolean {
  return changedPath.startsWith(PAYLOAD_MIRROR_PREFIX);
}

export function renderPayloadMirrorRow(row: PayloadMirrorRow): string {
  return `payload-mirrors: ${row.mirroredCount} files, parity ${row.parity}`;
}

export interface PayloadMirrorCollapse {
  changedFiles: readonly string[];
  row?: PayloadMirrorRow;
}

// Parity is the same question `sync-payload check` answers, asked of exactly the mirrors this diff
// touched: each one either matches its canonical source's bytes or it does not. A mirror whose
// canonical source is absent is a parity failure, not a silent pass.
export function collapsePayloadMirrors(request: {
  changedFiles: readonly string[];
  contentDigest: (repoPath: string) => string | undefined;
}): PayloadMirrorCollapse {
  const mirrors = request.changedFiles.filter(isPayloadMirror);
  if (mirrors.length === 0) return { changedFiles: request.changedFiles };
  const changed = new Set(request.changedFiles);
  const parity: PayloadMirrorParity = mirrors.every((mirrorPath) => {
    const mirrored = request.contentDigest(mirrorPath);
    const sourcePath = payloadMirrorSource(mirrorPath);
    const canonical = request.contentDigest(sourcePath);
    return mirrored === undefined && canonical === undefined
      ? changed.has(sourcePath)
      : mirrored !== undefined && mirrored === canonical;
  })
    ? 'passed'
    : 'failed';
  const row: PayloadMirrorRow = { mirroredCount: mirrors.length, parity };
  return {
    changedFiles: [
      ...request.changedFiles.filter((changedPath) => !isPayloadMirror(changedPath)),
      renderPayloadMirrorRow(row)
    ],
    row
  };
}
