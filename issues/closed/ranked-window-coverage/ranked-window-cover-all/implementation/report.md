# Implementation report: ranked-window-cover-all

## Result

Implemented plan.md D1/D2 in the sole product surface `.claude/skills/_shared/libraries/ranked-window.ts`. Serial-solo run (the plan's only wave holds one unit), no workers. Verify green on the committed head.

Base: `b4ed2738b1670cf716d98c28799923878d476b9b` (origin/main after final refresh). Committed head: `a565da8da13ad2248cb2fedc4c9f981f94279c8b`.

## Changed files

- `.claude/skills/_shared/libraries/ranked-window.ts` (`a565da8da1`): `usedOpenings` set became a use count per `openingKey`; fixed windows seed the count; unfixed pages iterate planned-first then non-planned in group order, each taking the least-used opening in its pool (planned: candidates containing the client's rank; non-planned: candidates not containing it; empty pool falls back to all candidates), ties resolving to the earliest candidate. `coverWindow`, `fixedCovers`, `coverTarget` and the three-step `find` chain deleted. Header comment rewritten to the new rule.
- Test files committed at planning, unchanged during implement: `ranked-window.test.ts`, `prepare-briefs.test.ts`, `verify-network.test.ts` (commit replayed by the refresh as `14c747fb8f`).

No test was written or edited in this pass; no doc needed changes (plan.md docs checklist: no doc is affected).

## Refreshes

- Opening refresh: prior base `8db219ee4b6b06c4abc6b573b2a798843cde317f` → new base `126cf6472368c7c5df61c38ebf89bf26ae1f2e5b`; prior head `270b204cfb` → `a5cb3b99cd` (replayed test commit).
- Post-implementation refresh: prior base `126cf6472368c7c5df61c38ebf89bf26ae1f2e5b` → new base `b4ed2738b1670cf716d98c28799923878d476b9b`; prior head `97f3825ab1` → `a565da8da13ad2248cb2fedc4c9f981f94279c8b`. Upstream diff between the two bases touches nothing under `.claude/skills/_shared/libraries/` or `.claude/skills/write-satellite-content/` (checked with `git diff --stat`).

## Proof results (all on committed head unless noted)

### Criterion 1 — #1008 shape, covering windows 4-8/3-7/2-6

- `akrogon run-check --name rwlib-head -- bun test ./.claude/skills/_shared/libraries/ranked-window.test.ts` — covers `c1-lib` (the #1008-shape library case runs inside it): `check rwlib-head: 0 implementation/check-rwlib-head-1796299141749-1772009.log`, 19 pass 0 fail on `a565da8da1`.
- `akrogon run-check --name c1-prep -- bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts -t 'shape through runPrep'`: `check c1-prep: 0 implementation/check-c1-prep-1796299110724-1770375.log`, 14 expects passing. Note: this run executed on uncommitted working-tree content of `ranked-window.ts` identical to the later commit (byte-identical, single edit before commit); the suite run below on the committed head re-covers it.

### Criteria 2, 3, 4 — library cases

All inside `check rwlib-head: 0` above: overflow spread (N4), rank-1 all 1-5 (N2), fixed covering peer counts one use and planned takes the free opening 3-7 (N3, REWRITE-2), fixed window returned unchanged (N5), non-planned distinct non-covering (REWRITE-1), client absent valid distinct windows (N6). The full-file run is the same runner narrowed per plan.md criterion commands; each named case is individually present and green in the log.
- `akrogon run-check --name c4d -- bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts -t 'planned briefs cover'`: `check c4d: 0 implementation/check-c4d-1796299110724-1770377.log`.
- `akrogon run-check --name c4e -- bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts -t 'legacy peer reserves'`: `check c4e: 0 implementation/check-c4e-1796299116872-1770826.log`.

### Criterion 5 — pre-change network repair brief

- `akrogon run-check --name c5 -- bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t 'pre-change network'`: `check c5: 0 implementation/check-c5-1796299116955-1770828.log` — `site-2/top-b1` synthesized repair brief carries `{start: 1, length: 5}` and the mismatch finding carries `expected start 1 length 5`.

### Suite-level proof (design's proof command)

- `akrogon run-check --name satellite-suite -- bun run test:satellite-content`: `check satellite-suite: 0 implementation/check-satellite-suite-1796299172392-1772179.log` — 1003 pass, 0 fail, 42 files, 28.23 s on `a565da8da1`. This run on the committed head re-covers every filtered run above (same assertions), including the prep/verify ones first run pre-commit.

### verify

- `akrogon verify` on `a565da8da1`: `verify leaf a565da8da13ad2248cb2fedc4c9f981f94279c8b: green`; setup `verify setup: 0 implementation/check-setup-1796299185670-1775513.log`, cheap `verify cheap: 0 implementation/check-cheap-1796299205534-1775513.log`. Wall time ~3.5 minutes (sized minutes by the suite nature; recorded here per the report rule).

## Operational notes

- The first `run-check rwlib-impl` invocation hit the `waiting for land` window: `akrogon land provider-path-resolve` (pid 1286617) held the repo. Per the kept-output rule this is not a failure; waited for the land process to exit, then reran the same command — green. No output was produced by the timed-out invocation and no `check` line existed; the rerun is the evidence.
- No red checks, no retries, no known-red judgment needed, no inconsistent results.
- No paid or live operation anywhere in this leaf.

## Known limitations

None. All five done-criteria proven green on the committed head by the planned tests. The accepted cost stands per design: a tail-rank client's first covering window changes (n=11 rank 11: 7-11), and networks planned before the fix keep their stored windows until prep re-plans those sites (5a).
