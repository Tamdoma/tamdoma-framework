# Review A — route-required

Base: `11b0b9270bc47c82587ebdf49b9751a5c4e276e7`. Reviewed head: `f122dd973` (7 commits).

## Evidence

- Diff read in full (49 files): runtime trio (`inject-context.ts`, `subroutine-registry.ts`, `validate-log-route.ts`), `skill-registry.ts` `batch` flag, `handoff-route.ts` comment/type, validator `phase-route-required` + `direct-route-required`, contracts-verify route-coverage pass + `CoverageFindingKind` union, `package.json` `hooks:verify:core` chain, all blueprint/extension route rows, doc one-rule set, test conversions with `Test-Change` trailers.
- Verified live: `bun run hooks:verify:core` exit 0 (contracts step inside), `hooks:selftest` 2071/0, `hooks:parity` 17/0, `contracts:verify` ok on the repo.
- Precedence check: injector keeps argv → `handoff.route` → `phase.route` (override still beats phase route); routeless-phase refusal correctly precedes the override per criterion 2. A's head repair `17be33e64` scopes the refusal to non-batch routes-mapped skills — verified `write-draft-pitch-copy` (`pitch-copy`, no routes map) is exempt, matching validator/commit-check semantics; new injector tests cover the exemption and override-wins.
- Fallback grep: no `?? 'default'` / `|| 'default'` route fallback remains in the three named files; `.entries`-only callers unchanged in behavior (null → `[]`).
- `contracts:verify` walk confirmed: `discoverBlueprints` covers `_template.md`; all five extension manifests live under `.claude/extensions/`; `invokes_blueprint` phases are `manual`/system so exemption-by-skill-absence is correct; map-less-skill phases (`write-draft-pitch-copy`, `blepsis`) correctly skipped.
- Row greps: `route: crawl` on seo-spider-crawl; `composition-slots`/`rendered-variants`/`default` across the four W6 blueprint sets; `substrate-coverage`/`report-coverage` on journey verify phases; `route: default` on all four `development-component-build` phases; `journey-strategy-distill` → `distill`; `test-satellite-network-blueprint.ts` fixture synced and its script passes.
- Doc set read: invoke-contract, handoff-schema, skill-shape-contract (dispatch table, Direct Mode Preservation, Field-Shape, Route Registry paragraphs), delegation, mini-blueprint-plan, blueprint/extension schemas, `_template.md` teaching — all state one rule, explicit `route: default` allowed.
- Test-Change trailers present for every changed `M/D/T` test-matched path (akrogon citation check passed the phase move).
- AREA.md files in the diff: none touched; no doc pointer deleted or renamed, so nothing dead-points.

## Findings

No Fixes.

Nit — `inject-context.ts` header comment (:7) reads "argv override -> handoff blueprint+phase(+scope) -> handoff.route -> phase record `route:`": the lookup order is correct, but the phrasing makes `handoff.route` look subordinate to the phase record, while at runtime the override beats `phase.route`. Deferred: the code is right, the comment resolves to the same outcome, and the validator/checker already pin the behavioral contract; promote to Fix only if a maintainer misreads precedence from it.

## Verdict

ready

## Re-review — merge-repair head (2026-10-05)

Base: `e3b3d39b425db79e46ac39ae9f2be6ec26b20e12` (origin/main after rebase). Reviewed head: `cc9e7c6f9`.

Scope of this pass: the full repaired diff — B's F1 docs repair, the main rebase resolution (context-build.ts absorption, component-build route consolidation), B's paging/lens/writer fixture routes, and my F2 schema bump + fixture pins.

- B's F1 repair verified: invoke-contract.md Step 2, skill-shape-contract.md Handoff JSON row, and the Direct example now require/carry explicit `route` for non-batch routed skills. Live smoke: direct handoff with `route: default` → exit 0, injected; same handoff without `route` → exit 1 `direct-route-required` listing each route with subroutine names.
- Rebase resolution verified: context-build.ts keeps argv → handoff.route → phase.route precedence, blueprint-mode refusal precedes override (routeless phase refused even with handoff.route set), batch path bypasses route resolution, map-less exemption preserved. The component-build split on main makes `route: component-build` correct on all 5 sites (dev-build-astro routes map confirmed).
- My F2 fix verified: schema-producer-gate exits 0 (`unbumped_paths: []`); the `_schema_version` fixture pins in phase-decomposition-rules + validate-yaml-frontmatter restore the negative-validation assertions compat mode had silenced.
- Configured gate on this head: `bun run framework:verify` exit 0 (core 1801.63s), hooks:selftest 2106/0 (17211 assertions), parity and contracts green inside it. Logs: /tmp/fw-verify-A2.log, /tmp/selftest-A.log.
- B's post-rebase fixture commits (be21b986a, 22a8a1575, 16e6d6c8b, 3f05e44df) each add only `route: default` to a routeless fixture, preserving assertions; trailers cite brief criterion 3.

Findings: none.

Verdict: ready
