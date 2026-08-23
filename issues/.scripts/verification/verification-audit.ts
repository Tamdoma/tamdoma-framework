#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';

// Run-by-run history, and nothing else. The keyed evidence store answers "what stands now"; this
// file answers "what happened", and no decision logic may read it — duplicate obligations are
// unrepresentable precisely because history lives here instead of in the ledger. Append-only: a
// line is never rewritten, and a corrupt line costs the archive, never a decision.

export const VERIFICATION_AUDIT_PROTOCOL = 'verification-audit/v1' as const;

export const VERIFICATION_AUDIT_FILE_NAME = 'audit.jsonl';

export const VERIFICATION_AUDIT_EVENTS = ['record', 'skipped-unchanged', 'expiry', 'reset', 'retirement'] as const;

export type VerificationAuditEvent = (typeof VERIFICATION_AUDIT_EVENTS)[number];

export interface VerificationAuditLine {
  protocol: typeof VERIFICATION_AUDIT_PROTOCOL;
  at: string;
  event: VerificationAuditEvent;
  targetKey: string;
  detail: Readonly<Record<string, unknown>>;
}

export function verificationAuditPath(targetDirectory: string): string {
  return path.join(targetDirectory, VERIFICATION_AUDIT_FILE_NAME);
}

export function renderVerificationAuditLine(line: VerificationAuditLine): string {
  return `${JSON.stringify(line)}\n`;
}

// The clock is read here rather than passed in: an audit line's timestamp is the observation, and a
// caller that could state it could also backdate it.
export function appendVerificationAudit(request: {
  targetDirectory: string;
  targetKey: string;
  event: VerificationAuditEvent;
  detail: Readonly<Record<string, unknown>>;
}): string {
  const filePath = verificationAuditPath(request.targetDirectory);
  fs.mkdirSync(request.targetDirectory, { recursive: true });
  fs.appendFileSync(
    filePath,
    renderVerificationAuditLine({
      protocol: VERIFICATION_AUDIT_PROTOCOL,
      at: new Date().toISOString(),
      event: request.event,
      targetKey: request.targetKey,
      detail: request.detail
    }),
    'utf8'
  );
  return filePath;
}
