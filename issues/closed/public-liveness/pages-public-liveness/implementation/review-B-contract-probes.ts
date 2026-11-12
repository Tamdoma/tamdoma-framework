import assert from "node:assert/strict";
import { checkLiveness, resolveLivenessAddresses } from "./.claude/skills/dev-cf-pages-deploy/subroutines/validation/liveness";
import { queryDns, type DohQueryResult } from "./.claude/skills/_shared/libraries/cf-transport";
const failures: string[] = [];
const check = (label: string, condition: boolean, detail: object): void => {
  console.log(JSON.stringify({ label, pass: condition, ...detail }));
  if (!condition) failures.push(label);
};
const config = { infrastructure: { cf_hosting_pool: [], liveness_settle_timeout_sec: 1, liveness_check_attempts: 1, liveness_check_timeout_seconds: 1 } } as Parameters<typeof resolveLivenessAddresses>[1];
const hung = (async (_url: RequestInfo | URL, init?: RequestInit): Promise<Response> => new Promise((_resolve, reject) => {
  const signal = init!.signal!;
  if (signal.aborted) reject(signal.reason);
  else signal.addEventListener("abort", () => reject(signal.reason), { once: true });
})) as typeof fetch;
const started = performance.now();
const timeout = await resolveLivenessAddresses("site-1.example.test", config, { fetch: hung }).then(() => "unexpected-success", (error: Error) => error.message);
const elapsed = performance.now() - started;
check("settle deadline bounds hung DoH", elapsed < 1500 && timeout.includes("LIVENESS_SETTLE_TIMEOUT"), { elapsedMs: elapsed, configuredDeadlineMs: 1000, timeout });
const typeFetch = (async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
  const url = new URL(String(input));
  if (url.hostname === "r2.test" && url.searchParams.get("type") === "1") return hung(input, init);
  return Response.json({ Status: 0, Answer: url.searchParams.get("type") === "1" ? [{ type: 1, data: "203.0.113.1" }] : [] });
}) as typeof fetch;
const typeStarted = performance.now();
const typeResult = await queryDns({ hostname: "example.com", resolvers: ["https://r1.test/q", "https://r2.test/q"], types: [1, 28], perRequestCapMs: 400, fetcher: typeFetch });
const typeElapsed = performance.now() - typeStarted;
check("completed types do not await redundant resolver", typeElapsed < 200, { elapsedMs: typeElapsed, positive: [...typeResult.positive], outcomes: typeResult.outcomes });
const originalFetch = globalThis.fetch;
let globalCalls = 0;
let injectedCalls = 0;
globalThis.fetch = (async () => { globalCalls += 1; throw new Error("unexpected global fetch"); }) as typeof fetch;
try {
  const doh = async (): Promise<DohQueryResult> => ({ positive: new Map([[1, ["203.0.113.1"]]]), outcomes: [] });
  const injected = (async () => { injectedCalls += 1; return new Response("<title>ok</title>", { headers: { "content-type": "text/html" } }); }) as typeof fetch;
  const result = await checkLiveness({ domain: "site-1.example.test", url: "https://site-1.example.test/", config }, { doh, fetch: injected }).then(() => "success", (error: Error) => error.message);
  check("injected page fetch is used", result === "success" && injectedCalls === 1 && globalCalls === 0, { result, injectedCalls, globalCalls });
} finally {
  globalThis.fetch = originalFetch;
}
assert.deepEqual(failures, [], "review contract probes failed");
