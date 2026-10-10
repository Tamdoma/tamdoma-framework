# Implementation report: hot-suite-concurrency

Base: `4f8e57992` (rebased from `c5cf3bf47`; see History). Head: `f0b33c78c` (U1 `b198731a3`, U2 `741ce20cd`, U3 `71b670527`, learnings `f0b33c78c`).
Mode: inline fallback. Delegation failed as in both sibling leaves: workers sa-1/sa-2 returned within seconds reporting no filesystem/shell tools, zero tool calls. Transcripts under `/home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework-issues-worktrees-hot-suite-concurrency-u{1,2}--/`. A implemented all waves directly in the lane. Briefs retained at `implementation/brief-1.md` through `brief-4.md`.

## Changed files and reasons

- `.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs` (U1): self-test cases (14 + missing-browser = 15) run as async `spawn` children under a pool cap of 4 with 120 s / 60 s group-kill deadlines; PASS/FAIL summary in case order with per-case elapsed plus slowest-case line; log in completion order.
- `package.json` (U2): `test:render-satellite` is now `bun test --parallel=4 ./.claude/skills/dev-render-satellite/test/`, one line only.
- `package.json` (U3): `framework:verify:core` is six parallel lanes; `framework:verify:rest` split into `rest-a` (81 scripts, 247.8 s measured) and `rest-b` (42 scripts, 237.2 s) after `test:sb-runner-reporting`; emdash pair together in rest-b in order.
- `.claude/hooks/tests/verify-aliases.test.ts` (U3): lane-union/each-once test extended to six lanes pinning rest-a/rest-b; emdash test asserts same rest lane + order.
- `.claude/hooks/checksums.json` (U3): surgical one-line refresh of the alias-test entry only.
- `learnings/LESSONS.md` + `learnings/history/2026-10-08-manifest-determinism-rewrites-checksums.md`: new lesson (docs only, feeds no check; see Reuse).

## History: failed stop and reopen

The first pass ended `failed`: the decision run on `db0b51657` exited 1 in rest-lane `test:satellite-content`, and the base-run rule showed it red at base `c5cf3bf47` too (leaf: 1 fail, base: 3 fails, different names; logs `implementation/leaf-satcontent.log`, `implementation/base-satcontent.log`; first decision artifacts `decision-*`). The operator reported the base flake fixed on origin/main as `4f8e57992` (phase-close.test.ts leaked `CLAUDE_PROJECT_DIR`/`TAMDOMA_TEST_SPEC_ROOT`). A fetched, rebased cleanly onto origin/main (37 commits, no conflicts), confirmed `test:satellite-content` green (260/260), re-ran both unit proofs on the rebased head, and continued with U3/U4. Decision-run-2 attempt 1 was reaped mid-flight by a tool timeout (orphaned, log ends mid-lane); attempt 2 ran under `setsid` with sidecars.

## Done-criteria proof

- C1: `bun run test:variant-review` → exit 0 (2m14s pre-rebase, 2m13s post-rebase): 15/15 PASS with elapsed, slowest `two-variants 66.9s/66.6s`. Deliberate break (uncommitted, reverted): `FAIL console-error (33.7s)`, exit 1, all others PASS; wave timing (4×~34 s…) evidences 4-way concurrency.
- C2: forced timeout 3 s (uncommitted, reverted): `FAIL no-motion (3.0s): timed out after 3s`, exit 1. Forced timeout 15 s + `RV_CASE_MARKER` env (uncommitted, reverted): child held `127.0.0.1:41305` mid-run with marker in environ; post-exit child gone, recorded grandchildren gone, port closed, marker environ scan over all readable `/proc` clean (0 leaks). No server or browser the timed-out case started survives, including the grandchild Chrome.
- C3: `bun run test:render-satellite` → exit 0 (6m13s / 6m15s): 145 pass / 0 fail across 15 files; site-nav file ~373-375 s dominates as predicted. `implementation/roots.md`: each fixed `.temp` root written by exactly one file.
- C4: split made (decision run 2, exit 0, wall 661 s: rest 485.05 s longest vs cf-deploy 438.81 / render 375.73 / variant 135.20 / audit 142.23 / fast 175.82). Emdash trio same lane in order; `implementation/split-overlap.md`: no two parallel lanes share a fixed write (repo-wide 40-root net, 3 flags all cleared); every core script still once (alias tests 11/11, guard tests 23/23).
- C5: record run on split head `71b670527`: exit 0 (sidecar-captured), wall 616 s epoch-measured (2026-10-08T18:22:55Z→18:33:13Z, load 2.54→7.81, 33→34 agent procs, `/usr/bin/bun` 1.4.2, revision `71b670527`). Lanes: fast 170.98, variant-review 136.02, audit 145.51, rest-b 254.10, rest-a 264.40, render 521.11→376.79 (U2 parallel; site-nav single-file floor ~373 s), cf-deploy 444.69 (longest); core 444.69. Slowest variant case: two-variants 67.2 s. Raw log `implementation/record-full-verify.log` + epoch/status sidecars; ranking `implementation/per-script-times.md` (139 top-level + 14 nested).

