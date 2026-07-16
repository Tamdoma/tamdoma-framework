# Planning Brief

Imported seed: `issues/open/shared-ahrefs-client-v3-drift.md`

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

- `.claude/skills/_shared/libraries/ahrefs-client/index.ts` — request builders (select lists, ordering params) and row extraction (`toRows` fallback behavior or endpoint-specific extractors).
- `.claude/skills/_shared/libraries/ahrefs-client/test/ahrefs-client.test.ts` — offline transport tests updated/extended to pin the corrected contract.
- Direct consumers to regression-check (not expected to change unless extraction contract shifts under them): `.claude/skills/test-audit-journey-strategy/scripts/run-ahrefs-pull.ts`, `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-pull.ts`.

## Non-Goals

- No KD field-name normalization inside the client (stays the consuming leaf's job per the existing in-code contract).
- No changes to query-profile policy, cost projection, or bound-hit accounting (skill-local per the reference index).
- No repair of consumer-repo workarounds; those live outside this repo.

## Deliverables

- Corrected `serpOverviewSelect` accepted by live v3.
- Matching-terms family extraction that accepts the `keywords` response key.
- Explicit ordering on requests whose consumers assume an order.
- Fail-loud behavior on unrecognized response shapes for list endpoints.
- Offline tests pinning the corrected shapes (drifted-shape halt cases included).

## Inputs Reviewed

- Seed report: `issues/open/shared-ahrefs-client-v3-drift.md` (imported; recorded as `seed_path` in `state.yaml`).
- Live client source: `.claude/skills/_shared/libraries/ahrefs-client/index.ts`.
- `.claude/docs/reference-index.md` Shared section rows for `ahrefs-client` and its consumers.

## Findings

- All three drift surfaces are confirmed present in live code: generic `toRows` key fallback (`rows ?? data ?? result` then scalar-record wrap), no `order_by` on `keywordsExplorerMatchingTerms`, and `domain` inside `serpOverviewSelect`.
- The silent-empty failure mode is structural: `toRows`' final fallback wraps the whole response object as one scalar record, so an unrecognized list key yields a near-empty row instead of a halt.
- The seed's evidence file (`pull-log.json` under `.spec/workspaces/strategy/...`) does not exist in this repo; the drifted first-attempt payloads and the working hand-built select are not verifiable from this checkout.
- The client has a colocated offline test lane (`test/ahrefs-client.test.ts`) and two offline consumer test lanes, so the corrected contract can be pinned without live units.

## Decision Framing

Settled by operator during the planning grill (2026-07-16):

1. Fail-loud breadth: all list endpoints pass explicit expected response keys and halt on mismatch (Option A). `toRows`' silent scalar-record fallback is removed for list endpoints; behavior change across all consumers is accepted, with the two consumer offline test lanes as the regression gate.
2. Contract verification: offline fixture tests pin the corrected shapes, plus a small operator-run live smoke script (one minimal-cost call per repaired endpoint) to confirm against real v3 — fixtures alone cannot catch future upstream drift.
3. Evidence source: no consumer-repo evidence will be provided; implementation derives exact response keys and valid select columns from Ahrefs v3 API docs, and the live smoke run is the confirmation gate for doc-derived choices.
4. Ordering: `order_by=volume:desc` on matching-terms only; other endpoints keep upstream default order. The smoke run confirms the exact v3 `order_by` syntax.
5. serp-overview select: drop `domain` and derive the replacement select from v3 docs (keep `position,url,type` as the working core; derive `url`-adjacent columns as docs support); confirmed by the live smoke run.

Remaining fork for consultants: exact mechanism for explicit expected-key extraction (per-endpoint named-key extractors vs a parameterized `toRows(expectedKeys)`) — a design choice within the settled fail-loud posture.

## Detailed Checklist

### Workstream 1: Response-key extraction

- [ ] Give each list endpoint an explicit expected response key (matching-terms family: accept `keywords`); remove reliance on the generic `rows ?? data ?? result` fallback for list endpoints.
- [ ] Replace `toRows`' silent scalar-record fallback with an `AhrefsHalt` for list endpoints when no expected key matches (fail-loud posture settled; exact mechanism is the consultants' remaining fork).
- [ ] Preserve `extractNamedRecord` single-record behavior for authority-snapshot endpoints.
- [ ] Verify `keywordsExplorerOverview` against the same `keywords`-key question as matching-terms (same keywords-explorer family).

### Workstream 2: Request builders

- [ ] Replace `domain` in `serpOverviewSelect` with a docs-derived valid select list (keep `position,url,type` core; live smoke run confirms).
- [ ] Add explicit `order_by=volume:desc` to `keywordsExplorerMatchingTerms` (v3 syntax confirmed by smoke run); leave other endpoints on upstream default order.

### Workstream 3: Verification

