# Brief 2: pretool drops the version read, inline close reads once, baseline loses transcripts

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/effort-evidence-lag-u2`
Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/effort-guard-false-blocks/effort-evidence-lag/plan.md` (D1, D3, D8)
Design: `/home/ivan/Work/infra/tamdoma/framework/issues/open/effort-guard-false-blocks/effort-evidence-lag/design.md` (pretool-skill.ts, baseline fixture)

## 1. Goal

Remove the running-version read from the pretool dispatch path (plan D1), make the inline-interval close a single read with no wait (plan D3), and strip the transcript fixtures from the two baseline slot cases (plan D8).

## 2. Numbered acceptance criteria

1. `pretool-skill.ts` imports nothing from `transcript-host`, calls no `findRunningVersion`, passes no `runningVersion` to `evaluateDispatch`, and `GUARD_FIX_LINES` has no host-version entries.
2. The guard runs on `sessionId` + `toolUseId` without requiring `transcript_path`; a dispatch whose transcript lacks the gated call's entry is allowed and records no block, and a missing transcript file is also allowed.
3. `reconcileOneInline` reads `findInlineInterval` once and returns leaving the entry pending when `interval.end` is null; `INLINE_RECONCILE_WAIT_MS`, `INLINE_RECONCILE_POLL_MS`, and the unused `sleepSync` are gone.
4. The pruned-dispatch branch calls `setEffortFailure` only when `record.status === 'mismatch'`; unverified persists evidence only.
5. Baseline cases `allowed_slot_dispatch_writes_record` and `blocked_occupied_slot` carry no `transcript_path` input and no transcript `repo_files`, and `hooks:parity` passes.
6. `pretool-skill.test.ts` passes with the below-floor and unknown block tests replaced by the criterion-2 allow tests; env/cap/slot block tests and the allow-decision record test are unchanged in behavior.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/hooks/pretool/pretool-skill.ts` (`GUARD_FIX_LINES` `:72-80`, `reconcileOneInline` `:98-164`, `buildGuardContext` `:179-204`, guard call `:238-265`)
- `.claude/hooks/infrastructure/effort-guard.ts` (new `GuardReason`/`EvaluateInput` shapes from the landed guard unit)
- `.claude/hooks/tests/pretool-skill.test.ts` (guard harness `:371-460`, guard cases `:736-830`)
- `.claude/hooks/tests/harness/fixtures/pretool-skill-baseline.json` (slot cases near `:122-226`)
- Copy this pattern: `runAdmission`'s existing block/allow decision records; keep their fields identical apart from the removed reasons.

## 4. Change list and needed interfaces

Owned paths (no other files): `.claude/hooks/pretool/pretool-skill.ts`, `.claude/hooks/tests/pretool-skill.test.ts`, `.claude/hooks/tests/harness/fixtures/pretool-skill-baseline.json`. Prerequisite landed: brief-1 (guard shapes, transcript-host deleted). No shared test resources.

```ts
interface GuardContext {
  sessionId: string; toolUseId: string; // transcriptPath deleted
  workerName: string | null; expectedPin: EffortPin | null; slotPin: EffortPin | null;
}
```

Edits: drop the `:35` import, the `:73-74` fix lines, the `:240` version call and the `runningVersion` argument; `buildGuardContext` requires only `sessionId` + `toolUseId` ( Rewrite its stale comment); `reconcileOneInline` becomes a single `findInlineInterval` read with early return on null end; delete the two wait constants and `sleepSync`; pruned branch writes the failure only on `mismatch`. Tests: replace the two host-version block tests with allow tests (transcript with a non-matching entry; nonexistent transcript path); keep the other guard tests. Baseline: delete the `transcript_path` inputs and transcript `repo_files` entries in the two slot cases only.

## 5. Do-not, reasons and exceptions

- Do not change `effort-guard.ts`, the reconcile CLI, `skill-completion.ts`, or any enforcement rule: other units own them. Exception is a revised brief from B.
- Do not change the remaining `GUARD_FIX_LINES` texts, decision-record fields, or slot-claim behavior: the untouched tests pin them. Exception is a mismatch return with evidence.
- Do not touch other baseline cases or add new ones: D8 scopes the fixture change to the two slot cases.
- Do not regenerate `checksums.json`: B does that last after all units land.
- Return a mismatch with evidence to B instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. Restated: the exclusions hold because other units own the neighboring files and the checksums step must stay last; only a revised brief from B lifts them.

## 6. Ordered steps

1. Read the section-3 files; edit `pretool-skill.ts` per section 4 (criteria 1-4).
2. Update `pretool-skill.test.ts`: run the file first to show the old host-version tests failing against the new code (red), then replace them with the allow tests and show green (criterion 6).
3. Strip the two baseline slot cases per section 4 and run `hooks:parity` (criterion 5).
4. Run the section-7 commands; paste results in the report.

Advisory size: about 3 files and under 14 turns. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run in the worktree, in this order (`bun install` first, then targeted checks, then the regression net):

```bash
bun install
bun test --isolate ./.claude/hooks/tests/pretool-skill.test.ts
git grep -n "findRunningVersion|transcript-host|host-version-unknown|INLINE_RECONCILE_WAIT_MS" -- .claude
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
