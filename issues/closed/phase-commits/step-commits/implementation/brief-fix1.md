# Brief FIX1: gate commits on disposition, fix stale doc, harden paths

## 1. Goal

Repair review-A F1 (blocked disposition commits) and F2 (stale doc), plus
accepted nits B-N1 (frozen result) and B-N3 (literal pathspecs). Implements
the 2026-09-28 plan notes; no locked decision changes.

## 2. Numbered acceptance criteria

1. `processDirectSkillCompletion` evaluates `evaluateVerificationDisposition`
   before committing and skips the commit call entirely (key unmarked) when
   disposition is `blocked`.
2. `processVerifiedSkillCompletion` skips the commit call entirely when the
   already-evaluated disposition is `blocked`; position is still captured
   before `processProgression`, manual/user/system/unresolved skips stay.
3. Regression tests on real git in a temp repo with enabled config, driving
   the real `completeDispatch`: a blocked direct completion commits nothing
   (HEAD unchanged, `step_commits` lacks the key) and a passing direct
   control commits. A blueprint-path blocked case (e.g. handoff blueprint
   mismatch) is required too unless no cheap fixture exists, in which case
   record concrete blocker evidence as unverified.
4. Existing suites: update an assert only when the repair legitimately flips
   its behavior (blocked disposition evidenced, with a code comment citing
   F1). The source-shape pins (`hook-runtime-overhead` 2-call fail-open
   shape, `verification-gates` ordering/dispath pins) stay green without
   weakening: keep the helper name, try/catch call sites, and dispatch line.
5. `blueprint-call.md:44-45` no longer names a git signal or signal
   handling; it states the synchronous step commit at callee completion.
6. `UNCOMMITTED` can no longer be poisoned by a caller (freeze or fresh
   literals), with no behavior change.
7. Git pathspec args use the `:(literal)` prefix so exotic filenames
   (`[`, `*`) cannot over-match siblings; a bracket-filename regression case
   commits exactly the declared file.
8. Typecheck clean on touched files; section 7 passes. `checksums.json` is
   not touched (B regenerates last).

## 3. Read-first list

- This skill folder's `ponytail.md` (`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).
- `.claude/hooks/AREA.md`.
- Plan notes: `## Implementation notes (2026-09-28 repair round 1)` in
  `/home/ivan/Work/infra/tamdoma/framework/issues/open/phase-commits/step-commits/plan.md`.
- `.claude/hooks/posttool/skill-completion.ts`
  (`processDirectSkillCompletion`, `processVerifiedSkillCompletion`,
  `commitVerifiedStepOutputs`, `blueprintCommitPosition`).
- `.claude/hooks/posttool/posttool-core.ts:150-230`
  (`evaluateVerificationDisposition` blocked triggers: mismatch,
  deliverable-verification failure, shared-promotion failure).
- `.claude/hooks/infrastructure/deliverable-verification.ts` (cheapest
  direct-mode blocked trigger for AC3).
- `.claude/hooks/tests/step-commit.test.ts:1-100` (temp-repo + enabled-git
  isolation pattern to copy for AC3/AC7).
- `.claude/workflow/orchestrator/blueprint-call.md:38-48` (F2 lines).

## 4. Change list and needed interfaces

Owned paths: `posttool/skill-completion.ts`,
`orchestrator/blueprint-call.md`, `infrastructure/step-commit.ts`,
`tests/step-commit.test.ts` (extend), one new regression test file
(worker-named). Contingent (repair-flipped asserts only, each with F1
comment): the 9 U5 test files + `verification-gates.test.ts`.
Prerequisites: none (lane head has U1-U5 + B finale). No downstream.

Disposition type: `VerificationDisposition` (`'skip'|'blocked'|
'finalize-ready'`) in `posttool-core.ts`; gate is `!== 'blocked'`.

## 5. Do-not, reasons and exceptions

- Do not weaken any assert or source-shape pin. A flipped assert needs
  blocked-disposition evidence plus an F1 comment. Exception: none.
- Do not remove the `git add` before `commit --only` (review N1 is
  refuted in the plan notes: `--only` fails on untracked files).
  Exception: none.
- Do not change idempotency order (A-N2), add `step_commits` rotation
  (A-N3), or touch `checksums.json` (B regenerates). Exception: none.
- Do not touch `advance-phase.ts`, checkpoint, or progression logic; F1 is
  confined to the two completion functions. Exception: none.
- Do not change scope or an interface on conflict; return a mismatch with
  evidence to B instead. Exception: a revised brief from B authorizing it.
- Restated: disposition gate + doc + freeze + literal only, no weakening,
  add stays, no checksums; mismatch with evidence rather than scope drift,
  unless B revises this brief.

## 6. Ordered steps

1. `skill-completion.ts` (AC1, AC2): reorder direct path, gate both paths.
   Confirm the helper name, both try/catch sites, and the dispatch line are
   unchanged for the pins.
2. Regression tests (AC3, AC7): derive the blocked trigger from
   `deliverable-verification.ts` first; watch the blocked case fail-then-pass
   meaningful (red before the AC1 edit if reverted, green after).
3. `blueprint-call.md` (AC5), `step-commit.ts` freeze + literal (AC6, AC7).
4. Run the 9 U5 files + `verification-gates` + new/changed tests; convert
   only legitimately flipped asserts with F1 comments (AC4). Then typecheck
   and section 7 (AC8). About 7 paths, under 16 turns; beyond that return a
   mismatch with per-item status.

## 7. Commands

Run from the worktree root only:

```sh
bun install
AKROGON_BASE=ead88a1771f93144035299920451266ebdd3d63d bun run hooks:parity && AKROGON_BASE=ead88a1771f93144035299920451266ebdd3d63d bun run contracts:verify
```

Targeted evidence (development runs, not substitutes):
`bun test --isolate` on new/changed test files.

## 8. Done-when, evidence and report

Done when AC1-AC8 hold with pasted targeted + section 7 results. Commit
owned paths only. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
