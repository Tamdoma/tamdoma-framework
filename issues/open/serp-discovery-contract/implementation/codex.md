# Position

Codex's implementation position is to execute the synthesized planning decision as a narrow boundary repair, not as a runner-side workaround. The real defect sits at the Ahrefs REST boundary, where `serpOverview()` still calls the old `/keywords-explorer/serp-overview` path, sends `limit`, asks for `title`, and lets the generic `rows` parser flatten successful JSON before SERP-specific fields can be inspected (`.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`). The runner then compounds that by deriving `country` from `manifest.target_site_tokens.location_tokens[0]`, even though those tokens are SEO vocabulary, not ISO country codes (`.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts`).

The implementation should therefore reshape one existing client seam: let the shared request helper keep retry, auth, redaction, status handling, cost-header parsing, and fetch testability, while allowing `serpOverview()` to supply its own success-body-to-rows parser before the generic scalar pipeline runs (`.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`). That keeps the fix inside the existing connector and avoids a parallel SERP adapter.

The current Ahrefs docs still show `GET /v3/serp-overview/serp-overview`, `top_positions`, required ISO alpha-2 `country`, and a top-level `positions` array whose rows include `position`, nullable `url`, and `type: string[]` (<https://docs.ahrefs.com/en/api/reference/serp-overview/get-serp-overview>). The local operator contract and test fixtures still describe the old flat `rows` shape, so they must move in the same patch as the executable client (`.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md`, `.claude/skills/test-audit-backlink-portfolio/scripts/test/_helpers/ahrefs-rest-mock.ts`, `.claude/skills/test-audit-backlink-portfolio/scripts/test/ahrefs-runner.test.ts`).

# Recommended Direction

1. Change the private `request` helper in `ahrefs-rest.ts` from "always call `toRows`, then optionally validate" to "call a row parser callback, defaulting to `toRows`." Keep the callback local to this file and typed as a pure `JsonValue -> AhrefsRow[]` boundary parser; do not introduce a registry, a second client, or endpoint flags (`.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`).
2. Add a SERP-only parser beside the existing JSON helpers. It should require a docs-shaped object with `positions: []`, require each position's `type` to be an array of strings before filtering, keep only entries whose `type` includes `organic`, then validate organic entries have a numeric `position` and a parseable string `url` before returning scalar `{ position, url }` rows. Paid and SERP-feature rows are dropped by the organic filter; malformed organic rows halt as `API_ERROR` with status/body context, matching the existing success-body parse behavior (`.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`).
3. Update `serpOverview()` to call `/serp-overview/serp-overview` with `keyword`, `country`, `select=position,url,type`, and `top_positions=3`. Do not leave `limit`, do not keep `title`, and do not push organic filtering into `run-ahrefs.ts` (`.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`).
4. Change the runner country line to `manifest.discovery?.country ?? "us"`. Add a test where `target_site_tokens.location_tokens[0]` is a non-country token so the old fallback cannot pass accidentally (`.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts`, `.claude/skills/test-audit-backlink-portfolio/scripts/test/ahrefs-runner.test.ts`).
5. Migrate the shared `serp-overview` mock route and every inline SERP fixture in `ahrefs-runner.test.ts` from `{ rows: [...] }` to `{ positions: [...] }` with `type` arrays. Add a direct `createAhrefsRestClient(0).serpOverview()` guard that asserts the requested path and params, ignores paid rows, returns the organic row, and preserves `costUnits` from the response header (`.claude/skills/test-audit-backlink-portfolio/scripts/test/_helpers/ahrefs-rest-mock.ts`, `.claude/skills/test-audit-backlink-portfolio/scripts/test/ahrefs-runner.test.ts`).
6. Update `competitor-discovery.md` after the code and tests are shaped, using the exact executable contract: endpoint, `select`, `top_positions`, ISO country default, `positions[]`, organic `type`, quota header, and no live-test requirement. The sibling anchor pull doc is the right style reference for status/body HALTs, cost headers, and offline verification language (`.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md`, `.claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-anchors-pull.md`).
7. Keep the cost projection untouched except for a confirm. It is keyed by logical query id `competitor-discovery-serp-overview`, not by the URL path, so this issue should not redesign projected cost (`.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-cost.ts`).

# Risks

- The easiest wrong fix is teaching generic `toRows()` about `positions`; that would still erase the `type` array through `toScalarRecord()` before organic filtering, so paid or feature rows could enter discovery as competitors (`.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`).
- Leaving `manifestFor()` with `location_tokens: ["us"]` keeps the country bug masked in tests. At least one discovery test must use a real location-style token and assert `country=us` unless `manifest.discovery.country` is explicit (`.claude/skills/test-audit-backlink-portfolio/scripts/test/ahrefs-runner.test.ts`).
- Over-validating non-organic rows would make paid or feature rows with nullable URL fields fail before they are filtered. Validate `url` and `position` only after the `type.includes("organic")` filter; validate `type` itself before filtering because it is the discriminator the contract depends on (Ahrefs SERP Overview docs).
- The implementation brief is still scaffold text, so the later implementation synthesis must rewrite `implementation/plan.md` from the planning decision plus both implementation positions rather than treating the current pending sections as the execution contract (`issues/open/serp-discovery-contract/implementation/plan.md`).

# Simpler Alternative

The smallest acceptable alternative is still a SERP-specific row parser callback inside `ahrefs-rest.ts`; anything simpler than that either duplicates the request stack or loses the `type` array before filtering. Do not add `positions` as a generic `toRows()` alias, and do not move SERP response parsing into the runner.

# Checklist

- [ ] Replace the private request helper's validation callback with a typed row parser callback that defaults to `toRows`.
- [ ] Add a SERP parser that reads `positions[]`, validates `type` as `string[]`, filters to `organic`, validates organic `position` and `url`, and returns scalar rows.
- [ ] Update `serpOverview()` path and query params to `/serp-overview/serp-overview`, `select=position,url,type`, and `top_positions=3`.
- [ ] Change runner country resolution to `manifest.discovery?.country ?? "us"`.
- [ ] Migrate the shared Ahrefs mock and all inline SERP fixtures to `{ positions: [...] }` with `type` arrays.
- [ ] Add a direct REST-client guard for path, params, organic filtering, malformed organic rows, and cost-header preservation.
- [ ] Add or adjust a runner discovery guard so a non-country `location_tokens[0]` cannot become the request `country`.
- [ ] Update `competitor-discovery.md` in lockstep with the code behavior.
- [ ] Run `bun run test:ahrefs-env-runner`.
- [ ] Run the canonical pull fixture verifier only if the implementation changes its consumed fixture/doc assertions; the current verifier search does not show a SERP response-shape fixture.

## Rebuttal Addendum

Claude is right on the main implementation shape: `validateRows` runs after the generic `toRows()` path, so the SERP repair needs a pre-scalar row-extraction seam inside the existing `request()` helper rather than a runner-side parser or a second fetch path (`.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`). The implementation synthesis should preserve that convergence: keep shared auth, retry, redaction, cost-header parsing, and fetch testability in `request()`, and let `serpOverview()` provide the SERP-specific extractor (`.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`).

My disagreement is with the fallback-shaped parts of Claude's position. The current official Ahrefs SERP Overview reference still declares `GET /v3/serp-overview/serp-overview`, `top_positions`, top-level `positions[]`, and `type` as `array<string>` (<https://docs.ahrefs.com/en/api/reference/serp-overview/get-serp-overview>). Given that pinned contract, the boundary parser should require the docs-shaped object and a string-array `type`; accepting scalar `type`, tolerating a bare top-level array, or relaxing to position order when `type` is missing would create success-shaped behavior outside the contract. If implementation-time verification proves the official contract changed, the code, doc, and tests should move to that new contract together, not carry both shapes as fallback behavior.

I would also drop Claude's `top_positions` contingency as written. The docs define `top_positions` as the number of top organic SERP positions, so the planned `top_positions=3` plus organic filter is internally consistent. If live evidence contradicted that, a slice-after-filter would not recover missing organic competitors; the real implementation choice would be to accept fewer rows or request a deeper depth. That is a contract revision, not a parser detail, so it should not be pre-baked into this repair.

One stricter point belongs in the final execution brief: `extractSerpRows` should not only map survivors through `toScalarRecord()`. It should explicitly validate each organic row's `position` as numeric before returning, because the runner currently falls back through `row.position ?? row.rank ?? 0`; letting malformed rank data become zero would hide boundary drift (`.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts`). URL validation can stay in the existing `requireUrlField` callback after organic filtering, but `position` and `type` validation belong inside the SERP extractor (`.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`).

So my synthesis recommendation is: adopt Claude's `extractRows` seam, doc-lockstep, country fix, fixture migration, and cost-projection no-op; reject scalar/missing/array-envelope tolerance unless the official contract is re-pinned first; and require explicit numeric `position` validation in the extractor.

## Addendum Log

- 2026-06-08 - Scaffold created during seed import.
- 2026-06-13 - Codex wrote the independent implementation position from the synthesized planning decision, live Ahrefs docs, and the current code/test/doc surfaces; no peer implementation file was read.
- 2026-06-13 - Codex wrote the implementation rebuttal addendum against Claude's independent position without reading Claude's rebuttal section.
