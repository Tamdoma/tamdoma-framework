# U2 prepare-briefs

## 1. Goal

`prepare-briefs.ts` bakes the page's dilutor publisher names and site/network region names into each brief's `proper_noun_allowlist`, reading records it already locates. Plan decisions D6, D8.

## 2. Numbered acceptance criteria

1. `siteInputs` gains a `config: SatelliteNetworkConfig` parameter (call sites pass the config `main` already loaded) and `SiteInputs` gains `citations: FrozenCitation[]` and `regions: string[]`.
2. `siteInputs` reads `<artifactRoot>/00-network/citations.json` via `readPlanCitations` (import from `_shared/scripts/site-draws`) only when the file exists — absent contributes `[]`. It computes `regions` once per site via `siteRegionNames(config, siteId)` (import from `workspaces/seo/satellite-network/lib/pool-paths`; `siteRegion` is already imported there for `siteGeos`).
3. `briefJson`'s `proper_noun_allowlist` call passes `named: { dilutors: inputs.dilutorsBySlug.get(fields.slug) ?? [], citations: inputs.citations, regions: inputs.regions }`.
4. `bun test --isolate` on the two test files below passes, including the new `page-noun-builder` case (page-01's brief gains `Cleveland Clinic`, `KFF Health News`, `AZ`, `Albuquerque`; page-02 gains `Sibling Publisher House`; sibling names stay isolated) and the existing D6c equality test's recomputation (already updated in the test commit).

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` — `SiteInputs`/`siteInputs` (203-255), `siteGeos` build in `main` (725-734), call site `siteInputs(...)` (759), `briefJson` allowlist call (967), imports block (top).
- `.claude/skills/_shared/scripts/site-draws.ts` `readPlanCitations` (497) — now returns `FrozenCitation[]` with optional `publisher`.
- `.claude/workspaces/seo/satellite-network/lib/pool-paths.ts` — `siteRegionNames` (new in U1), `siteRegion` already imported here.
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` — new `buildPageProperNounAllowlist` signature (U1).
- `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` new case at ~705; `test/prepare-briefs-live-plan.test.ts` D6c at ~205-255 shows the exact expected recomputation.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

File: `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` only.

- Add imports: `readPlanCitations` from `../../_shared/scripts/site-draws`; `siteRegionNames` alongside the existing `siteRegion` import from pool-paths; `existsSync` is already imported. `FrozenCitation` type import from link-allocator if the file lacks it.
- `SiteInputs`: add `citations: FrozenCitation[]; regions: string[]`.
- `siteInputs(artifactRoot, siteId, targetCity, dossier, suppliedFacts, config: SatelliteNetworkConfig)`: load citations with `existsSync` guard at `join(artifactRoot, '00-network', 'citations.json')`; `regions = siteRegionNames(config, siteId)`; add to return. Update the single call site (~759) to pass `config` (the const at ~715).
- `briefJson` line ~967: fifth arg `{ dilutors: inputs.dilutorsBySlug.get(fields.slug) ?? [], citations: inputs.citations, regions: inputs.regions }`.

Chunks that must land first: U1 (the new signatures). Owned path: `prepare-briefs.ts`. Shared test resource: none (different test files than siblings).

## 5. Do-not, reasons and exceptions

- Do not edit tests; red/wrong test returns a mismatch. Reason: planned tests are A's. Exception: none.
- Do not read `citations.json` without `existsSync` — `readPlanCitations` halts on a missing file and prep must run on networks without one. Reason: absent file contributes nothing (design 8a). Exception: none.
- Do not change `loadDilutors` handling; dilutors.json stays mandatory in prep (it already loads unconditionally). Reason: prep's own contract. Exception: none.
- Do not touch `siteGeos`/`smellGate` behavior or the `SiteGeography` three-field shape. Reason: out of scope. Exception: none.
- Restating: mismatch over scope change; absent citations file contributes nothing; no loader or geography-shape changes beyond the listed edits — exceptions only via a revised brief.

## 6. Ordered steps

1. Imports (criterion 1).
2. `SiteInputs` + `siteInputs` signature and body (criteria 1-2); update call site.
3. `briefJson` named arg (criterion 3).
4. Run prepare-briefs tests (criterion 4). Live-plan test runs ~4 min; run it after prepare-briefs.test.ts is green.

Advisory: 1 file, under 15 turns.

## 7. Commands

- `akrogon run-check --name u2-prepare -- bun test --isolate ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts`
- `akrogon run-check --name u2-liveplan -- bun test --isolate ./.claude/skills/write-satellite-content/test/prepare-briefs-live-plan.test.ts` (slow, ~4 min; set the tool timeout above it and wait)

## 8. Done-when, evidence and report

All section-2 criteria met and both commands green (cite `check <label>: <exit> <path>`; record live-plan's wall time). Commit `prepare-briefs.ts` only on the detached HEAD, e.g. `feat(page-noun-builder): prep bakes dilutor and region names`; no test file in the commit → no Test-Change trailer.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
