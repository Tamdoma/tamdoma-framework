# Planning Brief

Issue root: `issues/open/serp-discovery-contract/`
Seed: `issues/open/serp-discovery-contract.md`

## User Intent Snapshot

- **Requested change**: Realign the `analysis/competitor-discovery` SERP contract — endpoint path, request parameters, and response parsing — to the live Ahrefs v3 SERP Overview API as one coherent unit, and stop deriving the API `country` parameter from an SEO location token. The realignment lives in the executable Ahrefs client and runner; the subroutine markdown is the operator-facing contract that must move in lockstep.
- **Outcome sought**: An API-mode audit pull reaches competitor discovery and returns discovered competitors (or a clean empty set with recorded exclusions) without a SERP API error, so the pull phase can continue into competitor pulling and the competitor-inclusive normalise.
- **Why this matters now**: Every API-mode run hits the fault deterministically — the discovery call 404s on every queried keyword — so the audit is silently forced to target-only and loses competitor benchmarking. It is a contract defect baked into the code path, not a per-run data glitch.
- **Constraints and exclusions**: Treat endpoint + params + parser as one contract (no URL-only swap); preserve the existing correct discovery logic (cluster selection, filters, dedupe, exclusions, the fixed cap, cohorts, declared competitors, cost recording, atomic manifest write); never reuse a location token as a country code; exclude remediation of the specific in-flight run that exposed the defect.
- **Decision trigger**: The corrected endpoint/parameter/response contract and the `country` default are pinned to authoritative sources, and the executable client, the runner, the subroutine doc, and the offline tests all describe one coherent corrected live surface.

## Scope

In scope (systemic contract repair on `analysis/competitor-discovery`):

- **The executable SERP request (primary behavioral surface).** `AhrefsRestClient.serpOverview` in `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts` builds the HTTP request that 404s and parses the response. The endpoint path, `select`, the organic-depth cap parameter, and the response parse are realigned here together.
- **The `country` resolution (primary behavioral surface).** `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts` line 544 conflates an SEO location token into the API `country`; the middle fallback term is removed here.
- **The operator-facing contract doc (lockstep surface).** The `## SERP Endpoint Contract` block and procedure step 6 in `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md`, plus its verification list, updated in the same change to mirror the corrected code contract.
- **The offline test surface (lockstep surface).** The shared fetch mock's `serp-overview` route in `.claude/skills/test-audit-backlink-portfolio/scripts/test/_helpers/ahrefs-rest-mock.ts`, the dependent SERP cases in `.claude/skills/test-audit-backlink-portfolio/scripts/test/ahrefs-runner.test.ts`, and a guard that exercises the corrected `positions[]`/organic-`type` parse, all offline per the skill's "no live Ahrefs calls in tests" convention.

## Non-Goals

- Re-running or repairing the specific in-flight audit run that surfaced this; its target pulls and spent quota are reusable as-is.
- Broader competitor-selection heuristics (filters, dedupe, ranking, the discovery cap, cohorts, declared-competitor handling) that are already correct and unrelated to the request/response contract.
- A one-off manual endpoint substitution without realigning the response parser and parameters.
- A parallel SERP adapter or a second code path; the repair stays inside the existing `serpOverview` client method and runner.
- Any change to sibling pull leaves (`data/ahrefs-*-pull`) or the competitor pull leaf, except as a reuse reference for the corrected contract shape.
- Any change to the `location_tokens` consumers elsewhere; the token keeps its existing geo/anchor role.

## Deliverables

