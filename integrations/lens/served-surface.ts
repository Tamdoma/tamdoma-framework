import type { EditEvidence } from './closure-proof';
import { observeContent } from './closure-proof';

const SERVED_SURFACE_TIMEOUT_MS = 5000;

export interface ServedSurfaceReport {
  url: string;
  reachable: boolean;
  detail: string | null;
  presentMissing: string[];
  absentPresent: string[];
}

/**
 * D13 — report-only literal presence on the fetched served body, using the same two-view match the
 * local path uses. No HTML parser and no `.claude/` import. An unreachable host, a non-2xx response,
 * or a failing literal is reported and never converts a passing closure into a failure.
 */
export async function reportServedSurface(servedUrl: string, evidence: EditEvidence): Promise<ServedSurfaceReport> {
  let body: string;
  try {
    const response = await fetch(servedUrl, { signal: AbortSignal.timeout(SERVED_SURFACE_TIMEOUT_MS) });
    if (!response.ok) {
      return { url: servedUrl, reachable: false, detail: `HTTP ${response.status}`, presentMissing: [], absentPresent: [] };
    }
    body = await response.text();
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    return { url: servedUrl, reachable: false, detail, presentMissing: [], absentPresent: [] };
  }
  const observed = observeContent(body);
  const occurs = (literal: string): boolean => observed.raw.includes(literal) || observed.decoded.includes(literal);
  return {
    url: servedUrl,
    reachable: true,
    detail: null,
    presentMissing: evidence.present.filter((literal) => !occurs(literal)),
    absentPresent: evidence.absent.filter(occurs)
  };
}
