# Implementation report: lifecycle-prune-references

## Mode

Serial-solo: the plan's single wave holds one unit (U1), so A implemented it directly with no workers or sub-briefs.

## Refresh

- Fetched `origin`; rebased `lifecycle-prune-references` onto `origin/main`.
- Prior base `6a8e5a85b` → new base `4a579e31bf1518e7e51631661a5745365ff64a89` (clean rebase, no conflicts); head before rebase `9b4442661`, after rebase `9539b17aa`.

## Changed files

- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `pruneAgentLifecycle` now computes a retained set before deleting: unexpired entries, agents/callers of surviving `skill_dispatches` records (`lifecycleKey(record.session_id, agent_id|caller_agent_id)`), and entries reachable through a retained entry's `launched_agents` transitively. Only entries with no retained referrer are deleted; the empty-map cleanup is unchanged. The comment above the function states the rule. `DECLARED_OUTPUT_WINDOW_TTL_MS` is unchanged (`3_600_000`).
- `.claude/hooks/tests/lifecycle-prune.test.ts` (new) — criteria 1–3 proofs (committed `9539b17aa` before product code).
- `.claude/hooks/tests/phase-advance-replays.test.ts` — criterion 4 replay case plus the `hook-state` import extension (same commit, `Test-Change:` trailer).

## Commits

- `9539b17aa` test(lifecycle-prune-references): criterion proofs — red before the fix.
- `d8caf5aa8` fix(lifecycle-prune-references): retain lifecycle entries still referenced by live records.

## Proof results (on committed head `d8caf5aa8`)

- C1/C2/C3: `akrogon run-check --name 'lifecycle-prune' -- bun test ./.claude/hooks/tests/lifecycle-prune.test.ts` → 6 pass / 0 fail (`check-lifecycle-prune-1792696847435-2621863.log`). Red-on-base evidence recorded in plan.md.
- C4: `akrogon run-check --name 'lifecycle-prune-replay' -- bun test --test-name-pattern 'lifecycle-prune' ./.claude/hooks/tests/phase-advance-replays.test.ts` → 1 pass (`check-lifecycle-prune-replay-1792696850046-2622154.log`). The seeded #361-shape replay drains the deferred progression: `completed`, `completion_outcome: 'passed'`, deferral cleared, `cli-replay` verified evidence appended.
- Typecheck: `bun run hooks:typecheck` → exit 0 (`check-hooks-typecheck-1792696861131-2623363.log`).
- Regression surface around the shared prune function:
  - `bun test ./.claude/hooks/tests/dispatch-outcome.test.ts` → 20 pass (`check-dispatch-outcome-1792696858235-2623365.log`).
  - `bun test ./.claude/hooks/tests/fork-terminal-stop.test.ts` → 25 pass (`check-fork-terminal-stop-1792696885732-2623837.log`).
  - `bun test ./.claude/hooks/tests/phase-advance-replays.test.ts` (full file) → 39 pass (`check-phase-advance-replays-1792696897931-2629941.log`).
- `akrogon verify` on `d8caf5aa85cb1d1d0758bd137232e2f92ec57fa6` → green; `verify cheap: 0` (`check-cheap-1792696935880-2632573.log`).

## Docs

No doc updates: the plan named none; `.claude/hooks/AREA.md` describes the ledger at the level this change preserves, and the rule itself lives in the function comment per criterion 3.

## Known limitations

- State already pruned before this fix stays unrecoverable (chart Off-route entry): a missing child is no evidence, nothing is fabricated; `child-not-terminal` still applies to a child id with no entry (proven by C2e).
- C3's comment half is a presence check (`referenc|retain`); faithful wording is a review judgment, noted in plan.md D9.

## Env / blockers

None. `env: []`, `grants: []`; no `Missing:` entries on `akrogon status`.

## 2026-10-22 check.fix (round 1)

Review: `review-B.md` verdict fix; one Fix (F1) handed to A — criterion 2 lacked a transitive-retention case.

