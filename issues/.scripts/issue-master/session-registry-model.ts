import type { SessionDeclaration } from '../lifecycle/session-registry-contract';

export const SESSION_REGISTRY_PROTOCOL = 'session-registry/v1';
export const SESSION_REGISTRY_DIRECTORY = 'issues/run/session';
export const SESSION_REGISTRATION_JOURNAL_PROTOCOL = 'session-registration-journal/v1';
export const SESSION_REGISTRATION_JOURNAL_FILENAME = 'registration-journal.jsonl';
export const SESSION_REGISTRATION_JOURNAL_MAX_ENTRIES = 50;

export type { ClaimantProcess, SessionDeclaration } from '../lifecycle/session-registry-contract';

export interface SessionTuple {
  readonly paneId: string;
  readonly workspaceId: string;
}

export interface SessionRegistrationJournalEntry {
  readonly protocol: typeof SESSION_REGISTRATION_JOURNAL_PROTOCOL;
  readonly source: 'session-start' | 'stop-repair';
  readonly sessionId: string;
  readonly workspaceId: string;
  readonly paneId: string;
  readonly attemptedAt: string;
  readonly result: 'registered' | 'skipped-live' | 'failed';
  readonly failureCategory: string | null;
  readonly message: string | null;
}

export type SessionRegistryVerdict =
  | { readonly kind: 'absent' }
  | { readonly kind: 'claimant-mismatch' }
  | { readonly candidates: readonly SessionDeclaration[]; readonly kind: 'ambiguous-claimant' }
  | { readonly declaration: SessionDeclaration; readonly kind: 'selected' };
