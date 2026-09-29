# Plan: step-commits

Direct synthesis (debate: no). Brief + locked design + live surfaces only.

## Read-first

- `.claude/hooks/AREA.md`, `.claude/workflow/AREA.md`
- `.claude/hooks/posttool/skill-completion.ts` (claimed completion path)
- `.claude/hooks/posttool/posttool-core.ts` (current git signal emitters, to delete)
- `.claude/workflow/scripts/advance-phase.ts` (phase close path)
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` (approve path, ~L260-280)
- `.claude/hooks/infrastructure/git-ops.ts`, `git-config.ts` (replace scope)
- `.claude/hooks/pretool/declared-output-window.ts` (authority shape)
- `.claude/skills/_shared/scripts/batch-lane.ts` (`:128,194-195` work.items paths)
- `issues/config.yaml` (checks), `.claude/settings.json` (8s hook budget)

## Decisions

- D1: One sync function `commitStepOutputs(args)` in new `.claude/hooks/infrastructure/step-commit.ts` is the only git-commit entry. No queue, no executor, no branching, no merging.
- D2: Subject is exactly `<blueprint>: <step> done (<i>/<total>)` in blueprint mode, `<skill>: done` in direct mode. No body, no trailer, no `Co-Authored-By`. Step is the phase name; `i` is 1-based phase index, `total` is phase count from the effective resolution.
- D3: Output resolution order per dispatch: (1) `work.items[].output_path || path` file list when non-empty (batch/repair); (2) else `outputs.deliverable_dir` directory; (3) else nothing. `log_path` is never committed. The blocklist (`.spec/`, `.temp/`, `.claude/.env`, `*.token`, `node_modules/`, `.hook-state.json`) wins even inside declared paths, so a handoff rooted under `.spec/` or `.temp/` commits nothing by design.
- D4: Scope via `git status --porcelain -- <declared>`, intersect with declared paths, drop blocklisted. `git add -- <files>` then `git commit --only -m <subject> -- <files>` so unrelated pre-staged index content is left out. Zero files after filtering means no commit and one stdout log line.
- D5: Call sites: inside `completeDispatch` verified branch (covers inline, forked, TaskStop, SubagentStop, pretool reconcile, CLI reconcile through the one shared path); in `advance-phase.ts` on `advanced`; in checkpoint approve on cleared gate. Capture (blueprint, phase, index, total, output paths) before any progression write.
- D6: No commit unless verified: killed run (no log), residue/HALT/failed evidence, failed verification gate, or guarded-but-unverified effort all skip. Idempotency via a `step_commits: string[]` set in hook state; keys `dispatch:<window_key>:<opened_at>` and `phase:<blueprint>:<phase>:<enteredAt>`; check-and-mark in one `mutateHookStateStrict` call before running git.
- D7: Failure surface: print `git <args>`, exit code, and stderr to hook stdout, leave work uncommitted. Per-command timeout ~2s (never the current 30s), `index.lock` retry max 3 with ~150ms sleep; total commit path budgeted under ~6s of the 8s hook timeout.
- D8: `git_automation` config shrinks to `{ enabled: boolean }` (default true when file missing, unknown keys ignored). All `commit_on_*`, `merge_on_*`, `delete_branch_after_merge`, `co_author` fields deleted.
- D9: Deleted: `.claude/workflow/scripts/git-executor.ts`, `.claude/hooks/posttool/posttool-git-executor.ts`, `.claude/hooks/infrastructure/git-signals.ts` (replaced by `step-commit.ts`), `.claude/hooks/infrastructure/git-messages.ts` (subject builder moves into `step-commit.ts`), `git_state`/`git_queue` fields in `hook-state-core.ts`, branch/merge helpers in `git-ops.ts`, `drainQueue` call in `posttool-skill.ts`, `hooks:git-drain` package script. `checksums.json` updated surgically (remove deleted, add new, rehash touched).
- D10: Tests use real git in temp repos only, no git mocks. Batch tests generate two real handoffs via `batch-lane.ts create` with outdirs outside blocked prefixes sharing one parent dir.

## Needed interfaces

```ts
// step-commit.ts
export interface StepCommitArgs {
  blueprint: string | null;
  skill: string;
  step: string;          // phase name, or skill in direct mode
  index: number;         // 1-based; 0 when direct
  total: number;         // phase count; 0 when direct
  outputPaths: string[]; // repo-relative, files or dirs
  commitKey: string;     // D6 idempotency key
}
export function commitStepOutputs(args: StepCommitArgs): { committed: boolean; sha: string | null };
export function resolveStepOutputs(handoff: ParsedHandoff | null): string[];
export function buildStepCommitSubject(b: string | null, skill: string, step: string, i: number, total: number): string;
```

```ts
// hook-state (tracking or core): committed-step set
export function tryMarkStepCommitted(key: string): boolean; // false = already committed
```

`git-ops.ts` keeps only scoped primitives with a short timeout param: `gitStatusPorcelain(paths)`, `gitStageFiles(paths)`, `gitCommitOnly(message, paths)`; each returns `{ ok, error, exitCode }` and never throws.

## Acceptance criteria

- AC1: Phase finish commits exactly its outputs with subject `<blueprint>: <phase> done (<i>/<total>)`; nothing else in the commit; no trailer.
- AC2: Operator-edited file outside declared outputs stays uncommitted and unstaged-for-commit (pre-staged unrelated content untouched).
- AC3: Two batch handoffs sharing a parent dir each commit only their assigned `work.items` files while the sibling has uncommitted output.
- AC4: Manual/user/system gate step commits nothing; step with no declared outputs commits nothing; `.spec/`-rooted handoff commits nothing.
- AC5: Run on main commits on main (no branch creation, no refusal).
- AC6: No commit message in the repo contains `Co-Authored-By`.
- AC7: Forced git failure, command timeout, and exhausted `index.lock` retries each print command + exit code + stderr and leave work uncommitted.
- AC8: Failed/killed worker gets no `done` commit; duplicate completion delivery commits once.
- AC9: `git-executor.ts`, `posttool-git-executor.ts`, queue/`git_state`, branch/merge automation, `co_author`, `hooks:git-drain` are gone; `git_automation.enabled` is the only switch.
- AC10: `bun run hooks:parity && bun run contracts:verify` passes.

## Ordered checklist

1. `step-commit.ts` (new): subject builder, blocklist, resolver, status/add/commit-only, lock retry, idempotency mark, logging. (AC1, AC4, AC6, AC7, AC8)
2. `git-ops.ts`: delete branch/merge/sanitize-branch fns; add short-timeout scoped primitives returning exit codes. (AC2, AC7)
3. `git-config.ts`: shrink to `{ enabled }`. (AC9)
4. `hook-state-core.ts` + tracking: remove `git_state`/`git_queue`; add `step_commits` + `tryMarkStepCommitted`. (AC8, AC9)
5. `skill-completion.ts`: capture position + outputs, call `commitStepOutputs` on the verified branch only, before/after progression using captured values. (AC1, AC3, AC8)
6. `posttool-core.ts`: delete `emitBlueprintGitSignals`/`emitDirectGitSignals` and git imports. (AC9)
7. `posttool-skill.ts`: delete `drainQueue` import and call. (AC9)
8. `advance-phase.ts`: replace commit/merge signals with `commitStepOutputs` on `advanced` (phase key D6). (AC1, AC8)
9. `hook-state-checkpoint.ts`: replace commit/merge signals with `commitStepOutputs` on cleared gate. (AC1, AC8)
10. Delete `git-executor.ts`, `posttool-git-executor.ts`, `git-signals.ts`, `git-messages.ts`; delete `hooks:git-drain` from `package.json`. (AC9)
11. `batch-lane.ts` + handoff validation: no writer change expected (work.items already carries paths); only touch if live code shows paths missing or unparseable, then expose per-batch file list in the handoff. (AC3)
12. Tests: delete/replace `git-executor.test.ts`, `git-signals.test.ts`; rewrite `git-ops.test.ts` for new primitives; update `dispatch-outcome`, `effort-evidence-reconcile`, `effort-failures`, `hook-runtime-overhead`, `hook-state` tests off `git_queue`/`drainQueue`; add `step-commit.test.ts` covering AC1-AC8 against temp repos. (AC1-AC9)
13. `checksums.json`: surgical update last, after all hook-tree writes. (AC10)
14. Docs: `.claude/docs/validation.md:75` drop `posttool-git-executor.ts` sentence; `.claude/workflow/AREA.md:6` drop `hooks:git-drain` line. No other agent or human doc is affected.

## Verification

- `bun run hooks:parity && bun run contracts:verify` (the `checks.test` command from `issues/config.yaml`).
- `bun test --isolate ./.claude/hooks/tests/step-commit.test.ts` plus the updated suites in checklist 12.
- Replay proof in a temp repo (record path in report): phase commit subject/position, sibling-batch isolation, main-branch commit, pre-staged untouched (`git status` + `git show --stat HEAD`), `git log --format=%B | grep -c Co-Authored-By` equals 0, forced-failure output shows command + code + stderr.

## Open limitation

Batches in one phase share one subject (no batch id per the locked format); concurrent batches committing the same repo may hit `index.lock` retries, and the loser reports visibly rather than queuing.

## Dependencies

None. `manual-gate-entry` touches the same advance/checkpoint code; whichever lands later rebases. No execution ordering required.

## Credentials

None. All proof runs offline on fixtures; no env check needed.

## Implementation notes (2026-09-28 repair round 1)

- F1 disposition gate (refines D5/D6, no locked decision changed): "verified"
  excludes `blocked` verification disposition. Both completion paths commit
  only when `evaluateVerificationDisposition` does not return `blocked`;
  the direct path evaluates first. Blocked completions skip the commit call
  entirely (key unmarked), matching base behavior where `blocked` never
  reached the emitters.
- Commit-key forms (refines D6): `dispatch:<window_key>:<opened_at>` for
  record completions, `phase:<blueprint>:<phase>:<enteredAt>` for
  advance/checkpoint closes, and `inline:<argsPath>:<opened_at|'none'>` for
  null-dispatch completions (reconcile/deferred paths are one-shot).
- N1 rejected (supports D4): the `git add` before `git commit --only` is
  load-bearing, not redundant. `git commit --only -m x -- <untracked>`
  without a prior add fails with "pathspec did not match any file(s) known
  to git" (exit 1, reproduced 2026-09-28); deliverables are typically new
  files, so the stage step stays.
