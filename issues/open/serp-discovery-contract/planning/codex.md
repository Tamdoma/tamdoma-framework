# Position

Codex agrees with the planning brief's central framing: this is a single contract repair, not a heuristic redesign. The broken unit spans the human-facing subroutine document and the executable Ahrefs runner surface, so the plan should explicitly carry both through implementation instead of treating `competitor-discovery.md` as the only changed artifact.

The live code confirms the same drift the brief names. `analysis/competitor-discovery` documents `GET https://api.ahrefs.com/v3/keywords-explorer/serp-overview`, `select=position,url,title`, `limit=3`, and `country=<manifest.discovery.country || manifest.target_site_tokens.location_tokens[0] || "us">`, while procedure step 6 says the runner calls that same old endpoint and takes flat top organic candidates. `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md`

The executable client mirrors the bad document: `AhrefsRestClient.serpOverview` calls `/keywords-explorer/serp-overview` with `limit: "3"` and validates flat `rows`, and `run-ahrefs.ts` still derives `country` from `manifest.discovery?.country ?? manifest.target_site_tokens?.location_tokens?.[0] ?? "us"`. `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`; `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts`

The official Ahrefs page currently confirms the corrected contract named by the brief: `GET /v3/serp-overview/serp-overview`, required `keyword`, required ISO 3166-1 alpha-2 `country`, `top_positions` for organic result depth, and a top-level `positions[]` response with `position`, `url`, `title`, and `type`. https://docs.ahrefs.com/en/api/reference/serp-overview/get-serp-overview

The host-codebase fit is straightforward. The backlink audit skill already routes API pulls through `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts`, uses `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts` as the Ahrefs REST boundary, keeps subroutine docs under `.claude/skills/test-audit-backlink-portfolio/subroutines/`, and has an offline Bun test lane at `bun run test:ahrefs-env-runner`. `.claude/skills/test-audit-backlink-portfolio/SKILL.md`; `.claude/skills/test-audit-backlink-portfolio/scripts/test/ahrefs-runner.test.ts`; `package.json`

# Recommended Direction

Proceed with the brief, but make the implementation contract name the executable targets directly:

- Update `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md` so the endpoint block, procedure step 6, HALT language, and verification list describe one corrected Ahrefs v3 SERP Overview contract.
- Update `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts` so `serpOverview` calls `/serp-overview/serp-overview`, sends `select: "position,url,type"` or the minimum accepted column set needed by parsing, sends `top_positions: "3"`, and parses/validates `positions[]` instead of flat `rows`.
- Update `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts` so `country` resolves from `manifest.discovery?.country ?? "us"` only, preserving all existing cluster selection, declared-competitor skip behavior, filter/exclusion provenance, dedupe, rank assignment, cohort persistence, cost recording, and atomic manifest write behavior.
- Update the offline tests in `.claude/skills/test-audit-backlink-portfolio/scripts/test/ahrefs-runner.test.ts` and the fetch mock in `.claude/skills/test-audit-backlink-portfolio/scripts/test/_helpers/ahrefs-rest-mock.ts` to assert the new path, `top_positions`, ISO-code fallback, and `positions[]` parsing without making a live Ahrefs call.
- Update the canonical fixture verifier only if its discovery fixture expectations assume flat SERP mock shape; keep the existing self-filter, aggregator-filter, override, dedupe, and exclusion assertions intact. `.claude/skills/test-audit-backlink-portfolio/scripts/verify-canonical-pull-fixture.py`; `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/INDEX.md`

This keeps the repair in the repository's established path: subroutine contract, REST boundary, runner behavior, and offline regression tests. It avoids a parallel SERP adapter or a documentation-only fix.

# Risks

The main risk is a partial repair: changing the Markdown endpoint while leaving `ahrefs-rest.ts`, `run-ahrefs.ts`, or the tests on the old flat `rows` contract would preserve the runtime failure under a cleaner-looking doc. The implementation plan should treat docs and executable code as one acceptance unit.

The second risk is over-narrow response filtering. Ahrefs marks result kind through a `type` array, so the parser should keep results whose `type` includes `organic` rather than assuming a single string or trusting that `top_positions` always removes non-organic SERP features from the payload. https://docs.ahrefs.com/en/api/reference/serp-overview/get-serp-overview

