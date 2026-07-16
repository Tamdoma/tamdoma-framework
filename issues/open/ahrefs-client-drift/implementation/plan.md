# Implementation Brief

Status: Synthesized — awaiting operator approval to make the issue execution-ready.

## Inherited Intent Snapshot

- Requested change: Re-align the shared Ahrefs client with live Ahrefs v3 — strict named-member extraction for every list endpoint, corrected request details (`keywords_common`, `order_by=volume:desc` on matching-terms, `position,url,type` SERP select), strict `limits_and_usage` handling, and a required-`extractRows` generic `get()` contract.
- Execution outcome sought: Pulls succeed with correct rows or halt loudly with a typed `AhrefsHalt`; no silent empty rows from drifted response shapes anywhere the shared client is used.
- Why this implementation matters now: Live drift already burned ~13,468 units on duplicate pulls and hand-built workarounds; every day the silent-empty lane stays open, another consumer can pay the same bill.
- Constraints and exclusions: Seven `createAhrefsClient` endpoint-method signatures unchanged; `AhrefsRow` stays scalar-valued; retry/redaction/cost-header/`AhrefsHalt` semantics untouched; KD asymmetry untouched; the billable smoke script never enters any offline or verify lane; the generic `get()` options contract breaks deliberately (operator-ratified).
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. This patch is net-negative in the extraction layer: `toRows`, `extractFlattenedRows`, `toFlattenedScalarRecord`, and `isScalar` are deleted.
- Execution trigger: Operator approval of this synthesis (`I-synth` → `I-ready`).

## Judge Synthesis

Both consultants converged on the core: one atomic patch, a single exported `extractNamedRows(key)` factory, hardened `extractNamedRecord`, required `extractRows` with the compiler as the migration worklist, deletion of the permissive extractors, an `endpointResponseKey` map in the backlink library, atomic fixture inversion including the backlink mock helper, and an unregistered billable smoke script. Three forks were resolved on evidence:

- **Quota semantics and placement**: Codex's docs-backed discriminated bounded/unlimited semantics win (the OpenAPI schema types `units_limit_api_key` as `integer|null` with "null = unlimited" and `units_usage_api_key` as non-nullable; Claude's halt-when-no-complete-pair would reject a valid unlimited account). Claude's placement wins: an exported pure helper beside the extractors, not a `limitsAndUsage()` return-type change, because the planning brief pins all seven method signatures and because Claude's rebuttal surfaced a second preflight consumer — the backlink runner's own `/remaining/i` scan in `run-ahrefs.ts` — that the approved plan missed entirely. One shared helper now serves both runners; the strict extraction change without that migration would ship a runtime regression halting every backlink API-mode run.
- **Smoke SERP probe**: Codex wins. The shared `serpOverview(keyword, country)` method exposes no `top_positions` parameter, so Claude's "cap via existing parameters" had nothing to cap with. The probe goes through generic `get()` with `top_positions=1`, reusing the exported `serpOverviewSelect` join and `SERP_API_ERROR` code (Claude's mirror condition) so the request matches the shared method byte-for-byte while the method's own wiring stays pinned offline.
- **Type verification**: Codex wins outright. `tsconfig.hooks.json` includes only `.claude/hooks/**/*.ts` and `.claude/workflow/**/*.ts`, so `hooks:typecheck` never compiles the shared client, either consumer, the smoke script, or their tests, and Bun's test runner executes without typechecking. A dedicated `tsconfig.ahrefs.json` (mirroring the hooks config's strict flags) plus a registered offline `ahrefs:typecheck` script closes the gap; `hooks:typecheck` remains framework regression coverage only.

Codex's round-1 corrections adopted in full: the third optionless `client.get` call site in the shared test suite migrates too, and `--country` is required (no `us` default) per the approved explicit-inputs checklist. Claude's SERP dropped-`type` contract pin and limits-first credential-gate probe order are retained.

## Implementation Scope

