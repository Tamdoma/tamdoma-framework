# Review B: research-pools

Base: 409eb0264bed608b81e73869399b78ee3724aa9e
Reviewed head: 898d86b8b (single commit, no co-author, worktree clean at review)
Debate: no, so no positions or rebuttals exist. Judged against plan.md plus Implementation notes, design.md, implementation/report.md, and the live diff.

## Evidence

- Read `build-pools.ts` in full: D4 checks run before any write, temp-then-rename writes, halt codes `POOLS_SCHEMA_INVALID` / `POOL_COUNT_INSUFFICIENT` (kind plus route plus have plus need) / `FROZEN_POOLS_INVALID` (file plus rule), `--check` trio 0/1/3, pool-free needs via `assignPersonaCell` plus `requiredPoolCounts` on bogus paths with blacklist in config order.
- Schemas: observations require all eight keys with https `source_url` plus date `observed_at`; frozen defs carry note-3 versions; `sources` required everywhere, `item_sources` on neighborhoods, scopes, citations.
- Tests: 14 cases in `build-pools.test.ts` (positive plus nine C7 plus three C9 with tree-hash byte proof), no mocks of the unit under test; wording assertions limited to machine contracts (`HALT:` lines, `OK <n> files pass` which the subroutine parses).
- Live data: checked-in observations sha256 `47ee098c...5665fe` matches the report; 12/139/42/9/24/14/15 entries per kind; zero unsourced or undated entries; zero off-pattern slugs; every question group is a gathered topic.
- Session envelope: id `b2f4ecc2-...`, 28 turns, 28 WebSearch requests, no error, fenced JSON present.
- Reran standalone `pools-test.ts` (PASS, 3 names, 6 legacy paths) and `boundary-test.ts` (PASS, 23 needs) as independent review evidence.
- AREA.md: all 14 named paths exist, 34 lines, four second-level sections.
- No `pick-` identifier remains under `sites/`; no `issues/` or `.env` path on the branch; no Anthropic import in code (three doc sentences state the no-SDK rule in prose).
- Full-suite state from the report accepted: everything green except `lint` and `test:legacy-scoped-style` (astro binary), both reproduced identical on a clean-base worktree; no touched file appears in lint output.

## Findings

N1. `build-pools.ts` derives expected paths through `networkPoolPaths(dirname(outputDir))` but built paths through `join(outputDir, 'pools')`. The two agree only when the output dir is named `00-network`, which the USAGE line and subroutine do state, but any other name fails with misleading `have 0` halts. Consider a one-line basename guard. Reason: fail-fast beats cryptic counts. Cosmetic, contract documented.

N2. `execPoolBuild` reports `wrote.length + ' pool files + citations.json'`, which counts the citations write as a pool file (prints "20 pool files + citations.json" for 20 total files). Reason: wrong number in a human-readable detail. Trivial fix, no contract reads it.

N3. Recorded fixtures keep stale derived strings where they read as content (page `<title>` and prose references such as "About Default Pick 06" in 150 files). Identifiers, paths, and hashes are fully remapped and every check passes. Reason: regenerating prose belongs to content-batch and satellite-build when their real steps land; noted here so the remap boundary stays explicit.

No Fix. Every plan decision D1 to D12 plus all seven implementation notes is honored in the diff. C1 to C10 hold with the evidence above; C3 stays file-sha256 sensitivity with the full input hash left to plan-script per D10. Design exclusions hold: no plan-hash copy, no topic pools, no link allocation, no manifest change, no skill-data deletion, single-producer imports only (the two additive `pool-paths.ts` exports implement note 1 with identical fixture values). The brief-5 identifier remap of sibling-owned recorded files was necessitated by the live pool swap, is identifier-only as verified, and is recorded in the report.

## Verdict

nits
