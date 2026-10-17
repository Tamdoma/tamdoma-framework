export type FleetHaltCode =
  | "FLEET_SETUP_MISSING"
  | "FLEET_FILE_MISSING"
  | "FLEET_FILE_LOCKED"
  | "FLEET_LINGER_OFF"
  | "DEPLOYED_COMMIT_UNVERIFIED"
  | "DEPLOYED_COMMIT_MISSING_LOCALLY"
  | "RUNTIME_NOT_EMDASH"
  | "BACKUP_BUCKET_ENV_EMPTY"
  | "MEDIA_HASH_MISMATCH"
  | "MEDIA_HASH_UNVERIFIABLE"
  | "UPLOAD_READBACK_MISMATCH"
  | "BACKUP_KEY_EXISTS"
  | "RESTORE_COMPARE_FAILED"
  | "DRILL_CLEANUP_UNPROVEN"
  | "EXPORT_SCHEMA_CHANGED"
  | "EXPORT_UNSUPPORTED_OBJECT"
  | "SUBFOLDER_LOCKFILE_MISSING"
  | "DRILL_SEARCH_FAILED";

export type FleetHaltContext = Record<string, string | number | boolean | null>;

export class FleetHalt extends Error {
  readonly code: FleetHaltCode;
  readonly context: FleetHaltContext;

  constructor(code: FleetHaltCode, message: string, context: FleetHaltContext = {}) {
    super(message);
    this.name = "FleetHalt";
    this.code = code;
    this.context = context;
  }
}

export const fleetHalt = (code: FleetHaltCode, message: string, context: FleetHaltContext = {}): never => {
  throw new FleetHalt(code, message, context);
};
