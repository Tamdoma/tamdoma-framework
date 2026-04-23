import type { ReservedInterceptionOp } from './pack-manifest-shared';

// The first live interception entry lands with the follow-on activation issue.
export const INTERCEPTION_OP_ALLOWLIST: ReadonlySet<ReservedInterceptionOp> = new Set();

export function isInterceptionOpAllowed(op: string): boolean {
  return INTERCEPTION_OP_ALLOWLIST.has(op as ReservedInterceptionOp);
}
