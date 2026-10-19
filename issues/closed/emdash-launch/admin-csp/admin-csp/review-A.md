# Review A: admin-csp

- Base: `77cde526f` (`AKROGON_BASE`)
- Reviewed head: `57edd48bb` (diff `77cde526f..HEAD`, 6 files: pattern, generated copy, test, 3 doc files)
- Verdict: **ready**

## What the diff does

D1 as planned: `wrapResponse` sets `Content-Security-Policy` from `cspPolicyJson.header` unless `emdashOwned && response.headers.has("Content-Security-Policy")`. One guarded `headers.set`, `emdashOwned` test reused, generated `worker.ts` re-applied byte-identical (`diff -q` clean), docs updated on the three lines the plan named.

## Criteria check

1. Upstream CSP on `/_emdash` kept byte-identical incl. media sandbox — proven: wrapper copies upstream headers into `wrapped` and no longer overwrites inside the namespace; test asserts literal values at the post-wrap boundary.
2. `/_emdash` with no CSP gets site CSP — proven: `has()` false → `headers.set` runs; test `a /_emdash response without an upstream CSP gets the site CSP` green.
3. Boundary + site paths + noindex — proven: `/_emdash-other` is outside the `=== "/_emdash" || startsWith("/_emdash/")` test, gets the site CSP and the merged map even with an upstream CSP present (stub `default-src 'boundary'` replaced — the stronger proof). `/`, 301/410/404, non-canonical noindex cases green as before.
4. Real `buildEmDashCsp` output — proven: stub `/_emdash/admin` sends the pinned core's `buildEmDashCsp(undefined, "https://storage.example.test")` output imported from the site's installed `emdash@1.0.1` `src/astro/middleware/csp.ts`; response CSP equals it exactly, `form-action 'self'` present.

## Evidence

- `check worker-response: 1 implementation/check-worker-response-1792279966083-1588144.log` — red before product code, the two keep-assertions failing as planned.
- `check worker-response: 0 implementation/check-worker-response-1792280026632-1596723.log` — 10 pass on `3a32df4a7`.
- `verify cheap: 0 implementation/check-cheap-1792280067017-1599215.log` — `akrogon verify` green on `3a32df4a7`.
- Test-Change trailers verified: `worker-response.test.ts` change cites #274 + brief (cited outcome the old expectation contradicted); `site/src/worker.ts` cited as generated-copy regeneration, no expectation change.

## Points checked, no findings

- `csp-spine.test.ts` stage 6 asserts CSP on `/old` (redirect) and `/other` passthrough — neither is `/_emdash`, stays true; `csp-build-materialization.test.ts` regex `headers.set("Content-Security-Policy"` still matches.
- Redirect/410 table responses keep the site CSP (upstream `Response` never has a CSP; D2) — covered by the two Miniflare table tests.
- `emdash-runtime-guide.md` worker line describes routing/scheduled only, no CSP claim — not stale. SKILL.md has no verbatim claim. No `AREA.md` in the diff.
- `headers.has` on `response` vs `wrapped` equivalent (wrapped copies upstream headers verbatim at construction).
- Report runs the planned command, cites run log paths that exist, records base/head and the stated limitation faithfully (D5: no production-mode core proof; dissent recorded).

## Findings

None. No Fix, no Nit, no operator actions.
