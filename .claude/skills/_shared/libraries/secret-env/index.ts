import { existsSync, readFileSync } from "node:fs";

export type SecretRead =
  | {
    ok: true;
    value: string;
  }
  | {
    ok: false;
    envVar: string;
    remediation: string;
  };

export type SecretHaltCode = "MISSING_ENV";

export class SecretHalt extends Error {
  readonly code: SecretHaltCode;
  readonly envVar: string;
  readonly remediation: string;

  constructor(code: SecretHaltCode, envVar: string, remediation: string) {
    super(`${code}: ${envVar} must be present in ${remediation}`);
    this.name = "SecretHalt";
    this.code = code;
    this.envVar = envVar;
    this.remediation = remediation;
  }
}

const secrets = new Set<string>();

export const FRAMEWORK_DEFAULT_SECRET_NAMES = {
  elevenLabsApiKey: "TAMDOMA_ELEVENLABS_API_KEY",
  emdashAdminPasskey: "EMDASH_ADMIN_PASSKEY",
  emdashTransferToken: "EMDASH_TOKEN",
} as const;

export const registerSecret = (value: string): void => {
  if (value.length === 0) return;
  secrets.add(value);
  // Provider error bodies echo request values inside JSON, where quotes and
  // backslashes are escaped; both forms must redact or the echoed body leaks.
  const escaped = JSON.stringify(value).slice(1, -1);
  if (escaped !== value) secrets.add(escaped);
};

export const redact = (value: string): string => {
  let current = value;
  for (const secret of secrets) current = current.split(secret).join("<redacted>");
  return current;
};

export const redactRecord = <T extends Record<string, unknown>>(value: T): T =>
  JSON.parse(redact(JSON.stringify(value))) as T;

// A found non-empty value registers for redaction because callers pass these
// tokens to systems whose errors can be logged or stored.
export const readEnvFileValue = (envPath: string, key: string): string | null => {
  if (!existsSync(envPath)) return null;
  const content: string = readFileSync(envPath, "utf8");
  for (const line of content.split("\n")) {
    const trimmed: string = line.trim();
    if (trimmed === "" || trimmed.startsWith("#")) continue;
    let rest: string = trimmed;
    if (rest.startsWith("export ")) rest = rest.slice("export ".length).trimStart();
    const eq: number = rest.indexOf("=");
    if (eq <= 0) continue;
    const found: string = rest.slice(0, eq).trim();
    if (found !== key) continue;
    let value: string = rest.slice(eq + 1).trim();
    if (value.length >= 2 && ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'")))) {
      value = value.slice(1, -1);
    }
    if (value.length > 0) registerSecret(value);
    return value;
  }
  return null;
};

export const readSecret = (envVar: string, remediation = ".env"): SecretRead => {
  const value = process.env[envVar];
  if (value === undefined || value.length === 0) {
    return { ok: false, envVar, remediation };
  }
  registerSecret(value);
  return { ok: true, value };
};

export const resolveSecret = (envVar: string, remediation = ".env"): string => {
  const secret = readSecret(envVar, remediation);
  if (!secret.ok) throw new SecretHalt("MISSING_ENV", secret.envVar, secret.remediation);
  return secret.value;
};
