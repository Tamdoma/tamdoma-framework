# Brief 4: reconcile targets open obligations only, inline tests prove pending behavior

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/effort-evidence-lag-u4`
Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/effort-guard-false-blocks/effort-evidence-lag/plan.md` (D3, D5, D6)
Design: `/home/ivan/Work/infra/tamdoma/framework/issues/open/effort-guard-false-blocks/effort-evidence-lag/design.md` (effort-evidence-reconcile.ts, edge cases)

## 1. Goal

Retarget the reconcile CLI to open pending/deferred obligations with no-op on still-incomplete targets (plan D6), and prove the inline pending behavior plus evidence classification through tests (plan D3 test half, criterion 3/9 coverage).

## 2. Numbered acceptance criteria

1. The CLI target set is `pending_inline_completions` keys plus `deferred_progressions` keys; a cleared dispatch whose latest record is `unverified` with a truncated transcript is untouched and gains no failure.
2. A still-unverified target appends no evidence, writes no failure, keeps its pending/deferred entry, and reports `still-unverified`; running the CLI twice leaves the evidence file and hook state unchanged the second time.
3. Verified/`no-model-request` targets append once, clear the failure, and apply the deferred progression or pending inline completion exactly once; `mismatch` targets append plus write the failure; unclassifiable targets stay skipped.
4. A deferred dispatch retired by a verified re-run is not replayed by the CLI.
5. `posttool-skill.test.ts` passes: the never-closed-interval case asserts pending kept with no evidence and no failure; a pretool close with the closing entry absent leaves pending in place and a later call with the entry present completes exactly once (assert pending behavior only, not the admission decision).
6. `effort-evidence.test.ts` passes with the `2.1.279` mismatch, missing-model/effort/version fork mismatches, and the stale `waitForForkComplete` comment fixed.
7. `bun run hooks:typecheck` passes for the files this brief owns.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/hooks/scripts/effort-evidence-reconcile.ts` (full file, 248 lines)
- `.claude/hooks/tests/posttool-skill.test.ts` (`:100-280` harness, `:379-596` reconcile cases)
- `.claude/hooks/tests/effort-evidence.test.ts` (`:218-290` mismatch cases, `:292-340` wait comment)
- `.claude/hooks/infrastructure/hook-state.ts` (facade: `takeDeferredProgression`, `putDeferredProgression`, `appendEvidence` via effort-evidence)
- Copy this pattern: `posttool-skill.test.ts` `runReconcile` + `reconcileSummary` for the new CLI test file.

## 4. Change list and needed interfaces

Owned paths (no other files): `.claude/hooks/scripts/effort-evidence-reconcile.ts`, new `.claude/hooks/tests/effort-evidence-reconcile.test.ts`, `.claude/hooks/tests/posttool-skill.test.ts`, `.claude/hooks/tests/effort-evidence.test.ts`. Prerequisites landed: brief-1 (guard), brief-3 (completion + retire helper; use `takeDeferredProgressionsForRerun` or a verified `completeDispatch` to set up the retired-deferred case). No shared test resources.

Edits: `main` builds targets from the two open-entry maps instead of latest-`unverified` records; `writeFailure` returns unless `mismatch`; the pending-entry still-unverified path drops its `appendEvidence` and failure write; the deferred path appends only when the rebuilt record is verified/`no-model-request`/`mismatch` (unverified rebuild: no append, entry kept, `still-unverified`). Summary tokens unchanged. New test file seeds via `createTempProjectRoot` + in-process state/evidence writes and spawns the CLI with `TAMDOMA_TEST_SPEC_ROOT`, covering criteria 1-4. `effort-evidence.test.ts`: add missing-model and missing-version fork mismatch tests; fix the comment claiming unverified blocks later Skills. `effort-evidence.ts` itself is unchanged.

## 5. Do-not, reasons and exceptions

- Do not change `effort-evidence.ts` builders, `classifyEvidence`, `skill-completion.ts`, pretool, or the enforcement rule: owned elsewhere or pinned. Exception is a revised brief from B.
- Do not assert the admission decision in the entry-absent inline test: criterion 5 needs pending behavior only; the allow path belongs to the pretool unit. Exception is a mismatch return with evidence.
- Do not change summary token strings: existing assertions pin `still-unverified` and the status tokens.
- Do not regenerate `checksums.json`: B does that last after all units land.
- Return a mismatch with evidence to B instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. Restated: the exclusions hold because builders and hooks belong to other units and the checksums step must stay last; only a revised brief from B lifts them.

## 6. Ordered steps

1. Read the section-3 files; edit the reconcile CLI per section 4 (criteria 1-3).
2. Write the new CLI test file: run against the unmodified CLI first to show the cleared-dispatch and still-unverified cases failing (red), then show green with the new CLI (criteria 1-4).
3. Update `posttool-skill.test.ts` (criterion 5) and `effort-evidence.test.ts` (criterion 6) the same red-then-green way.
4. Run the section-7 commands; paste results in the report.

Advisory size: about 4 files and under 18 turns. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run in the worktree, in this order (`bun install` first, then targeted checks, then the regression net):

```bash
bun install
bun test --isolate ./.claude/hooks/tests/effort-evidence-reconcile.test.ts
bun test --isolate ./.claude/hooks/tests/posttool-skill.test.ts
bun test --isolate ./.claude/hooks/tests/effort-evidence.test.ts
bun run hooks:typecheck
export AKROGON_BASE=fa6c347b1a36444e4028c8ff7c7aff413db8b30b
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

B runs the full suite separately; do not substitute it here.

## 8. Done-when, evidence and report

Done when criteria 1-7 hold with pasted command results. No end-to-end artifact is owed by this brief.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
