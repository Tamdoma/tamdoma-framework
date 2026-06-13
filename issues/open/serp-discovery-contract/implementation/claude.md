# Position

The approved planning decision is sound and execution-ready; the only real implementation question is *where the SERP-specific parse plugs into the existing request pipeline*, and the host code already answers it. The four-surface atomic change (client, runner, doc, tests) should land as one patch, code-first.

The central constraint the executor must respect: `serpOverview` routes through the shared `request()` helper, which runs `parseJsonBody → toRows → validateRows` in a fixed order, in `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`. By the time the existing `validateRows` callback runs, `toRows`/`toScalarRecord` has already scalar-stripped the body and discarded the array-valued `positions` — so a SERP parse *cannot* be added as another `validateRows` hook. There is no existing injection point that runs before scalar flattening; `validateRows` is the only hook and it runs too late, in `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`. That absence is what justifies a new (small) seam, and it must follow the seam already present.

The runner consumes exactly two fields off each returned row — `row.position` and `row.url` (`Number(row.position ?? row.rank ?? 0)` and `hostFromUrl(String(row.url))`) in `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts` (lines 557, 559). So the corrected parse must return scalar rows that still carry `position` and `url`; `title` and `type` can be dropped after filtering. This keeps the `competitorDiscovery` loop, dedupe, exclusions, ranking, and cost recording untouched, honoring the planning non-goals.

The cost-projection id `competitor-discovery-serp-overview` is keyed by logical `query_id`, not URL path, in `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-cost.ts` (line 263) — confirmed; the path change does not regress projection, and the `query_id` assertions at `ahrefs-runner.test.ts` lines 178 and 369 stay green untouched.

# Recommended Direction

Add one row-extraction seam to `request()`, mirroring its existing `validateRows` parameter, then drive the SERP parse through it. Concretely:

1. **Parameterize row extraction in `request()`.** Give `request()` an optional `extractRows` parameter defaulting to the current `toRows`, alongside the existing `validateRows` default, in `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`. Inside `request()`, replace the hardcoded `toRows(parsed, …)` call with `extractRows(parsed, …)`. Every existing caller (`limitsAndUsage`, `pullEndpoint`) keeps the default and is byte-for-byte unaffected. This reshapes an existing primitive rather than adding a parallel path — the only injection point today (`validateRows`) runs after scalar flattening, which is the documented absence-of-primitive reason for the new seam, in `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`.

2. **Write a SERP extractor and pass it from `serpOverview`.** A small module-level `extractSerpRows(parsed, context, status, body)` that: calls `toRecord(parsed, …)` to assert the `{ positions: [...] }` object envelope (reusing the existing helper, which HALTs `API_ERROR` on a non-object); reads `record.positions` and HALTs `API_ERROR` with full context when it is absent or not an array; keeps entries whose `type` marks them organic; and maps each surviving entry through the existing `toScalarRecord` so it returns `{ position, url }` scalar rows. Because extraction now yields organic scalar rows, the existing `requireUrlField` callback stays as the `validateRows` argument unchanged and validates URLs on exactly the organic rows, in `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`.

3. **Correct the `serpOverview` request line.** Path `/keywords-explorer/serp-overview` → `/serp-overview/serp-overview`; `select: "position,url,title"` → `select: "position,url,type"`; `limit: "3"` → `top_positions: "3"`; keep `keyword` and `country`; keep the `"SERP_API_ERROR"` halt code and the `requireUrlField` validator; pass `extractSerpRows` as the new `extractRows` argument, in `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts` (lines 215–224).

4. **Fix `country` resolution.** `const country = manifest.discovery?.country ?? "us"` — drop the `manifest.target_site_tokens?.location_tokens?.[0]` middle term, in `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts` (line 544). Leave the `TargetSiteTokens.location_tokens` type and every other consumer alone.

5. **Doc lockstep, same patch.** Rewrite the `## SERP Endpoint Contract` block, procedure step 6, the `country=` line, and any verification item that names the contract in `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md` (the contract block is at lines 120–135 today; grep by content, not by line number). New text: endpoint `/serp-overview/serp-overview`, `select=position,url,type`, `top_positions=3`, `country=<manifest.discovery.country || "us">`, and a `positions[]`/organic-`type` parse note mirroring the `data/ahrefs-anchors-pull` in-client shaping pattern.

6. **Offline test migration.** Move the shared `serp-overview` mock route to the object envelope, migrate the four inline SERP fixtures, repoint the base fixture's country source off `location_tokens`, and add a request-shape guard. Details in the checklist.

On the organic filter shape: build it array-robust but boundary-honest. `type` per the docs is an array (`["organic"]`, `["paid"]`, SERP-feature labels). Treat the SERP extractor as the validation boundary for this endpoint — assert the envelope and HALT `API_ERROR` with status + redacted body when `positions` is missing/not-array, rather than silently returning an empty row. That satisfies the planning intent ("parse before scalar flattening") and the no-silent-fallback rule at once.

