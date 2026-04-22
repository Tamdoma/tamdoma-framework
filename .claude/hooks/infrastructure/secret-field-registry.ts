// The first live allowlist entry lands with the follow-on canonical-op issue.
export const SECRET_FIELD_ALLOWLIST: Readonly<Record<string, ReadonlySet<string>>> = {};

export function isSecretFieldAllowed(op: string, field: string): boolean {
  return SECRET_FIELD_ALLOWLIST[op]?.has(field) ?? false;
}