Lane-by-lane vs verify-lanes run 2 (wall 683, exit 0): wall 616 (−67 s, speed met, not near baseline). variant 503.43→136.02 (U1 concurrency), render 521.11→376.79 (U2 parallel; site-nav single-file floor ~373 s), rest 480.87→264.40+254.10 (split halves balanced within 4%; cf-deploy 439.50→444.69 is now longest, out of this leaf's scope), fast 162.17→170.98 (noise + main drift), audit 135.67→145.51 (noise). Record head differs from lanes head by 37 main commits plus this leaf; the two owned effects (U1/U2/split) explain the lane deltas.

## Commands run with results (wall times for slow runs)

- `bun run test:variant-review` → exit 0, 2m14s / 2m13s (U1 green, pre/post rebase).
- Forced-fail + 3 s / 15 s forced-timeout reds → exit 1 each with pasted outputs (C1/C2 reds).
- `bun run test:render-satellite` → exit 0, 6m13s / 6m15s, 145/0 (U2 green, pre/post rebase).
- `bun run test:satellite-content` → exit 0, 260/0, ~22 s (base-fix confirmed post-rebase).
- `test_changed` (parity + contracts:verify) → green after U1, U2, rebase, U3, and final head (contracts warns are pre-existing backlink advisories).
- `bun test --isolate ./verify-aliases.test.ts` → 11/11; `run-with-root-state-guard.test.ts` → 23/23 (U3).
- `bun run hooks:selftest` → 2615 pass / 6 todo / 0 fail, 158 s wall (final head).
- Decision run 2 → exit 0, wall 661 s (split rationale; rest longest).
- Record run → exit 0, wall 616 s (C5 evidence).
- No `merge_checks` run (merge runs them).

## Slow-run record

In-branch fixes before the record: the alias-test/checksum split change (U3, committed before the record). Reused stages: the record run was taken at U3 head `71b670527`; the later learnings commit `f0b33c78c` (docs only, zero code readers — verified by grep, comments only) feeds no stage, so the record stands for the final head with source commit cited. Blocked checks: none. The record was atomic with no resume.

## Known limitations

- Lane times are a single sample under uncontrolled shared-host load; overlap lists are point-in-time static evidence, not gates (plan open limitation, preserved).
- `self-test.log` completion order and per-case elapsed format are new but have no consumers.
- `manifest-deterministic.test.ts` rewrites `checksums.json` on every selftest (new lesson); the tree was re-cleaned after each whole run.

## Unverified criteria

None. C1–C5 all have passing proof above.

## Check.fix (merge-verify red, 2026-10-08)

Before/after commits: `2b13ed493`/`2b13ed493` (no repair commit — nothing to repair; B handed no Fixes, verdicts were ready/nits).

Finding: merge `verify` on the rebased head failed in `test:audit-satellite-network` (2 fixture FAILs: `parseReviewEnvelope rejects malformed domain keys`, `open cycle scopes prep to the affected site and covers every pair`; log `implementation/merge-verify.log`, status 1). The leaf diff does not touch the audit skill (audit code byte-identical between `4f8e57992` and `0892ca8e2`), and no other lane writes audit's fixed root (repo-wide grep) — no cause in the diff, so the base-run rule ran: full `framework:verify` at base `0892ca8e2` (detached worktree, installed, log `implementation/fix-base-verify.log`, status captured, worktree removed). Base result: all lanes green (audit 129.17 s), exit 1 solely from the root-state-guard sentinel (fresh worktree lacks `.spec/orchestrator/state.md`, which a test materializes; "child exited successfully"). That comparison does not explain the audit failures, so the repair path ran instead: the audit lane alone at head is green (exit 0, 2m15s), and a fresh full `framework:verify` at the same rebased head is green (exit 0, wall 596 s epoch-measured; log `implementation/fix-verify2.log` + sidecars). Same head, same command: 1 red + 1 green — the merge red is unattributed full-load flake with no mechanism promoting any defect in this diff (overlap audit: no shared fixed path with the audit lane; candidates intra-fixture interleaving or host pressure, both unproven).

Re-proof on the rebased head (fix-verify2): variant 135.09 s (15 cases, slowest two-variants 67.0 s), render 375.10 s (145/0), rest-a 247.76 s, rest-b 237.89 s, audit 140.62 s, cf-deploy 423.34 s (longest), fast 172.57 s. `test_changed` green; alias tests 11/11; `hooks:selftest` reused from merge (2671 pass / 6 todo / 0 fail, `implementation/merge-selftest.log`). Whole-run generated dirt (checksums.json rewrite per the new lesson, `__pycache__`) reverted; tree clean.
