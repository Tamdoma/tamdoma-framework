export const haltCodes = {
  missingInput: 'MISSING_INPUT',
  invalidHandoff: 'INVALID_HANDOFF',
  missingNarrative: 'MISSING_NARRATIVE',
  noChangedFiles: 'NO_CHANGED_FILES',
  claimedFileMissing: 'CLAIMED_FILE_MISSING',
  claimedFileUnchanged: 'CLAIMED_FILE_UNCHANGED',
  gitRefInvalid: 'GIT_REF_INVALID',
  committedRangeEmpty: 'COMMITTED_RANGE_EMPTY',
  attestedFileNotInLookback: 'ATTESTED_FILE_NOT_IN_LOOKBACK',
  notGitWorkspace: 'NOT_GIT_WORKSPACE',
  unsourcedClaim: 'UNSOURCED_CLAIM',
  canonicalDomainMissing: 'CANONICAL_DOMAIN_MISSING',
  canonicalDomainAmbiguous: 'CANONICAL_DOMAIN_AMBIGUOUS',
  malformedLink: 'MALFORMED_LINK',
  nonCanonicalLink: 'NON_CANONICAL_LINK',
  linkUnmappedToChangedPage: 'LINK_UNMAPPED_TO_CHANGED_PAGE',
  missingPageMap: 'MISSING_PAGE_MAP',
  manifestShapeMismatch: 'MANIFEST_SHAPE_MISMATCH',
  humanizerBlocked: 'HUMANIZER_BLOCKED',
  humanizerConfigHalt: 'HUMANIZER_CONFIG_HALT'
} as const;

export type ChangelogHaltCode = (typeof haltCodes)[keyof typeof haltCodes];

export class ChangelogHalt extends Error {
  readonly code: ChangelogHaltCode;

  constructor(code: ChangelogHaltCode, message: string) {
    super(message);
    this.name = 'ChangelogHalt';
    this.code = code;
  }
}
