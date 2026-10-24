# Implementation report: effort-rerun-identity

Base: f963877cc5f7822da2b1eee8372788fafb7a30b2 (AKROGON_BASE). Head: 3dae6a765656ee61587c31d75af3b1a8b9d76452 on branch `effort-rerun-identity`, 5 product commits + 1 test commit ahead of base.

## Changed files and reasons

- `.claude/hooks/infrastructure/hook-state-tracking.ts` (commit 563c1b152, worker u1): added the shared rerun-identity pair — `effortFailureRerunMatch(failure, skill, phase, handoffPath)` and `clearMatchingEffortFailures(dispatchId, skill, phase, handoffPath)` — plus a static `getSkillByName` import (acyclic; skill-registry never imports hook-state). Path arm only for `argumentKind === 'handoff'` failures; both paths normalized via `normalizeRepoRelative`.
- `.claude/hooks/infrastructure/hook-state.ts` (563c1b152): re-exported both names beside `clearEffortFailure`.
- `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts` (57fcf9632, worker u2): effort arm admits when `entries.some(failure => effortFailureRerunMatch(...))`; private `isEffortFailureRerun` deleted; unused imports dropped; header comment updated to at-least-one admission; block message still lists every open failure.
- `.claude/hooks/posttool/skill-completion.ts` (a55892078, worker u3): private pair deleted; shared pair imported; unused `clearEffortFailure`, `listEffortFailures`, `EffortFailure` type imports removed; call shape verbatim. (`effortFailureRerunMatch` itself is not imported — nothing in the file references it.)
- `.claude/hooks/pretool/pretool-skill.ts` (5372f8d1b, worker u4): `reconcileOneInline`'s record-less branch runs `clearMatchingEffortFailures(dispatchId, taken.skill, phase, path)` on `record.status === 'verified'` before `completeDispatch(null, …)`; `no-model-request` unchanged (no clear). Phase: `handoff?.phase` when a string else `'direct-mode'`; path: `taken.ctx.argsPath !== '' ? taken.ctx.argsPath : null`.
- `.claude/hooks/scripts/effort-evidence-reconcile.ts` (3dae6a765, worker u5): verified arms of `reconcilePendingEntry` and `main`'s deferred branch run the shared clear (`entry.skill`/`phaseOf(entry.ctx.argsPath)`/`argsPath` and `latest.skill`/`phaseOf(latest.handoff_path)`/`latest.handoff_path`); `no-model-request` arms keep `clearEffortFailure(dispatchId)`; file header corrected.
- `.claude/hooks/scripts/recheck-completion.ts`: unchanged (D5 confirmed — `replayDeferred` reaches `recordEffortEvidence` through `completeDispatchResult` with `effortEvidence`).
- Test files committed first at 112262659 (before product code), shown red on main; see plan.md's recorded-red table.

## Worker returns

| Unit | Worker | Commit | Checks (all `akrogon run-check`) |
|---|---|---|---|
| W1-U1 shared pair | sa-1 | 8c987fdc6 → cherry-picked 563c1b152 | `u1-typecheck: 0` |
| W2-U1 rule | sa-2 | 0a6e4bdf6 → cherry-picked 57fcf9632 | `u2-rule: 0` typecheck; unit test red expected mid-wave |
| W2-U2 completion | sa-3 | 9bc8b76d2 → cherry-picked a55892078 | `u3-typecheck: 0` |
| W2-U3 pretool | sa-4 | be6852d57 → cherry-picked 5372f8d1b | `u4-targeted: 0`, `u4-fullfile: 0` (46 pass) |
| W3-U1 reconcile | sa-5 | 430dba8a0 → cherry-picked 3dae6a765 | `u5-reconcile: 0` typecheck + file green (11 pass); recheck D5 confirmed |

Worker reports: `implementation/worker-report-u{1..5}.md`. No mismatches; all worktrees removed.

## Criterion proofs (committed head 3dae6a765)

- C1–C7 — `bun test --isolate ./.claude/hooks/tests/effort-failures.test.ts ./.claude/hooks/tests/pretool-skill.test.ts ./.claude/hooks/tests/effort-evidence-reconcile.test.ts ./.claude/hooks/tests/phase-advance-replays.test.ts` → **132 pass, 0 fail** (~13.5 s). Rerun trigger: hook-state, predicate, rule, completer or reconcile changes; replayed by the same command.
- `akrogon verify` on 3dae6a765 → **green** (`verify cheap: 0`, log `implementation/check-cheap-1792574932738-3540479.log`).