- `.claude/skills/_shared/libraries/ahrefs-client/index.ts` — strict extractor factory, hardened named-record extraction, required `extractRows`, permissive-extractor deletion, endpoint matrix wiring, three request corrections, exported quota-derivation helper.
- `.claude/skills/_shared/libraries/ahrefs-client/scripts/ahrefs-v3-live-smoke.ts` — new operator-run billable smoke script (unregistered).
- `.claude/skills/_shared/libraries/ahrefs-client/test/ahrefs-client.test.ts` — fixture inversion, halt fixtures, request pins, quota-helper cases, optionless-`get` test migration.
- `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-pull.ts` — `endpointResponseKey` map, explicit extractors in `pullEndpoint`.
- `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts` — `remainingUnits`/`credentialsDoctor` preflight migrated to the shared quota helper (plan gap surfaced in rebuttal).
- `.claude/skills/test-audit-backlink-portfolio/scripts/test/_helpers/ahrefs-rest-mock.ts` and `test/ahrefs-runner.test.ts` — envelope migration and preflight cases.
- `.claude/skills/test-audit-journey-strategy/scripts/run-ahrefs-pull.ts` and `scripts/test/ahrefs-pull-runner.test.ts` — preflight migrated to the shared quota helper; fixture migration.
- `tsconfig.ahrefs.json` (new) and `package.json` — targeted strict typecheck lane `ahrefs:typecheck`.

## Non-Goals

- No change to the seven `createAhrefsClient` endpoint-method signatures, including `limitsAndUsage()`'s `AhrefsResult<AhrefsRow>` return.
- No `AhrefsRow` widening to carry the array-valued SERP `type`; consumer-local semantic projections stay consumer-local (`extractSerpRows` owns `type` inspection).
- No `top_positions` parameter added to the shared `serpOverview` method (no breadth change for existing callers).
- No KD-normalization movement; it stays in `run-ahrefs-pull.ts`.
- No smoke-script registration in `package.json` and no wiring into `hooks:verify`/`framework:verify` or any offline lane.
- No retry, redaction, credential-resolution, or cost-header changes.

## Deliverables

- Strict shared client: exported `extractNamedRows(key)`, hardened `extractNamedRecord(key)`, required `extractRows`, deleted permissive extractors, wired endpoint matrix, corrected requests.
- Exported pure quota helper consumed by both runner preflights (bounded/unlimited/invalid discriminated result).
- Migrated consumers: backlink `pullEndpoint` + `credentialsDoctor`, journey-strategy `preflightQuota`.
- Inverted offline fixtures across all three suites plus the backlink mock helper, with negative contract cases.
- `tsconfig.ahrefs.json` + registered `ahrefs:typecheck` package script.
- Unregistered live smoke script with typed per-endpoint failure report.

## Risks

- **Backlink preflight regression if the shared quota helper migration is skipped** (was the plan gap): strict `limits_and_usage` extraction leaves no key matching `/remaining/i`, so `credentialsDoctor` would halt every API-mode run. Mitigation: Step 2 migrates it in the same atomic patch; `ahrefs-runner.test.ts` gains preflight fixtures that fail if the scan survives (severity: high if skipped, closed by this plan).
- **Quota semantics drift into permissiveness or false halts.** Mitigation: helper implements the docs-verified matrix exactly (numeric limit requires numeric usage on that axis or the result is `invalid`; null limit removes the axis; all limits null → `unlimited`); fixture cases cover bounded, single-axis-null, all-null-unlimited, null-workspace-usage-with-numeric-workspace-limit (invalid), and negative remainder (severity: medium).
- **Partial fixture migration validates the wrong contract.** The backlink mock helper and route-specific overrides build legacy `rows` envelopes independently of the shared suite. Mitigation: Step 4 is atomic across all four fixture surfaces; the legacy-envelope halt fixture proves the strict path rejects the old shape (severity: high if partial).
- **Shared SERP live cost is uncapped through the public method.** Mitigation: the smoke probes SERP through generic `get()` with `top_positions=1`; the shared method is never called live by the smoke (severity: low; money, not correctness).
- **Out-of-repo raw-`get` callers typecheck-break on framework sync.** Operator-ratified deliberate contract break; exported types make the fix mechanical (severity: low, accepted).

## Ordered Execution Structure

