#!/usr/bin/env bun
/**
 * Mockup-host reachability probe for connectors/doctor.
 *
 * Reachability is TLS/HTTP-layer success at ANY status: before the first
 * upload the Mockups Worker legitimately serves 404, and a root 404 proves
 * reachability, never Worker identity. On failure the cause is classified
 * (dns | tls | timeout | other) so the MOCKUP_HOST_UNREACHABLE halt can drive
 * an accurate operator DNS prompt.
 */

export type ProbeFailureCause = 'dns' | 'tls' | 'timeout' | 'other';

export type ProbeResult =
  | { ok: true; status: number }
  | { ok: false; cause: ProbeFailureCause; message: string };

function collectMessages(error: unknown): string {
  const parts: string[] = [];
  let current: unknown = error;
  while (current instanceof Error) {
    parts.push(`${(current as NodeJS.ErrnoException).code ?? ''} ${current.message}`);
    current = current.cause;
  }
  if (parts.length === 0) parts.push(String(error));
  return parts.join(' | ');
}

export function classifyProbeFailure(error: unknown): { cause: ProbeFailureCause; message: string } {
  const message = collectMessages(error);
  if (error instanceof Error && (error.name === 'AbortError' || error.name === 'TimeoutError')) {
    return { cause: 'timeout', message };
  }
  // Bun on Windows folds NXDOMAIN into generic connect errors (FailedToOpenSocket /
  // "Unable to connect"), so connection-level refusals classify as dns by design:
  // for a CNAME-fronted mockup host both states mean "DNS is not pointing at the
  // Worker yet", and the raw message travels with the cause for operator judgment.
  if (/ENOTFOUND|EAI_AGAIN|getaddrinfo|DNS|FailedToOpenSocket|Unable to connect|ECONNREFUSED/i.test(message)) {
    return { cause: 'dns', message };
  }
  if (/CERT|TLS|SSL|HANDSHAKE|DEPTH_ZERO|UNABLE_TO_VERIFY/i.test(message)) {
    return { cause: 'tls', message };
  }
  if (/timed? ?out/i.test(message)) {
    return { cause: 'timeout', message };
  }
  return { cause: 'other', message };
}

export async function probeMockupHost(host: string, timeoutMs: number): Promise<ProbeResult> {
  try {
    const response = await fetch(`https://${host}/`, {
      method: 'GET',
      redirect: 'manual',
      signal: AbortSignal.timeout(timeoutMs)
    });
    return { ok: true, status: response.status };
  } catch (error) {
    return { ok: false, ...classifyProbeFailure(error) };
  }
}

if (import.meta.main) {
  const argv = process.argv.slice(2);
  const args: Record<string, string> = {};
  for (let index = 0; index < argv.length; index += 2) {
    args[argv[index].replace(/^--/, '')] = argv[index + 1] ?? '';
  }
  const host = args.host;
  if (!host) {
    console.error('Usage: bun probe-mockup-host.ts --host <mockup-host> [--timeout-ms 10000]');
    process.exit(2);
  }
  const timeoutMs = args['timeout-ms'] ? Number.parseInt(args['timeout-ms'], 10) : 10000;
  const result = await probeMockupHost(host, timeoutMs);
  console.log(JSON.stringify(result, null, 2));
  process.exit(result.ok ? 0 : 1);
}
