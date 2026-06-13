# Implementation Brief

Issue root: `issues/open/serp-discovery-contract/`
Seed: `issues/open/serp-discovery-contract.md`

## Inherited Intent Snapshot

- **Requested change**: Realign `analysis/competitor-discovery`'s external SERP contract (endpoint, parameters, response parsing) to the live Ahrefs v3 SERP API as one unit, and stop deriving the `country` parameter from a location token.
- **Execution outcome sought**: API-mode discovery returns competitors (or a clean empty set) without a SERP API error, sends a valid country code, and ships docs that match the corrected live surface, plus an offline guard.
- **Why this implementation matters now**: Inherited from planning — the defect is deterministic on every API-mode run and silently forces target-only audits.
- **Constraints and exclusions**: Inherited from planning — one coherent contract unit; preserve correct discovery logic; never use location tokens as country codes; exclude in-flight-run remediation.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Mirror the established `data/ahrefs-anchors-pull` contract pattern rather than inventing a parallel one.
- **Execution trigger**: Planning is synthesized and approved, both forks resolved, and the issue is marked execution-ready.

## Implementation Scope

Realign the executable Ahrefs v3 SERP Overview contract as one atomic, code-first/doc-lockstep change across four surfaces:

1. **Client (`ahrefs-rest.ts`, primary behavioral fix).** Parameterize the shared `request()` helper with an `extractRows` row-extraction seam (defaulting to the current `toRows`), add a module-level `extractSerpRows` parser that runs **before** scalar flattening, and correct the `serpOverview` request line (path, `select`, `top_positions`).
2. **Runner (`run-ahrefs.ts`).** Remove the `location_tokens?.[0]` middle term from `country` resolution at line 544.
3. **Operator doc (`competitor-discovery.md`, lockstep).** Rewrite the `## SERP Endpoint Contract` block, procedure step 6, the `country` line, and the verification list to mirror the corrected code contract.
4. **Offline tests (`ahrefs-runner.test.ts`, `_helpers/ahrefs-rest-mock.ts`).** Migrate the shared `serp-overview` mock route and the inline SERP fixtures to the `{ positions: [...] }`/`type` shape, add the organic-extraction and request-shape guard, and harden the `country` regression — all offline.

## Non-Goals

Inherited from planning, restated for execution:

- No re-run or repair of the specific in-flight audit run that surfaced the defect; its target pulls and spent quota are reusable as-is.
- No changes to competitor-selection heuristics already correct and unrelated to the request/response contract: cluster selection, filters, dedupe, ranking, the fixed discovery cap, cohorts, declared-competitor handling.
- No one-off endpoint substitution without realigning the response parser and parameters.
- No parallel SERP adapter and no second request code path; the repair stays inside the existing `serpOverview` client method, the shared `request()` helper, and the runner.
- No change to sibling pull leaves (`data/ahrefs-*-pull`) or the competitor pull leaf, except as a reuse reference for the corrected contract shape.
- No change to `location_tokens` consumers elsewhere; the token keeps its existing geo/anchor role.
- No redesign of the cost projection; confirm only.

## Deliverables

