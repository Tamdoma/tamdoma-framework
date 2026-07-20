export const haltCodes = {
  missingInput: 'MISSING_INPUT',
  invalidHandoff: 'INVALID_HANDOFF',
  invalidNetworkConfig: 'INVALID_NETWORK_CONFIG',
  invalidLedger: 'INVALID_LEDGER',
  outputDirNotWritable: 'OUTPUT_DIR_NOT_WRITABLE',
  operatorDsMissing: 'OPERATOR_DS_MISSING',
  dsRootOverrideOutsideTestMode: 'DS_ROOT_OVERRIDE_OUTSIDE_TEST_MODE',
  simulateLockedWriteOutsideTestMode: 'SIMULATE_LOCKED_WRITE_OUTSIDE_TEST_MODE',
  operatorDsTokenVersionDrift: 'OPERATOR_DS_TOKEN_VERSION_DRIFT',
  networkStateModelVersionDrift: 'NETWORK_STATE_MODEL_VERSION_DRIFT',
  rulesVersionDrift: 'RULES_VERSION_DRIFT',
  foundationSchemaNotFound: 'FOUNDATION_SCHEMA_NOT_FOUND',
  statusHtmlSizeExceeded: 'STATUS_HTML_SIZE_EXCEEDED',
  statusHtmlMissingSection: 'STATUS_HTML_MISSING_SECTION',
  statusHtmlForbiddenElement: 'STATUS_HTML_FORBIDDEN_ELEMENT',
  statusHtmlForbiddenAttribute: 'STATUS_HTML_FORBIDDEN_ATTRIBUTE',
  statusHtmlExternalResource: 'STATUS_HTML_EXTERNAL_RESOURCE',
  statusHtmlLocked: 'STATUS_HTML_LOCKED'
} as const;

export class StatusHalt extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

export class ArtifactJsonParseError extends StatusHalt {}
export class ArtifactValidationError extends StatusHalt {}
export class MissingRequiredFieldError extends StatusHalt {}

export function isRecognizedMalformity(error: unknown): error is StatusHalt {
  return error instanceof ArtifactJsonParseError
    || error instanceof ArtifactValidationError
    || error instanceof MissingRequiredFieldError;
}