- Corrected `serpOverview` request + SERP-specific response parse in `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`: path `/serp-overview/serp-overview`, `select=position,url,type`, `top_positions=3` (replacing `limit`), and a parse that reads the `positions[]` envelope, keeps objects whose `type` includes `organic`, validates URL shape, and returns the scalar `{ position, url }` rows the discovery loop already consumes — running **before** the generic scalar flattening.
- Corrected `country` resolution in `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts` (line 544): `manifest.discovery?.country ?? "us"`, with the `location_tokens?.[0]` term removed.
- Corrected `## SERP Endpoint Contract` block, procedure step 6, `country` line, and verification list in `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md`, updated in lockstep to describe the exact code contract.
- Migrated offline SERP fixtures: the shared `serp-overview` mock route in `_helpers/ahrefs-rest-mock.ts` and the dependent cases in `ahrefs-runner.test.ts` moved to the `{ positions: [...] }`/`type` shape, plus a guard asserting organic filtering and `positions[]` extraction — no live Ahrefs call.
- Preserved `DiscoveredCompetitor.source_clusters[]` mapping (`cluster_id`, `queried_keyword`, `serp_rank_at_discovery`) with `serp_rank_at_discovery` sourced from Ahrefs `position`.

## Inputs Reviewed

- `issues/open/serp-discovery-contract.md` — seed report (source material).
- `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts` — the Ahrefs REST boundary: `serpOverview` (lines 215–220) and the generic `toRecord`/`toRows`/`toScalarRecord` pipeline (lines 48–66).
- `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts` — the runner: `country` resolution (line 544) and the `competitorDiscovery` loop that consumes the rows.
- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md` — the operator-facing subroutine contract.
- `.claude/skills/test-audit-backlink-portfolio/SKILL.md` — parent skill, subroutine registry, dispatch contract.
- `.claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-anchors-pull.md` — sibling live-API leaf used as the host-codebase pattern for a correct Ahrefs v3 request/response contract.
- `.claude/skills/test-audit-backlink-portfolio/scripts/test/ahrefs-runner.test.ts`, `.claude/skills/test-audit-backlink-portfolio/scripts/test/_helpers/ahrefs-rest-mock.ts` — the offline test lane and shared SERP mock route.
- `issues/config.yaml` — grounding configuration.
- Live Ahrefs v3 SERP Overview reference: <https://docs.ahrefs.com/api/reference/serp-overview/get-serp-overview>.

## Findings

1. **The 404 is produced in code, and doc + code agree on the broken contract.** `serpOverview` calls `GET /keywords-explorer/serp-overview` with `limit: "3"` and expects flat `rows`, in `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts` (lines 215–220). The subroutine doc declares the same wrong path, `select=position,url,title`, and `limit=3`. The real divergence is *local doc-and-code together* versus the live Ahrefs v3 API — not doc versus local code — so both local surfaces must move together to the pinned live contract. Editing only the markdown closes the documentation tension while leaving the 404 fully intact.
2. **The corrected live contract (pinned against the Ahrefs v3 docs).** Endpoint `GET https://api.ahrefs.com/v3/serp-overview/serp-overview`; request `keyword`, `country` (ISO 3166-1 alpha-2), `select=position,url,type`, `top_positions=3` (the doc's `limit` is not a valid parameter; `title` is dropped as unused by the locked types); response is a top-level `positions` property carrying an array of `{ position, url, title, type, … }` objects where `type` is an array distinguishing `organic` / `paid` / SERP features. Map `position` → `serp_rank_at_discovery` and `url` → host. (Source: <https://docs.ahrefs.com/api/reference/serp-overview/get-serp-overview>)
3. **The generic row pipeline destroys the field the corrected parser must filter on — and the exact failure mode is the object-envelope one.** Every endpoint flows through `toRows`, which keys only off `record.rows ?? record.data ?? record.result`, then falls through to `toScalarRecord`, which keeps only `string`/`number`/`boolean` fields, in `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts` (lines 53–66). For the documented `{ positions: [...] }` object body: `toRecord` accepts the object (no throw — a throw happens only for a *bare* top-level array, line 49), `toRows` finds no `rows`/`data`/`result` key and falls through to scalarize the whole record (line 58), the array-valued `positions` is dropped (line 64), and `requireUrlField` then fails on an empty row. Adding `type` to `select` is therefore silently useless through the generic path. The fix must be a SERP-specific parse inside `serpOverview()` that reads `positions[]`, filters organic rows, and validates URL shape **before** scalar flattening — mirroring how `pullEndpoint` already shapes rows inside the client. The offline guard must encode the documented `{ positions: [...] }` object envelope so it reproduces this exact failure, not a `toRecord` throw.
4. **Input-to-parameter conflation lives in the runner.** `run-ahrefs.ts` line 544 resolves `country = manifest.discovery?.country ?? manifest.target_site_tokens?.location_tokens?.[0] ?? "us"`. `location_tokens` are SEO city/region names, never valid Ahrefs `country` codes. The middle term is removed so `country` sources only an explicit country field or the `"us"` default (a valid ISO 3166-1 alpha-2 code).
5. **Host-codebase pattern exists; reuse it.** The sibling `data/ahrefs-anchors-pull` leaf already encodes the correct shape of a live Ahrefs v3 call (`GET /v3/<explorer>/<endpoint>` with explicit `select`, `Accept: application/json`, a non-200 `API_ERROR` HALT carrying status + body, and `x-api-units-cost-total-actual` quota accounting). The corrected discovery contract matches this established pattern rather than inventing a parallel one.
6. **Testing convention and surfaces are fixed.** The shared `serp-overview` mock route in `_helpers/ahrefs-rest-mock.ts` returns the old `{ rows: [{ position, url, title }] }` shape with no `type` — it is the canonical old-shape fixture and the precise migration locus. The dependent cases in `ahrefs-runner.test.ts` and the offline lane `bun run test:ahrefs-env-runner` must move with it. The canonical fixture verifier (`verify-canonical-pull-fixture.py`) is touched only if its discovery fixture assumes the flat SERP shape.