The third risk is accidental behavior churn in discovery logic that the brief explicitly preserves. The implementation should not touch cluster ranking, declared competitor cohorts, slug derivation, default filters, override provenance, cost recording, or pull-cap behavior except where the new SERP response shape feeds the existing fields. `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md`; `.claude/skills/test-audit-backlink-portfolio/libraries/url-normalisation.md`

# Simpler Alternative

The tempting smaller patch is to change only `/keywords-explorer/serp-overview` to `/serp-overview/serp-overview`. That is not sufficient because the current code still sends `limit`, still expects flat `rows`, and still lets a location token become `country`. A URL-only patch would move the failure from HTTP 404 into malformed response parsing or bad parameter semantics.

The smallest safe alternative is still a coordinated four-file repair: `competitor-discovery.md`, `ahrefs-rest.ts`, `run-ahrefs.ts`, and `ahrefs-runner.test.ts` plus the existing mock/fixture surface those tests depend on.

# Checklist

- [ ] Keep the issue scoped to `analysis/competitor-discovery`; do not redesign competitor scoring, cluster selection, or sibling pull leaves.
- [ ] Update the subroutine doc to name `GET https://api.ahrefs.com/v3/serp-overview/serp-overview`, `country=<manifest.discovery.country || "us">`, `select`, `top_positions=3`, and `positions[]` parsing.
- [ ] Update `AhrefsRestClient.serpOverview` to send the corrected path and parameters and validate response rows from `positions[]`.
- [ ] Update the runner to remove `manifest.target_site_tokens.location_tokens[0]` from `country` resolution.
- [ ] Preserve `recordCost`, `SERP_API_ERROR` / `API_ERROR` context, manifest temp-file/atomic-write behavior, and every existing discovery artifact field.
- [ ] Preserve `DiscoveredCompetitor.source_clusters[]` mapping: `cluster_id` from the selected cluster, `queried_keyword` from the request, and `serp_rank_at_discovery` from Ahrefs `position`.
- [ ] Update offline tests and mocks so they fail on the old path, old `limit` parameter, flat `rows`, or location-token country fallback.
- [ ] Run `bun run test:ahrefs-env-runner`.
- [ ] Run the canonical pull fixture verifier if the SERP fixture shape changes.
- [ ] Confirm no live Ahrefs calls are made by tests or examples.

## Rebuttal Addendum

Claude's position is directionally right and sharpens the planning brief in one important way: the runtime repair cannot be scoped as `competitor-discovery.md` plus a guard. The live request is built by `AhrefsRestClient.serpOverview`, and `run-ahrefs.ts` still supplies the bad `country` fallback, so synthesis should promote `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts` and `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts` from implied implementation surfaces to explicit primary deliverables. `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`; `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts`

I also accept Claude's correction to the tension framing. The local doc and local code currently agree with each other on the wrong contract: both name `/keywords-explorer/serp-overview`, `select=position,url,title`, and `limit=3`. The divergence is local doc-and-code versus the current Ahrefs SERP Overview contract, which documents `/v3/serp-overview/serp-overview`, `top_positions`, ISO alpha-2 `country`, and a `positions[]` payload with `type` as an array. `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md`; `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`; https://docs.ahrefs.com/en/api/reference/serp-overview/get-serp-overview

The strongest technical point in Claude's critique is the scalarization trap. The generic `toRows` helper only looks at `rows`, `data`, or `result`, and `toScalarRecord` drops non-scalar values, so a direct `positions[]` payload with `type: string[]` cannot be handled by merely adding `type` to `select`. The cleanest host-codebase fit is a SERP-specific parse inside `serpOverview()` that reads `positions[]`, filters organic rows there, validates URL shape there, and returns the scalar `{ position, url }` rows already consumed by the existing discovery loop. `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`; `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts`

Where I would refine Claude's framing is around the Markdown subroutine. It is not the runtime source of the HTTP request, but it is still the operator-facing contract for the backlink-audit skill. The safest synthesis is therefore code-first and doc-lockstep: update `serpOverview()` and the runner country resolution as the behavioral fix, migrate the existing old-shape SERP tests and fetch mock in the same patch, then update `competitor-discovery.md` so procedure step 6 describes the exact code contract rather than a parallel prose ideal. `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md`; `.claude/skills/test-audit-backlink-portfolio/scripts/test/ahrefs-runner.test.ts`; `.claude/skills/test-audit-backlink-portfolio/scripts/test/_helpers/ahrefs-rest-mock.ts`

