#!/usr/bin/env bun
import { mkdirSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { resolveRepoPathField } from '../../../hooks/infrastructure/paths';

const USAGE = 'usage: allocate-run-dir.ts <deliverable_dir> <phase>';

export type AllocateRunDirResult = {
  readonly runDir: string;
  readonly attempt: number;
};

export const todayUtcDate = (now?: Date): string =>
  (now ?? new Date()).toISOString().slice(0, 10);

export const isValidPhase = (phase: string): boolean =>
  /^[a-z0-9-]+$/.test(phase);

export const collectUsedAttempts = (
  deliverableDir: string,
  phase: string,
  today: string
): Set<number> => {
  const used = new Set<number>();
  const prefix = `${phase}-${today}-`;
  const entries = readdirSync(deliverableDir, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    if (!entry.name.startsWith(prefix)) continue;
    const suffix = entry.name.slice(prefix.length);
    if (!/^\d+$/.test(suffix)) continue;
    const attempt = Number.parseInt(suffix, 10);
    if (attempt >= 1) used.add(attempt);
  }
  return used;
};

const isEexist = (error: unknown): boolean =>
  error instanceof Error && 'code' in error && (error as NodeJS.ErrnoException).code === 'EEXIST';

export const allocateRunDir = (
  deliverableDir: string,
  phase: string
): AllocateRunDirResult => {
  if (!isValidPhase(phase)) throw new Error(`invalid phase: ${phase}`);
  const normalized = deliverableDir.replace(/\\/g, '/');
  const absoluteParent = /^\/?\.spec(?:\/|$)/.test(normalized)
    ? resolveRepoPathField(deliverableDir)
    : resolve(deliverableDir);
  mkdirSync(absoluteParent, { recursive: true });
  const today = todayUtcDate();
  const used = collectUsedAttempts(absoluteParent, phase, today);
  let attempt = 1;
  while (used.has(attempt)) attempt += 1;
  for (;;) {
    const fullPath = join(absoluteParent, `${phase}-${today}-${attempt}`);
    try {
      mkdirSync(fullPath);
      return { runDir: fullPath, attempt };
    } catch (error) {
      if (isEexist(error)) {
        used.add(attempt);
        attempt += 1;
        while (used.has(attempt)) attempt += 1;
        continue;
      }
      throw error;
    }
  }
};

if (import.meta.main) {
  const args = process.argv.slice(2);
  if (args.length !== 2) {
    process.stderr.write(`${USAGE}\n`);
    process.exit(2);
  }
  const [deliverableDir, phase] = args;
  if (!isValidPhase(phase)) {
    process.stderr.write(`invalid phase: ${phase}\n${USAGE}\n`);
    process.exit(2);
  }
  try {
    const { runDir } = allocateRunDir(deliverableDir, phase);
    process.stdout.write(`${runDir}\n`);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`${message}\n`);
    process.exit(1);
  }
}
