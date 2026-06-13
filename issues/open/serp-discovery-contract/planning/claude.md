# Position

The planning brief reaches the right **decision** — realign endpoint + request params + response parser as one unit, and stop sourcing the API `country` from an SEO location token — but it aims that decision at the **wrong artifact**. Scope, Deliverables, and Workstreams 2–5 name only the markdown subroutine `competitor-discovery.md` plus an offline guard. The HTTP request that deterministically 404s is not built from that markdown. The endpoint path, `select`, cap parameter, and response parsing are built in `serpOverview()` in `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`, and the `country` conflation is at `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts` line 544. The runner does not read the prose contract — procedure step 6 dispatches `bun run-ahrefs.ts competitor-discovery`, so the markdown is documentation *of* the code, not the source of behavior, per `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md`. Editing only the markdown closes the documentation tension while leaving the live 404 fully intact, so the brief's own first acceptance criterion ("reaches competitor discovery … without a SERP API error") cannot be satisfied by the scoped deliverables.

A framing correction that matters for how the fix is reasoned: the current doc and the current code **agree with each other** on the broken contract. The doc declares `select=position,url,title` and `limit=3`, and the code sends exactly `select: "position,url,title", limit: "3"` in `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`. The real divergence is *doc-and-code together* vs the live Ahrefs v3 API — not doc vs local code. Both local surfaces are mutually consistent on the wrong contract and must move together to the pinned live contract. The brief's `## Doc/Code Tensions` frames this as "the doc does not match the live surface"; it is more precisely "doc and code match each other and both miss the live API."