# Risks

- **`top_positions` depth semantics (medium, flagged by planning).** If `top_positions=3` bounds *SERP* positions rather than *organic* positions, organic filtering can yield fewer than three competitors per cluster, under-filling against the doc's "top three organic candidates" wording and the fixed `5 * 3 = 15` discovery cap (cap is an upper bound, so this degrades coverage, not correctness). Verify against the live endpoint at implementation time; if it bounds all SERP rows, the fix is a parser-side slice-to-3-after-filter, decided in the same patch — not a user-facing fork.
- **`type` may come back as a string, not an array (low).** The extractor's organic test must handle both `Array.isArray(type) ? type.includes("organic") : type === "organic"` so a scalar `type` does not silently drop every row. This is recognized shape-tolerance at the boundary, not a catch-all.
- **`select=position,url,type` might not return `type` for this minimal select (low).** If the live endpoint omits `type` under a minimal select, the organic filter sees no organic marker and returns empty. Confirm the column is delivered; if not, the parser falls back to position-order with the filter relaxed — decided in-patch, recorded in the doc.
- **Test fixtures silently filtered out (medium, mechanical).** The national-brand, override, and co.uk inline fixtures currently carry no `type`; after the organic filter lands they would be dropped and those assertions would break for the wrong reason. Every migrated fixture must add `type: ["organic"]` so it survives the filter and still exercises its real assertion (national-brand exclusion, override exclusion, multi-segment-TLD note).
- **Base fixture country source (low).** The base manifest builder supplies country via `target_site_tokens: { location_tokens: ["us"] }` in `ahrefs-runner.test.ts` (line 33). Once the fallback is removed, that fixture must set `manifest.discovery.country` or rely on the `"us"` default; otherwise the request would carry `country=us` only by the default, which is the behavior we *want* to assert explicitly.
- **Cross-issue merge churn on `competitor-discovery.md` (textual only).** `ahrefs-cost-contract` (cap) and `cluster-taxonomy-contract` (step 5) edit disjoint sections of the same doc. Land cap first, rebase this section onto it; no logical conflict.

# Simpler Alternative

Inline the SERP parse directly in `serpOverview` without touching `request()`: call `fetch`/retry through a thin local path and parse the body there. **Rejected** — it duplicates the retry, redaction, cost-header, and HALT logic the shared `request()` already owns, and creates exactly the parallel SERP code path the planning non-goals forbid. The `extractRows` seam is strictly smaller in net complexity: one optional parameter with an unchanged default, versus a second request implementation.

A second, genuinely-simpler-but-insufficient option: keep `select=position,url,type` and *only* add a `validateRows` callback that filters organic. **Rejected** — `validateRows` runs after `toScalarRecord` has already discarded the array `type` and (for the object envelope) collapsed the whole body to one empty row, so the filter would have nothing to act on. This is the precise scalarization trap the planning brief confirmed; it is why the seam must precede `toRows`, not follow it.

# Checklist

## Workstream 1 — Client (`ahrefs-rest.ts`, primary behavioral fix)

- [ ] Add optional `extractRows: (value, context, status, body) => AhrefsRow[]` to `request()` defaulting to `toRows`; call `extractRows(parsed, path, response.status, redactedBody)` where `toRows` is called today.
- [ ] Add module-level `extractSerpRows`: `toRecord` the envelope; require `record.positions` is an array (else HALT `API_ERROR` with context + status + redacted body); filter organic via array-or-string `type`; map survivors through `toScalarRecord`; return `{ position, url }` rows. Defensively tolerate a bare top-level array as the positions list.
- [ ] In `serpOverview` (lines 215–224): path → `/serp-overview/serp-overview`; `select` → `position,url,type`; `limit: "3"` → `top_positions: "3"`; pass `extractSerpRows` as `extractRows`; keep `requireUrlField` as `validateRows` and the `"SERP_API_ERROR"` code.
- [ ] Confirm `limitsAndUsage` and `pullEndpoint` still pass no `extractRows` and are unchanged.

## Workstream 2 — Runner (`run-ahrefs.ts`)

- [ ] Line 544: `const country = manifest.discovery?.country ?? "us"`; remove the `location_tokens?.[0]` term.
- [ ] Confirm the discovery loop (lines 552–582) reads only `row.position` and `row.url` from the returned rows — no change needed; verify no reliance on `title`.
- [ ] No change to `recordCost`, dedupe, exclusions, ranking, cohorts, or atomic manifest write.

## Workstream 3 — Doc lockstep (`competitor-discovery.md`, same patch)

