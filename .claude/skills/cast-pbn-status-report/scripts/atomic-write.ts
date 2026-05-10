#!/usr/bin/env bun

import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { randomUUID } from 'node:crypto';
import { assembleHtml, renderFragments } from './assemble-html';
import { gatherNetworkState } from './gather-network-state';
import { contentHash } from './lib/hash';
import { haltCodes, StatusHalt } from './lib/halt-codes';
import { readHandoff, resolvePaths, type StatusHandoff, type WriteResult } from './lib/state-types';

interface SystemError extends Error {
  code?: string;
}

export function atomicWrite(handoff: StatusHandoff, html: string): WriteResult {
  const outputPath = resolvePaths(handoff).outputPath;
  const nextHash = contentHash(html);
  if (existsSync(outputPath)) {
    const current = readFileSync(outputPath, 'utf8');
    if (extractHash(current) === nextHash) {
      return { written: false, output_path: outputPath, reason: 'no-op (content unchanged)', renderer_content_hash: nextHash };
    }
  }
  mkdirSync(dirname(outputPath), { recursive: true });
  const tempPath = `${outputPath}.tmp.${randomUUID()}`;
  writeFileSync(tempPath, html);
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      renameTempFile(tempPath, outputPath, handoff.inputs.simulate_locked_write === true);
      return { written: true, output_path: outputPath, reason: 'content changed', renderer_content_hash: nextHash };
    } catch (error) {
      if (isLockError(error) && attempt < 2) {
        sleep(500);
      } else {
        rmSync(tempPath, { force: true });
        if (isLockError(error)) throw new StatusHalt(haltCodes.statusHtmlLocked, outputPath);
        throw error;
      }
    }
  }
  throw new StatusHalt(haltCodes.statusHtmlLocked, outputPath);
}

function extractHash(html: string): string | null {
  return html.match(/_renderer_content_hash: ([a-f0-9]{64})/)?.[1] || null;
}

function isLockError(error: unknown): error is SystemError {
  return error instanceof Error && ('code' in error) && ((error as SystemError).code === 'EBUSY' || (error as SystemError).code === 'EPERM');
}

function renameTempFile(tempPath: string, outputPath: string, simulateLockedWrite: boolean): void {
  if (simulateLockedWrite) {
    const error = new Error(outputPath) as SystemError;
    error.code = 'EBUSY';
    throw error;
  }
  renameSync(tempPath, outputPath);
}

function sleep(ms: number): void {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

if (import.meta.main) {
  const handoff = readHandoff(Bun.argv[2] || '');
  const state = gatherNetworkState(handoff);
  console.log(JSON.stringify(atomicWrite(handoff, assembleHtml(handoff, state, renderFragments(state))), null, 2));
}