Steps 1–4 are one atomic contract change and land together; `bun run ahrefs:typecheck` (Step 5 lane, creatable early) plus the three suites gate completion.

**Step 1 — shared client core** (`.claude/skills/_shared/libraries/ahrefs-client/index.ts`):

- Add exported `extractNamedRows(key: string): RowExtractor`: `toRecord` the payload; read `record[key]`; if not an array, throw `AhrefsHalt("API_ERROR", status, apiErrorBody(context, "expected array member '<key>'; actual top-level keys: <sorted Object.keys(record)>", body))`; else map entries through `toScalarRecord` with `${context}.${key}[i]` contexts. Empty array is a valid recognized response.
- Harden `extractNamedRecord(key)`: replace the `toRows` fallback with the same expected-vs-sorted-actual halt.
- Make `AhrefsRequestOptions.extractRows` required; make the `options` parameter required on `AhrefsClient["get"]` and the implementation; delete `toRows`, `extractFlattenedRows`, `toFlattenedScalarRecord`, and `isScalar`.
- Wire the matrix: organic-keywords/matching-terms/overview → `extractNamedRows("keywords")`; organic-competitors → `extractNamedRows("competitors")`; `serpOverview` → `extractNamedRows("positions")` keeping `code: "SERP_API_ERROR"`; `limitsAndUsage` → `extractNamedRecord("limits_and_usage")` (signature unchanged).
- Requests: `serpOverviewSelect = ["position", "url", "type"]`; `organicCompetitorsSelect = ["competitor_domain", "keywords_common", "share"]`; add `order_by: "volume:desc"` to the matching-terms params only.
- Add exported pure `deriveQuotaState(row: AhrefsRow)` returning `{ kind: "bounded"; remaining: number } | { kind: "unlimited" } | { kind: "invalid"; reason: string }`: per axis (api_key, workspace), a null/absent limit removes the axis; a numeric limit with numeric usage yields `limit - usage`; a numeric limit with non-numeric usage yields `invalid` naming the field; all axes removed → `unlimited`; otherwise `bounded` with the minimum remainder (negative remainders pass through un-clamped for threshold comparison downstream).

**Step 2 — backlink consumer** (`.claude/skills/test-audit-backlink-portfolio/scripts/`):

- `libraries/ahrefs-pull.ts`: add `endpointResponseKey: Record<PullEndpoint, string> = { anchors: "anchors", backlinks: "backlinks", "referring-domains": "refdomains" }` beside `endpointPath`; `pullEndpoint` passes `{ extractRows: extractNamedRows(endpointResponseKey[endpoint]) }`. Its SERP call already passes `extractSerpRows`.
- `run-ahrefs.ts`: delete the `/remaining/i` `remainingUnits` scan; `credentialsDoctor` calls `deriveQuotaState` on the single strict limits row — `invalid` → `RunnerHalt("API_ERROR", reason)`; `unlimited` → preflight passes with a note; `bounded` → existing `QUOTA_BELOW_THRESHOLD` threshold comparison and manifest notes unchanged.

**Step 3 — journey-strategy consumer** (`.claude/skills/test-audit-journey-strategy/scripts/run-ahrefs-pull.ts`):

- Replace `remainingUnits` with the same `deriveQuotaState` mapping (`invalid` → `RunnerHalt("API_ERROR", reason)`; `unlimited` → floor check passes; `bounded` → existing `REQUEST_FLOOR_UNITS` comparison). `preflightQuota` shape and `RunnerHalt` codes otherwise unchanged; KD normalization untouched.

**Step 4 — offline fixtures** (atomic with 1–3):

