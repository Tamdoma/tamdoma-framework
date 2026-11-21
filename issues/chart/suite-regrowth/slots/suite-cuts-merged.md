# suite-cuts merged notes

From slots/suite-cuts-A.md, -B.md, -C.md (2026-11-21).

## Q1 history walk

- (a) updater reads the walk in a constant number of git processes, fixture keeps its real old genesis (A,B,C). Reason: real consumers walk `origin/release`, 1,033 first-parent commits since `RELEASE_GENESIS b8026b2b`, ~58 s per update today and growing; the walk runs on ordinary updates because `retiredCandidates` holds every unowned HEAD path (B,C). Measured replacement: `git ls-tree -r -z <genesis>` plus `git log -m --first-parent --raw --no-renames -z --format= <genesis>..<incoming>` took ~0.31 s over 8,519 commits and ~0.1 s over 1,033 release commits (B,C). Ships through runReleaseRunner, which runs the release's updater when its scripts differ and carry the guard (since `e8364ffcdd` 2026-10-09) (A,B,C). Cost: shipped updater code.
- (b) rejected: real updates keep the walk; changes what the fixture proves (A,B,C). (c) rejected: fixture edit buys under 0.3 s after (a) (A,B,C).
- Pitfalls and what removes each: tuple-set drift (existing 60 fixture files stay green unchanged, plus an equivalence case on a multi-release two-parent chain) (A,B,C); release commits are two-parent, `-m` or an explicit first-parent diff is required (B,C); seed from the genesis tree, fold post-genesis changes (C); genesis must be on the first-parent chain, existing error messages kept (C); output size against `GIT_MAX_BUFFER` 64 MiB, 18 MiB today, stream or path-limit (C); the temp-dir release runner holds only `scripts/` files, so no import from outside it (B); the fixture's `SPAWN_TIMEOUT_MS = 600000` override goes so the harness default 120000 applies (B).
- Asked: does the leaf also cut project-wrangler's ~13 s of installs (C); record a real consumer's update time before and after (B).

## Q2 what a test may change

- (a) (A,B,C). Spread alone cannot reach the target: 3,929 lane-s over 17 lanes packs to ~231 s at best and single files of 130-490 s cannot pack (B,C).
- Parts added: each changed test shown red once against the fault it guards (B); a `Test-Change:` line names the behavior kept (B); share only read-only artifacts, never a live browser or server (B,C); prove a negative by pid, not by waiting (B); when a default bound is injected short, assert the default constant itself (C); trace `deploy-core.test.ts:8674`'s 128 s before editing, and fix the product with a fail-first test if it is a product defect (C).
- Asked: is a ~10-line concurrency pool inside `hero-first-paint/run.js` machinery under standing design (C); who owns the five `hooks:selftest` tests of 82-145 s, including the top flake (B).

## Q3 spread

- (a) (A,B,C): targeted `--parallel` 3-4 on multi-file scripts, split audit-satellite-network's `&&` into two core members (`:fixtures`, `:unit`), one rebalance last from post-cut times; keep-rule of 2026-10-19; no pool. `--parallel=<N>` implies `--isolate` in bun 1.4.5 and is already used (`hooks:selftest`, `test:render-satellite`) (B,C).
- (b) rejected: a pool cannot split one slow script and is runner machinery (A,B,C). (c) rejected: leaves 39-file satellite-network serial (A,B,C).
- Pitfalls: browser collisions under `--parallel` (probe one solo `--parallel=3` run before handoff (B); keep N small, cuts first (C)); split halves sharing scratch (both green in one merge run) (B); verify-aliases pins when scripts split (pass verify-aliases) (C); post-cut times vanish when logs close (each cut leaf records its `Done in` lines in its report) (B).
- Asked: a single total-worker cap for the PC limit (B).

## Q4 wiring checks to cheap

- (a) yes (A,B,C). Candidates: `verify-aliases.test.ts` (A,B,C), `validate-handoff-schema.test.ts` (holds input-manifest-vocabulary) and `blueprint-resolution.test.ts` (B,C), each sub-second, each with recorded merge reds. Pattern exists: `hooks:selftest --path-ignore-patterns=...backlink-audit-spine.test.ts` with cheap running it (B,C). Also add to `hooks:verify:core` so `hooks:verify` keeps them (C).
- Pitfalls: verify-aliases' base check reads `AKROGON_BASE`, defaulting to HEAD (B); akrogon sets it in worktree and seat envs (`akrogon/src/config.ts:469`, `src/seat.ts:295`) (A); deliberate unwired script fails cheap before core (C).

## Q5 regrowth guard

- (a) 3x measured timeouts on cut scripts plus the cross-run sensor carried to merge-lanes (A,C). C adds: measure under full core load, use whole-script `timeout -k 10s` with TERM.
- (c) nothing new in framework, sensor to merge-lanes, and the cut leaves delete the overrides raised to fit the slow path (B). Reason: the bound existed and the causing leaf raised it in its own diff (`fixture-harness.ts` default 120000, `project-wrangler.fixtures.ts` 600000 from its first commit; `deploy-core.test.ts` 44 per-test 300000 overrides under a 30 s flag); new bounds add load-flake sources.
- (d) rejected: machinery, and wall-clock asserts fail under load (A,B,C).
- All agree the akrogon alarm (fired 11-12, closed `recovered` at 1.46x, then the rolling median absorbed each step) goes to merge-lanes as a carried finding (A,B,C).

## Q6 leaves and proof

- (a) independent cut leaves plus one rebalance leaf last (A,B,C); no fixed second caps (A,B,C).
- Changes: split emdash-kit waits and cf-workers-deploy waits into two leaves (B); factory-update first (B,C, by priority, not a dependency); cut leaves edit only their own script keys in package.json, rest lists owned by the rebalance leaf (C).
- Rebalance proof: arithmetic over recorded post-cut `Done in` lines plus its own merge run as confirmation, so no second full suite runs on the PC (B); or a loaded `cheap` + `core` before/after run in the leaf, compared to both its base and today's median (C).
- Baseline: B recorded in-core `Done in` min/median/max over 8 surviving logs 2026-11-21: factory-update 516/533/653, emdash-kit 293/314/371, emdash-routes 85/91/113, cf-workers-deploy 277/290/308, audit-satellite-network 368/380/426, satellite-network 325/330/376, sb-hero-first-paint 123/130/210, core 734/748/865.
- Asked: ~54 s per run outside the two stages has no owner (B); N2 two-suite probe after the rebalance leaf, not after the first cut (B); capture-review load flake re-read after the cuts (A,C).

## Where slots differ

- X1 Q5: new 3x ceilings (A,C) against deleting raised overrides and adding none (B).
- X2 Q6 rebalance proof: full loaded run in the leaf (C) against arithmetic plus own merge run (B).
- X3 Q6 grouping: emdash-kit and cf-workers-deploy together (A,C) or apart (B).
