# Brief 4: live five-slot run on a scratch consumer

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/slot-pool-dispatch`

## 1. Goal

Mandatory live test (plan D10, brief done-criterion 7): five real batch handoffs dispatched in one message through five slots on a scratch consumer, with five-way overlap, passing worker logs, resolved hook mapping, and released occupancy — no test-only overrides.

## 2. Numbered acceptance criteria

1. Scratch consumer at `.temp/live-consumer/` inside the worktree: real `.claude/` dir holding `settings.json` (PreToolUse/PostToolUse/PostToolUseFailure matcher `Skill`, SubagentStop no matcher, each `bun "<worktree-abs>/.claude/hooks/<dir>/<hook>.ts"`, timeout 8s — copy the sibling's wiring) plus symlinks `skills` and `workspaces` → the worktree dirs; `.spec` symlink → `<worktree>/.spec`.
2. Scratch workspace package `.claude/workspaces/live-slot-test/` in the worktree: `manifest.yaml` (`name: live-slot-test`, `scope: named`, `default_planning_root: .spec/workspaces/live-slot-test/`) and `blueprints/live-slot-test.md` with one phase `content-writing` using `skill: write-batch`. Removed after the run.
3. `.spec/` state in the worktree: `orchestrator/state.md` for blueprint `live-slot-test` phase `content-writing` with a `parallel_execution` block (`active: true`, `group_id: pg-<date>-001`, `skill: write-batch`, `max_concurrent: 5`, `round_started_at`, five `batches` entries each with a `slot` field); `orchestrator/handoffs/live-b{1..5}.json` — five blueprint-mode handoffs naming `write-batch`, phase `content-writing`, blueprint `live-slot-test`, each with `work.items` carrying one unit whose `unit_type` is a real `write-batch` `batch.units` key, `spec_path`/`path`/`output_path` under `.spec/workspaces/live-slot-test/`, `verified_inputs` files present on disk, `outputs.log_path` distinct per batch, `user_confirmation.proceed: true`. Shape follows `make-batch-handoffs.sh` output and the sibling's `live-001.json`.
4. One `claude -p` invocation from `.temp/live-consumer/` with `TAMDOMA_CAPTURE_HOOK_STDIN=1` instructing five `Skill` calls in one message — `meta-batch-slot-1` through `meta-batch-slot-5`, each args its handoff path. No `TAMDOMA_TEST_SPEC_ROOT`, no patched hooks, no test-only overrides.
5. Evidence: five worker logs written at their `log_path`s each passing its gates (log frontmatter `status: success` or the worker's own gate output); hook-state snapshots showing `slot_dispatches` claimed for all five then absent after their stops; overlap of five computed from captured pretool dispatch times and subagentstop arrival times; mapping resolved (dispatch records show `worker: write-batch` and progression/verification ran under the worker name).
6. Raw artifacts retained under `.temp/slot-pool-dispatch-live/` (gitignored, outside `issues/`): captured hook payloads, hook-state snapshots, the five logs, the dispatch prompt and a `live-run.md` summary with the overlap math. Scratch package `.claude/workspaces/live-slot-test/` and the `.spec/` run state removed afterward; `git status` shows no tracked-file changes from the run.
7. If the first run exposes a real defect (not a fixture mistake), stop, report the defect with captured payloads as a mismatch — do not patch hooks to make the run pass.

## 3. Read-first list

- `issues/open/batch-slot-pool/subagent-stop-completion/implementation/live-run/live-run.md` — the sibling's consumer recipe (settings.json shape, capture env, run cleaning).
- `.claude/skills/write-batch/SKILL.md` — `batch.units` keys, log format, two-turn contract.
- `.claude/skills/_shared/scripts/make-batch-handoffs.sh` — emitted handoff shape to mirror.
- `.claude/hooks/tests/harness/fixtures/pretool-skill-baseline.json` — handoff JSON shape that passes schema.
- `.claude/hooks/posttool/dispatch-costs.ts` — `TAMDOMA_CAPTURE_HOOK_STDIN` capture paths.
- `.claude/workspaces/global/manifest.yaml` + `blueprints/fixture-extension-proof.md` — minimal package/blueprint shape.
- `.claude/hooks/tests/harness/state-fixtures.ts` — `state.md` shape the validators accept.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

No tracked-file changes. Creates: `.temp/live-consumer/` (settings.json + symlinks), `.claude/workspaces/live-slot-test/` (temporary, removed after), `.spec/` run state (gitignored), `.temp/slot-pool-dispatch-live/` artifacts. Requires briefs 1-3 landed: slot skills, `--render`, claim/mapping/release, `parallel_max: 5` handoffs.

## 5. Do-not, reasons and exceptions

- Do not use `TAMDOMA_TEST_SPEC_ROOT`, mock hooks, or edit hooks/skills to make the run pass — the criterion requires an ordinary blueprint dispatch with no test-only overrides.
- Do not write artifacts under `issues/` — the criterion forbids it; use `.temp/slot-pool-dispatch-live/`.
- Do not leave `.claude/workspaces/live-slot-test/` or tracked-file changes behind — the worktree must stay clean for commit.
- Do not dispatch fewer than five slots or fewer than five handoffs, and do not dispatch them in separate messages — the criterion is five in one message.
- Do not edit files under `issues/`.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. These exclusions exist because the criterion's evidentiary value depends on the run being unmodified production wiring.

## 6. Ordered steps

1. Verify briefs 1-3 landed (slot skills exist, `inject-context.ts --render` works, `slot_dispatches` helpers exist).
2. Build the consumer (criterion 1) and scratch package (criterion 2).
3. Write `.spec/` state and the five handoffs (criterion 3); validate one handoff with `bun .claude/hooks/scripts/validate-handoff.ts <path> write-batch` if the script supports it.
4. Run the dispatch (criterion 4); wait for all five SubagentStops.
5. Collect evidence (criterion 5): logs, hook-state snapshots before/after, capture payloads, overlap math.
6. Write `.temp/slot-pool-dispatch-live/live-run.md`; remove the scratch package and run state (criterion 6).
7. Run the changed-test command.

Advisory size: about 15 new files (all untracked), under 50 turns.

## 7. Commands

Changed-test command (from the worktree root):

```bash
AKROGON_BASE=8284ddabb129923a551c79e477beb897c2d8ad6d bun run hooks:parity && bun run contracts:verify
```

The live run itself is the unit's verification — `claude -p` from `.temp/live-consumer/` per criterion 4.

## 8. Done-when, evidence and report

Criteria 1-7 pass with pasted evidence: the dispatch command, the five log paths with their gate results, the overlap computation, hook-state before/after excerpts showing claim and release, the artifact list under `.temp/slot-pool-dispatch-live/`, and a clean `git status` for tracked files.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
