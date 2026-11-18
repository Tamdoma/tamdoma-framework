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
  if (value.length > 0) secrets.add(value);
};

export const redact = (value: string): string => {
  let current = value;
  for (const secret of secrets) current = current.split(secret).join("<redacted>");
  return current;
};

export const redactRecord = <T extends Record<string, unknown>>(value: T): T =>
  JSON.parse(redact(JSON.stringify(value))) as T;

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
