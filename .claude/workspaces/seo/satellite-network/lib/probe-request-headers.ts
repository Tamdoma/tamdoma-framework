// probe-request-headers: the single home of the request headers both dilutor
// probes send — the audit's check-dilutor-liveness fetchDilutorOnce (every
// redirect hop) and arch-discover-providers' probe-source.ts. HTML-asking
// Accept: some routers answer 500 to Bun's default `accept: */*` (#695). No
// User-Agent key: the runtime's honest UA stays (liveness-agreement lock).
export const PROBE_REQUEST_HEADERS: Record<string, string> = {
  accept: 'text/html,application/xhtml+xml,*/*;q=0.8'
};