- **`request()` row-extraction seam** in `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`: an optional `extractRows` parameter defaulting to `toRows`, mirroring the existing `validateRows` parameter; the hardcoded `toRows(parsed, …)` call replaced by `extractRows(parsed, …)`. Existing callers (`limitsAndUsage`, `pullEndpoint`) keep the default and are byte-for-byte unaffected.
- **`extractSerpRows` parser** beside the existing JSON helpers in `ahrefs-rest.ts`: asserts the `{ positions: [...] }` object envelope via the existing `toRecord`; asserts `record.positions` is an array (HALT `API_ERROR` with status + redacted body otherwise); asserts each row's `type` is `string[]` (HALT otherwise) **before** filtering; keeps rows whose `type` includes `organic`; asserts numeric `position` on the surviving organic rows; maps survivors through the existing `toScalarRecord`, returning `{ position, url }` scalar rows. Defensively tolerates a bare top-level array as the positions list.
- **Corrected `serpOverview` request** in `ahrefs-rest.ts`: path `/serp-overview/serp-overview`, `select=position,url,type`, `top_positions=3` (replacing `limit`), `keyword` and `country` retained; `extractSerpRows` passed as `extractRows`; the existing `requireUrlField` retained as the `validateRows` argument; the `SERP_API_ERROR` halt code retained.
- **Corrected `country` resolution** in `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts` (line 544): `manifest.discovery?.country ?? "us"`, with the `target_site_tokens?.location_tokens?.[0]` term removed.
- **Lockstep doc** in `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md`: rewritten `## SERP Endpoint Contract` block, procedure step 6, `country` line, and `## Verification` list mirroring the exact code contract, in the style of `data/ahrefs-anchors-pull`.
- **Migrated offline SERP fixtures**: the shared `serp-overview` mock route in `_helpers/ahrefs-rest-mock.ts` and the dependent inline cases in `ahrefs-runner.test.ts` moved to `{ positions: [...] }`/`type` shape (each organic row tagged `type: ["organic"]`), plus a guard asserting request shape, organic filtering (a `type: ["paid"]` row excluded), and `positions[]` extraction — no live Ahrefs call.
- **Preserved** `DiscoveredCompetitor.source_clusters[]` mapping (`cluster_id`, `queried_keyword`, `serp_rank_at_discovery`) with `serp_rank_at_discovery` sourced from Ahrefs `position`.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The `extractRows` seam reshapes one existing primitive (one optional parameter with an unchanged default) rather than introducing a parallel SERP client; URL validation reuses the already-wired `requireUrlField`/`validateRows` seam rather than re-implementing it.

## Risks

- **`top_positions` depth semantics (medium, carried from planning).** Ship `top_positions=3` per the docs (number of top organic SERP positions). Confirm against the live endpoint at implementation time. If `top_positions` instead bounds *all* SERP rows rather than organic rows, organic filtering can return fewer than three competitors per cluster, under-filling against the `5 × 3 = 15` discovery cap (the cap is an upper bound, so this degrades coverage, not correctness). A naïve parser-side slice alone cannot recover an under-fill — the lever is the requested depth — so the in-patch response is to request sufficient SERP depth and slice the organic survivors back to three, decided in the same patch. Not a user-facing fork.
- **`select=position,url,type` might not return `type` under a minimal select (low).** If the live endpoint omits `type` for this minimal select, the organic filter sees no marker and returns empty. Confirm the column is delivered; if it is not, the in-patch decision (e.g. add the column the endpoint needs, or relax to position order) is recorded in the doc. Not a user fork.
- **Inline fixtures silently filtered out (medium, mechanical).** The national-brand, override, and co.uk inline fixtures carry no `type` today; once the organic filter lands an untagged row is dropped and those assertions break for a reason unrelated to what they test. Every migrated organic fixture row must add `type: ["organic"]`, and the new guard must include at least one `type: ["paid"]` row to prove exclusion.
- **Base fixture country source (low).** The base manifest builder supplies country via `target_site_tokens: { location_tokens: ["us"] }`. Once the fallback is removed, the regression must set `location_tokens[0]` to a non-country token with no explicit `manifest.discovery.country` and assert the request carries `country=us`, so the test fails if the `location_tokens?.[0]` fallback is ever reintroduced.
- **Cross-issue merge churn on `competitor-discovery.md` (textual only).** `ahrefs-cost-contract` (competitor cap) and `cluster-taxonomy-contract` (step 5 query derivation) edit disjoint sections of the same doc. Land the cap first, then rebase this section onto it; no logical conflict. Grep edit targets by content, not by the brief's line numbers.

## Ordered Execution Structure

Land all four surfaces as one atomic patch, code-first then doc-lockstep then tests.

### Step 1 — Client request seam and SERP parser (`ahrefs-rest.ts`, primary behavioral fix)