- `test/ahrefs-client.test.ts`: replace every list mock with its documented envelope (`keywords`, `competitors`, `positions` with `type: ["organic"]`, `limits_and_usage` object with the four `units_*` fields); update retry/cost-warning fixtures reusing the limits shape; migrate the optionless `client.get` test call to an explicit extractor. Add halt fixtures: legacy `{ rows: [...] }` on a `keywords` endpoint, non-array member, `extractNamedRecord` missing key. Pin `order_by=volume:desc`, `keywords_common`, `select=position,url,type`, and the deliberate absence of `type` in shared SERP output rows. Add `deriveQuotaState` cases: bounded both axes, api-key-null limit (axis removed), all-null limits → unlimited, numeric workspace limit + null workspace usage → invalid, negative remainder passthrough. Delete the flatten test.
- `.claude/skills/test-audit-journey-strategy/scripts/test/ahrefs-pull-runner.test.ts`: limits fixture becomes the `limits_and_usage` object; envelopes become `keywords`/`competitors`; competitor field becomes raw `keywords_common`; add below-floor halt and unlimited-pass cases.
- `.claude/skills/test-audit-backlink-portfolio/scripts/test/_helpers/ahrefs-rest-mock.ts`: anchors/all-backlinks/refdomains routes gain named-member envelopes; the limits route becomes the `limits_and_usage` object (SERP route is already v3-real). `ahrefs-runner.test.ts`: update route-specific overrides; add preflight cases (below threshold halts, unlimited passes, legacy limits shape halts).

**Step 5 — typecheck lane** (`tsconfig.ahrefs.json`, `package.json`):

- New `tsconfig.ahrefs.json` mirroring `tsconfig.hooks.json` strict compiler options, including the shared ahrefs-client library + scripts + tests, both consumer script trees and their tests.
- Register `"ahrefs:typecheck": "tsc --noEmit -p tsconfig.ahrefs.json"` in `package.json` (offline-safe; not added to `hooks:verify`).
- Include a type-level assertion (e.g. `// @ts-expect-error` case in the shared test) that `undefined` is not assignable to `get`'s options parameter.

**Step 6 — live smoke script** (`.claude/skills/_shared/libraries/ahrefs-client/scripts/ahrefs-v3-live-smoke.ts`):

- Required inputs, no defaults: `--keyword`, `--country`, `--target`, `--date`.
- Probe order: `limitsAndUsage()` first (free; credential gate — `INVALID_API_KEY` rethrows immediately; asserts the four documented `units_*` fields and prints the derived quota state), then `keywordsExplorerMatchingTerms([keyword], country, 1)`, `keywordsExplorerOverview([keyword], country)`, SERP via generic `get()` with `top_positions=1`, the exported `serpOverviewSelect` join, `code: "SERP_API_ERROR"`, and `extractNamedRows("positions")`, then `siteExplorerOrganicCompetitors(target, country, date, 1)` (discretionary probe, operator may strike).
- Print the unit forecast before transport; per-probe catch `AhrefsHalt` only; propagate non-`AhrefsHalt` errors; collect structured failures (endpoint, code, status, redacted body); print per-probe JSON (endpoint, row count, response key, actual cost header); after the final probe throw one `AhrefsSmokeHalt` naming all failed endpoints; exit non-zero on any halt.
- No `package.json` registration; invocation documented in the script header.

**Verification order:** `bun run test:ahrefs-client` → `bun run test:ahrefs-env-runner` → backlink suite (`ahrefs-runner.test.ts`) → `bun run ahrefs:typecheck` → `bun run hooks:typecheck` (framework regression only) → operator runs the smoke script → smoke pass recorded here before `C-ready`.

## Review Addendum

None yet.

## Regression Checklist

- [ ] Retry policy (429/5xx, Retry-After cap), credential resolution via `resolveSecret`, body redaction, and cost-header parsing byte-identical in behavior.
- [ ] `AhrefsHalt` codes unchanged: `INVALID_API_KEY` on 401/403 without retry; `SERP_API_ERROR` on the SERP lane; `API_ERROR` elsewhere.
- [ ] Seven endpoint-method signatures unchanged, including `limitsAndUsage(): Promise<AhrefsResult<AhrefsRow>>`.
- [ ] Authority-snapshot endpoints (`domain_rating`, `metrics` members) still pass; add one missing-key halt fixture for the hardened `extractNamedRecord`.
- [ ] Backlink SERP projection (`extractSerpRows`: organic filter, `position`/`url` projection, `top_positions: "3"`), `requireUrlField`, dedupe, bound-hit accounting, and cost aggregation unchanged.
- [ ] Journey-strategy KD asymmetry and `RunnerHalt` code set unchanged; backlink `MISSING_QUOTA_THRESHOLD` and `QUOTA_BELOW_THRESHOLD` semantics unchanged.
- [ ] Shared SERP output rows deliberately carry no `type` (scalar-row contract pin).
- [ ] `hooks:verify` and `framework:verify` contain no reference to the smoke script; `ahrefs:typecheck` contains no billable call.

