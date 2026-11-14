export const SETUP_HALT_CODES = [
  "INVALID_HANDOFF",
  "INVALID_CONFIG",
  "MISSING_SECRET",
  "MISSING_APPROVAL",
  "PROVIDER_ACCESS_FAILED",
  "LOCAL_TOOL_FAILED",
  "DASHBOARD_ACTION_REQUIRED",
  "PROVIDER_UI_API_DRIFT",
  "GO_LIVE_REFUSED",
  "SMOKE_FAILED",
] as const;

export type SetupHaltCode = (typeof SETUP_HALT_CODES)[number];

export type SetupHaltContext = Record<string, string | number | boolean | null | undefined | string[]>;

export class SetupHalt extends Error {
  readonly code: SetupHaltCode;
  readonly phase: string;
  readonly context: SetupHaltContext;

  constructor(code: SetupHaltCode, message: string, phase: string, context: SetupHaltContext = {}) {
    super(`${code}: ${message}`);
    this.name = "SetupHalt";
    this.code = code;
    this.phase = phase;
    this.context = context;
  }
}

export function halt(
  code: SetupHaltCode,
  message: string,
  phase: string,
  context: SetupHaltContext = {},
): never {
  throw new SetupHalt(code, message, phase, context);
}
