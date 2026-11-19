export const CONNECTOR_HALT_CODES = [
  "INVALID_HANDOFF",
  "MISSING_PARTNER_IDENTITY",
  "INVALID_PARTNER_IDENTITY",
  "LENS_DOCTOR_FAILED",
  "MOCKUP_HOST_UNREACHABLE",
  "MOCKUP_CONTENT_NOT_SERVED",
  "MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE",
  "SITE_HOST_UNREACHABLE",
  "SITE_CONTENT_NOT_SERVED",
  "WIDGET_NOT_INJECTED",
  "UPLOAD_COMMAND_UNAVAILABLE",
  "MISSING_APPLIED_ANNOTATIONS",
  "RESOLVE_CONFIRMATION_REQUIRED",
  "LENS_RUNNER_COMMAND_FAILED",
  "REVIEW_EVIDENCE_MISSING",
  "REVIEW_EVIDENCE_STALE",
  "LENS_PROJECT_ID_PASTE_REQUIRED",
  "MOCKUP_HOST_CNAME_REQUIRED",
  "MOCKUP_HOST_PROPAGATION_PENDING",
] as const;

export type ConnectorHaltCode = (typeof CONNECTOR_HALT_CODES)[number];

export class ConnectorHalt extends Error {
  readonly code: ConnectorHaltCode;
  readonly subroutine: string;
  readonly context: Record<string, string | number | boolean | null>;

  constructor(
    code: ConnectorHaltCode,
    message: string,
    subroutine: string,
    context: Record<string, string | number | boolean | null> = {},
  ) {
    super(`${code}: ${message}`);
    this.name = "ConnectorHalt";
    this.code = code;
    this.subroutine = subroutine;
    this.context = context;
  }
}

export const halt = (
  code: ConnectorHaltCode,
  message: string,
  subroutine: string,
  context: Record<string, string | number | boolean | null> = {},
): never => {
  throw new ConnectorHalt(code, message, subroutine, context);
};