The central technical risk the brief under-models: the generic response pipeline actively destroys the field the corrected parser must filter on. `toRows()` expects a `rows`/`data`/`result` envelope and `toScalarRecord()` strips every non-scalar field, in `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`. A top-level `positions[]` envelope and an array-typed `type` field are therefore both rejected/dropped before `run-ahrefs.ts` ever consumes a row — `toRecord` throws `API_ERROR` on a bare top-level array, and an array `type` is filtered out by `toScalarRecord`. So "filter `positions[]` to objects whose `type` includes `organic`" (Findings #1, Workstream 2) is not a parser tweak; it requires a SERP-specific extraction inside the client that runs before scalar flattening.

The brief's preserved-logic instinct is correct and well-grounded: cluster selection, filters, dedupe, exclusions, the fixed `5 * 3 = 15` cap, cohorts, and declared-competitor handling all live in the `competitorDiscovery` loop and are unrelated to the request/response contract, in `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts`. None of that should move.

# Recommended Direction

1. **Make code the primary repair surface; doc and tests follow it.**
   - Rewrite `serpOverview()` in `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`: path → `/serp-overview/serp-overview`; `select` → `position,url,type` (drop `title`, unused by the locked `DiscoveredCompetitor` types); replace `limit` with `top_positions=3`; add a SERP-specific parse that reads the `positions[]` envelope, keeps objects whose `type` includes `organic`, and yields the `{position, url}` scalars the downstream loop already expects via `row.position`/`row.url`.
   - Change the `country` resolution at `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts` line 544 to `manifest.discovery?.country ?? "us"`, removing the `manifest.target_site_tokens?.location_tokens?.[0]` middle term. `"us"` is a valid ISO 3166-1 alpha-2 code, matching the resolved Fork B default.
   - Only after the code is corrected, regenerate the `## SERP Endpoint Contract` block, procedure step 6, and the `country` line in `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md` so the prose mirrors the live code. Treat the markdown as generated-to-match, not as the fix.

2. **Resolve one real implementation fork: where the organic filter lives.** Filtering inside `serpOverview()` (the client returns an already-organic, already-scalar row list) mirrors how `pullEndpoint` already shapes and dedupes rows inside the client in `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`, and keeps the `competitorDiscovery` loop in `run-ahrefs.ts` untouched. The alternative — surface `type` up to `run-ahrefs.ts` and filter in the loop — spreads the contract across two files and still has to defeat `toScalarRecord`'s array-stripping. Recommend filtering in the client.

3. **Migrate existing SERP fixtures, do not just add one guard.** At least five tests in `.claude/skills/test-audit-backlink-portfolio/scripts/test/ahrefs-runner.test.ts` mock SERP responses in the old `{ rows: [{ position, url, title }] }` shape (the malformed-row, national-brand, override, notes, and base discovery tests). If the parser moves to a `positions[]`/organic-`type` envelope, those fixtures encode a contract the code no longer speaks; leaving them is either a break or a false green. Workstream 5's "add an offline guard" understates this — fixture migration is in-scope regression work, and the guard must assert the *organic filtering and `positions[]` extraction*, not only that a URL parses.

4. **Preserve discovery logic exactly.** No change to cluster selection, filters, dedupe, exclusions, the `15` cap, cohorts, declared competitors, or the `location_tokens` consumers elsewhere in `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts`.

# Risks

- **(High) Doc-only-fix illusion.** Implemented to the brief's literal scope (markdown + guard), the 404 persists, acceptance fails, and the `## Doc/Code Tensions` section reads as "resolved" while runtime behavior is unchanged. Mitigation: list `ahrefs-rest.ts` and `run-ahrefs.ts:544` as primary deliverables; make passing the live-shape guard the done-gate.
- **(High) Scalarization trap.** Adding `type` to `select` is silently useless if the row pipeline strips array fields, and a top-level `positions[]` body makes `toRows`/`toRecord` throw `API_ERROR` before parsing, in `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`. The SERP parse must run before scalar flattening. The guard must exercise a real `positions[]` payload with array `type`, not a pre-flattened `rows` fixture.
- **(Medium) Stale existing fixtures.** The old-shape SERP mocks in `ahrefs-runner.test.ts` will either break or pass against a dead contract. Migrate them in the same change.
- **(Medium) Live contract is doc-pinned, not runtime-confirmed.** `serp-overview/serp-overview` and the exact response envelope (bare array vs `{ positions: [...] }`, and whether `type` is array vs string) come from the Ahrefs docs and operator-confirmed Fork A, not a call made here. The offline guard validates the contract *as documented*; a live mismatch would still 404 or fail to parse. The brief's own open Workstream 1 item (confirm `select` identifiers at execution time) and the array-vs-string `type` shape are the two facts the implementer must pin against the docs before coding the parser.
- **(Low) Stale line numbers in the brief.** The brief cites the doc block at "lines 105–120", country at "line 116", step 6 at "line 129"; the live file is the `## SERP Endpoint Contract` heading at line 120, country at line 131, step 6 at line 144, per `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md`. Implementer should grep by content, not trust line numbers.
- **(Low) Cross-issue cost-projection key.** `competitor-discovery-serp-overview` appears as a logical projection id in `ahrefs-runner.test.ts`; the SERP path is hard-coded in `serpOverview` (not the `endpointPath` map), so the path change is local, but confirm the projection id in the cost library is keyed by logical id rather than URL path before assuming no projection regression.

# Simpler Alternative

Invert the brief's primacy instead of expanding it: treat the markdown as a non-behavioral artifact entirely. The whole behavioral fix is two edits — the `serpOverview()` request+parse in `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts` and the one-line `country` change at `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts` line 544 — after which the doc block is regenerated to match. That is strictly smaller than "rewrite the contract doc as the unit of work," and it removes the trap of polishing prose the runtime ignores.

One scope-reducing check worth doing first: confirm whether constraining `select` to `position,url` plus `top_positions` already returns organic-only positions from the live endpoint. If the endpoint can be asked for organic columns directly, the array-`type` filter (and the entire scalarization workaround) may be unnecessary, collapsing the parser change to a near drop-in of the generic pipeline. The brief assumes a `type` filter is required; verifying that assumption against the docs could remove the highest-effort part of the fix.

# Checklist

### Code contract realignment (primary)
- [ ] In `serpOverview()` (`scripts/libraries/ahrefs-rest.ts`): path `/keywords-explorer/serp-overview` → `/serp-overview/serp-overview`.
- [ ] Request params: `select` → `position,url,type`; replace `limit: "3"` with `top_positions: "3"`; keep `keyword` and `country`.
- [ ] Add a SERP-specific response parse that reads the `positions[]` envelope and filters to `type` includes `organic` **before** scalar flattening; preserve `position` and `url` as the consumed scalars.
- [ ] In `run-ahrefs.ts` line 544: `country = manifest.discovery?.country ?? "us"` — drop `location_tokens?.[0]`.
- [ ] Confirm `requireUrlField` / `SERP_API_ERROR` / `API_ERROR` HALT semantics still carry status + redacted body.

### Decision gate
- [ ] Pin the live response envelope (bare top-level array vs `{ positions: [...] }`) and the `type` shape (array vs string) against the Ahrefs v3 docs; encode the confirmed shape in the guard.
- [ ] Resolve the organic-filter placement fork (recommend: inside the client).

### Documentation alignment (follows code)
- [ ] Regenerate `## SERP Endpoint Contract`, procedure step 6, and the `country` line in `competitor-discovery.md` to mirror the corrected code; grep by content, not stale line numbers.
- [ ] Update the subroutine `## Verification` list to assert the corrected contract.

### Tests
- [ ] Migrate the old-shape `{ rows: [{ position, url, title }] }` SERP mocks in `scripts/test/ahrefs-runner.test.ts` (malformed-row, national-brand, override, notes, base discovery) to the corrected `positions[]`/`type` shape.
- [ ] Add the offline contract guard asserting organic filtering and `positions[]` extraction, with no live Ahrefs call.
- [ ] Confirm the discovery fixture no longer relies on `location_tokens: ["us"]` to supply `country`.

### Preservation
- [ ] No change to cluster selection, filters, dedupe, exclusions, the `15` cap, cohorts, declared competitors, or `location_tokens` consumers.
- [ ] Confirm cost-projection id `competitor-discovery-serp-overview` is unaffected by the path change.

## Rebuttal Addendum

Pending rebuttal addendum against Codex's independent position.

## Addendum Log

- 2026-06-08 — Scaffold created during seed import; held pending grill answers per the planning grill gate.
- 2026-06-13 — Wrote Claude's first independent planning position from the sharpened `plan.md` and live grounding. Central finding: the brief scopes the fix to the markdown subroutine, but the live 404 is produced in `scripts/libraries/ahrefs-rest.ts` (`serpOverview`) and `scripts/run-ahrefs.ts` line 544; doc and code currently agree on the broken contract, and the generic row pipeline strips the `type` field the corrected parser must filter on. Rebuttal addendum left pending for the peer pass.