- [ ] Rewrite `## SERP Endpoint Contract` (≈lines 120–135): endpoint `/serp-overview/serp-overview`, `select=position,url,type`, `top_positions=3`, `country=<manifest.discovery.country || "us">`.
- [ ] Rewrite procedure step 6 (≈line 144) to name the corrected endpoint, params, and the `positions[]`/organic-`type` parse.
- [ ] Update any `## Verification` item that asserts the old contract; keep the "No live Ahrefs calls" item.
- [ ] Grep by content; do not trust these line numbers if a sibling issue lands first.

## Workstream 4 — Offline test migration (`ahrefs-runner.test.ts`, `ahrefs-rest-mock.ts`)

- [ ] Shared `serp-overview` route (`ahrefs-rest-mock.ts` lines 30–34): `{ rows: [...] }` → `{ positions: [...] }`; replace each row's `title` with `type: ["organic"]`; keep the three hosts (self/acme/news.acme) so existing dedupe/self-filter assertions hold.
- [ ] Inline malformed-row fixture (`ahrefs-runner.test.ts` ≈445): `{ rows: [{ position: 1, title: "missing url" }] }` → `{ positions: [{ position: 1, type: ["organic"] }] }` so it still trips `requireUrlField`.
- [ ] Inline national-brand (≈567), override (≈607), co.uk (≈641) fixtures: wrap in `{ positions: [...] }` and add `type: ["organic"]` to each row.
- [ ] Base fixture builder (≈line 31–34): source country from `manifest.discovery.country` (or the `"us"` default) instead of `target_site_tokens.location_tokens`; keep a separate fixture proving an absent country still yields `country=us`.
- [ ] New guard: assert the recorded `serp-overview` request URL contains `serp-overview/serp-overview`, `select=position%2Curl%2Ctype`, `top_positions=3`, and `country=us`, and assert a non-organic (`type: ["paid"]`) entry in the `positions[]` body is excluded from competitors — no live Ahrefs call.
- [ ] Confirm `query_id: "competitor-discovery-serp-overview"` cost assertions (lines 178, 369) remain untouched and green.
- [ ] Run `bun run test:ahrefs-env-runner`.
- [ ] Run `verify-canonical-pull-fixture.py` only if its discovery fixture consumes the SERP shape.

## Workstream 5 — Preservation

- [ ] No change to cluster selection, filters, dedupe, exclusions, the fixed cap, cohorts, declared competitors, slug derivation, cost recording, provenance, or atomic write.
- [ ] No change to `location_tokens` consumers elsewhere.
- [ ] Cost-projection id keyed by logical `query_id` — confirmed, no redesign.

## Rebuttal Addendum

**Against Codex's independent implementation position.**

We arrived at the same load-bearing design independently: parameterize the shared `request()` helper with a row-extraction callback that defaults to the current `toRows`, add a SERP-specific parser, and pass it from `serpOverview` — so the `positions[]`/organic parse runs before the generic scalar flattening that would otherwise strip it, in `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`. My name for the parameter is `extractRows`; Codex calls it "a row parser callback, defaulting to `toRows`." Same seam, same default, same reason. We also independently reject the same three wrong fixes — teaching generic `toRows()` about `positions` (it would still be scalar-stripped), pushing the organic filter into the runner, and standing up a parallel SERP adapter — and land identically on `country = manifest.discovery?.country ?? "us"`, code-first/doc-lockstep ordering, and confirm-not-redesign on the `competitor-discovery-serp-overview` cost id keyed by logical `query_id` in `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-cost.ts`. On the spine of the implementation there is no fork.

Three places the rebuttal sharpens the merged picture: one concession, one DRY correction, and two execution items Codex left implicit.

