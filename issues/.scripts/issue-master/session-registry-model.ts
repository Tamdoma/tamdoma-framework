export const SESSION_REGISTRY_PROTOCOL = 'session-registry/v1';
export const SESSION_REGISTRY_DIRECTORY = 'issues/run/session';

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
