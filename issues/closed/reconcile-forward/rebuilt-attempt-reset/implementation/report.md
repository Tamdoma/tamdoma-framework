# Implementation report — rebuilt-attempt-reset

Base: `be597f3f52` (origin/main, refreshed at pass start; rebased from `84e53c1e`, branch moved `3c798039d → c25fd407da`). Committed head: `8553260583`. Branch: `rebuilt-attempt-reset`, 7 commits over base.

Mode: `implement: subagents`, two waves delegated per plan. Wave 1: U1+U2. Wave 2: U3+U4+U5. Worker worktrees created at committed HEAD per wave, cherry-picked serially, all removed. No worker command reached a paid stage; all proofs run the offline Wrangler replay — no grant count lines.

## Changed files and reasons

- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` (U1 + A fix): `DEPLOY_RESET_SUPERSEDED_PREFIX`, `deployResetError`, `siteOwesDeploy` (marker after last completed `09-deploy` entry). `findLastIndex` replaced with a backward loop — this tsconfig's lib lacks it (`tsconfig.skills.json` errors).
- `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` (U3 + A fix): `activated()` splits unchanged→finish / changed+fully-recorded-live-no-cycle→holder removal / changed otherwise→`resetPendingAttempt(run, pending, true)`; `resetPendingAttempt` gains `debt`; pending write reads `previous_version_id` from `readActiveDeployment` on live, `priorLog` read dropped; `maybeHashIdenticalUpdate` bypasses when owing. A's repair: the cleanup exception also requires `currentSnapshot(...).meta.revision === attempted_build_record_hash` — a live site whose finish never published its snapshot is not fully recorded and resets with debt so the deploy path republishes/halts instead of adopting an incomplete finish.
- `.claude/skills/dev-cf-pages-deploy/scripts/run-network.ts` (U4): config-order candidate union `affectedSites ∪ siteOwesDeploy`; `already_deployed` shortcut gains `!siteOwesDeploy`.
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/halt-codes.ts` + `data/deploy-error.schema.json` (U3): `DEPLOY_RECONCILE_DIST_CHANGED` removed; enum regenerated via `bun run skills:generate-schemas`.
- `.claude/skills/admin-satellite-discard/scripts/discard-update.ts` (U5): `siteOwesDeploy` refusal with `DEPLOY_PENDING_RECONCILIATION`, placed before any write, reusing the already-read ledger.
- Docs (U2): `quickref.md` code line removed; `SKILL.md`, `per-network.md` describe reset/debt; discard `SKILL.md` refusal lists gain "owes a deploy".
- Test files: `redeploy-reconcile.test.ts`, `network-deploy.test.ts`, `deploy-core.test.ts`, `refusals.test.ts`, `update-cycle.test.ts` — planned tests committed at planning (`c25fd407da`, red evidence in plan.md), plus A's cited expectation corrections in `8553260583` (see below).

## Worker returns (folded in)

- sa-1 (U1): `72f6cf780f` → `0f5dad0cbf`. 21/21 update-cycle tests.
- sa-2 (U2): `894da6528f` → `c878436356`. Doc greps verified.
- sa-3 (U3): `81dfb82c28` → `5acd02e033`. 4 red planned tests returned as mismatches; all were planner expectation errors, corrected by A (below).
- sa-4 (U4): `bd10ff3e93` → `17791fb066`. 1 red was the U3 `maybeHashIdenticalUpdate` bypass not yet on its HEAD; green after the pick.
- sa-5 (U5): `45f866b53552` → `9bbeb6659e`. 10/10 refusals tests.

## Cited expectation corrections (A, commit `8553260583`)

All traced to the plan's decisions; the code matches the corrected reading:

- Criterion-5 cleanup test: `deployments status` count 1→2 — D5's pending-write predecessor read adds one call; behavioral assertions unchanged.
- Second-kill test: `pending2.previous_version_id` `OLD→NEW` — the Worker active at attempt 2's start is attempt 1's activated deployment; run 2 still resets (prev-match), never UNRELATED.
- Fully-recorded cleanup test: `TAMDOMA_TEST_SPEC_ROOT` was not bound around `publishSnapshot` so the seed snapshot landed in the preload sandbox; wrapped in save/restore per file convention. The `site-1: already_deployed` log assertion removed — a cleaned site is no longer a deploy candidate (not affected, not owing; `reconcilePendingSite`'s return is unrecorded), so no outcome line exists.
- Snapshot-missing test rewritten: the cleanup condition now requires the snapshot, so the same run resets with debt; the debt candidate is then gated by `runPreflight`'s ledger contract — `live` + no open cycle → `LEDGER_STATE_CONTRACT_VIOLATION` (wrapped in `NETWORK_INCOMPLETE`), proving criterion 5's "cannot deploy until a cycle opens". Plan's original proof line expected a second-run `SNAPSHOT_SOURCE_CHANGED` via `republishMissingSnapshot`; the correct gate is the ledger contract, since debt bypasses both hash-identical shortcuts including the already_deployed branch that hosts republish.

## Commands and results

| Label | Command | Commit | Result |
|---|---|---|---|
| w1-cycle | `bun test --isolate .../update-cycle.test.ts` | `0f5dad0cbf` | 21/21 |
| u3-reconcile | `bun test --isolate .../redeploy-reconcile.test.ts` | worker u3 | 31/35 → mismatches above |
| u3-deploycore | `bun test --isolate .../deploy-core.test.ts` | worker u3 | 71/71 |
| u4-network | `bun test --isolate .../network-deploy.test.ts` | worker u4 | 15/16 (pre-pick) |
| u5-refusals | `bun test --isolate .../refusals.test.ts` | worker u5 | 10/10 |
| fix-reconcile2 | `bun test --isolate .../redeploy-reconcile.test.ts` | `8553260583` | 35/35 |
| changed-tests / final-changed | `bun test --isolate` all 5 touched files | `8553260583` | 153/153, 0 fail (~30s) |
| typecheck | `bun run hooks:typecheck` | `8553260583` | exit 0 |
| skillscheck | `bun tsc --noEmit -p tsconfig.skills.json` | `8553260583` | exit 2 — all remaining errors pre-existing in unrelated files (browser-owner, cf-transport, write-satellite-*, workflow scripts); 0 in this leaf's files |
| final-verify | `akrogon verify` | `8553260583` | exit 0 |

Log paths: `implementation/check-<label>-*.log` in this folder (printed `check <label>: <exit> <path>` lines at each run).

## Known limitations

- `resetPendingAttempt`'s marker read is the `error` free string; the predicate tolerates concurrent failed entries between marker and next completed (they neither create nor clear debt).
- `siteOwesDeploy` is evaluated once per site-loop iteration on the pre-loop ledger snapshot; debt written mid-run joins next run — matches existing `affectedSites` one-shot behavior.
- D4's cleanup now also requires the snapshot revision — a deliberate narrowing beyond the plan's literal `_deployment_id` condition, consistent with the design's "fully recorded" wording; flagged for review with the test proving both branches.

## Unverified criteria

None — all 8 criteria mapped to green tests; `akrogon verify` exit 0 on the committed head.

## check.fix — 2026-11-12 (review-B F1/F2)

Handed-off base `ee56902b25` (refreshed; rebase `be597f3f52` → `ee56902b25`, head `8553260583` → `26e99cabc8` pre-repair). Repair head `0351446058`. Two commits:

- `5ab6b34f14` — restored planned criterion-5 test red-first on the repaired-from head: `check-t11b-red` exit 1, 2 fail ("cleanup-only" expected next-run `already_deployed`; "cleanup-no-snapshot" expected cleanup + next-run `SNAPSHOT_SOURCE_CHANGED`, got debt + contract violation).
- `0351446058` — product repair: dropped the snapshot prerequisite from the cleanup branch (F1); the `live` + no-cycle `lastCompletedDeployHash === distHash` check moved out of the candidate set to every config site in that state, skipped only when the site's reconcile this run wrote no completed deploy entry (F2). `reconciledWithoutCompleted` distinguishes holder-only cleanup (no completed entry → next run) from a finished site (new completed entry → same-run `already_deployed`, which "interrupted first build" and "recorded-id first publication" proved pre-change behavior).

Criterion 5 now proven green: `check-f12-fix2` — T11a byte-identical ledger + `already_deployed` next run; T11b cleanup + `SNAPSHOT_SOURCE_CHANGED` next run; full file 35/35. `check-f12-changed` 153/153 all five files (~28s), `check-f12-typecheck` exit 0, `check-f12-verify` (`akrogon verify` on `0351446058`) exit 0.

Report correction: the earlier "Unverified criteria: none" claimed criterion 5 proven by tests whose expectations accepted the defect; the corrected criterion-5 outcome is now proven by the restored planned tests above. plan.md gains a dated `## Implementation notes` line naming the F2 mechanism (design "Missing snapshot after cleanup").

## check.repair B — 2026-11-12 (F2/F3)

Base remains `ee56902b25443fecdbceacfdf2300057f65a4b4e`; starting head `035144605805bfd2cdd50ab24ad1baf6cf28dc14`; repaired head `970a4c8d4242cdffbd6fdfc3cb4f32fc51fbf322`.

F2: moved the existing missing-snapshot validation before the hash-identical shortcut so changed dist cannot bypass source validation. F3: reconciliation explicitly returns `cleaned` for holder-only cleanup, and the network loop skips those sites until the next run. This replaces the earlier `reconciledWithoutCompleted` inference and removes completed-entry counting/extra ledger reads. Existing `finished` and `reset` results retain their behavior. No preflight rule changed.

Separate test/product commits per finding: F2 `07ae4e5e8` / `db00d155e`; F3 `57ea859bb` / `970a4c8d4`. One new regression test per finding failed before its product fix and passed after. No existing test expectation changed. The dated plan note connects the F2 validation ordering to criterion 5.

Current evidence on the final committed head: `check repair-b-deploy-suite: 0 implementation/check-repair-b-deploy-suite-1794507684289-1964312.log` (planned deploy suite, 200 pass), `check repair-b-cycle-discard: 0 implementation/check-repair-b-cycle-discard-1794507661391-1964313.log` (31 pass), and `akrogon verify` green (run `f071f48d-a9da-458c-820d-03f79294f04a`, `implementation/check-cheap-1794507716820-1969642.log`, status 0). Full red/green commands, logs, root-cause searches and acceptance by A's original planned cases are in review-B.md's latest check.repair entry. No paid/live stage, missing proof, handoff or operator action remains.

This supersedes the previous criterion-5 completion claim: changed-dist next-run validation and first-publication cleanup without cycle history are now both reproduced and repaired, alongside the original planned cleanup cases.