## Rollout Notes

- The required-`extractRows` break is public and operator-ratified; out-of-repo raw `get()` callers fail at typecheck on framework sync and migrate by passing a named extractor (`extractNamedRows(key)` covers documented list endpoints).
- The smoke run costs real units (~200 forecast; competitors probe discretionary). It runs once, operator-invoked, after all offline lanes are green; its recorded pass is the gate to `C-ready`.
- If the live smoke reveals response-member drift beyond the docs-derived matrix, the failure report names each drifted endpoint; repair happens in this issue before `C-ready`, not as a follow-up.

## Done Means

Every Ahrefs list endpoint extracts its documented named member or halts loudly with expected-vs-actual keys; both runner preflights derive quota from the strict `limits_and_usage` contract through one shared helper; all three offline suites plus a dedicated Ahrefs typecheck lane pass; and one operator smoke run has confirmed the repaired contracts against live v3.

## Grounding Anchors

- `.claude/skills/_shared/libraries/ahrefs-client/index.ts` — extraction layer, endpoint methods, request builders, halt semantics this plan rewires.
- `.claude/skills/_shared/libraries/ahrefs-client/test/ahrefs-client.test.ts` — fixture surface and request pins; contains the third optionless `get` call site.
- `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-pull.ts` — `pullEndpoint`/`endpointPath`/`extractSerpRows` migration surface.
- `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts` — second `/remaining/i` preflight (`remainingUnits`, `credentialsDoctor`) surfaced during rebuttal.
- `.claude/skills/test-audit-backlink-portfolio/scripts/test/_helpers/ahrefs-rest-mock.ts` — legacy-envelope mock helper requiring atomic migration.
- `.claude/skills/test-audit-journey-strategy/scripts/run-ahrefs-pull.ts` — journey preflight and `RunnerHalt` contract.
- `tsconfig.hooks.json` — proves `hooks:typecheck` excludes all changed surfaces.
- `package.json` — registered Ahrefs suites; registration home for `ahrefs:typecheck`; verify lanes the smoke stays out of.

## Doc/Code Tensions

- `tsconfig.hooks.json` includes only `.claude/hooks/**/*.ts` and `.claude/workflow/**/*.ts`, so the repo's standing "hooks:typecheck clean" verification never compiles `.claude/skills/**` TypeScript; this plan adds `tsconfig.ahrefs.json`/`ahrefs:typecheck` for the Ahrefs surfaces (the broader gap for other skills is out of scope).
- The approved planning brief's Workstream 3 assigned quota-derivation rework to Journey Strategy only; live code carries a second, duplicated `/remaining/i` derivation in the backlink runner (`run-ahrefs.ts` - `remainingUnits`). Resolved in this plan by one shared exported helper consumed by both preflights.
- Ahrefs OpenAPI schema (limits-and-usage, fetched 2026-07-16): `units_limit_api_key` is `integer|null` with "null = unlimited"; `units_usage_api_key` is non-nullable `integer`; `units_limit_workspace` and `units_usage_workspace` are nullable. The quota helper's semantics encode exactly this; the planning brief's "smaller non-null remainder" wording is superseded by the explicit bounded/unlimited/invalid derivation.

## Addendum Log

- 2026-07-16: Scaffold created at issue import.
- 2026-07-16: Implementation synthesis — merged both consultant positions and rebuttals; adopted Claude's deletion-first core, quota-helper placement, SERP dropped-`type` pin, and limits-first probe order; adopted Codex's docs-backed bounded/unlimited quota semantics, capped raw-`get` SERP smoke probe, targeted `ahrefs:typecheck` lane, third-call-site migration, and required `--country`; added the backlink `run-ahrefs.ts` preflight migration surfaced in Claude's rebuttal; re-verified limits nullability against the live OpenAPI schema.
