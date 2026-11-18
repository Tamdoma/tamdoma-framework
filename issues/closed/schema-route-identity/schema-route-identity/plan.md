# Plan: schema-route-identity

Plan-synthesis slot A. Sources: brief.md, design.md (signposts, gate-evidence F2 O1/O1, standing-design), live worktree at `/home/ivan/.akrogon/worktrees/framework/schema-route-identity` head `def6a2465a`.

## Read-first paths

- `.claude/skills/dev-build-astro/scripts/verify-schema-conformance.js` — the only product file edited; `resolveTokens`, `idMatcher`, `inspectRoutes`, `verifyPlannedContent`, `readRouteRecords`, `verifyRoutesResult`, `selfTest`/`runFixture` all live here.
- `.claude/skills/_shared/libraries/file-route/index.js` — `readUrlPolicy` (reads `dist/.build-origin.json`, errors `SITEMAP_ORIGIN_MISSING`/`SITEMAP_ORIGIN_MALFORMED`) and `fileUrl` (emitted pathname under format + trailing_slash + base). Reused as-is; no edits.
- `.claude/skills/_shared/libraries/meta-slice/index.js` — `walkHtmlFiles`, `routeFromFile` (kept for dist existence errors only; route keys stop using `routeFromFile`'s shape-projection).
- `.claude/skills/_shared/libraries/schema-plan/index.js` — `parseSchemaPlan`, `TOKEN_PATTERN`, `canonicalToken`; unchanged.
- `.claude/skills/_shared/scripts/inject-schema-facts.ts` — merge order `{...globals, ...routeFacts, ...binding.tokens}` the verifier mirrors; declared-but-unbound tokens stay out of `token_values`. Unchanged.
- `.claude/skills/dev-build-astro/kit/pattern-build-origin.cjs` — writes the `.build-origin.json`/`.build-published.json` record pair fixtures must mirror byte-for-byte (minus `build_id`/`built_at`).
- `.claude/skills/dev-build-astro/verification-gates.json` — gate description to refresh.
- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md` — gate contract doc to refresh.
- `learnings/LESSONS.md` — read; no lesson matches this leaf's mechanism.

## Context observed

- Baseline: `node .claude/skills/dev-build-astro/scripts/verify-schema-conformance.js --self-test` exits 0 at head (`check baseline-self-test2: 0`, `implementation/check-baseline-self-test2-1794988397538-836964.log`). Readiness proofs also record `bun run test:schema-conformance` green and `schema-spine.test.ts` + `internal-gate-function.test.ts` + two SEO tests green at head `def6a2465a` (75 pass 0 fail).
- `fileUrl` probes at head (file/never policy): `index.html→/`, `services.html→/services`, `locations/austin.html→/locations/austin`, `x/index.html→/x/index`, `404.html→/404`. Astro emits `x.html` for route `/x` under `format: 'file'`; every fixture dist instead stores `x/index.html`, which `fileUrl` resolves to `/x/index` — the record/dist disagreement C targets.
- Fixtures today: all 17 record `site` values that differ from emitted `@id` origins; plans always bind `site-url` explicitly so the disagreement is invisible. 7 dists carry a nested non-root `x/index.html` page under a `file/never`-shaped record (local, national, ecommerce, missing-entity, planned-route-missing, planned-content-missing, noindex-planned); the last three plus `no-marker` lack `format`/`trailing_slash` entirely.
- Deferred-gates-enable fixture (`build/` record `format: 'directory'`, `trailing_slash: 'always'`, `x/index.html` shape, plan keys `/x/`): stays consistent under canonical keying; its `SCHEMA_PLANNED_ROUTE_MISSING:/faq/` mutation still works because the missing-route report prints the authored plan key.
- `schema-spine.test.ts` builds a real `format:'directory'`/`always` site; the gate emits `https://spine.example.com#organization` ids (no slash before `#`), which today's exact-string match only tolerates because plan keys are `/x/` slash-form and bound `site-url` carries the slash — URL comparison keeps it passing.
- `inject-schema-facts.ts` never adds defaults; only plan-declared routes get facts; a token with no value stays unresolved in the emitted graph and the repair path sees the raw bracket.

## Acceptance criteria (from brief, verbatim contract)

1. On a `format:'file'`/`trailingSlash:'never'` fixture whose plan keys use `/x/` form, a correct build passes and each route's planned content is checked (#655).
2. With no URL token bound, `[site-url]#organization` resolves to `new URL('/', record.site).href` + `#organization`; both `https://host#organization` and `https://host/#organization` emit pass (#660).
3. An explicit route `site-url` on a different origin overrides the default; its ids pass while ids built from the record origin fail.
4. An id or `required_relationships` endpoint with a token bound nowhere prints one skip line per token name with route count, counted in the summary, exit 0.
5. Wrong resolved id still fails `SCHEMA_MISSING_ID`; broken resolved relationship still fails `SCHEMA_PLANNED_CONTENT_MISSING`; wildcard id patterns match as today.
6. A `[site-url]locations/...` id emitted against a record `site` with no trailing slash is reported.
7. Every fixture dist's file shape and `site` match its `.build-origin.json`; each keeps its intended verdict.

## Decisions

D1. Route identity = policy-canonical URL pathname. Emitted side: `new URL(fileUrl(path.relative(distRoot, htmlFile), policy)).pathname`. Plan side: `new URL(planKey, policy.site).pathname` then `trailing_slash` normalization (`always` → trailing `/`; `never` → strip; `ignore` → as parsed, extension paths untouched). Bindings are pre-canonicalized once into `bindingsByKey`; `seenRoutes` records canonical emitted keys; `SCHEMA_PLANNED_ROUTE_MISSING` reports the authored plan key. Reason: the plan is authored against Astro's route vocabulary (`/x/`), the dist files only carry shape; `fileUrl` + policy is the single canonicalizer both sides project through. `readRouteRecords` gains a `policy` param.

D2. Policy is required only when a plan is bound. `verifyRoutesResult(plan, distPath)` reads `readUrlPolicy` after `readRouteRecords`; on `{error}` it returns status 1 with the error's code + detail as the single finding (a malformed record makes every route key unreliable). Unbound mode (`plan === null`) never reads it — route keys are needed only for binding and `SCHEMA_PLANNED_ROUTE_MISSING`.

D3. Token merge mirrors the injector exactly: `routeTokens = { 'site-url': defaultSite, 'home-url': defaultSite, ...canonicalized(binding.tokens) }` where `defaultSite = new URL('/', policy.site).href`. `resolveTokens` is unchanged (declared-or-not is irrelevant to substitution; residual stays `[x]`). `binding.tokens` keys are canonicalized with `canonicalToken` at merge so `[Site_URL]` spellings resolve identically to the injector's `Map`.

D4. Unproven skip: after `resolveTokens`, a value still matching `TOKEN_PATTERN` records each *unresolved* token name (re-extract with `TOKEN_PATTERN` → `canonicalToken`) into `skips: Map<name, Set<route>>`; the expectation contributes no `SCHEMA_MISSING_ID`/`SCHEMA_PLANNED_CONTENT_MISSING`. The wrong-scope block's `resolved.includes('[')` guard already routes such ids away. Each skip prints `SCHEMA_UNPROVEN_SKIP:<tokenName>:<routeCount>` on stderr (same stream as findings; `expectFinding` style prefix) and the summary gains `schema-conformance: <n> unproven skips` where `<n>` = total lines. Wildcard-prefix check: a resolved-still-token value containing `*` never reaches `idMatcher` — tokens containing `*` are impossible (TOKEN_PATTERN excludes `*`-only inside brackets? No — `[a*b]` matches; skipped anyway because still-token values never reach the matcher regardless).

D5. `idMatcher` unchanged shape: `*` in the pattern still takes the wildcard regex branch first (design: existing wildcard matcher runs first). Literal branch: if `new URL(pattern)` and `new URL(id)` both parse as absolute URLs, compare `.href` (WHATWG normalization equates `host`/`host/`); else exact string. `collectIds` same-page definitions/references stay exact-string.

D6. Summary line: `message` gains a third line `schema-conformance: <k> unproven skips` (k = Σ per-token line count). `reportResult` prints skip lines to stderr before findings. Exit is `findings.length > 0 ? 1 : 0` — skips and review never affect exit (D4 satisfies "exits 0").

D7. Fixture rebuilds (all under `scripts/fixtures/schema-conformance/`, root `.build-published.json` always written byte-identical to `dist/.build-origin.json` except `build_id`/`built_at`):
   - The 7 nested-shape dists (local, national, ecommerce, missing-entity, planned-route-missing, planned-content-missing, noindex-planned) flatten each nested `x/index.html` to `x.html` — the file Astro actually emits for `/x` under `format:'file'`, `trailing_slash:'never'` — and get `format`/`trailing_slash` where missing.
   - `no-marker` gains `format`/`trailing_slash` fields (shape already `index.html` only).
   - Every fixture's record `site` = the emitted `@id` origin: local/planned-route-missing/residual-token/unreadable-binding/dangling-id → `https://local.example`, national/missing-id/wrong-scope/double-jsonld → `https://national.example`, ecommerce/missing-entity/planned-content-missing/noindex-planned → `https://shop.example`, others keep `https://example.com` (no emitted ids or root-only).
   - `national` drops its `site-url` bindings (proves default path) and its platform page emits the no-slash `https://national.example#organization` (definition + `brand` reference) while index keeps `https://national.example/#organization`.
   - New fixtures: `site-url-override` (record `https://record.example`, plan binds `site-url: https://override.example/`, page emits override ids → pass), `site-url-override-record` (same, page emits `https://record.example/...` ids → `SCHEMA_MISSING_ID`), `unbound-token` (template id `[current-url]#webpage` declared + unbound, page emits clean resolved `https://local.example` ids → exit 0 + skip line), `wildcard-id` (id pattern `https://wild.example/#org-*` → pass), `site-no-slash` (record `site: https://shop.example` no trailing slash, unbound `site-url`, pattern `[site-url]locations/austin/#location`, page emits the concat bug `https://shop.examplelocations/austin/#location` → `SCHEMA_MISSING_ID`), `origin-missing` (bound plan, dist without `.build-origin.json` → `SITEMAP_ORIGIN_MISSING:`).
   - Self-test `cases` additions/updates: `missing-entity` and `planned-content-missing` expected strings switch `/products/widget/` → `/products/widget` (emitted canonical key in findings); new rows `['site-url-override',0,null]`, `['site-url-override-record',1,'SCHEMA_MISSING_ID:']`, `['unbound-token',0,'SCHEMA_UNPROVEN_SKIP:current-url:1']` (expectFinding already scans a `skipped` channel once added to `result`), `['wildcard-id',0,null]`, `['site-no-slash',1,'SCHEMA_MISSING_ID:/:https://shop.example/locations/austin/#location']`, `['origin-missing',1,'SITEMAP_ORIGIN_MISSING:']`. `runFixture`/`verifyRoutesResult`/`verifySchemaConformanceResult` return objects gain `skipped: []`.

D8. `verifyPlannedContent` keeps its signature extended by one `skips` param (Map). `inspectRoutes` builds `routeTokens` via D3 per bound route and owns the skips Map; `verifyRoutesResult` converts it to the line array. No helper leaves the file — this logic is consumer-specific canonicalization, not library material (file-route stays the single source for policy/fileUrl).

D9. Docs: `verification-gates.json` schema-conformance `description` — replace "no residual declared tokens"/"leaves a template token unfilled" phrasing: the gate now reports unbound tokens as recorded unproven skips, not failures, and route keys follow the build record's URL policy. `post-build-gate.md` line 138 bullet — adjust "contain no producer tokens" to "report residual declared tokens and skip unbound planned tokens as unproven". No producer doc (`schema-plan.md`, `inject-schema-facts` docs) is edited — plan format unchanged. Limitation preserved: plan keys with literal file extensions (`/x.html`) are matched literally under `ignore`; `fileUrl` intentionally does not strip extensions.

D10. Serial-solo. All work is one unit (U1): verifier rewrite + fixture rebuilds are one atomic change — the self-test only composes when both exist, and test-first ordering puts the fixture/case commit before the verifier commit on the same branch. No second unit has disjoint owned paths, so no wave.

## Interface notes

- `verifyRoutesResult(plan, distPath)` → `{ status, findings, review, skipped, message }`; `verifySchemaConformanceResult` propagates `skipped` through the `plan === null`/`finding` branches as `[]`.
- `inspectRoutes(records, plan, policy)` — policy pre-validated by caller; `records[].route` becomes the canonical emitted pathname (D1), feeding `seenRoutes`, binding lookup, and finding strings.
- `routeTokensFor(binding, policy)` (new, file-local): `{ 'site-url': s, 'home-url': s, ...Object.fromEntries(Object.entries(binding.tokens).map(([k,v]) => [canonicalToken(k), v])) }` with `s = new URL('/', policy.site).href`.
- `canonicalRouteKey(pathname, policy)` (new, file-local): WHATWG-parse against `policy.site`, then slash normalization; used for both emitted (`fileUrl` pathname) and plan keys.
- Self-test additions: `expectSkip(name, result, expectedPrefix)` — same startsWith scan over `result.skipped`; or extend `expectFinding` to scan `findings+review+skipped` (D7 picks the second: skip lines asserted through the existing expectedFinding channel).
- `idMatcher(pattern)` literal branch — `try { const a = new URL(pattern); const b = new URL(id); return a.href === b.href } catch { return id === pattern }` written as: both parse → href compare; either throws → exact string.

## Criterion proofs and condition checks

Proof command for every criterion: `akrogon run-check --name <label> -- node .claude/skills/dev-build-astro/scripts/verify-schema-conformance.js --self-test` — the configured runner (`bun run test:schema-conformance` wraps exactly this script). All proofs are the leaf's own fixture cases at the script boundary per standing-design; no merge_checks added, no whole-suite requirement the brief doesn't name. Readiness baselines (schema-spine, internal-gate-function, sitemap SEO tests green at head) are recorded in `readiness.yaml` proofs; spine's recorded `#organization`-without-slash emissions exercise D5 in a real build.

Red-state note (standing-design: bug-fix criteria show red before, green after): the test commit `011e41ce16` (fixtures + case rows + skip-channel plumbing) ran red against the pre-rewrite verifier — `check red-planned-fixtures: 1` / `check red-planned-2: 1` (`implementation/check-red-planned-*.log`): local/national/ecommerce/planned-route-missing/noindex-planned emit `SCHEMA_PLANNED_ROUTE_MISSING` for flattened `x.html` pages, national emits `SCHEMA_MISSING_ID:/:[site-url]#website` (no default), `unbound-token` exits 1 on `SCHEMA_MISSING_ID:/:[current-url]#webpage`, `site-no-slash` emits `SCHEMA_MISSING_ID:/:[site-url]locations/austin/#location` unresolved, `origin-missing` exits 0 instead of 1, `site-url-override-record` already emits the expected `SCHEMA_MISSING_ID`. Probe `check probe-wrong-default: 1` (binding ignored, wrong default injected) turned every bound `site-url` fixture red — covers the merge-priority and default-source conditions. Probe `check probe-c6-fragment: 1` (fragment-only id compare) flipped `site-no-slash` and `site-url-override-record` to exit 0 — the fixture catches the loose-compare break.

| C | What proves it | Observation boundary | Condition traced | Red probe at planning (temp edit, discarded) | Size |
|---|---|---|---|---|---|
| C1 | `local`, `national`, `ecommerce` (flat `x.html`, file/never records, `/x/` plan keys) pass + nested fail fixtures emit canonical keys | stdout/stderr of one `--self-test` run; real emitted files → canonical key join | plan keys must be normalized through policy before `seenRoutes` compare | current code = the violation (no canonicalization): rebuilt fixtures report `SCHEMA_PLANNED_ROUTE_MISSING` | seconds |
| C2 | `national` unbound `site-url` resolves `[site-url]#organization`; index emits slash-form, platform emits `host#organization`; both pass | `runFixture('national')` result; idMatcher literal branch; dangling check needs same-page exact refs (platform's `brand` ref changed to no-slash too) | (a) default value = `new URL('/', record.site).href`; (b) literal ids compare as URLs | (a) temp default `site` without normalization → `MISSING_ID` red (recorded); (b) current code = violation (exact compare) → no-slash emission red | seconds |
| C3 | `site-url-override` pass; `site-url-override-record` fails `SCHEMA_MISSING_ID` | two fixture rows in one run | explicit `binding.tokens` must override the default at merge | temp edit dropping `site-url` from binding merge → override fixture red (recorded) | seconds |
| C4 | `unbound-token` exit 0 + `SCHEMA_UNPROVEN_SKIP:current-url:1` + `unproven skips` summary line | `result.skipped`, `result.message`, exit status | unresolved → skip line per name w/ route count, never a finding | current code = violation (no skip path → `SCHEMA_MISSING_ID` on `[current-url]#webpage`) | seconds |
| C5 | `missing-entity`, `planned-content-missing`, `missing-id`, `wrong-scope`, `dangling-id` keep verdicts; `wildcard-id` passes | all existing + new fixture rows | preserved behaviors, no probe needed — existing red fixtures already cover the violations; `wildcard-id` proves `*` survives the URL-compare change | red today via route-key mismatch on rebuilt nested pages (`red-planned` log) | seconds |
| C6 | `site-no-slash` fails `SCHEMA_MISSING_ID:/:https://shop.example/locations/austin/#location` | one fixture row | emitted `hostlocations/` string must not equal resolved `host/locations/` under any compare mode | fragment-only compare probe flipped this fixture (and `site-url-override-record`) to exit 0 (`probe-c6-fragment` log) — the case fails on that violation | seconds |
| C7 | every rebuilt fixture passes or keeps its named finding; `origin-missing` emits `SITEMAP_ORIGIN_MISSING:` | whole `--self-test` table | record must exist and validate whenever a plan is bound | `origin-missing` exited 0 today (`red-planned` log): no policy read exists | seconds |

Rerun trigger for all rows: any edit to `verify-schema-conformance.js`, `file-route`, `schema-plan`, or a fixture under the owned root. No model or paid stage; nothing recorded.

## Checklist (waves)

Serial-solo — one unit, implemented by A per implement-issue's rule when every wave holds one unit.

**U1** (landed in this pass; test commit first):
- Test commit `011e41ce16`: fixtures D7 (7 rebuilds + 6 new) + `selfTest` `cases` rows + `runFixture` skip-channel plumbing; carries `Test-Change` trailer; `.build-published.json` twins byte-identical to each dist record. Proven red: `check red-planned-fixtures`, `check red-planned-2` (see red-state note).
- Product commit `b058d29bd7`: verifier rewrite (D1–D6, D8) + `verification-gates.json` description + `post-build-gate.md` bullet. Proven green: `check green-selftest: 0`, `check green-selftest-final: 0` (`implementation/check-green-selftest-*.log`) — all 23 fixture rows pass, `SCHEMA_UNPROVEN_SKIP:current-url:1` prints, `unproven skips` counts in the summary.
- Affected docs: `.claude/skills/dev-build-astro/verification-gates.json` (gate description), `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md` (two gate-contract lines). No other agent or human doc is affected.
- Verification: self-test green; spine + deferred-gates consumers verified by readiness baselines and unchanged code paths — implement.repair or check passes rerun `node verify-schema-conformance.js --self-test` as the criterion proof.

## Grants, env, blockers

`readiness.yaml` carries no `grants[]`, no `produces[]`, `env_names: []`; `akrogon status` shows no `Missing:` env names. No paid or live operations in this pass — local `node` runs only. The run-check log lines already written this pass: `baseline-self-test` (module-not-found before `bun install`, discarded context) and `baseline-self-test2` (exit 0). No operator blocker.

## Implementation notes

2026-11-18 (check.repair B): Refresh the non-recorded schema-spine fixture-site build-origin writer to emit format and trailing_slash, then rerun schema-spine and deferred-gates-enable plus the criterion self-test. Required by design Leaf architecture, Consumers of the changed state: schema-spine recorded worker pages must keep passing under the new URL policy.
