/**
 * security.headers reader (headers-single-writer brief-1, plan D2).
 *
 * Parses the security.headers mapping of an already-loaded analytics-config
 * document. Sync, pure, never reads files and never throws: the caller owns
 * both the YAML load and the reaction to a malformed shape.
 *
 * Absent security block or absent headers key -> { ok: true, headers: null }.
 * headers that is not a map of string values -> { ok: false, detail }.
 *
 * Refusal of reserved header names is deliberately not here: EmDash reads the
 * same map and must not inherit it.
 */

interface SecurityHeadersParsed {
  ok: true;
  headers: Record<string, string> | null;
}

interface SecurityHeadersMalformed {
  ok: false;
  detail: string;
}

export function parseSecurityHeaders(
  artifact: unknown,
): SecurityHeadersParsed | SecurityHeadersMalformed {
  if (typeof artifact !== 'object' || artifact === null || !('security' in artifact)) return { ok: true, headers: null };
  const security = (artifact as Record<string, unknown>).security;
  if (typeof security !== 'object' || security === null || !('headers' in security)) return { ok: true, headers: null };
  const headers = (security as Record<string, unknown>).headers;
  const malformed = typeof headers !== 'object'
    || headers === null
    || Array.isArray(headers)
    || Object.values(headers).some((value) => typeof value !== 'string');
  if (malformed) {
    return { ok: false, detail: 'security.headers must be a map of header name to string value' };
  }
  return { ok: true, headers: headers as Record<string, string> };
}