- Repair: added case `C2f` in `.claude/hooks/tests/lifecycle-prune.test.ts` — expired grandchild seeded before its expired child and the fresh root, so a single-pass closure cannot accidentally pass; `claimDispatch` prune tick, `seedEntry`/`recordAgentLaunch` seeding, no new machinery.
- Deliberate-break red: restricting the retention closure to one pass (`for (pass < 1)` in place of `while (grew)`) fails C2f only — `expired grandchild is retained transitively` received `undefined` (`implementation/check-lifecycle-prune-break-1792697123457-2815842.log`). Break reverted before commit.
- Commit: `591c19a05` (`Test-Change:` trailer naming the added case).
- Refresh after commit: `origin/main` unchanged at `4a579e31b`; branch already up to date.
- Rerun on `591c19a05`: `lifecycle-prune` 7 pass / 0 fail (`check-lifecycle-prune-1792697137276-2831490.log`); `bun run hooks:typecheck` exit 0 (`check-hooks-typecheck-1792697157094-2847938.log`); `akrogon verify` green on `591c19a0522b851c2b1874767076467b3c5db56a` (`verify cheap: 0`, `check-cheap-1792697195933-2850976.log`). C4's replay proof is unchanged — its inputs did not change.

## 2026-10-22 check.fix (round 2 — red merge ending, attempt 1acea439)

Rejected run: B's merge rebase moved the branch onto `f3beea6df57764467245b25459d6cfb049a746cb` (prior reviewed head `d8caf5aa8`, prior base `4a579e31b`; handed-off head `49a5afdc7b3ce130368315da982acdf3713e79f3`, handed-off base `f3beea6df`).

Recorded merge_check command (verbatim, the reproducing command):

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Failing output on the rejected head `49a5afdc7`: run 1 — hooks:selftest timeout in `a failing second prepareRun still removes the first scratch root` plus `test:remote-image` `CONNECT cdn.shopify.com:443` (log `check-verify-1792698088010-364278.log`); run 2 — different hook timeouts (`phase-capture`, `satellite-live-replay-cases`) plus the same remote-image failure (log `check-verify-1792698465528-1099603.log`). `akrogon verify --known-red` exited 1: base `f3beea6df` ran all 4544 hook tests green and remote-image red with the same CONNECT failure (base log `check-verify-1792698796290-2075361.log`).

Investigation, no product defect found:

- Narrow hooks units reran green: `bun test --timeout=30000 ./.claude/hooks/tests/phase-capture.test.ts ./.claude/hooks/tests/satellite-live-replay-cases.test.ts` → 10 pass / 0 fail (`check-hooks-red-units-1792698909422-2420545.log`). The head timeouts differed between runs and never touched files in the leaf diff — environment flake, not the leaf.
- `bun run test:remote-image` alone → the identical `CONNECT cdn.shopify.com:443` failure the base shows (`check-remote-image-1792698916366-2452395.log`): base-matching network-deny flake, exit 0 was reported by the runner wrapper for its first segment; the failing unit is unchanged by this leaf (a `dev-build-astro` fixture build hitting an external host).
- Full recorded command rerun on `49a5afdc7`: **green**, exit 0 (`check-verify-1792699268186-2468530.log`). No repair needed.

Proof on the committed head `49a5afdc7` after the rerun:

- `lifecycle-prune` 7 pass / 0 fail (`check-lifecycle-prune-1792699284424-2808591.log`); `lifecycle-prune-replay` 1 pass / 0 fail (`check-lifecycle-prune-replay-1792699284473-2808593.log`); `bun run hooks:typecheck` exit 0 (`check-hooks-typecheck-1792699287063-2808595.log`).
- `akrogon verify` green on `49a5afdc7b3ce130368315da982acdf3713e79f3` (`verify cheap: 0`, `check-cheap-1792699327262-2810221.log`).

No commits in this round; the tree is clean and unchanged since `49a5afdc7`.