Claude's extra checks should be carried into synthesis, but as bounded implementation checks rather than scope expansion. The existing SERP tests and mock use the old `{ rows: [...] }` shape and must migrate to the `positions[]`/`type` shape; the canonical verifier should be touched only if its SERP fixture contract changes; and the cost projection id appears to be a logical `competitor-discovery-serp-overview` entry rather than a URL-path key, so it should be confirmed but not redesigned. `.claude/skills/test-audit-backlink-portfolio/scripts/test/ahrefs-runner.test.ts`; `.claude/skills/test-audit-backlink-portfolio/scripts/test/_helpers/ahrefs-rest-mock.ts`; `.claude/skills/test-audit-backlink-portfolio/scripts/verify-canonical-pull-fixture.py`; `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-cost.ts`

### Rebuttal Of Rebuttal

Claude's rebuttal mostly confirms the merged shape rather than opening a new planning fork. I accept the extra precision that the SERP parser must bypass the generic row pipeline: `toRows()` only recognizes `rows`, `data`, or `result`, and `toScalarRecord()` drops array-valued fields, so `serpOverview()` needs a SERP-specific extraction that reads `positions[]`, filters `type` before scalarization, validates URL shape, and returns the scalar `{ position, url }` rows already consumed by `run-ahrefs.ts`. `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`; `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts`

The small correction is mechanical: the current Ahrefs docs show a response object with a top-level `positions` property, not a bare top-level array, so the docs-pinned failure mode through the current generic helper is not primarily `toRecord()` rejecting the whole response. For the documented `{ positions: [...] }` body, `toRows()` falls through to scalarizing the response object, `positions` is discarded as non-scalar, and URL validation then fails on an empty row. The conclusion is unchanged, but the guard should encode the documented object envelope exactly so it fails for the right reason. `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`; https://docs.ahrefs.com/en/api/reference/serp-overview/get-serp-overview

On the `type` filter, Claude's non-blocking implementation check is useful but should not reopen planning. The official docs define `top_positions` as the number of top organic SERP positions while also exposing `type` as an array field, so the conservative contract remains `select=position,url,type` plus `type` includes `organic` inside the client. If implementation-time verification proves the endpoint cannot or should not return `type` for this minimal select, that is a small contract adjustment to encode in the same parser/test patch, not a user-facing planning decision. https://docs.ahrefs.com/en/api/reference/serp-overview/get-serp-overview; `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`

I would keep one boundary sharper than Claude's wording: `competitor-discovery.md` is not generated from the code, and it is not merely cosmetic. It is the operator-facing contract for this skill leaf, so synthesis should say "code-first, doc-lockstep in the same patch" rather than "code first, then regenerate prose." That preserves the runtime priority Claude is right about while keeping the issue's original documentation-contract intent intact. `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md`; `.claude/docs/reference-index.md`

Net: no new planning-level fork remains. The synthesis should promote the shared mock route as an explicit test surface, specify the docs-shaped `{ positions: [...] }` parser guard, keep the SERP-specific parse inside `serpOverview()`, and advance the issue to planning synthesis because both normal rebuttal addendums are now substantive. `.claude/skills/test-audit-backlink-portfolio/scripts/test/_helpers/ahrefs-rest-mock.ts`; `.claude/skills/test-audit-backlink-portfolio/scripts/test/ahrefs-runner.test.ts`

## Addendum Log

- 2026-06-08 - Scaffold created during seed import.
- 2026-06-13 - Codex initial independent planning position written from the planning brief, configured grounding docs, live backlink-audit subroutine/runner/test surfaces, and current Ahrefs SERP Overview documentation.
- 2026-06-13 - Codex planning rebuttal addendum written against Claude's independent position; accepted the runtime-scope and SERP-specific parser corrections while preserving doc-lockstep scope.
- 2026-06-13 - Codex rebuttal-of-rebuttal addendum written against Claude's completed planning rebuttal; accepted the generic-row-pipeline and shared-mock clarifications, corrected the docs-shaped envelope failure mode, and found no remaining planning-level fork.