## Proof-command correction (plan.synthesis rule)

- Old command: `bun test <the four files>` (one process, no `--isolate`).
- New command: `bun test --isolate <the four files>`.
- Reason: without `--isolate` the four files share one process and `effort-failures.test.ts`'s `beforeAll` temp-root rebinds `CLAUDE_PROJECT_DIR`/spec root for the whole process while `repo-paths`' `repoRoot()` cache is never reset, leaving `effort-evidence-reconcile.test.ts`'s in-process `completeDispatch` resolving against a dead root. Symptom: `lagging fork with persisted delivery reconciles without losing its delivery verdict` fails (`stored.failure_evidence` undefined) only in a shared-process run.
- Evidence it is pre-existing and not leaf-caused: reproduced identically on a detached base worktree (f963877cc) with the OLD test files: same single failure, 121/122 pass (`effort-failures + reconcile` pair minimal repro); the same pair reversed order breaks 8 effort-failures tests — a bidirectional isolation defect in the suite, not this diff.
- Equivalence guard: the `--isolate` form runs the same tests and cases (132 = 131 + the previously-failing one, all green), and a deliberate break still fails — criterion reds reproduced under `--isolate` on the base-probe checkout (e.g. `a rerun carrying no handoff path…` Expected 1 Received 0).
- Logs: red shared-process runs `check-criteria-proof-1792574688691-3515222.log` and retry `check-criteria-proof-retry-1792574715039-3518743.log`; green `--isolate` run recorded above. `plan.md` updated to the corrected command.

## Known limitations

- The pre-existing test-isolation defect (shared-process `bun test` across these files) stays: out of leaf scope; repo runner already uses `--isolate` everywhere it composes these files.
- Design exclusions unchanged: no slot-rendered rerun identity, no `no-model-request` matching clear, no gate/checker match-all, no writer or migration changes.
- `env`: none declared; `akrogon status` showed no `Missing:` lines.

## check.fix (2026-10-21): F1 criterion-5 claimed-dispatch proof

Review B's F1: done-criterion 5 needed a verified handoff rerun with an already-claimed dispatch record through pretool plus claimed-dispatch condition in both CLI paths. No product defect was demonstrated; this is missing criterion proof repaired by A under the check.repair handoff rule.

Commit `325740ab8` (test-only, `Test-Change:` trailers citing criterion 5):
- `pretool-skill.test.ts`: new case — pending entry for a handoff skill with `skill_dispatches[window_key]` claimed/completed, an older matching failure on the same handoff and an unrelated failure on another handoff. The next Skill call reconciles the pending entry record-less, clears only the matching failure, and the remaining unrelated failure blocks that spawn (exit 2 naming `sess-hclaim:tu-other`).
- `effort-evidence-reconcile.test.ts`: `seedDispatch` gained `claimed_at`/`completed_at` in the pending-entry clear case and the deferred rebuild clear case (claimed-dispatch condition in both CLI proofs).

Red-before proof on the committed test content: each case shown red under a deliberate break of its own clear call, reverted uncommitted —
- pretool site: `check f1-pretool-break3: 1` (`check-f1-pretool-break3-1792575497140-3728270.log`), restored green `check f1-pretool-green3: 0` (`check-f1-pretool-green3-1792575488048-3711767.log`). Earlier break runs `f1-pretool-break`/`break2` were on draft test versions.
- pending CLI site: `check f1-pending-break: 1` / `check f1-pending-green: 0`.
- deferred CLI site: `check f1-deferred-break: 1` / `check f1-deferred-green: 0`.

Rerun proofs after the repair (all inputs changed for the two edited files; earlier green kept for the other two):
- `check f1-full-proof: 0` (`check-f1-full-proof-1792575531580-3736112.log`): `bun test --isolate` on all four criterion files — 133 pass / 0 fail on head 325740ab8.
- `akrogon verify` on 325740ab8 → green (`check-cheap-1792575563957-3739703.log`).

No refresh was needed: `git fetch origin` shows main unchanged at AKROGON_BASE f963877cc; branch is 7 ahead / 0 behind.

## Unverified criteria

None. All 7 done-criteria green on the committed head via the corrected `--isolate` proof; C7-clearing sensitivity proven by deliberate break in plan.synthesis (`check-c7-clearing-break` log); criterion 5's claimed-dispatch condition proven by the check.fix cases above.
