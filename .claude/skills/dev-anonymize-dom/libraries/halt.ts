export type ErrorContext = Record<string, string | number | boolean | string[]>;

export class AnonymizerHaltError extends Error {
  readonly errorCode: string;
  readonly errorContext: ErrorContext;
  readonly failedPass: string;

  constructor(failedPass: string, errorCode: string, errorContext: ErrorContext) {
    super(errorCode);
    this.name = "AnonymizerHaltError";
    this.failedPass = failedPass;
    this.errorCode = errorCode;
    this.errorContext = errorContext;
  }
}

export const haltDriftDetected = (distPath: string): never => {
  throw new AnonymizerHaltError("idempotency", "DIST_DRIFT_DETECTED", { dist_path: distPath });
};

export const haltCollision = (filename: string): never => {
  throw new AnonymizerHaltError("network-ledger", "NETWORK_FILENAME_COLLISION", { filename });
};

export const haltAmbiguousJS = (path: string, location: string): never => {
  throw new AnonymizerHaltError("hash-css-classes", "JS_AMBIGUOUS_CLASS_CONSTRUCTION", { path, location });
};

export const haltManifestCorrupted = (path: string): never => {
  throw new AnonymizerHaltError("idempotency", "MANIFEST_CORRUPTED", { path });
};

export const haltPermutationBreaksSemantic = (path: string): never => {
  throw new AnonymizerHaltError("permute-non-semantic-dom", "PERMUTATION_BREAKS_SEMANTIC", { path });
};

export const haltResidualAstroReference = (path: string): never => {
  throw new AnonymizerHaltError("re-salt-inner-content-hashes", "RESIDUAL_ASTRO_REFERENCE", { path });
};

export const haltResidualInnerFilenameReference = (path: string): never => {
  throw new AnonymizerHaltError("re-salt-inner-content-hashes", "RESIDUAL_INNER_FILENAME_REFERENCE", { path });
};

export const haltSummaryInvalid = (path: string): never => {
  throw new AnonymizerHaltError("emit-summary", "SUMMARY_INVALID", { path });
};

export const haltManifestInvalid = (path: string): never => {
  throw new AnonymizerHaltError("emit-manifest", "MANIFEST_INVALID", { path });
};

export const haltFailureInvalid = (path: string): never => {
  throw new AnonymizerHaltError("emit-failure", "FAILURE_INVALID", { path });
};

export const haltPipelineFailed = (reason: string, context: ErrorContext = {}): never => {
  throw new AnonymizerHaltError("validation", "VERIFY_FAILED", { reason, ...context });
};

export const haltStructuralIntegrity = (failedPass: string, pagePath: string, context: ErrorContext): never => {
  throw new AnonymizerHaltError(failedPass, "STRUCTURAL_INTEGRITY_VIOLATION", { page: pagePath, ...context });
};

export const haltAssetReferenceCycle = (path: string, filename: string): never => {
  throw new AnonymizerHaltError("re-salt-inner-content-hashes", "ASSET_REFERENCE_REQUIRES_POST_HASH_MUTATION", { path, filename });
};
