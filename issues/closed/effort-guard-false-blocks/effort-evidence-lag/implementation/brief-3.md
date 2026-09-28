# Brief 3: mismatch-only failures, legacy unverified ignored, verified re-run retires deferred

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/effort-evidence-lag-u3`
Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/effort-guard-false-blocks/effort-evidence-lag/plan.md` (D4, D5)
Design: `/home/ivan/Work/infra/tamdoma/framework/issues/open/effort-guard-false-blocks/effort-evidence-lag/design.md` (skill-completion.ts, verification-gate-failure.ts, hook-state-tracking.ts)

## 1. Goal

Make `unverified` evidence hold only its own dispatch while `mismatch` keeps blocking later spawns (plan D4), and retire older deferred progressions when a verified re-run lands (plan D5).

## 2. Numbered acceptance criteria

1. `recordEffortEvidence` calls `setEffortFailure` only when `record.status === 'mismatch'`; unverified fork-with-log still defers progression, killed/no-log runs still return evidence-only.
2. The `verification-gate-failure` rule filters `listEffortFailures()` to `status === 'mismatch'` before matching and before building the block message; a pre-existing `unverified` entry allows an unrelated dispatch.
3. A verified completion takes (retires without applying) older `deferred_progressions` entries with the same skill, phase, and handoff path; `no-model-request` behavior is unchanged.
4. `effort-failures.test.ts` passes: unverified defers with no failure written, killed worker leaves only the evidence record, mismatch still writes and blocks, legacy unverified allows an unrelated spawn, and a sync-finished fork with an incomplete child transcript is followed by an allowed unrelated dispatch.
5. `subagent-stop-completion.test.ts` passes with the unverified cases (`effort-d`, `effort-e`, `effort-j`) asserting no failure written plus a killed-unverified-no-log leaves-only-evidence case.
6. `bun run hooks:typecheck` passes for the files this brief owns.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/hooks/posttool/skill-completion.ts` (killed branch `:113-121`, deferral `:144-146`, failure clear `:170-176`, `recordEffortEvidence` `:237-272`)
- `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts` (`:49-90`)
- `.claude/hooks/infrastructure/hook-state-tracking.ts` (`:463-521`, already imports `parseHandoffFile` and `normalizeRepoRelative`; no import cycle since `handoff.ts` imports only `paths`)
- `.claude/hooks/tests/effort-failures.test.ts` (rule tests `:198-295`, completion tests `:302-500`)
- `.claude/hooks/tests/subagent-stop-completion.test.ts` (`:1151-1210`)
- Copy this pattern: `clearMatchingEffortFailures` + `effortFailureRerunMatch` for the retire matching logic.

## 4. Change list and needed interfaces

Owned paths (no other files): `.claude/hooks/posttool/skill-completion.ts`, `.claude/hooks/infrastructure/hook-state-tracking.ts`, `.claude/hooks/infrastructure/hook-state.ts` (re-export only), `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts`, `.claude/hooks/tests/effort-failures.test.ts`, `.claude/hooks/tests/subagent-stop-completion.test.ts`. No prerequisites; later units consume the retire helper through `hook-state.ts`.

```ts
takeDeferredProgressionsForRerun(skill: string, phase: string, handoffPath: string | null, exceptDispatchId: string): number
// case-insensitive skill match; per-entry phase via parseHandoffFile(handoff_path)?.phase ?? 'direct-mode';
// handoff equality via normalizeRepoRelative; current dispatch excluded; returns retired count.
```

Edits: narrow the `:253` failure condition to `mismatch` only; filter rule entries to `mismatch` before match and message (keep the `EffortFailure` `'unverified'` variant for legacy state); add the helper next to `takeDeferredProgression` and call it in `skill-completion.ts` next to `clearMatchingEffortFailures` on `verified` only. Tests per criteria 4-5; the sync-fork-then-unrelated-dispatch test drives `completeDispatch` with an incomplete-transcript fork (no failure, deferred kept) and then runs the rule for an unrelated skill expecting zero blocks.

## 5. Do-not, reasons and exceptions

- Do not change `classifyEvidence`, evidence builders, the reconcile CLI, pretool, or preflight: other units own them. Exception is a revised brief from B.
- Do not narrow the `EffortFailure` status type or migrate existing state: legacy `unverified` entries must be ignored in place. Exception is a mismatch return with evidence.
- Do not make `no-model-request` write or clear failures: D5 pins its behavior unchanged.
- Do not regenerate `checksums.json`: B does that last after all units land.
- Return a mismatch with evidence to B instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. Restated: the exclusions hold because neighboring files belong to other units and the checksums step must stay last; only a revised brief from B lifts them.

## 6. Ordered steps

1. Read the section-3 files; edit the four source files per section 4 (criteria 1-3).
2. Update `effort-failures.test.ts`: run first to show the old unverified-failure assertions failing against the new code (red), then update plus add the sync-fork test and show green (criterion 4).
3. Update `subagent-stop-completion.test.ts` the same red-then-green way (criterion 5).
4. Run the section-7 commands; paste results in the report.

Advisory size: about 6 files and under 20 turns. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run in the worktree, in this order (`bun install` first, then targeted checks, then the regression net):

```bash
bun install
bun test --isolate ./.claude/hooks/tests/effort-failures.test.ts
bun test --isolate ./.claude/hooks/tests/subagent-stop-completion.test.ts
bun run hooks:typecheck
export AKROGON_BASE=fa6c347b1a36444e4028c8ff7c7aff413db8b30b
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

B runs the full suite separately; do not substitute it here.

## 8. Done-when, evidence and report

Done when criteria 1-6 hold with pasted command results. No end-to-end artifact is owed by this brief.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