- [ ] Extend `test/ahrefs-client.test.ts` with drifted-shape fixtures: `keywords`-keyed response extracts correctly; unrecognized-shape response halts with `AhrefsHalt` (not empty rows).
- [ ] Pin corrected select lists and ordering params in request-construction tests.
- [ ] Add a small operator-run live smoke script (one minimal-cost call per repaired endpoint: matching-terms, keywords-overview if changed, serp-overview) that reports pass/fail per endpoint; document expected unit cost.
- [ ] Run both consumer offline test lanes (`ahrefs-pull-runner.test.ts`, `ahrefs-runner.test.ts`) as regression checks.
- [ ] `bun run hooks:typecheck` clean.

### Preservation constraints

- [ ] Raw KD field asymmetry (`keyword_difficulty` vs `difficulty`) stays untouched.
- [ ] Retry, redaction, cost-header capture, and `AhrefsHalt` code semantics unchanged.
- [ ] `createAhrefsClient` public surface (seven endpoint methods + generic `get`) unchanged unless extraction options require additive extension.

## Acceptance Criteria

- Matching-terms family extraction returns rows from a `keywords`-keyed v3 response in offline fixtures.
- An unrecognized list-response shape raises `AhrefsHalt` in offline fixtures — never returns empty rows.
- `serpOverview` request contains no `domain` select column; the corrected list is pinned by test.
- `keywordsExplorerMatchingTerms` requests carry `order_by=volume:desc`.
- The live smoke script exists, is operator-runnable, and passes one minimal-cost call per repaired endpoint against real v3.
- All existing client and consumer offline tests pass; typecheck clean.

## Done Means

A drifted Ahrefs v3 response can no longer silently produce empty rows; the repaired select, key, and ordering contracts are pinned by offline tests and confirmed once by an operator-run live smoke pass.

## Grounding Anchors

- `.claude/docs/reference-index.md` — index rows for `ahrefs-client` and its consumers (Shared section; partial read of the 607-line index bounded to the Skills and Shared rows relevant to this issue).
- `.claude/skills/_shared/libraries/ahrefs-client/index.ts` — live contract truth for extractors, select lists, and request builders.
- `.claude/skills/_shared/libraries/ahrefs-client/test/ahrefs-client.test.ts` — current offline response-envelope and request-construction fixtures.
- `.claude/skills/test-audit-journey-strategy/scripts/run-ahrefs-pull.ts` — direct shared-client consumer and quota-preflight behavior.
- `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-pull.ts` — generic `get()` consumer and existing strict SERP extraction pattern.
- `package.json` — registered Ahrefs offline suites and framework verification wiring.
- `issues/.scripts/lifecycle.ts` — lifecycle state creation and phase authority.
- `issues/config.yaml` — grounding configuration and issues layout.

## Doc/Code Tensions

- Seed names the client path `.claude/skills/_shared/libraries/ahrefs/`; the live library is `.claude/skills/_shared/libraries/ahrefs-client/` (diverged; resolved to the live path throughout this brief).
- Seed cites evidence at `.spec/workspaces/strategy/deliverables/audit/journey-strategy/tamdoma/data/diffusion/pull-log.json`; no such file exists in this checkout (no `pull-log.json` anywhere under `.spec/`). The run evidence presumably lives in a consumer repo. Operator confirmed it will not be provided; v3 docs plus the live smoke run replace it as verification.
- Seed says extractors "expect the previous key" for matching-terms; the live extractor is generic (`rows ?? data ?? result`), not endpoint-keyed — the drift is that `keywords` is not among the generic candidates, and the silent fallback masks it.
- `.claude/docs/reference-index.md:288` describes the client accurately (seven endpoint methods, row-extraction hooks); no index drift observed on the consulted rows.
- Current official Ahrefs v3 schemas use `keywords`, `competitors`, and `positions` as list response members, while the shared-client offline fixtures use `{ rows: [...] }` for those endpoints (diverged; implementation must replace the fixtures with endpoint-real envelopes rather than adding `keywords` as another generic fallback).
- `organicCompetitorsSelect` requests `common_keywords`, while the official v3 Organic competitors schema exposes `keywords_common` (diverged; resolve to `keywords_common` in the repair scope).
- `limitsAndUsage()` and its fixtures assume a list-like `rows` response with a discoverable `remaining_units`, while the official v3 schema returns one `limits_and_usage` object containing separate limit and usage fields (diverged; strict extraction and the Journey Strategy remainder calculation must change together).
- The shared SERP fixture models `type` as a scalar string, while the official v3 schema and the backlink consumer's strict extractor model `type` as an array of strings (diverged; use the array shape in shared fixtures without widening the scalar output-row contract).

## Addendum Log

- 2026-07-16: Imported from seed `issues/open/shared-ahrefs-client-v3-drift.md`; slug shortened to `ahrefs-client-drift` per the three-word rule.
- 2026-07-16: Planning grill round 1 — operator settled fail-loud breadth (all list endpoints), verification (fixtures + live smoke script), evidence source (v3 docs, no consumer-repo evidence), ordering (volume:desc, matching-terms only), and serp-overview select derivation (docs-derived, smoke-confirmed).
- 2026-07-16: Codex grounding pass recorded additional official-v3 tensions in organic-competitor fields, limits-and-usage shape, and SERP fixture typing before the independent position.