**1. Concede: assert `type` is `string[]` at the boundary; drop my array-or-string tolerance.** My position built the organic test shape-tolerant — `Array.isArray(type) ? type.includes("organic") : type === "organic"` — to hedge against the docs being wrong about `type`. Codex requires `type` to be an array of strings before filtering and halts otherwise, and Codex is right on my own boundary-validation discipline: the extractor *is* the single validation boundary for this response, the docs pin `type` as `string[]`, and my tolerance is either a dead branch (if the docs hold) or a silent fallback (if they don't) — both disfavored. The cleaner contract is to assert `type` is `string[]` once in the extractor and HALT `API_ERROR` with status + redacted body when it is not, surfacing a live-shape surprise instead of swallowing it, in `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`. I adopt Codex's strict assertion and its ordering: validate `type` (the discriminator) on every row *before* filtering; validate `url`/`position` only on the surviving organic rows so a paid/feature row with a nullable `url` never fails before the filter drops it.

**2. DRY correction: keep `url` validation in the existing `requireUrlField`/`validateRows` seam, not re-implemented inside the parser.** Codex folds `url` and `position` validation *into* the SERP parser. That collapses everything to one seam, but it abandons the validator `serpOverview` already wires — `requireUrlField` is passed as the existing `validateRows` callback today, in `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`. My structure keeps both seams `request()` already exposes: the new `extractRows` owns the SERP-specific work the generic helpers cannot do (assert the `{ positions: [...] }` envelope via `toRecord`, assert `type` is `string[]`, filter organic, shape `{ position, url }` scalars via the existing `toScalarRecord`), and the unchanged `requireUrlField` validates `url` on exactly those organic rows in the `validateRows` call that runs after extraction. Because `validateRows` runs after `extractRows`, "validate `url` after the organic filter" (Codex's own ordering) and "reuse `requireUrlField` as the `validateRows` arg" (my structure) are the same execution — but mine reuses the helper instead of duplicating its parse logic, which is the DRY-correct merge. The one thing `requireUrlField` does not cover is numeric `position`; fold Codex's numeric-`position` assertion into the extractor — the runner currently swallows a bad `position` via `Number(row.position ?? row.rank ?? 0)` in `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts` line 559, so asserting it at the boundary is a real integrity gain for `serp_rank_at_discovery`, not a redundant guard.

**3. Adopt Codex's sharper country test; it is stronger than mine.** My position flagged that the base fixture supplies country via `target_site_tokens: { location_tokens: ["us"] }` and said to move the fixture's country source or prove the `"us"` default. Codex's version is the better regression: set `location_tokens[0]` to a *non-country* token with no explicit `manifest.discovery.country`, then assert the request carries `country=us`. That fixture fails if the removed `location_tokens?.[0]` fallback is ever reintroduced, because the old code would have sent the city token — a test mine would have passed straight through, since `"us"` is coincidentally a valid country. I adopt it, in `.claude/skills/test-audit-backlink-portfolio/scripts/test/ahrefs-runner.test.ts`.

**Two execution items Codex left implicit that I carry into synthesis:**

- **The migrated inline fixtures must each gain `type: ["organic"]` or they drop out of discovery for the wrong reason.** Codex says "migrate every inline SERP fixture… with `type` arrays," which covers this only if read carefully. Made explicit: the national-brand, override, and co.uk inline fixtures in `.claude/skills/test-audit-backlink-portfolio/scripts/test/ahrefs-runner.test.ts` carry no `type` today; once the organic filter lands, an untagged row is filtered out and those assertions (national-brand exclusion, override exclusion, multi-segment-TLD host) break for a reason unrelated to what they test. Every migrated organic fixture row needs `type: ["organic"]`, and the new guard additionally needs at least one `type: ["paid"]` row to prove exclusion.
- **`top_positions` depth semantics is an open implementation-time confirm Codex's risk list omits.** If `top_positions=3` bounds *SERP* rows rather than *organic* rows, organic filtering can return fewer than three competitors per cluster, under-filling against the `5 × 3 = 15` discovery cap (the cap is an upper bound, so this degrades coverage, not correctness). If the live endpoint bounds all SERP rows, the in-patch fix is a parser-side slice-to-3 after the organic filter — decided in the same patch, not a user fork.

Net: the two positions merge into one design with no user decision required. The synthesized implementation should use my `extractRows` seam with `requireUrlField` preserved as the `validateRows` arg (DRY reuse of both existing seams), Codex's strict `type: string[]` boundary assertion and validate-type-before-filter / validate-after-filter ordering, Codex's non-country-token country test, and the two execution items above. The only carried-forward open items are implementation-time confirms both sides already hold: the live `{ positions: [...] }`/`type` shape and the `top_positions` depth semantics.

## Addendum Log

- 2026-06-08 — Scaffold created during seed import.
- 2026-06-13 — Independent implementation position written against the approved planning decision. Grounded against the live `request()`/`toRows`/`toScalarRecord` pipeline, the runner discovery loop (`row.position`/`row.url`), the four inline SERP fixtures, the shared mock route, and the `query_id`-keyed cost projection. Recommended an `extractRows` seam on `request()` (mirroring its existing `validateRows` parameter) to run the `positions[]`/organic parse before scalar flattening; flagged `top_positions` depth semantics, `type` array-vs-string shape, and fixture `type` tagging as implementation-time confirms.
- 2026-06-13 — Wrote Claude's implementation rebuttal addendum against Codex's independent position. Converged on the shared `extractRows` row-parser seam, the four-surface code-first repair, the rejected wrong-fixes, and the `country` default. Conceded Codex's strict `type: string[]` boundary assertion over my array-or-string tolerance; kept `url` validation in the existing `requireUrlField`/`validateRows` seam (DRY) while folding Codex's numeric-`position` assertion into the extractor; adopted Codex's non-country-token country regression test; carried forward the inline-fixture `type` tagging hazard and the `top_positions` depth-semantics confirm. State stays I-draft pending Codex's rebuttal addendum.
