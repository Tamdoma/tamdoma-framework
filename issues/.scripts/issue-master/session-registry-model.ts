export const SESSION_REGISTRY_PROTOCOL = 'session-registry/v1';
export const SESSION_REGISTRY_DIRECTORY = 'issues/run/session';
export const SESSION_REGISTRATION_JOURNAL_PROTOCOL = 'session-registration-journal/v1';
export const SESSION_REGISTRATION_JOURNAL_FILENAME = 'registration-journal.jsonl';
export const SESSION_REGISTRATION_JOURNAL_MAX_ENTRIES = 50;

export interface SessionDeclaration {
  readonly claimantExecutable: string;
  readonly claimantPid: number;
  readonly claimantStartedAt: string;
  readonly cwd: string;
  readonly declaredAt: string;
  readonly paneId: string;
  readonly sessionId: string;
  readonly workspaceId: string;
}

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

export interface ClaimantProcess {
  readonly executable: string;
  readonly pid: number;
  readonly startedAt: string;
}