## Judge Synthesis

Both consultants reached the same decision independently and then converged further across two rebuttal rounds. Weighed through the six planning lenses (QA, Systems, Security, Scale, Intent, DRY), the merged path is the executable-plus-doc-plus-tests repair, with no surviving planning-level fork.

- **Scope (Intent / Systems).** Both positions agree the original brief aimed the right decision at the wrong artifact: the brief scoped the fix to `competitor-discovery.md` plus a guard, but the live request is built in `serpOverview` and the bad `country` fallback is in `run-ahrefs.ts:544`. `ahrefs-rest.ts` and `run-ahrefs.ts` are promoted from implied surfaces to **primary deliverables**. Resolved, no fork.
- **The scalarization trap (QA / Systems) — the one place the consultants differed on mechanism.** Claude described the failure as `toRecord` throwing `API_ERROR` on a bare top-level array; Codex corrected this in round 2, reading the docs as a `{ positions: [...] }` object envelope, for which the failure is instead a silent scalar-strip to an empty row followed by URL-validation failure. Re-confirmed against the live helpers this turn: for an object envelope `toRecord` does **not** throw; `toRows` falls through to `toScalarRecord`, which drops the array `positions`, yielding an empty row. **Codex's mechanism is correct and is the one encoded.** The conclusion both sides share is unchanged — the SERP parse must run before scalar flattening — but the guard fixture uses the `{ positions: [...] }` object body so it fails for the right reason. A defensive read that also tolerates a bare array costs nothing and is folded in.
- **Filter placement (DRY / Systems).** Claude raised "where the organic filter lives" as the one real implementation fork and recommended inside the client; Codex independently placed it inside `serpOverview()`. Both converge: the client returns already-organic, already-scalar rows, leaving the `competitorDiscovery` loop untouched. Resolved in-client.
- **Doc role (Intent).** Claude framed the markdown as "generated-to-match, regenerate after code"; Codex insisted it is the operator-facing contract, updated in lockstep, not cosmetic. Merged: **code-first, doc-lockstep in the same patch** — code is the behavioral source (Claude's runtime-primacy point holds), and the doc is corrected in the same change to mirror the exact code contract (Codex's documentation-contract intent holds). These are compatible, not competing.
- **Test surface (QA / DRY).** Codex was better grounded here and Claude adopted its list: the shared `serp-overview` mock route is the canonical old-shape fixture; migrate it, migrate the dependent `ahrefs-runner.test.ts` cases, assert via `test:ahrefs-env-runner`, and touch the canonical verifier only if its SERP fixture shape changes. Resolved.
- **Two carried-forward implementation checks (not planning forks).** (a) The `type`-includes-`organic` filter is built as the array-robust safe default; whether the live columns already return organic-only is confirmed at implementation time — both sides fail safe by building it. (b) The cost-projection id `competitor-discovery-serp-overview` lives in `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-cost.ts` keyed by logical id, not URL path, so the path change should not regress it — confirm, do not redesign.

