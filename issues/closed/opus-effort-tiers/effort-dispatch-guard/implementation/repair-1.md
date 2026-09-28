# Repair brief 1: re-run match plus positional evidence (check.fix round 1)

## 1. Goal

Fix review-B F1 (re-run blocked by one-sided handoff normalization) and review-A F1 (positional skills lack launch-time pins), plus cheap Nits N2/N3 (B) and N1/N3 (A). Refines plan D5, D6, D7. No criteria weakened; AC3/AC4/AC5 gain cases.

## 2. Numbered acceptance criteria

1. An exact re-run with leading-slash handoff form (`/.spec/...` stored and invoked, same skill and phase) is allowed by the rule. Regression test added. (B-F1)
2. Inline positional pinned skill defers to `pending_inline_completions` and reconciles to `verified` with one completion; forked positional records guarded evidence (`verified` on matching transcript, `mismatch` + failure on wrong effort). Tests added. (A-F1)
3. Two sequential forked positional dispatches with identical args produce two evidence records; the second is not swallowed by the first's claimed record. Test added. (A-F1)
4. Reconcile treats a claimed-or-missing dispatch via the pruned path (direct evidence, no lost completion). Covered by criterion 3 plus existing tests staying green.
5. Never-closed intervals record `interval.end: null` even when a caller end was supplied; no test asserts otherwise. (A-N1)
6. The CLI rebuild path no longer takes pending inline completions mid-run; a pending entry that arrives mid-run is left for the next trigger. Existing reconcile tests green. (B-N2)
7. `validation.md` window-lifecycle sentence notes deferred inline completions close at reconcile. (B-N3)
8. A literal `lane: script` test proves assistant entries present means never `no-model-request`. (A-N3)
9. Full `hooks:verify`, `hooks:parity`, `contracts:verify`, `hooks:typecheck` green; checksums regenerated last; no new lint errors.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/effort-dispatch-guard/.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts`
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/effort-dispatch-guard/.claude/hooks/posttool/posttool-skill.ts`
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/effort-dispatch-guard/.claude/hooks/infrastructure/hook-state-tracking.ts`
- Pattern to copy: existing `normalizeRepoRelative` two-sided comparisons; `take*` atomic helpers.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/effort-dispatch-guard`. Edit only:

- `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts` — normalize both sides: `normalizeRepoRelative(invocation.handoffPath ?? '') !== normalizeRepoRelative(failure.handoff_path)`.
- `.claude/hooks/tests/effort-failures.test.ts` — leading-slash re-run allow case (criterion 1).
- `.claude/hooks/infrastructure/skill-registry.ts` — add `getSkillEffortPin(skillName: string): { model: string; effort: string } | null` reusing the module's frontmatter read; null when skill, file, or pin missing.
- `.claude/hooks/pretool/pretool-skill.ts` — replace local `effortPinFromFrontmatter` with `getSkillEffortPin` (same results; kills the second reader).
- `.claude/hooks/posttool/posttool-skill.ts` — sync deferral: `expected = dispatch?.expected_pin ?? (skillName ? getSkillEffortPin(skillName) : null)`; defer when attributable plus expected available. Fork receipt: pass `expected_pin: getSkillEffortPin(skillName) ?? undefined` into `bindDispatchAgent`.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `bindDispatchAgent` binding gains `expected_pin?`; set it on create and on existing-unclaimed mutate; when the existing record has `claimed_at`, replace with a fresh record (same window/session/skill/handoff, fresh `opened_at`, new agent binding, no claimed/completed).
- `.claude/hooks/pretool/pretool-skill.ts` `reconcileOneInline` and `.claude/hooks/scripts/effort-evidence-reconcile.ts` `reconcilePendingEntry` — pruned path when `dispatch === null || dispatch.claimed_at !== undefined`.
- `.claude/hooks/scripts/effort-evidence-reconcile.ts` main loop — delete the inner `takePendingInlineCompletion` block after `applyDeferredProgression` (criterion 6).
- `.claude/hooks/infrastructure/effort-evidence.ts` — `buildInlineEvidence` records `end: scanned.end` (drop the `?? callerEnd` fallback).
- `.claude/hooks/tests/posttool-skill.test.ts`, `subagent-stop-completion.test.ts` — positional cases (criteria 2, 3).
- `.claude/hooks/tests/effort-evidence.test.ts` — literal `lane: 'script'` entries test (criterion 8); update any open-interval non-null-end assertion to `null` (the corrected semantic; name it in the report).
- `.claude/docs/validation.md` — one-clause note on the window-close sentence (criterion 7).
- `.claude/hooks/checksums.json` — regenerate last.

Out of scope (decided, do not touch): review-B N1 (allow-record semantics stay) and review-A N2 (launch-failure blocking stays) — no code change.

## 5. Do-not, reasons and exceptions

- Do not weaken any existing assertion to green; update only the callerEnd-on-open assertion named above, which asserts the bug. Reason: repair must not hide regressions. Exception: return a mismatch with the failing output if another assertion legitimately conflicts.
- Do not add a second frontmatter-pin reader; use the one new helper everywhere. Reason: DRY. Exception: none.
- Do not touch `.claude/settings.json`, matchers, or pins. Reason: design exclusions. Exception: none.
- Do not change scope or an interface on conflict. Reason: plan is the contract. Exception: return a mismatch with evidence and the smallest brief correction.
- Restated: no weakening edits, one pin reader, no matcher/settings/pin edits, mismatch on conflict unless a revised brief authorizes it.

## 6. Ordered steps

1. Write the leading-slash re-run test first, watch it fail, then normalize both sides to green. Files plus criterion 1.
2. Add `getSkillEffortPin`, switch pretool and posttool to it, extend `bindDispatchAgent`, add the two reconcile claimed-guards. Files plus criteria 2-4.
3. Write positional tests (inline defer+verify, forked verified, forked mismatch, sequential-fork two records), watch fail, implement to green. Files plus criteria 2-4.
4. Apply the `scanned.end`-only change, the CLI take deletion, the lane test, and the doc clause. Files plus criteria 5-8.
5. Regenerate checksums, run typecheck, targeted tests, and the changed-test gate. Advisory size: about 12 files, under 30 turns.

## 7. Commands

```sh
export AKROGON_BASE=e0deac18aea800087cf1519a89e6496379fc2d34
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Targeted checks for this unit:

```sh
bun run hooks:typecheck
bun test ./.claude/hooks/tests/effort-failures.test.ts ./.claude/hooks/tests/effort-evidence.test.ts ./.claude/hooks/tests/posttool-skill.test.ts ./.claude/hooks/tests/subagent-stop-completion.test.ts ./.claude/hooks/tests/pretool-skill.test.ts
```

Run from the worktree root. Do not run the full suite.

## 8. Done-when, evidence and report

Done when criteria 1-9 hold with pasted output. Name any assertion updated for the corrected end-null semantic.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
