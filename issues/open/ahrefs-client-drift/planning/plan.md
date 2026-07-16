# Planning Brief

Imported seed: `issues/open/shared-ahrefs-client-v3-drift.md`
Status: Synthesized — awaiting operator approval to begin implementation planning.

## User Intent Snapshot

- Requested change: Re-align the shared Ahrefs client (`.claude/skills/_shared/libraries/ahrefs-client/`) with the live Ahrefs v3 API: fix the matching-terms response-key extraction, make result ordering explicit in requests, and repair the `serp-overview` select list.
- Outcome sought: A pull through the shared client either succeeds with correct rows or fails loudly with the API's own error; it never silently returns empty rows from a drifted response shape.
- Why this matters now: The 2026-07-16 diffusion-curve run (56-entry pull log) hit three live drifts, forcing re-pulls and a hand-built workaround; duplicate-call waste landed inside real unit spend (13,468 units total for the run).
- Constraints and exclusions: The client is shared framework infrastructure consumed by R0 producers, the diffusion-curve phase, and calibration refresh in every consumer repo; KD field-name normalization stays skill-local per the existing client contract.
- Decision trigger: Planning is done when the repair scope (which extractors/selects change, how fail-loud is enforced, and how the new contract is verified) is settled and both consultants have converged.

## Observed Symptom

Three upstream API drifts observed during the tamdoma diffusion-curve phase (2026-07-16):

1. Matching-terms style responses are now keyed `keywords`; the client's generic extractor (`toRows`, which looks for `rows ?? data ?? result`) falls through to its scalar-record wrap and returned empty on first attempt — the pull had to be re-issued after inspection.
2. The default ordering of matching-terms results changed upstream; `keywordsExplorerMatchingTerms` sends no `order_by`, so unsorted pulls no longer return the rows consumers assume.
3. `serp-overview` 400s on the client's `domain` select column (`serpOverviewSelect = ["position", "url", "domain", "type"]`); the worker worked around it with a hand-built select.

## Expected Behavior

The shared client's select lists, response-key extraction, and ordering are explicit and match live Ahrefs v3. Unrecognized response shapes halt loudly (via `AhrefsHalt`) instead of silently producing empty rows.

## Violated Intent

The client is presented as the maintained, budget-aware single lane for live Ahrefs pulls, but its wire contract has drifted: consumers pay double-pull costs or write ad-hoc workarounds, and silent empty extractions can masquerade as "no data" in evidence-labeled analytical runs.

## Scope

- `.claude/skills/_shared/libraries/ahrefs-client/index.ts` — request builders (select lists, ordering params), row extraction (strict single-key extractor factory replacing the generic fallback for endpoint methods), the `extractNamedRecord` missing-key fallback, the `limitsAndUsage` extractor, and the generic `get()` options contract (deliberate breaking change — see Decision 3).
- `.claude/skills/_shared/libraries/ahrefs-client/test/ahrefs-client.test.ts` — atomic replacement of response-envelope fixtures with documented v3 shapes plus new halt-case fixtures.
- `.claude/skills/_shared/libraries/ahrefs-client/scripts/ahrefs-v3-live-smoke.ts` — new operator-run billable smoke script (see Decision 5).
- `.claude/skills/test-audit-journey-strategy/scripts/run-ahrefs-pull.ts` — quota-preflight remainder derivation adapts to the strict `limits_and_usage` object contract (see Decision 4); fixtures updated to v3 envelopes and the raw `keywords_common` field.
- `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-pull.ts` — `pullEndpoint` migrates anchors/backlinks/referring-domains from the permissive default to explicit named extractors; existing SERP semantic projection unchanged.

## Non-Goals