- [ ] Add an optional `extractRows: (value, context, status, body) => AhrefsRow[]` parameter to `request()`, defaulting to `toRows`, alongside the existing `validateRows` default; replace the hardcoded `toRows(parsed, …)` call with `extractRows(parsed, …)` in `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`.
- [ ] Add a module-level `extractSerpRows(parsed, context, status, body)`: `toRecord` the `{ positions: [...] }` envelope; require `record.positions` is an array (else HALT `API_ERROR` with context + status + redacted body); require each row's `type` is `string[]` (else HALT `API_ERROR`) **before** filtering; keep rows whose `type` includes `organic`; assert numeric `position` on each surviving organic row (else HALT `API_ERROR`); map survivors through the existing `toScalarRecord`, returning `{ position, url }` rows; defensively tolerate a bare top-level array as the positions list, in `ahrefs-rest.ts`.
- [ ] In `serpOverview` (≈lines 215–224): path `/keywords-explorer/serp-overview` → `/serp-overview/serp-overview`; `select: "position,url,title"` → `select: "position,url,type"`; `limit: "3"` → `top_positions: "3"`; keep `keyword` and `country`; pass `extractSerpRows` as the new `extractRows` argument; keep `requireUrlField` as the `validateRows` argument unchanged; keep the `SERP_API_ERROR` halt code and `Accept: application/json`, in `ahrefs-rest.ts`.
- [ ] Confirm `limitsAndUsage` and `pullEndpoint` still pass no `extractRows` and are unchanged.

### Step 2 — Runner country resolution (`run-ahrefs.ts`)

- [ ] Line 544: `const country = manifest.discovery?.country ?? "us"`; remove the `manifest.target_site_tokens?.location_tokens?.[0]` middle term, in `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts`.
- [ ] Confirm the discovery loop reads only `row.position` and `row.url` from the returned rows (`Number(row.position ?? row.rank ?? 0)` at line 559, `hostFromUrl(String(row.url))` at line 557) — no reliance on `title`; no change needed.
- [ ] Leave the `TargetSiteTokens.location_tokens` type and every other consumer untouched.

### Step 3 — Doc lockstep (`competitor-discovery.md`, same patch)

- [ ] Rewrite `## SERP Endpoint Contract` (grep by content; ≈lines 120–135 today): endpoint `/serp-overview/serp-overview`, `select=position,url,type`, `top_positions=3`, `country=<manifest.discovery.country || "us">`, `Accept: application/json`, and the `positions[]`/organic-`type` parse note, mirroring `data/ahrefs-anchors-pull`, in `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md`.
- [ ] Rewrite procedure step 6 to name the corrected endpoint, params, and the `positions[]`/organic-`type` parse.
- [ ] Rewrite the `country` line to `manifest.discovery.country || "us"`.
- [ ] Update the `## Verification` list to assert the corrected contract; keep the "No live Ahrefs calls" item.

### Step 4 — Offline test migration (`ahrefs-runner.test.ts`, `_helpers/ahrefs-rest-mock.ts`)

- [ ] Shared `serp-overview` route in `_helpers/ahrefs-rest-mock.ts`: `{ rows: [{ position, url, title }] }` → `{ positions: [{ position, url, type: ["organic"] }] }`; keep the three hosts (self/acme/news.acme) so existing dedupe/self-filter assertions hold.
- [ ] Inline malformed-row fixture: `{ rows: [{ position: 1, title: "missing url" }] }` → `{ positions: [{ position: 1, type: ["organic"] }] }` so it still trips `requireUrlField` (now via the `validateRows` seam after extraction).
- [ ] Inline national-brand, override, and co.uk fixtures: wrap in `{ positions: [...] }` and add `type: ["organic"]` to each row so they survive the organic filter and still exercise their real assertions (national-brand exclusion, override exclusion, multi-segment-TLD host).
- [ ] Country regression: set `location_tokens[0]` to a non-country token with no explicit `manifest.discovery.country`, and assert the recorded request carries `country=us`; keep/adjust the base fixture so an absent country still yields the `"us"` default.
- [ ] New guard (`createAhrefsRestClient(0).serpOverview()`): assert the recorded request URL contains `serp-overview/serp-overview`, `select=position%2Curl%2Ctype`, `top_positions=3`, and `country=us`; assert a `type: ["paid"]` entry in the `positions[]` body is excluded from competitors; assert the organic row is returned and `costUnits` from the response header is preserved — no live Ahrefs call.
- [ ] Confirm the `query_id: "competitor-discovery-serp-overview"` cost assertions (≈lines 178, 369) remain untouched and green.
- [ ] Run `bun run test:ahrefs-env-runner`.
- [ ] Run the canonical pull fixture verifier (`verify-canonical-pull-fixture.py`) only if its discovery fixture consumes the SERP response shape.

