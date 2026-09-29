# Brief U2: commit call sites (completion, advance, checkpoint)

## 1. Goal

Plan D5 + D6 (verified-only gate). Invoke U1's `commitStepOutputs` from the
shared claimed completion path, `advance-phase.ts`, and checkpoint approval,
and delete the queue-signal emitters it replaces.

## 2. Numbered acceptance criteria

1. `completeDispatch` calls `commitStepOutputs` exactly once per verified
   completion: inside `if (logPath && failureEvidence === null)` and only
   when `effortEligible`, before `processVerifiedSkillCompletion`, wrapped in
   try/catch that logs a warning and continues (fail-open).
2. Killed runs, residue/HALT/failed evidence, failed verification gates, and
   guarded-but-unverified effort never reach the commit call.
3. Manual/internal skills (case-insensitive) and blueprint phases whose actor
   resolves to user/system skip the commit call; everything else verified
   commits.
4. Blueprint position is captured before progression: `readEffectivePhaseSnapshot`
   resolved + `handoff.phase` matched gives 1-based index/total and blueprint;
   blueprint mode without a resolved position skips the commit; direct mode
   passes blueprint null and the skill as step.
5. Dispatch key is `dispatch:<window_key>:<opened_at>`; null-dispatch
   completions use `inline:<argsPath>:<opened_at ?? 'none'>`. Outputs come
   from `resolveStepOutputs(handoff)`.
6. `advance-phase.ts` commits once on `advanced` only (never on
   cohort-waiting/already-left/refused) with the closing phase's index/total
   captured in `decide()` and key `phase:<blueprint>:<from>:<enteredAt>`.
   Manifest closes pass unit files (manifest `path` entries resolved under the
   manifest outdir, repo-relative); gate closes pass
   `resolveStepOutputs(gateHandoff)`.
7. Checkpoint approval commits once per cleared gate with key
   `phase:<blueprint>:<phase>:<enteredAt>` and outputs resolved from the
   latest completed dispatch record for that blueprint+phase before its
   records are deleted; no record found means empty outputs (log line, no
   commit, still approved).
8. `posttool-core.ts` loses `emitBlueprintGitSignals`/`emitDirectGitSignals`
   and their call sites plus the `git-signals` import; `posttool-skill.ts`
   loses the `drainQueue` import and drain block (still `exitAllow`s).
   Progression behavior is otherwise unchanged.
9. No `git-signals` import remains in the 5 touched files; typecheck clean on
   touched files; section 7 passes.

## 3. Read-first list

- This skill folder's `ponytail.md` (`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).
- `.claude/hooks/AREA.md`.
- `.claude/hooks/posttool/skill-completion.ts:87-155` (verified branch; the
  one insertion point covering inline, forked, TaskStop, SubagentStop, and
  both inline reconciles).
- `.claude/hooks/posttool/posttool-core.ts:118-160,340-360`
  (emitters to delete; `skipsDeliverableVerification` manual/user/system rule
  to mirror; `resolvePhaseActor` import source `phase-actor.ts`).
- `.claude/workflow/scripts/advance-phase.ts` `decide()` return sites and
  `main()` `advanced` arm; reuse `resolveManifestOutdir`, `path.relative(
  repoRoot(), abs)` for repo-relative outputs.
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` approve path
  (capture outputs inside the `withProgression` callback before
  `deleteBlueprintPhaseRecords`, commit after, where the current git signals
  run).
- U1's landed `.claude/hooks/infrastructure/step-commit.ts` (exact import
  names; do not re-derive them).

## 4. Change list and needed interfaces

Owned paths: `posttool/skill-completion.ts`, `posttool/posttool-core.ts`,
`posttool/posttool-skill.ts`, `workflow/scripts/advance-phase.ts`,
`infrastructure/hook-state-checkpoint.ts`. Prerequisites: U1 landed.
Downstream: U3 deletes the now-unused git modules; U5 migrates tests.

U1 interface (verify names against the landed file on arrival):
`commitStepOutputs({blueprint, skill, step, index, total, outputPaths,
commitKey})`, `resolveStepOutputs(handoff)`. Marking is inside
`commitStepOutputs`; never call `tryMarkStepCommitted` directly.

`AdvanceDecision` gains commit fields on the `advanced` variant only
(`commitIndex, commitTotal, commitOutputs: string[], commitKey`); the
checkpoint result carries `commitOutputs` + `commitKey` the same way.

## 5. Do-not, reasons and exceptions

- Do not change phase advancement rules or gate semantics. Only the git
  side-effect changes. Exception: none.
- Do not touch `subagentstop-skill.ts`, `posttool-taskstop-skill.ts`,
  `pretool-skill.ts`, or `effort-evidence-reconcile.ts`; the shared path
  covers them. Exception: none.
- Do not delete `git-signals.ts`/`git-messages.ts`/`git-executor.ts` yet;
  U3 owns deletions. Exception: none.
- Do not touch `settings.json` (no budget change), `checksums.json`
  (B regenerates last), or any test. Exception: none.
- Do not change scope or an interface on conflict; return a mismatch with
  evidence to B instead. Exception: a revised brief from B authorizing it.
- Restated: call sites only, advancement untouched, no deletions, no tests,
  no checksums; mismatch with evidence rather than scope drift, unless B
  revises this brief.

## 6. Ordered steps

1. `skill-completion.ts` (AC1-AC5): capture position/outputs/key, manual +
   actor skip, try/catch commit before progression.
2. `posttool-core.ts` + `posttool-skill.ts` (AC8): delete emitters, call
   sites, drain block, imports. Keep all emits and `exitAllow` behavior.
3. `advance-phase.ts` (AC6): extend decision, capture in `decide()`, commit
   in `main()` `advanced` arm in try/catch.
4. `hook-state-checkpoint.ts` (AC7): capture before record deletion, commit
   after in try/catch.
5. Verify: grep shows no `git-signals` in touched files; typecheck clean on
   touched files (confirm `advance-phase.ts` is inside `tsconfig.hooks.json`;
   if not, at least `bun build <file> --external bun` transpiles); then
   section 7. About 5 files, under 14 turns; beyond that return a mismatch.
   (Selftest stays red until U4/U5; do not chase it.)

## 7. Commands

Run from the worktree root only:

```sh
bun install
AKROGON_BASE=ead88a1771f93144035299920451266ebdd3d63d bun run hooks:parity && AKROGON_BASE=ead88a1771f93144035299920451266ebdd3d63d bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when AC1-AC9 hold and section 7 passes. Commit only the 5 owned paths.
Name the exact skip/verified branches and the fail-open wrappers in the
report. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
