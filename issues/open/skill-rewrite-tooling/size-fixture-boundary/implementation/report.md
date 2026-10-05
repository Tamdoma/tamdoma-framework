# Implementation report: size-fixture-boundary

Base: `852bf22ef1aa098c56bb8cb4c19f2c962e9ff21c`. Head: `6e587c3bc`. 3 commits, 8 files, zero production code changes.

## What landed

| Commit | Change |
|---|---|
| `177de1161` | Fixture pair `size-fit-batch`/`size-fit-parent` + `size-fit-copy.ts` (`makeSizeFitCopy`, `pinCopyEnv`) under `.claude/hooks/tests/fixtures/size-fit/` |
| `9d5ddbe56` | slot-render-fit.test.ts: all six modules dynamically imported from the copy; worker `size-fit-batch`; explicit crossing premises (`Test-Change:` trailer present) |
| `6e587c3bc` | batch-size-fit.test.ts: eq, repair-split, repair-singleton moved to copied tree via `runIn`/`writeCopyRef`/`copyRel`; premise assertions added (`Test-Change:` trailer present) |

Fixture S measured 80,004 chars (target ~80K, constraint window (35,612, 92,488) stated in `size-pad.md` header). Worker `model: claude-sonnet-5-5`/`effort: high` matches a batch-slot-pool group; `context_loading.always` on the parent is required for `batch.libraries` to render (recorded in plan implementation note). Per repair item renders +56,826 chars.

## Done-criteria proof

**Criterion 1 (shortened-text counterexample, scratch only):** two detached worktrees (base `852bf22`, HEAD), identical shortening applied to `write-content/kit/{contracts,quickref}.md`, `_shared/libraries/humanizer-contract/INDEX.md`, `write-content/libraries/humanizer-seo-reconciliation.md`, `_principles/principles-write.md`, both subroutines (500-byte heads) and write-batch's body prose (frontmatter + 10 ordered inject lines preserved, S → 2,957):
- base tests: **3 fail / 21 pass** — `fit pages equal`, `repair cuts batches` (emitted 4+1), `claimed slot refuses` all fail.
- repaired tests: **24 pass / 0 fail / 142 expects** on identical shortened text.
Scratch worktrees removed; nothing committed.

**Criterion 2 (current code + named breaks):** lane run 24 pass / 142 expects (baseline 24/133; +9 expects from premise assertions, count not shrunk).
- Break (a) `context-pages.ts` `pagesNeeded > PAGE_COUNT` → `> 999`: slot test fails (`context-over-limit` block never fires). Reverted.
- Break (b) `batch-size-fit.ts` `pagesNeeded: cut.bodies.length + 7`: eq test fails (fit-vs-render mismatch). Reverted.
- Break (c) `batch-lane.ts` `cur.length >= 2` in repair loop: repair-split test fails (2+2+1 emitted). Reverted.
- Premise evidence recorded by workers: eq batches 2 pages each; 3-item repair candidate 9 pages vs 4-item 11 pages; singleton big1 12 pages (> limit).

## Commands and results

| Command | Result | Wall time |
|---|---|---|
| `bun test --isolate` slot-render-fit + batch-size-fit | 24 pass, 142 expects | ~2.5 s |
| `bun test --isolate` context-paging-walk (untouched, real-fit coverage) | 5 pass, 3,078 expects | <1 s |
| `bun run hooks:parity` | 17 pass | ~1 s |
| `bun run contracts:verify` | `contracts: ok` (pre-existing warns on test-audit-backlink-portfolio) | seconds |
| `bun run hooks:selftest` | 2,172 pass / 0 fail / 17,791 expects, 144 files | 116 s |
| `bun run hooks:typecheck` | clean (worker-reported) | seconds |

No credentials required; `akrogon status` shows no `Missing:` lines. No grants consumed. Worker worktrees all removed; lane `git status` clean.

## Known limitations

- sa-3 re-tuned the repair literals (5→4 notes/item, big1 44K→56K) because the fixture pad shifts page-line packing; the literal `r1,r2,r3`/`r4,r5` split contract is preserved and the 3-vs-4 boundary is now an explicit premise assertion.
- The singleton test was moved in addition to the brief's named two — rebuttal consensus D1/D4: it shares the same S-boundary (~35.6K) and would false-pass on the same rewrite.
- `merge_checks` (`framework:verify`) not run — per protocol it runs at merge.

## check.fix repair — merge-check failure (2026-10-05)

B's merge attempt ran `framework:verify` (merge_checks) with exit 2 at ~1408s. Failing components: `skills:typecheck`, `test:render-satellite`, `test:renderer-colour`, `test:renderer-expectations`, `test:audit-satellite-network`, `test:satellite-content`, `test:emdash-kit`, plus completed `test:variant-parity` failures.

**Diagnosis:** every failure trace is `Cannot find module 'markdown-it'` / `'astro/cache/memory'` / `'@playwright/test'` — the leaf worktree never had `bun install` run (`node_modules` was absent; js-yaml-resolved tests passed via bun auto-resolution, masking it). Zero of the failing paths intersect the diff (two test files + fixture tree). This is the recorded 2026-09-30 lesson mechanism (missing deps poison checks), here on merge checks. Repair: `bun install` in the lane worktree — 599 packages, lockfile unchanged.

**Post-install component reruns (same leaf checkout):**

| Command | Result |
|---|---|
| `bun run skills:typecheck` | 0 errors |
| `bun run test:render-satellite` | 145 pass / 0 fail, 1,931 expects (~499 s) |
| `bun run test:renderer-colour` | PASS (allowlist + self-test) |
| `bun run test:renderer-expectations` | PASS (1.6.3 reproduce + pins) |
| `bun run test:audit-satellite-network` | 14 pass / 0 fail |
| `bun run test:satellite-content` | 258 pass / 0 fail, 3,567 expects |
| `bun run test:emdash-kit` | 116 pass / 0 fail, 624 expects |
| `bun run test:variant-parity` | parity: PASS (earlier z-index/opacity diffs were browser-render flake under the concurrent verify load) |

Every previously-red component is green; `framework:verify` itself re-runs at merge per protocol. No commit required — the repair is environment state, not code.

## Unverified criteria

None. Both done-criteria have evidence above.
