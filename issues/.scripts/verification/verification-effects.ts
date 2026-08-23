#!/usr/bin/env bun

import * as os from 'os';
import { runSpawnSync } from '../child-process';
import { contentDigest } from '../task-recovery/recovery-fingerprint';
import type { VerificationCommandOutcome } from './verification-runner';

export function runVerificationCommand(request: { command: string; cwd: string }): VerificationCommandOutcome {
  const startedAt = new Date().toISOString();
  const result = runSpawnSync(request.command, {
    cwd: request.cwd,
    shell: true,
    windowsHide: true,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024
  });
  if (result.error !== undefined) throw result.error;
  return {
    exitCode: result.status ?? 1,
    output: `${result.stdout}${result.stderr}`,
    startedAt,
    completedAt: new Date().toISOString()
  };
}

export function verificationEnvironmentFingerprint(): string {
  return contentDigest(
    Buffer.from(JSON.stringify([process.platform, process.arch, process.version, os.release()]), 'utf8')
  );
}
