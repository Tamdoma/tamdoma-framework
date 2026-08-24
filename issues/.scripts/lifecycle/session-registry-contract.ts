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

export interface ClaimantProcess {
  readonly executable: string;
  readonly pid: number;
  readonly startedAt: string;
}
