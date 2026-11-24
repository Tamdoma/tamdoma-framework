# Implementation report: checkpoint-approval-by-agent

The UserPromptSubmit handler no longer keyword-matches `resolved`/`stopped`/`reviewing`/`changes_requested`. `dispatchPrompt` stamps `state.checkpoint_gate.prompt_stamp` (key `prompt:<session|none>:<ms>`, text first 160 chars) on a fresh operator prompt while the gate still re-checks `awaiting_user` inside the lock; task-notification payloads never stamp. `approve-checkpoint.ts --phase <phase>` is the only approval path: phase match, handoff shape, `approval_skill` refusal, in-lock `deliverableRefusal` (reviews refuse while `latest_review.verdict` is `changes_requested` on the phase's own deliverable), transition through the checked `resolveGateTransition`, outcome row carries `origin: 'checkpoint-approval'` + `prompt_stamp`, and the wake auto-advance ticks at most once. `status=stopped` comes only from `CHECKPOINT OVERRIDE: SKIP`; `--stop-checkpoint` still stops the run. Both satellite gate scripts pass `--phase`/`--owner` and fail the turn on any non-resolved outcome. `pretool-bash-lease` refuses forked `agent_id` calls to `approve-checkpoint.ts`. `CheckpointOutcome` gains `prompt_stamp` and widened `origin`; `resolveGateTransition`'s action map shrinks to `stop → stopped`; `resolve-gate-review`/`resolve-gate-changes` are deleted.

## Refresh

- Original base: `79ddb36cf2`; refetched during W2 — rebased onto `2b53b7fb3c` cleanly (no conflicts).
- `bun install --frozen-lockfile --backend=copyfile` run in the leaf worktree (deps were absent and poisoned the first red run — see learnings 2026-09-30).

## Grant count lines

No paid or live operations. All runs are local `bun test` / `bun run hooks:typecheck` through `akrogon run-check`.

## Waves

- W1: U1 (core hooks + approve script + resolver tests, worktree `-u1`), U3 (prose, worktree `-u3`).
- W2: U2 (satellites, `-u2`), U4a (replay tests, `-u4a`), U4b (prompt-hook tests, `-u4b`).
- One plan-level sub-brief (U1) covered every planned unit (no planned repair/retest units; the one test-seed fix landed as a lane commit by the parent with a `Test-Change:` trailer).

## Units

- U1 `9250ae213`: core stamp + `approve-checkpoint.ts` + `resolveGateTransition` guards + `deliverableRefusal` move + outcome fields + `pretool-bash-lease` fork refusal + hook-state/core/types + resolver test updates (16 files).
- U3 `8a3eafa055`: prose — interaction-checkpoints, phase-lifecycle, blueprint.schema.yaml, state-template, admin-satellite-approve SKILL.
- U2 `41d1616e0f`: both resolve-gate scripts pass `--phase`/`--owner` and fail on non-`resolved`; `PENDING_GATE_STATUSES` → `['awaiting_user']`; satellite/hook test updates.
- U4a `d0e08232a3`: replay approval driver = stamp prompt then `approve-checkpoint.ts`; stale `reviewing`-gate baselines refreshed; `run-satellite-live-replay.ts` pending list updated.
- U4b `d22855d38a..142b5e8147` (6 commits): userprompt-controls stamp wiring + `hook-state-checkpoint` updates + prompt-hook test updates across 10 files.
- Lane fixes by parent: `e17b4c5d3` (planned-test seed lacked `deliverable_path` — `Test-Change:` trailer), `2eb7433c5` (blueprint schema version bump 1.0.4→1.0.5, required by `test:schema-version-bumps`).

## Commands and results

Criterion proofs (all through `akrogon run-check`, logs under `implementation/`):

- C1–C4/C7+fork/C8/C10: `checkpoint-approval-by-agent.test.ts` — `check contract-final`: 17/17 pass on the lane.
- C5: satellites — `check c5-rest` (checkpoint-skip + manual-phase-close + resolve-gate): 65 pass; `check c5-intent-iso` (intent-approve): 12 pass.
- Replay contracts: `check u4a-replay-tests` (U2 worktree) + lane re-runs green.
- Prompt-hook siblings: `check u4-files` (userprompt-deliverable-gate, userprompt-controls, hook-state, pretool-bash-lease): 56 pass; remaining owned files green via `check u4-files-2` partial reds retried serially (`check step-commit-baseline-iso`, `check step-commit-retry-iso`) — both 0 fail.
- `check schema-bump`: schema gate green after the 1.0.5 bump.
- `akrogon verify`: `verify leaf 2eb7433c5c0e07dafc812a2245b0af5a6533c76d: green` (cheap run `check-cheap-1795363799969`).

Deviations from plan:

- D12 (fixture): `operator-prompt.json` is transcript-derived (real `prompt_submit` payload) rather than a live stdin dump; the pi hook harness cannot emit Claude-Code hook payloads. Documented in plan.md; re-attempt on the operator's live run if required.
- The planned test's `stopped-persists-across-nested-lock` handoff seed lacked `deliverable_path`, which the new `deliverableRefusal` correctly refuses — parent fixed the seed on-lane (`e17b4c5d3`) rather than weaken the check.
- `validate-video-intake.test.ts` (plan omission, sibling of photo) updated identically by U1 — approved at question time.
- `drainCompletionNotices` previously wrote `{}` on every prompt; U1 fixed it to read state before `takeCompletionNotices` — approved at question time.
- `blueprint.schema.yaml` top-level `version` bumped 1.0.4→1.0.5 (`2eb7433c5`); the schema-producer gate requires a bump on any content change.
- `approve-checkpoint.ts` arg order accepts `--phase` anywhere (mirrors `select-mockup`/`deliverable-inspect` conventions); U1 chose the existing CLI pattern over the brief's literal `--phase` first-position phrasing.

## Verification notes

- `verify --known-red` returned `fail` because the base `cheap` run is green — not a leaf defect. The head's red member was `test:schema-version-bumps`, fixed by `2eb7433c5`.
- The four-file combined run (`checkpoint-skip`+`manual-phase-close`+`resolve-gate`+`intent-approve`) is red at **base** too (`check-c5-base-direct.log`, detached worktree at `2b53b7fb3c`): `intent-approve`'s module-level `GATE_PHASE_INDEX` resolves `network-human-gate` before another file's module-scope env/temp-root teardown — pre-existing cross-file ordering, not leaf-caused. Each file is green individually. Corrected to per-file isolation under the F7 record below.
- `step-commit-baseline` / `step-commit-retry-ownership` timed out under parallel `bun test` load (load average ~60–80 from concurrent lanes running `hooks-selftest`); both are green serially.
- The earlier verify run exited 137 under the same load; the rerun is green end-to-end.

## check.fix round 1 (B's `Handed to A`: F2, F6, F7)

### Refresh

- Prior reviewed base `2b53b7fb3c8c9162cf44c2b0ccaf176962d2db42`, prior reviewed head `2eb7433c5c0e07dafc812a2245b0af5a6533c76d`.
- B's repair commits (`3959409ec8`..`289c4bd55e`) were already on the branch. Rebase onto refreshed `origin/main a17c7e8269094bc4eb5b4bc65db38e470828f4ef` was clean; handed-off head at rebase end: `e55daf444c`.

### Repairs

- **F2** (worker `82abcaaf08`, cherry-picked `a083544321`): `CheckpointApproval`/`resolveCheckpointGate` gains `actor?: string`; `CheckpointOutcome.origin` = `actor ?? owner ?? 'user-command'`; the `approval_skill` guard still compares `owner` only. The reject script's legacy approve arm passes `owner: 'admin-satellite-approve', actor: 'admin-satellite-reject'` — the gate authorizes through its owning skill while the outcome names the real caller. The worker also added the same outcome row to `clearGate()` (legacy unavailable-blueprint path) because B's armed fixture resolves through it; approvals are recorded on every resolution path now. Plan correction recorded under plan.md `## Implementation notes (2026-11-22, check.fix round 1)`.
- **F6** (`a8e3b5ec59`): C3 wrong-phase asserts the reason and a single stderr line; C4 gains compact-class and `PARALLEL OVERRIDE` prompts with a gate awaiting; C5 gains `origin` provenance on the armed approve, an unchanged-ledger-on-refusal case, and `approval_skill` data on the reject fixture's armed gate (the armed 0.3.0 approve was red before F2's fix: `check fix-f6-reject-branch: 1`).
- **F7** — proof-command correction record (plan.synthesis proof-command rule): the planned C5 command `bun test ./.claude/hooks/tests/checkpoint-skip.test.ts ./.claude/hooks/tests/manual-phase-close.test.ts ./.claude/hooks/tests/resolve-gate.test.ts ./.claude/skills/admin-satellite-discard/test/intent-approve.test.ts` fails at module load (`satellite-network-v2 has no phase network-human-gate`, `intent-approve` module-scope `GATE_PHASE_INDEX` read racing other files' env setup — red at base too, `check-c5-base-direct.log`). Corrected command: `bun test --isolate` with the same four files — B's `check review-b-c5-isolate: 0` (77 pass) at the reviewed head. Equivalence: same files and same cases, only per-file isolation; `--isolate` is the runner flag the configured hooks selftest already uses. Fail-before evidence for the corrected command: `check c5-isolate-break: 1` — with `origin` deliberately written as constant `'user-command'`, the new resolve-gate origin cases fail (`check-c5-isolate-break-1795370329877-2972344.log`). Pass-after: `check fix2-c5-isolate` line below.

### Proof on the repaired head

- `check fix-f6-new-cases: 0` — contract file, 20 pass (armed wrong-phase, compact, parallel-override cases included).
- `check fix-f6-reject-branch: 1` — F2 reproduction: armed legacy approve refused `CHECKPOINT_APPROVAL_UNAUTHENTICATED` before the F2 fix; the new refused-resolution case passed.
- Worker UF2 runs at `82abcaaf08` (identical product content post-pick): `check uf2-reject: 0` (16 pass), `check uf2-resolve: 0` (24 pass), `check uf2-contract: 0` (20 pass), `check uf2-typecheck: 0`.
- `check fix2-c5-isolate2: 0` — corrected C5 command, 79 pass on the repaired head (`check-fix2-c5-isolate2-1795375614926-2781809.log`). An earlier `fix2-c5-isolate` run was killed by the wrapper timeout mid-`intent-approve` with all completed lines pass; cleared under `cleared-1e629a00-5b8d-4d13-9936-1fc38c75b14c.md`.

## check.fix round 2 (red merge exit; B's `Handed to A`: F10–F12)

### Rejected run and refresh

- Rejected run `3415d3ea-1861-48d4-a44f-c897d567a712` on rejected head `72a6ae976fa50c60b0ffacf66b8416658a5bd702` (merge patch base `bbc90fb60a`), command `bun run framework:verify` exit 1 (`check-verify-1795383423193-329664.log`).
- Refresh: rebased onto `origin/main f0c8cf52def548f077d07e3b7b742e551b37d362` (carries the F13 `RECORDED_REPLAY_LIMIT_MS` fix); resolved rebased head `e57c0c0182`, repaired head `573726be5f`. Clean rebase, all 27 commits replayed.
- F13 needed no work: main's fix lands via the rebase; `check fix3-chain-deadline: 0` confirms the named test passes on the new head (36.5s child, green).

### Repairs (fixture corrections, disjoint paths, one wave of three workers)

- **F10** `16d5ac557b` (worker `c7f35d2f56`): the deliverable-gate fixture seeds `blueprint: u3-bp` but wrote no blueprint; `beforeAll` now writes the global manifest plus `blueprints/u3-bp.md` (single `phase-x` phase so the walk ends `completed` and the residue sweep keeps the binding the excused-completion case asserts — worker-verified deviation from my "next phase" suggestion, which broke 1 of 10). `check u10-deliverable-gate: 0` (10 pass).
- **F11** `670a69f9bb` (worker `8666267fc2`): strict-validation fixtures in `phase-decomposition-rules.test.ts` (8 embedded blueprints) and `validate-yaml-frontmatter.test.ts` (6 heredocs + `'current pin'` row + approval_skill call) re-pinned `1.0.4`→`1.0.5`; genuinely-legacy probes (unpinned, `1.0.0`, the without-current-pin typo probe) unchanged. `check u11-strict-pins: 0` (35 pass).
- **F12** `573726be5f` (worker `79dd6354ad`): `writeEntryWorkspaceState` generalized to `writeWorkspaceState(networkId, …)` plus `armNetworkHumanGate(networkId)` seeding state.md (satellite-network-v2, `network-human-gate` at real index, `network_id` bound to the probe network) and a matching gate with `approvalSkill`; used by the checkpoint probe and both fixture rejection probes. `check u12-blueprint-probe: 0`, `check u12-reject-branch: 0`, `check u12-scratch: 0`.

### Reproducing commands rerun on the repaired head

- `check fix3-hooks: 0` — B's narrow 3-file command, 45 pass (`check-fix3-hooks-1795387277900-3658919.log`).
- `check fix3-blueprint: 0` — `bun run test:satellite-network-blueprint`, all 18 PASS rows (`check-fix3-blueprint-1795387280414-2024022.log`).
- `check fix3-chain-deadline: 0` — F13 named test green on the refreshed head.
- `akrogon verify` → `verify leaf 573726be5f91f9b96eaac4051c066902fe0b9031: green` (receipt `3b95773a-8aa5-4db0-bbfb-61375b51bef5`).

## check.fix round 3 (sixth red merge exit; main-owned hidden-anchor race)

- Rejected run `c7ca0b86-fd49-4ab5-8e1e-9ece9d047f5b` on head `a29e0e78c0faa6b63d3a1fb4d93a6b85c5891e43`, patch base `5cc9735d5820f292b0b60f5bb74136d05d66db55`: `bun run framework:verify` exit 1, sole failure `anchor capture reports the truth when every h2 id is hidden` (`check-verify-1795397742872-2099784.log`).
- Refresh: `origin/main` still `5cc9735d58`; nothing to rebase. Lane head stays `a29e0e78c0`.
- Reproducing command rerun green on the exact rejected head: `check a-hidden-anchor: 0`, `bun test --isolate --parallel=4 ./.claude/skills/_shared/libraries/page-measure.test.ts -t 'anchor capture reports the truth when every h2 id is hidden'` pass in 1.42s (`check-a-hidden-anchor-1795418184741-733890.log`). B's rerun was already green (1.27s); leaf diff holds no plausible cause (page-measure test/module and its static server untouched).
- Base-red filed per seed-issue Lifecycle filing: the failure's race is main-owned (same assertion failed on leaf-less checkout `a17c7e8269` receipt `b82ae8c8` and leaf `record-amend-skill` receipt `5cedcaba`) — issue `https://github.com/Tamdoma/tamdoma-framework/issues/847`.
- No diff changes this pass; returning to review.

## check.fix round 4 (blocker cleared on main)

- B stopped the leaf `failed` (cause `blocked`): main red, #847 open, remote main still the rejected base.
- Recovery check: `origin/main` advanced to `1fe507e27f75630ae516125e55fd1ce6f403b411`, whose `1fe507e27f` "witness the hidden-anchor fragment with a beacon that outlives the tab" is the #847 fix (issue closed 2026-11-23T07:30Z). Rebased cleanly onto it — all 30 leaf patches replayed, head `38e715bef4`.
- Reproducing command green on the rebased head under the fixed fixture: `check a-hidden-anchor-2: 0`, pass in 2.49s (`check-a-hidden-anchor-2-1795419786517-3484291.log`).
- `akrogon verify` → `verify leaf 38e715bef4e80dfe21dc5eb9d1a38875907fc4a5: green`.
- No leaf diff changes this pass; returning to review.