## Review Addendum

Synthesis judge result (active repair source of truth for execution):

- **Seam (resolved by convergence).** Both consultants independently chose to parameterize the shared `request()` helper with a row-extraction callback defaulting to `toRows` and drive the SERP parse through it. The absence-of-primitive justification holds on the live code: `request()` runs `parseJsonBody → toRows → validateRows` in a fixed order, and the only existing hook (`validateRows`) runs *after* `toRows`/`toScalarRecord` has scalar-stripped the body — too late to see the array `positions`. The new `extractRows` seam mirrors the existing `validateRows` parameter, in `ahrefs-rest.ts`.
- **Validation split (Fork resolved toward DRY reuse).** Codex folded `url` and `position` validation into the SERP parser; Claude's rebuttal kept `url` validation in the already-wired `requireUrlField`/`validateRows` seam and folded only the numeric-`position` assertion (which `requireUrlField` does not cover) into the extractor. Because `validateRows` runs after `extractRows`, "validate `url` after the organic filter" and "reuse `requireUrlField` as the `validateRows` arg" are the same execution — the DRY-correct merge reuses the helper. Resolved: `extractSerpRows` owns envelope + `type: string[]` + numeric `position`; the unchanged `requireUrlField` owns `url` via `validateRows`.
- **`type` boundary (Fork resolved toward strict assertion).** Claude's independent position built an array-or-string tolerance; Claude conceded in rebuttal to Codex's strict `type: string[]` assertion. The extractor is the single validation boundary for this response and the docs pin `type` as `string[]`; assert once and HALT `API_ERROR` on violation, validating `type` (the discriminator) on every row before filtering and `url`/`position` only on surviving organic rows.
- **Country regression (resolved toward Codex's sharper test).** Use a non-country `location_tokens[0]` with no explicit `manifest.discovery.country`, asserting `country=us` — it fails if the removed fallback is reintroduced, which a `"us"` location token would have masked.

Open implementation-time confirms (none is a user-facing decision fork):

- Pin the live `{ positions: [...] }` envelope and `type: string[]` shape against the Ahrefs v3 docs before coding the parser; encode the confirmed shape in the guard fixture.
- Confirm `top_positions=3` bounds organic positions; if it bounds all SERP rows, request sufficient depth and slice organic to three in the same patch.
- Confirm `type` is delivered under `select=position,url,type`; if not, record the in-patch column/relaxation decision in the doc.

## Regression Checklist

- [ ] No change to cluster selection, filters, dedupe, exclusions, the fixed discovery cap, cohorts, declared competitors, slug derivation, cost recording (`recordCost`), provenance persistence, or the atomic manifest write in `run-ahrefs.ts`.
- [ ] No change to `location_tokens` consumers elsewhere; the token keeps its geo/anchor role.
- [ ] Confirm the cost-projection id `competitor-discovery-serp-overview` in `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-cost.ts` (line 263) is keyed by logical `query_id`, not URL path, so the path change does not regress projection; the `query_id` cost assertions in `ahrefs-runner.test.ts` (≈lines 178, 369) stay green untouched.
- [ ] `limitsAndUsage` and `pullEndpoint` behavior unchanged (no `extractRows` passed; default `toRows` preserved).
- [ ] `DiscoveredCompetitor.source_clusters[]` mapping preserved, with `serp_rank_at_discovery` sourced from Ahrefs `position`.
- [ ] `requireUrlField` / `SERP_API_ERROR` / `API_ERROR` HALT semantics still carry status + redacted body.
- [ ] `bun run test:ahrefs-env-runner` passes; no live Ahrefs call is made by tests or examples.

## Rollout Notes

- Single atomic patch across the four surfaces; do not split code and doc into separate changes (the doc is the operator-facing contract and must not drift from runtime behavior).
- Merge ordering on `competitor-discovery.md`: land `ahrefs-cost-contract` (competitor cap) first, then rebase this issue's `## SERP Endpoint Contract` + step 6 section; `cluster-taxonomy-contract` (step 5) rebases onto the same base. Sections are disjoint — textual coordination only, no logical conflict.
- The live-endpoint confirms in the Review Addendum are pinned against the Ahrefs v3 docs by the implementer before coding the parser; they are not blockers requiring an operator decision.

## Done Means

- `serpOverview`, the runner `country` resolution, `competitor-discovery.md`, and the offline SERP tests/mock all describe one coherent corrected Ahrefs v3 SERP contract.
- Running the audit pull phase in API mode reaches competitor discovery and returns competitors (or a clean empty set with recorded exclusions) without a SERP API error.
- The discovery request sends a valid country code; with no explicit country configured it uses `"us"`, never a location token.
- The offline guard and migrated fixtures pass under `test:ahrefs-env-runner` with no live Ahrefs call.
- No regression to the preserved discovery logic, sibling leaves, `location_tokens` consumers, or cost projection.

## Grounding Anchors

- `issues/config.yaml`
- `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`
- `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-anchors-pull.md`
- `.claude/skills/test-audit-backlink-portfolio/scripts/test/ahrefs-runner.test.ts`
- `.claude/skills/test-audit-backlink-portfolio/scripts/test/_helpers/ahrefs-rest-mock.ts`
- `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-cost.ts` (cited by the consultants for the cost-projection confirm; not independently re-read this synthesis pass)

## Doc/Code Tensions

- `analysis/competitor-discovery.md` `## SERP Endpoint Contract` and procedure step 6 **agree with** `serpOverview` in `ahrefs-rest.ts` on the wrong contract (`/keywords-explorer/serp-overview`, `select=position,url,title`, `limit=3`, flat `rows`); the divergence is local doc-and-code together versus the live Ahrefs v3 API (`/serp-overview/serp-overview`, `top_positions`, ISO alpha-2 `country`, `{ positions: [...] }` with array `type`). Both local surfaces move together. (diverged, established in the planning grounding pass)
- `run-ahrefs.ts` line 544 resolves `country = manifest.discovery?.country ?? manifest.target_site_tokens?.location_tokens?.[0] ?? "us"`; `location_tokens[0]` is a city/region name, never a valid Ahrefs `country` code, so the middle term is removed. (diverged, established in the planning grounding pass)
- The generic pipeline in `ahrefs-rest.ts` silently strips the array `type` from a `{ positions: [...] }` object body (`toRows` falls through to `toScalarRecord`, which drops non-scalar fields), so `select=position,url,type` alone cannot deliver an organic filter through the generic path; the SERP parse must precede scalar flattening. (confirmed against the live helpers in the planning grounding pass)
- No new tension surfaced during this implementation synthesis pass; the live codebase contracts cited above were carried from the prior grounding passes, not re-read this turn.

## Addendum Log

- 2026-06-08 — Implementation scaffold created during seed import. Held pending planning synthesis and approval.
- 2026-06-13 — Both consultants wrote independent implementation positions, then one rebuttal round each, against the approved planning decision.
- 2026-06-13 — Implementation synthesis written. Merged both positions and both rebuttals into one execution brief: the shared `extractRows` seam on `request()` (reuses the existing `validateRows` pattern; the only pre-existing hook runs after scalar flattening, which is the absence-of-primitive justification); `extractSerpRows` owns envelope + strict `type: string[]` + numeric `position`, while the unchanged `requireUrlField` owns `url` via `validateRows` (DRY reuse of both seams); Codex's strict `type` assertion and validate-before-filter ordering adopted over Claude's earlier tolerance (conceded in rebuttal); Codex's non-country-token country regression adopted; the inline-fixture `type: ["organic"]` tagging hazard and the `top_positions` depth-semantics confirm carried forward. No user decision fork remains; the carried-forward items are implementation-time confirms both sides hold. State advances to `I-synth` awaiting execution-ready approval.
