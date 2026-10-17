# Plan: emdash-header-parity

Debate off (`debate: "no"`): synthesis direct from brief + locked design (emdash-convert-fit fork `emdash-headers`, Taken "1a"; workers-deploy-run fork `headers-owner` Q2 only). No live calls; all proofs are local. Deploy config `worker.canonical_host` is config, not a credential — `akrogon status` shows no `Missing:` lines.

## Decisions

- D1 — One owner. `pattern-emdash-worker.ts`'s `withCsp` becomes `wrapResponse(response, request)` and sets, in this order: (a) the merged `security-headers.json` map on every response whose path is not `/_emdash` or `/_emdash/*`, replacing upstream values via `headers.set`; (b) `Content-Security-Policy` = `csp-policy.json`'s compiled header, as today; (c) `X-Robots-Tag: noindex` when `new URL(request.url).hostname !== canonicalHost`. Order (a) before (b)/(c) means a map key for CSP or X-Robots-Tag — accepted on EmDash, refused on static — can never undo them. Response is rebuilt first (immutable headers on `Response.redirect`); headers the wrapper does not own are kept.
- D2 — Canonical host file. `src/emdash/canonical-host.json` = `{ "host": "<worker.canonical_host>" }`, written by write-profile from `--deploy-config` `worker.canonical_host`, parsed as a required non-empty string; missing or empty halts `INVALID_CONFIG` naming the key (same code the existing `account_label` check uses). `Astro.site` is never consulted.
- D3 — Shared merge. `write-policy.ts` exports `mergeSecurityHeaders(securityHeaders: Record<string,string> | null): ReadonlyArray<readonly [string, string]>`: `BASELINE_HEADERS` in file order, each replaced (case-insensitive match) by a same-named analytics override, then remaining keys appended in sorted key order as written. `renderHeaders` re-derives its `/*` block through it after the reserved-key refusal, so static `_headers` text stays byte-identical and the refusal stays static-only (headers-single-writer design C F1).
- D4 — `security-headers.json` shape changes. write-profile writes `mergeSecurityHeaders(await loadAnalyticsHeaders(...))` as a JSON object — baseline-cased names in baseline order, then additions — not the raw overrides map. EmDash keeps accepting reserved keys (x-robots-tag, content-security-policy) into the map; the wrapper's set-order (D1) is what protects CSP and noindex there. Only reader after this leaf is the Worker wrapper; only writer is write-profile.
- D5 — Export inventory. `computeWrittenPaths` adds `src/emdash/canonical-host.json` beside `security-headers.json`/`csp-policy.json`, so the receipt lists it.
- D6 — Middleware shrinks. `pattern-emdash-middleware.ts` drops the `security-headers.json` import and merge loop; media cache rule (`/_emdash/api/media/file/`, `/_image` → `Cache-Control: public, max-age=3600`) and the 404 `no-store`/`cache.set(false)` rule stay. Header comment states the Worker wrapper owns security headers and keeps the `/_emdash` reason.
- D7 — Test site sync. `test/emdash-kit/site/src/`: `worker.ts` syncs to the new kit worker at implementation time (it bundles the site copy, so the copy is the code under test); `middleware.ts` syncs to the new kit middleware (e2e runs it; the site copy today is stale and lacks the kit's `/_emdash` exclusion — not merged on `/_emdash` either way). `security-headers.json` becomes the merged-map shape (one baseline override `X-Frame-Options: SAMEORIGIN`, one addition `Permissions-Policy: camera=()`; **no** `x-robots-tag` — e2e asserts map keys verbatim on the 127.0.0.1 dev host, where post-change responses carry `noindex`). `canonical-host.json` = `{"host":"fixture-static.test"}` (matches fixture deploy.yaml). `worker-redirects.json` gains `/gone` → 410 so the worker test covers a 410 at the real boundary.
- D8 — Open-for-the-plan answers (design): the host file is `canonical-host.json` beside `security-headers.json` (shape in D2); the EmDash kit doc that describes worker+middleware is `dev-build-astro/kit/README.md` (plus `kit/quickref.md`, whose `merge security-headers.json` claim goes stale).
- D9 — Criterion-2 host set: canonical host (no noindex), `*.workers.dev` (noindex), version preview `*.workers.dev` (noindex). Asserted via bundled-module `fetch` calls with constructed `Request`s — the pattern cache-response.test.ts uses — because miniflare 5's `dispatchFetch` performs a real network fetch (ENOTFOUND on fake hosts, observed in run).
- D10 — Known limitation preserved (design): the wrapper sets the compiled site CSP on `/_emdash` responses, possibly replacing EmDash's own admin CSP. Binding keeps "the compiled CSP as today"; unchanged here, recorded for the implementation report.
- D11 — `csp-security-guide.md` and `phases/setup.md` `--out-policy` sentences stay true ("worker sets CSP"); only `convert.md`, `kit/README.md`, `kit/quickref.md` change for criterion 8. No other doc is affected.

## Read-first paths

- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-worker.ts` (`withCsp` :42-49, fetch :52-64)
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-middleware.ts` (merge :28-35, media :37-42, 404 :44-47)
- `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts` (`BASELINE_HEADERS` :55-59, `RESERVED_HEADERS` :62-66, `renderHeaders` :405-434, `parseSecurityHeadersFromYaml` :127)
- `.claude/skills/_shared/libraries/csp/security-headers.ts` (`parseSecurityHeaders`, reserved-refusal-free by design)
- `.claude/skills/dev-build-emdash/scripts/write-profile.ts` (`deployRaw` :390, kit copies :479-481, `loadAnalyticsHeaders` write :570-571)
- `.claude/skills/dev-build-emdash/scripts/export.ts` (`computeWrittenPaths` :128-150)
- Tests: `.claude/skills/dev-build-astro/test/emdash-kit/worker-response.test.ts`, `cache-response.test.ts`, `baseline.test.ts`, `site/src/{worker,middleware}.ts`, `site/src/emdash/*.json`; `.claude/skills/dev-build-emdash/test/write-profile.test.ts` (`runWriteProfile` :43, baseline assertion :121, merged-map case :341), `route-fidelity.test.ts` (CONVERT_DOC :12)
- Docs: `.claude/skills/dev-build-emdash/subroutines/convert.md`, `.claude/skills/dev-build-astro/kit/README.md` (:351-363), `kit/quickref.md` (:62-63)

## File/criterion checklist — waves

### Wave 1

- U1 csp library — owns `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts`. D3: export `mergeSecurityHeaders`, refactor `renderHeaders` onto it (byte-identical output, refusal stays). Byte-identity is guarded by the existing csp-spine/csp-compiler `checks` coverage; no new file.
- U3 kit worker + middleware + site sync — owns `pattern-emdash-worker.ts`, `pattern-emdash-middleware.ts`, `test/emdash-kit/site/src/worker.ts`, `test/emdash-kit/site/src/middleware.ts`. D1, D6, D7. Needs nothing from U1's code (consumes JSON files only); disjoint paths.
- U4 docs — owns `subroutines/convert.md`, `kit/README.md`, `kit/quickref.md`. D8, D11. Disjoint paths.

### Wave 2

- U2 write-profile + export — owns `scripts/write-profile.ts`, `scripts/export.ts`. D2, D4, D5. Consumes U1's `mergeSecurityHeaders` (import) and fixes the generated-file contract U3's worker reads (`canonical-host.json` name/shape from D2), so it lands after W1.

## Criterion → proof map

| # | Criterion (boundary, before → after) | Test + command | Size | Rerun trigger |
|---|--------------------------------------|----------------|------|----------------|
| 1 | Canonical host, no-analytics site: page/301/410/404 each carry the three baseline headers with csp values + compiled CSP, no `X-Robots-Tag`. Before: only CSP, no baseline (map is `{}`). Two halves: write-profile emits the pure baseline map when analytics has no headers (`write-profile.test.ts` happy path); bundled worker applies the map to all four response kinds on the canonical host (`worker-response.test.ts` `canonical-host responses carry the merged security headers`) | `bun test ./.claude/skills/dev-build-emdash/test/write-profile.test.ts`; `bun test ./.claude/skills/dev-build-astro/test/emdash-kit/worker-response.test.ts` | minutes / seconds | write-profile.ts, write-policy.ts; pattern-emdash-worker.ts, site copies |
| 2 | Same requests on `*.workers.dev` and version-preview hosts also carry `X-Robots-Tag: noindex`. Before: absent | `worker-response.test.ts` `non-canonical hosts carry noindex`. Same command | seconds | pattern-emdash-worker.ts, canonical-host.json |
| 3 | Analytics `security.headers` overriding one baseline + adding one header: page carries the override (replacing upstream `DENY`) and the addition. Before: wrapper never sets them | Same worker-response canonical test (fixture map carries `X-Frame-Options: SAMEORIGIN` + `Permissions-Policy`) and write-profile merged-map test (`security.headers entries merge into the baseline map`) | seconds / minutes | write-policy.ts, write-profile.ts, worker |
| 4 | `/_emdash` response: EmDash's own values stay, no map value added, compiled CSP still replaces upstream CSP, non-canonical host still noindex | `worker-response.test.ts` `/_emdash keeps its own headers, gains compiled CSP and noindex` | seconds | pattern-emdash-worker.ts |
| 5 | Media under `/_emdash/api/media/file/` or `/_image` keeps `Cache-Control: public, max-age=3600`; 404 keeps `no-store`. Two halves: real middleware media rule (`cache-response.test.ts`, plus existing e2e media assertions at :303-340) and wrapper pass-through (`worker-response.test.ts` `headers the wrapper does not own pass through unchanged`) | `bun test ./.claude/skills/dev-build-astro/test/emdash-kit/cache-response.test.ts`; worker-response same command | seconds | pattern-emdash-middleware.ts, pattern-emdash-worker.ts |
| 6 | Headers the wrapper does not own (`Content-Type`, `Location`, `Cache-Control`) unchanged on page/redirect/404/media | Same worker-response pass-through test | seconds | pattern-emdash-worker.ts |
| 7 | Export's written-files list and receipt include `src/emdash/canonical-host.json`; the file is written with the deploy-config host | write-profile tests: `happy path` existsSync + content, `conversion materializes…` `computeWrittenPaths` assertion | minutes | write-profile.ts, export.ts |
| 8 | `convert.md`, `kit/README.md`, `kit/quickref.md` attribute security headers + preview noindex to the Worker wrapper and name `canonical-host.json` / `worker.canonical_host` | `route-fidelity.test.ts` `the convert doc names the worker-owned headers…`; `baseline.test.ts` `emdash kit header ownership docs` | seconds | the three docs |

Supporting refusal (not a brief criterion, locked by design): deploy config missing `worker.canonical_host` halts `INVALID_CONFIG` — `write-profile.test.ts` `a deploy config without worker.canonical_host halts INVALID_CONFIG`. Ordering guard: `reserved names in the map cannot undo CSP or noindex` (scratch site copy keeps `x-robots-tag` out of the committed fixture).

No new proof machinery: `bun test` on existing runners plus the existing `runWriteProfile`/`createFixtureRoot`/bundle-stub helpers. `checks.cheap` covers the leaf at verify; the brief names no whole run.

## Planned tests written this pass (red record on base 35ac65ec9)

- `check worker-response: 1 …/check-worker-response-1792138034695-2548758.log` — 3 pass / 4 fail on base: merged map absent (`X-Content-Type-Options: null`), `noindex` absent on all three non-canonical cases and `/_emdash` preview, reserved-ordering case fails on `noindex` — all missing behavior (C1-C4 red-on-base). Kept-behavior parts green.
- `check break-passthrough: 1 …/check-break-passthrough-1792138143943-2555140.log` — deliberate break (wrapper sets `Cache-Control`/`Content-Type`) turns the C5/C6 pass-through test red (`max-age=3600` → `private`); reverted.
- `check cache-response: 1 …/check-cache-response-1792138047780-2549395.log` — 2 pass / 1 fail on base: middleware still merges, so a public response carries `X-Frame-Options: SAMEORIGIN` where the test expects none — red for the move; the media `Cache-Control` assertion is green on base.
- `check break-media: 1 …/check-break-media-1792138156069-2555758.log` — deliberate break (media `set` dropped) turns the media `Cache-Control` assertion red; reverted.
- `check write-profile: 1 …/check-write-profile-1792138120750-2551547.log` — 11 pass / 4 fail on base: happy path missing `canonical-host.json` + baseline-map assertion, merged-map test gets raw overrides, `INVALID_CONFIG` refusal absent (`exitCode 0`), `computeWrittenPaths` lacks `src/emdash/canonical-host.json`. C1/C3/C7 red-on-base.
- `check convert-doc: 1 …/check-convert-doc-1792138089997-2551545.log` — 1 fail on base: `convert.md` names no `canonical-host.json`.
- `check doc-assertions: 1 …/check-doc-assertions-1792138045698-2549397.log` — 7 pass / 2 fail on base: kit README and quickref name no wrapper ownership/noindex.

Log paths are under `<leaf>/implementation/`. Intended-red comparisons are not run at plan.synthesis per the seat rule.

## Docs checklist

- `.claude/skills/dev-build-emdash/subroutines/convert.md` — wrapper owns security headers + preview noindex; write-profile writes merged map + `canonical-host.json` from `worker.canonical_host`.
- `.claude/skills/dev-build-astro/kit/README.md` — worker/middleware entries updated (wrapper owns security headers + noindex from `canonical-host.json`; middleware keeps media cache + 404 rules only).
- `.claude/skills/dev-build-astro/kit/quickref.md` — same two lines corrected.
- No other agent or human doc is affected.

## Implementation notes

- 2026-10-16 (implement A): `test/emdash-kit/site/src/worker.ts` and `site/src/middleware.ts` are under `test/` so they match `src/test-files.ts`; U3's commit carrying the sync must end with `Test-Change: <path> synced to the kit file the leaf ships (plan D7)` per file.
- 2026-10-16 (implement A): the committed W1 head leaves a generated site whose worker imports `canonical-host.json` before write-profile writes it (U2 lands next); the planning test commit is green-equivalent because the test site carries its own committed fixture. No bisect-safety contract is documented in the brief, so the transient gap stands.
- 2026-10-16 (implement A): `wrapResponse` compares `new URL(request.url).hostname` to `canonicalHostJson.host` — deploy `canonical_host` is a bare host in every fixture and config; a host:port request (local 127.0.0.1:port) correctly compares non-canonical.
- 2026-10-16 (check.fix A): F1 — the F5 consent control runs `run-gates --project <dir> --dist-root <built_root>`; bare `--project` no longer reaches consent because dist-scoped gates halt `DIST_ROOT_MISSING` first under empty-substitution. Passing the real built root preserves the `CONSENT_MISSING_CONFIG` regression.
- 2026-10-16 (check.fix A): F2 — criterion-8 prose regexes replaced with fixed-reference assertions (`canonical-host.json`, `worker.canonical_host`); the ownership claim is human-reviewed (review-B "prose is correct on human review").