- No KD field-name normalization inside the client (stays the consuming leaf's job per the existing in-code contract).
- No changes to query-profile policy, cost projection, or bound-hit accounting (skill-local per the reference index).
- No repair of consumer-repo workarounds; those live outside this repo.
- No new endpoint families; no widening of `AhrefsRow` to array-valued fields (the backlink consumer's `type`-array projection stays consumer-local).

## Deliverables

- Strict single-key row-extractor factory (`extractNamedRows(key)`) wired to every shared list-endpoint method per the response matrix below.
- Generic `get()` with a required `extractRows` option — a deliberate, operator-visible public-contract break; all in-repo raw callers migrated in the same patch.
- `extractNamedRecord` halting on a missing named key instead of falling back to generic parsing.
- Corrected requests: `serpOverviewSelect = position,url,type`; `order_by=volume:desc` on matching-terms only; `keywords_common` replacing `common_keywords`.
- Strict `limits_and_usage` object extraction plus a rewritten Journey Strategy remainder calculation (smaller non-null API-key/workspace remainder).
- Offline fixtures replaced atomically with documented v3 envelopes plus wrong-key/wrong-type halt cases.
- Operator-run live smoke script at `scripts/ahrefs-v3-live-smoke.ts` with a complete per-endpoint typed failure report (never wired into offline lanes).

## Inputs Reviewed

- Seed report: `issues/open/shared-ahrefs-client-v3-drift.md` (imported; recorded as `seed_path` in `state.yaml`).
- Live client source: `.claude/skills/_shared/libraries/ahrefs-client/index.ts`.
- `.claude/docs/reference-index.md` Shared section rows for `ahrefs-client` and its consumers.
- Both planning consultant files (`planning/claude.md`, `planning/codex.md`): independent positions plus two rebuttal rounds each (round 2 operator-requested).
- Official Ahrefs v3 API reference pages for matching terms, keyword overview, organic keywords, organic competitors, SERP overview, anchors, backlinks, refdomains, limits-and-usage, and limits/consumption (Codex grounding pass).

## Findings

- All three drift surfaces are confirmed present in live code: generic `toRows` key fallback (`rows ?? data ?? result` then scalar-record wrap), no `order_by` on `keywordsExplorerMatchingTerms`, and `domain` inside `serpOverviewSelect`.
- The silent-empty failure mode is structural: `toRows`' final fallback wraps the whole response object as one scalar record, so an unrecognized list key yields a near-empty row instead of a halt.
- Fixture truth is inverted: the offline fixtures encode a generic `{ rows: [...] }` envelope that the v3 schemas do not use for the affected list endpoints, so every mocked test passes while real `keywords`/`competitors`/`positions` envelopes are mishandled. Fixture compatibility is not an upstream contract; key choices must come from the v3 docs, confirmed by the live smoke run.
- The backlink consumer's `pullEndpoint` passes no `extractRows` for anchors, backlinks, and referring-domains — those three lanes ride the permissive default today and must migrate with the client change.
- Two additional v3 mismatches sit on the same request/response boundary and are in scope: `organicCompetitorsSelect` requests `common_keywords` where v3 exposes `keywords_common`, and `limitsAndUsage()` list-flattens a response v3 documents as one `limits_and_usage` object.
- The seed's evidence file (`pull-log.json` under `.spec/workspaces/strategy/...`) does not exist in this repo; drifted first-attempt payloads are not verifiable from this checkout. V3 docs plus the live smoke run replace it as verification (operator-settled).
- The client has a colocated offline test lane (`test/ahrefs-client.test.ts`) and two offline consumer test lanes, so the corrected contract can be pinned without live units.

## Judge Synthesis

Both consultants converged after two rebuttal rounds on the extraction mechanism, the response matrix, the consumer blast radius, the added scope items, and the smoke-script placement. Two forks survived into round 2 and are resolved here on evidence:

- **Smoke-script error behavior**: Codex initially demanded first-failure propagation; Claude argued fail-fast forces re-billing already-passed endpoints (~50 units each per re-run) to discover each remaining drift. Codex conceded in round 2. Resolved to Claude's shape with Codex's refinement (Decision 5).
- **Limits field-name derivation**: Claude pressed that the seed's run passed `preflightQuota` (which halts when no `/remaining/i` key survives flattening), suggesting the wire exposes a field the docs don't list. Codex correctly countered that the seed does not establish this checkout's preflight path ran or preserve the response — the claim is inference, and the brief already records that the run log is unavailable. Resolved to Codex's shape: the documented `limits_and_usage` fields are the implementation target, and the free limits-and-usage smoke probe is the live verification gate before approval (Decision 4). Claude's substantive ask — a limits call in the smoke run — is granted at zero unit cost.
- **Required `extractRows` on generic `get()`**: both sides agree it is the right type-level guard and both agree it exceeds the brief's original "additive extension" preservation constraint. Recorded as a deliberate, operator-visible breaking change (Decision 3); the preservation constraint below is amended accordingly.

No unresolved fork remains. The one discretionary addition is the ~50-unit organic-competitors smoke probe (Decision 5, rationale inline); the operator may strike it at approval.

## Decision

Settled by operator during the planning grill (2026-07-16): fail-loud on all list endpoints with `toRows`' silent fallback removed; verification via offline fixtures plus an operator-run live smoke script; v3 docs as the evidence source (no consumer-repo evidence); `order_by=volume:desc` on matching-terms only; serp-overview select docs-derived around the `position,url,type` core.

Settled by synthesis (2026-07-16):

1. **Extraction mechanism**: one strict parameterized factory, `extractNamedRows(key)`, beside the existing extractors. It requires exactly one named property, requires it to be an array, maps entries through `toScalarRecord`, and raises `AhrefsHalt` with a body naming the expected key and the actual top-level response keys when the property is absent or not an array. Empty arrays are valid results (recognized shape, no rows). Reuses `RowExtractor`, `toRecord`, `toScalarRecord`, `apiErrorBody`, and `AhrefsHalt`; no parallel abstraction.

2. **Response matrix** (docs-derived, smoke-confirmed):

   | Call surface | Required response member | Request correction |
   |---|---|---|
   | `siteExplorerOrganicKeywords` | `keywords` array | none |
   | `siteExplorerOrganicCompetitors` | `competitors` array | `common_keywords` → `keywords_common` |
   | `keywordsExplorerMatchingTerms` | `keywords` array | add `order_by=volume:desc` |
   | `keywordsExplorerOverview` | `keywords` array | none |
   | shared `serpOverview` | `positions` array | select `position,url,type`; remove `domain` |
   | backlink `anchors` (via `get`) | `anchors` array | explicit extractor at call site |
   | backlink `backlinks` (via `get`) | `backlinks` array | explicit extractor at call site |
   | backlink `referring-domains` (via `get`) | `refdomains` array | explicit extractor at call site |
   | `limitsAndUsage` | `limits_and_usage` object | strict named-record extraction; drop list flattening |

   `extractNamedRecord` halts on a missing named key instead of falling back to `toRows` (same drift class, same loud posture, applies to authority-snapshot endpoints too).

3. **Generic `get()` requires `extractRows`** (`code` and `validateRows` stay optional). This is a deliberate breaking change to the client's public surface, superseding the earlier "additive extension only" preservation constraint: an undeclared response envelope becomes unrepresentable at compile time. All in-repo raw callers (the backlink `pullEndpoint` lanes) migrate in the same patch; an out-of-repo compile failure on framework sync is a required caller migration, not an accident. The seven convenience-method signatures are unchanged.

4. **Limits/preflight repair**: `limitsAndUsage()` strictly extracts the documented `limits_and_usage` object; Journey Strategy's `remainingUnits` is replaced by a derivation computing the smaller non-null remainder from the documented API-key and workspace limit/usage pairs (`units_limit_api_key`/`units_usage_api_key`, `units_limit_workspace`/`units_usage_workspace`). The docs define the implementation target; the free limits-and-usage smoke probe asserts the expected member and fields against live v3 before approval — if live disagrees, the probe fails with the observed redacted body and the field mapping is corrected before the issue advances.

5. **Live smoke script** at `.claude/skills/_shared/libraries/ahrefs-client/scripts/ahrefs-v3-live-smoke.ts` (library-local `scripts/` lane per the secret-env precedent). Probes: limits-and-usage (free), matching-terms (`limit=1`), keywords-overview (one keyword), serp-overview (one keyword, top result), and organic-competitors (one row, ~50 units — included because `keywords_common` is a docs-only select correction of the same class as the `domain` 400 this issue repairs; operator may strike at approval). Forecast ~200 billable units printed before transport; actual `x-api-units-cost-total-actual` values printed after. Error behavior: catch `AhrefsHalt` only, per endpoint; rethrow `INVALID_API_KEY` immediately (a credential failure invalidates all subsequent calls); let non-`AhrefsHalt` errors propagate; record each other halt as a structured failure (endpoint, code, status, redacted body); after all independent probes, throw one smoke-run error when any failures were recorded. Non-zero exit with the complete drift report — never success-shaped, never re-billing passed endpoints to discover the next drift. No second retry layer, no artifact writes, requires `AHREFS_API_KEY`, never wired into `hooks:verify`, `framework:verify`, or any offline test script.

## Detailed Checklist

### Workstream 1: Contract matrix and parsing

- [ ] Add `extractNamedRows(key)` strict factory beside `extractNamedRecord`; halt body names the expected key and the actual top-level response keys; empty array extracts to `rows: []`.
- [ ] Bind extractors per the response matrix: matching-terms/overview/organic-keywords → `keywords`, organic-competitors → `competitors`, serp-overview → `positions`.
- [ ] Bind `limitsAndUsage()` to strict `limits_and_usage` named-record extraction preserving its scalar fields; remove the `extractFlattenedRows` list-flatten lane if nothing else consumes it.
- [ ] Make `extractNamedRecord` halt on a missing named key instead of falling back to `toRows`.
- [ ] Make generic `get()` require `extractRows`; remove the `toRows` default lane (deliberate breaking change per Decision 3).
- [ ] Verify: recognized empty array returns `rows: []`; absent, scalar, object-valued, or wrong-key member raises contextual `AhrefsHalt` with status and redacted body.

### Workstream 2: Request builders

- [ ] `serpOverviewSelect` → `["position", "url", "type"]`; request carries no `domain`.
- [ ] `organicCompetitorsSelect`: `common_keywords` → `keywords_common`.
- [ ] Add `order_by=volume:desc` to `keywordsExplorerMatchingTerms` only; no other endpoint gains ordering.
- [ ] Preserve all other select lists, retry counts, authorization, redaction, cost-header capture, and endpoint URLs.

### Workstream 3: Consumer adaptation

- [ ] Migrate backlink `pullEndpoint` anchors/backlinks/referring-domains calls to explicit named extractors (endpoint-to-response-key map beside the existing `endpointPath` map; no duplicated extractor logic).
- [ ] Keep the backlink SERP organic-filter projection and URL validation unchanged.
- [ ] Rewrite Journey Strategy `remainingUnits`/`preflightQuota` to the smaller non-null API-key/workspace remainder from documented `limits_and_usage` fields, in the same step as the extraction change.
- [ ] Update Journey Strategy fixtures to `keywords`/`competitors` envelopes and the raw `keywords_common` field.
- [ ] Keep KD normalization in `run-ahrefs-pull.ts`; do not move it into the shared client.
- [ ] Confirm no consumer relies on the removed `rows`/`data`/`result` fallback by running both consumer suites.

### Workstream 4: Offline verification

- [ ] Replace every shared-client mock payload with the documented v3 envelope for its endpoint (atomic fixture change).
- [ ] Add endpoint-specific wrong-key and wrong-member-type halt fixtures asserting `AhrefsHalt`, never empty rows.
- [ ] Add an `extractNamedRecord` missing-key halt fixture.
- [ ] Pin `order_by=volume:desc`, `keywords_common`, and `select=position,url,type` in request-construction assertions.
- [ ] Use array-valued SERP `type` fixtures matching the official schema (without widening the scalar output-row contract).
- [ ] Run `bun run test:ahrefs-client`, `bun run test:ahrefs-env-runner`, and both consumer suites (`ahrefs-pull-runner.test.ts`, `ahrefs-runner.test.ts`); `bun run hooks:typecheck` clean.

### Workstream 5: Opt-in live verification

- [ ] Add `scripts/ahrefs-v3-live-smoke.ts` per Decision 5: explicit keyword/country (plus competitor-target) inputs, no artifact writes.
- [ ] Print the unit forecast (~200) before transport and deterministic per-endpoint JSON (endpoint, row count, response key, actual cost header) after.
- [ ] Implement the typed failure report: catch `AhrefsHalt` per endpoint, rethrow `INVALID_API_KEY` immediately, propagate non-`AhrefsHalt` errors, exit non-zero with all recorded failures.
- [ ] Assert the `limits_and_usage` member and documented limit/usage fields in the free limits probe before the preflight rewrite is considered confirmed.
- [ ] Keep the script out of `framework:verify` and all offline package scripts.

### Preservation constraints

- [ ] Raw KD field asymmetry (`keyword_difficulty` vs `difficulty`) stays untouched.
- [ ] Retry, redaction, cost-header capture, and `AhrefsHalt` code semantics unchanged.
- [ ] Seven `createAhrefsClient` endpoint-method signatures unchanged; the generic `get()` options contract changes deliberately per Decision 3 (this supersedes the earlier "additive extension only" wording).
- [ ] `AhrefsRow` stays scalar-valued; consumer-local semantic projections stay consumer-local.

## Acceptance Criteria

- Each shared list method extracts rows from its documented v3 envelope in offline fixtures (`keywords`/`competitors`/`positions` per the matrix).
- An unrecognized list-response shape — absent key, non-array member, or legacy `rows` envelope — raises `AhrefsHalt` in offline fixtures; it never returns empty rows.
- `serpOverview` requests carry `select=position,url,type` and no `domain`; `keywordsExplorerMatchingTerms` requests carry `order_by=volume:desc`; `organicCompetitorsSelect` carries `keywords_common`.
- Generic `get()` without `extractRows` is a compile error; all in-repo raw callers pass explicit extractors and both consumer suites pass.
- `limitsAndUsage()` returns the documented `limits_and_usage` fields and Journey Strategy preflight derives the smaller non-null remainder from them in offline fixtures.
- The live smoke script exists, is operator-runnable, covers limits (free) plus the four billable probes, emits a complete typed failure report with non-zero exit on any halt, and passes against real v3.
- All existing client and consumer offline tests pass; typecheck clean.

## Done Means

A drifted Ahrefs v3 response can no longer silently produce empty rows anywhere the shared client is used; the repaired key, select, and ordering contracts are pinned by offline fixtures and confirmed once by an operator-run live smoke pass whose failure output is a complete drift report.

## Grounding Anchors

- `.claude/docs/reference-index.md` — index rows for `ahrefs-client` and its consumers (Shared section; partial read bounded to the Skills and Shared rows relevant to this issue).
- `.claude/skills/_shared/libraries/ahrefs-client/index.ts` — live contract truth for extractors, select lists, request builders, and the generic `get` options seam.
- `.claude/skills/_shared/libraries/ahrefs-client/test/ahrefs-client.test.ts` — current offline response-envelope and request-construction fixtures (envelope shapes now known-inverted vs v3).
- `.claude/skills/test-audit-journey-strategy/scripts/run-ahrefs-pull.ts` — direct shared-client consumer; `remainingUnits`/`preflightQuota` repair surface.
- `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-pull.ts` — generic `get()` consumer; `pullEndpoint` migration surface and existing strict SERP extraction pattern.
- `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env.ts` — placement precedent for a library-local operator-run script.
- `package.json` — registered Ahrefs offline suites and framework verification wiring the smoke script must stay out of.
- `issues/.scripts/lifecycle.ts` — lifecycle state creation and phase authority.
- `issues/config.yaml` — grounding configuration and issues layout.

## Doc/Code Tensions

- Seed names the client path `.claude/skills/_shared/libraries/ahrefs/`; the live library is `.claude/skills/_shared/libraries/ahrefs-client/` (diverged; resolved to the live path throughout this brief).
- Seed cites evidence at `.spec/workspaces/strategy/deliverables/audit/journey-strategy/tamdoma/data/diffusion/pull-log.json`; no such file exists in this checkout. Operator confirmed it will not be provided; v3 docs plus the live smoke run replace it as verification.
- Seed says extractors "expect the previous key" for matching-terms; the live extractor is generic (`rows ?? data ?? result`), not endpoint-keyed — the drift is that `keywords` is not among the generic candidates, and the silent fallback masks it.
- `.claude/docs/reference-index.md:288` describes the client accurately (seven endpoint methods, row-extraction hooks); no index drift observed on the consulted rows.
- Official v3 schemas use `keywords`, `competitors`, and `positions` as list response members, while the shared-client offline fixtures use `{ rows: [...] }` (diverged; fixtures are replaced atomically with endpoint-real envelopes rather than adding `keywords` as another generic fallback).
- `organicCompetitorsSelect` requests `common_keywords`, while the official v3 organic-competitors schema exposes `keywords_common` (diverged; resolved to `keywords_common` in scope).
- `limitsAndUsage()` and its fixtures assume a list-like `rows` response with a discoverable `remaining_units`, while the official v3 schema returns one `limits_and_usage` object with separate limit and usage fields (diverged; strict extraction and the Journey Strategy remainder calculation change together, gated by the free limits smoke probe). The seed's run passing preflight was raised as possible wire-vs-docs counter-evidence but is inference only — the run log is external and unpreserved; the smoke probe settles it empirically.
- The shared SERP fixture models `type` as a scalar string, while the official v3 schema and the backlink consumer's strict extractor model `type` as an array of strings (diverged; use the array shape in shared fixtures without widening the scalar output-row contract).

## Addendum Log

- 2026-07-16: Imported from seed `issues/open/shared-ahrefs-client-v3-drift.md`; slug shortened to `ahrefs-client-drift` per the three-word rule.
- 2026-07-16: Planning grill round 1 — operator settled fail-loud breadth (all list endpoints), verification (fixtures + live smoke script), evidence source (v3 docs, no consumer-repo evidence), ordering (volume:desc, matching-terms only), and serp-overview select derivation (docs-derived, smoke-confirmed).
- 2026-07-16: Codex grounding pass recorded additional official-v3 tensions in organic-competitor fields, limits-and-usage shape, and SERP fixture typing before the independent position.
- 2026-07-16: Planning synthesis — merged both consultant positions and two rebuttal rounds; resolved the extraction fork to `extractNamedRows(key)` with Codex's single-key matrix, the smoke error-behavior fork to Claude's typed per-endpoint failure report, and the limits derivation fork to docs-as-target with the free smoke probe as the live gate; recorded required `extractRows` on generic `get()` as a deliberate public-contract break.
- 2026-07-16: Post-synthesis independent docs verification (operator-prompted) — all nine official Ahrefs v3 reference pages fetched directly; confirmed the full response-member matrix, `keywords_common`, the absence of a `domain` SERP field, `order_by=volume:desc` validity (`volume_monthly` excluded from ordering), array-valued SERP `type`, the four documented `units_*` limits fields with no `remaining_*` field, and the limits endpoint being free.