## Decision

Implement the corrected Ahrefs v3 SERP Overview contract as one atomic change across four surfaces, code-first and doc-lockstep:

1. **`serpOverview` (`ahrefs-rest.ts`)** — path → `/serp-overview/serp-overview`; `select` → `position,url,type`; `limit: "3"` → `top_positions: "3"`; add a SERP-specific parse that reads the `positions[]` envelope, keeps objects whose `type` includes `organic`, validates URL shape, and returns scalar `{ position, url }` rows **before** the generic scalar flattening.
2. **`country` (`run-ahrefs.ts:544`)** — `manifest.discovery?.country ?? "us"`, dropping `location_tokens?.[0]`.
3. **`competitor-discovery.md`** — update the endpoint block, procedure step 6, `country` line, and verification list in the same patch to mirror the corrected code (grep by content, not the brief's stale line numbers).
4. **Tests** — migrate the shared `serp-overview` mock route and the dependent `ahrefs-runner.test.ts` cases to the `{ positions: [...] }`/`type` shape, add the organic-extraction guard, and run `test:ahrefs-env-runner`; no live Ahrefs call.

No user decision is required. Both Fork A (live contract, pinned) and Fork B (`country` default `"us"`) were resolved in the grill, and the rebuttal rounds left no new fork. The single open item is implementation-time verification of the live `positions[]`/`type` shape, which the implementer pins against the docs before coding the parser.

## Dependencies

- **Cross-issue merge churn on `competitor-discovery.md` (textual, not logical).** Three open issues edit this one file in disjoint sections: `ahrefs-cost-contract` edits the competitor cap (`discovery_cap`), `cluster-taxonomy-contract` edits step 5 (query derivation), and this issue edits the `## SERP Endpoint Contract` block + procedure step 6. No logical conflict; coordinate merge order so `ahrefs-cost-contract` lands the cap first, then this issue and `cluster-taxonomy-contract` rebase their sections onto it.

## Detailed Checklist

### Workstream 1 — Code contract realignment (primary behavioral fix)

- [ ] In `serpOverview()` (`.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`, lines 215–220): path `/keywords-explorer/serp-overview` → `/serp-overview/serp-overview`.
- [ ] Request params: `select` → `position,url,type`; replace `limit: "3"` with `top_positions: "3"`; keep `keyword` and `country`; keep `Accept: application/json`.
- [ ] Add a SERP-specific response parse that reads the `positions[]` envelope from the `{ positions: [...] }` object body, filters to objects whose `type` array includes `organic`, validates URL shape, and returns the scalar `{ position, url }` rows — **before** the generic `toRows`/`toScalarRecord` flattening (lines 53–66). Tolerate a bare top-level array defensively.
- [ ] In `run-ahrefs.ts` line 544: `const country = manifest.discovery?.country ?? "us"` — drop `manifest.target_site_tokens?.location_tokens?.[0]`.
- [ ] Confirm `requireUrlField` / `SERP_API_ERROR` / `API_ERROR` HALT semantics still carry status + redacted body.

### Workstream 2 — Decision gate (implementation-time confirms, no planning fork)

- [ ] Pin the live response envelope as the documented `{ positions: [...] }` object and the `type` shape (array) against the Ahrefs v3 docs; encode the confirmed shape in the guard fixture.
- [ ] Confirm the exact `select` column identifiers (`position`, `url`, `type`) are accepted by the live endpoint; if the endpoint cannot return `type` for this minimal select, adjust the parser/test in the same patch (not a user-facing decision).
- [ ] Organic-filter placement is resolved: inside the client. No further decision needed.

### Workstream 3 — Documentation lockstep (same patch)

- [ ] Rewrite `## SERP Endpoint Contract` and procedure step 6 in `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md` to describe the corrected endpoint, `select=position,url,type`, `top_positions=3`, ISO alpha-2 `country`, `Accept: application/json`, and the `positions[]`/organic-`type` parse — mirroring the `data/ahrefs-anchors-pull` pattern. Grep by content; do not trust the brief's stale line numbers.
- [ ] Rewrite the `country` line to `manifest.discovery.country || "us"`.
- [ ] Update the subroutine `## Verification` checklist to assert the corrected contract.

### Workstream 4 — Offline test migration

- [ ] Migrate the shared `serp-overview` mock route in `.claude/skills/test-audit-backlink-portfolio/scripts/test/_helpers/ahrefs-rest-mock.ts` from `{ rows: [{ position, url, title }] }` to the `{ positions: [{ position, url, type }] }` shape.
- [ ] Migrate the dependent SERP cases in `.claude/skills/test-audit-backlink-portfolio/scripts/test/ahrefs-runner.test.ts` (malformed-row, national-brand, override, notes, base discovery) so they fail on the old path, old `limit` parameter, flat `rows`, or location-token country fallback.
- [ ] Add an offline guard asserting organic filtering and `positions[]` extraction against the `{ positions: [...] }` envelope, with no live Ahrefs call.
- [ ] Confirm the discovery fixture no longer relies on `location_tokens: ["us"]` to supply `country`.
- [ ] Run `bun run test:ahrefs-env-runner`.
- [ ] Run the canonical pull fixture verifier (`verify-canonical-pull-fixture.py`) only if the SERP fixture shape it consumes changes.

### Workstream 5 — Preservation

- [ ] No change to cluster selection, filters, dedupe, exclusions, the fixed cap, cohorts, declared competitors, slug derivation, cost recording (`recordCost`), provenance persistence, or atomic manifest write in `run-ahrefs.ts`.
- [ ] No change to the `location_tokens` consumers elsewhere (no other consumer regresses).
- [ ] Confirm the cost-projection id `competitor-discovery-serp-overview` in `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-cost.ts` is keyed by logical id, not URL path, so the path change does not regress projection.

## Acceptance Criteria

- Running the audit pull phase in API mode reaches competitor discovery and returns discovered competitors (or a clean empty set with recorded exclusions) without a SERP API error, allowing the pull phase to proceed into competitor pulling and the competitor-inclusive normalise.
- `serpOverview` sends `GET /serp-overview/serp-overview` with `select=position,url,type` and `top_positions=3`, and parses the `positions[]`/organic-`type` envelope before scalar flattening.
- The discovery request sends a valid country code; with no explicit country configured, it uses `"us"` rather than a location token.
- The executable client, the runner, the subroutine doc, and the offline tests all describe one coherent corrected Ahrefs v3 SERP contract.
- An offline guard exercises the corrected `{ positions: [...] }`/organic-`type` contract and makes no live Ahrefs call; `test:ahrefs-env-runner` passes.
- The fix is contract-level and deterministic across targets, not a per-run manual patch.

## Done Means

- `serpOverview`, the runner `country` resolution, `competitor-discovery.md`, and the offline SERP tests/mock all describe one coherent corrected live SERP contract.
- The offline guard and migrated fixtures pass under `test:ahrefs-env-runner` with no live Ahrefs call.
- No regression to the preserved discovery logic, sibling leaves, `location_tokens` consumers, or cost projection.

## Grounding Anchors

- `issues/config.yaml`
- `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`
- `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md`
- `.claude/skills/test-audit-backlink-portfolio/SKILL.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-anchors-pull.md`
- `.claude/skills/test-audit-backlink-portfolio/scripts/test/ahrefs-runner.test.ts`
- `.claude/skills/test-audit-backlink-portfolio/scripts/test/_helpers/ahrefs-rest-mock.ts`
- `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-cost.ts` (named by the consultants for the cost-projection confirm; not independently read this synthesis pass)

## Doc/Code Tensions

- `analysis/competitor-discovery.md` `## SERP Endpoint Contract` and procedure step 6, and `serpOverview` in `ahrefs-rest.ts` (lines 215–220), **agree with each other** on the wrong contract: `/keywords-explorer/serp-overview`, `select=position,url,title`, `limit=3`, flat `rows`. The divergence is local doc-and-code together versus the live Ahrefs v3 API, which uses `/serp-overview/serp-overview`, `top_positions`, ISO alpha-2 `country`, and a `{ positions: [...] }` payload with array `type`. (diverged)
- `run-ahrefs.ts` line 544 resolves `country = manifest.discovery?.country ?? manifest.target_site_tokens?.location_tokens?.[0] ?? "us"`, confirmed verbatim. The fallback is unsound: `location_tokens[0]` is a city/region name, never a valid Ahrefs `country` code. (diverged)
- The generic pipeline in `ahrefs-rest.ts` (lines 48–66) silently strips the array `type` from a `{ positions: [...] }` object body (`toRows` falls through to `toScalarRecord`, which drops non-scalar fields), so `select=position,url,type` alone cannot deliver an organic filter through the generic path — confirmed against the live helpers. The SERP parse must precede scalar flattening. (confirmed)

## Addendum Log

- 2026-06-08 — Issue created from seed `issues/open/serp-discovery-contract.md` (single-issue import; no series breakdown present). Grounding anchors re-resolved against live surfaces; both seed-asserted tensions confirmed against `competitor-discovery.md`.
- 2026-06-08 — Planning grill pass invoked ("Grill me if needed"): two material forks raised to the operator (Fork A: live-contract source of truth; Fork B: safe default `country` code).
- 2026-06-08 — Grill resolved: Fork A → research and pin now (endpoint `serp-overview/serp-overview`, `positions[]` response, `top_positions` cap, pinned against live Ahrefs v3 docs); Fork B → default `country` to `"us"`.
- 2026-06-09 — Cross-issue dependency (textual): `ahrefs-cost-contract` edits the competitor cap, `cluster-taxonomy-contract` edits step 5, this issue edits the SERP contract block + step 6 — three issues touch `competitor-discovery.md` in disjoint sections. Coordinate merge order (cap first, then this + cluster rebase).
- 2026-06-13 — Both consultants wrote independent positions, then one rebuttal round each, then an operator-requested rebuttal-of-rebuttal round.
- 2026-06-13 — Planning synthesis written. Merged decision: realign the contract code-first/doc-lockstep across `serpOverview` (`ahrefs-rest.ts`), `country` (`run-ahrefs.ts:544`), `competitor-discovery.md`, and the offline SERP tests/mock. Resolved the one mechanism divergence in Codex's favor — the documented `{ positions: [...] }` object envelope is scalar-stripped to an empty row (confirmed against `ahrefs-rest.ts` lines 48–66), not rejected by `toRecord`, so the guard encodes the object envelope. Filter placement resolved in-client by convergence. No planning fork remains; the only open item is implementation-time verification of the live `positions[]`/`type` shape. State stays `P-synth` awaiting approval to begin implementation planning.
