export type HaltCode =
  | "MISSING_INPUT"
  | "INVALID_HANDOFF"
  | "MISSING_CONFIRM"
  | "MISSING_FIXTURE_ENV"
  | "LINK_PLAN_SCHEMA_UNSUPPORTED"
  | "LIVE_VERIFY_FAILED"
  | "NETWORK_ALREADY_ARCHIVED"
  | "INVALID_STATE"
  | "COOLDOWN_NOT_ELAPSED"
  | "STAGE_2_FAILED"
  | "SNAPSHOT_HASH_MISMATCH"
  | "ABORT_REFUSED_STAGE_2_STARTED"
  | "CONNECTOR_FAILED"
  | "LINK_TARGET_UNRESOLVED";

export const HALT_CODES: readonly HaltCode[] = [
  "MISSING_INPUT",
  "INVALID_HANDOFF",
  "MISSING_CONFIRM",
  "MISSING_FIXTURE_ENV",
  "LINK_PLAN_SCHEMA_UNSUPPORTED",
  "LIVE_VERIFY_FAILED",
  "NETWORK_ALREADY_ARCHIVED",
  "INVALID_STATE",
  "COOLDOWN_NOT_ELAPSED",
  "STAGE_2_FAILED",
  "SNAPSHOT_HASH_MISMATCH",
  "ABORT_REFUSED_STAGE_2_STARTED",
  "CONNECTOR_FAILED",
  "LINK_TARGET_UNRESOLVED",
] as const;

export type TeardownAction = "stage_1" | "stage_2" | "abort" | "cancel_pending" | "full";
export type RetirementMode = "let_expire" | "retain" | "transfer_out_pending";

export interface TeardownInputs {
  readonly action: TeardownAction;
  readonly network_root: string;
  readonly archive_root: string;
  readonly network_id?: string;
  readonly confirm?: boolean;
  readonly now?: string;
  readonly cooldown_days?: number;
  readonly retirement_mode?: RetirementMode;
  readonly restore_link?: boolean;
  readonly dry_run?: boolean;
  readonly simulate_live_verify_failure?: boolean;
  readonly simulate_stage2_failure?: boolean;
  readonly simulate_archive_partial_failure?: boolean;
}

export interface TeardownOutputs {
  readonly log_path: string;
}

export interface TeardownHandoff {
  readonly $schema: "handoff-v1";
  readonly objective?: string;
  readonly inputs: TeardownInputs;
  readonly outputs: TeardownOutputs;
  readonly user_confirmation?: {
    readonly proceed: boolean;
    readonly confirmed_at: string;
  };
}

export type HandoffParseResult =
  | { readonly ok: true; readonly handoff: TeardownHandoff }
  | { readonly ok: false; readonly code: HaltCode; readonly detail: string };
