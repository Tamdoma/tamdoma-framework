# Review B: effort-dispatch-guard

Base: `e0deac18a`. Reviewed head: `d17c51460`. Blind review, no peer contact. `debate: no`, so no position or rebuttal docs expected. No `AREA.md` in the 27-file diff, so no area-path audit applies. Worktree left clean (a checksums regeneration I ran for verification touched only the `_generated` timestamp and was restored).

## Verification evidence

- Read plan (with 2026-09-23 implementation notes), design, and implementation report, then the full diff base to head.
- Reproduced F1 with a scratch script (temp spec root, since removed): failure stored with `handoff_path: /.spec/orchestrator/handoffs/x.json`, rule invoked with the identical path, same skill and phase → `[tamdoma][BLOCK][effort-failure]`, spawn blocked. Same script with `.spec/...` form on both sides → allowed. Cause isolated to one-sided normalization.
- Confirmed all 8 `bun run lint` errors are pre-existing (the one in a touched file is on a line byte-identical at HEAD; 0 errors in the 8 new files). Did not rerun the full suite: the report's evidence is complete and no code changed since, so a rerun adds nothing.
- Confirmed exclusions hold: no `.claude/settings.json` change, no Read/Write/Bash matcher changes, no settings writes, no pin/generator edits, no `write-satellite-content` or UserPromptSubmit changes, no `issues/` files on the branch. Checksums cover all touched hook files (`scripts/` CLIs are outside the generator's established scope) and all 228 hashes match the tree.
- Confirmed no mocks of units under test in new or extended tests.

## Findings

### F1: effort-failure re-run is blocked when the handoff path uses the standard leading-slash form

`isEffortFailureRerun` in `verification-gate-failure.ts` normalizes only the invocation side (`normalizeRepoRelative(invocation.handoffPath)`) but compares against the stored `failure.handoff_path` raw. `dispatch.handoff_path` is stored raw (`buildDeclaredOutputAuthority` keeps `handoffPath` as given), and real Skill args use the leading-slash form (`/.spec/...`, as in baseline fixtures and live handoffs). Normalizing `/.spec/x` yields `.spec/x`, which never equals the stored `/.spec/x`, so an exact re-run is blocked by its own failure. AC5 requires "a re-run of the failed dispatch's skill and phase is allowed through". Impact is severe: a `mismatch` failure defers nothing and reconcile only upgrades `unverified`, so the re-run lane is the sole recovery path; with standard-form paths it deadlocks into a permanent spawn block. The existing test missed it because fixtures use `.spec/...` on both sides, where normalization is identity. Fix: normalize both sides of the comparison, and add a leading-slash re-run case.

### N1: guard allow records are skipped when the resume gate or log-collision check blocks

The allow decision is appended after slot claim, so a dispatch the guard evaluated as allow but the resume gate or DONE-log check blocks exits with no decision record, while an enforcement-blocked dispatch (same guard outcome) does leave one. The design says every guard decision is appended. No acceptance criterion requires the missing records, and recording allows only for dispatches that proceed is arguably the better semantic, but the log is not a complete record of guard evaluations as written.

### N2: reconcile rebuild path can append a spurious unverified record in a concurrent CLI-vs-hook race

In `effort-evidence-reconcile.ts`, after a verified rebuild clears the failure, the inner `takePendingInlineCompletion` (only reachable if a pending entry appeared after the CLI's snapshot read) completes it via `completeDispatch` without `effortEvidence`, which appends an `unverified/missing-evidence-input` record and re-sets the just-cleared failure. Single-process runs never hit it, and it self-heals on the next CLI run, but the defensive take does more harm than the race it guards; consider passing the rebuilt evidence or dropping it.

### N3: validation.md window-lifecycle sentence is now approximate for deferred inline dispatches

`.claude/docs/validation.md:67` says declared-output windows "close at PostToolUse completion". For deferred inline dispatches the window now stays open past PostToolUse and closes at reconcile-triggered completion. The normative claims (keying, authorization semantics, expiry) still hold; a one-clause clarification would keep the descriptive sentence accurate.

## Verdict

`fix`. F1 is wrong behavior against AC5 with a reproduced defect; N1-N3 are non-blocking.

## Pass note: worktree branch interference (2026-09-23)

During this review the worktree was found on foreign branch `test/test-reconcile-worker` instead of `effort-dispatch-guard`. Reflog showed a checkout to that branch at 16:29 local, mid-implementation, so the implementation commit landed on the wrong branch and the leaf branch still pointed at base. A later `git reset` from an unknown actor also ran mid-review. I restored `effort-dispatch-guard` to `d17c51460`, returned `test/test-reconcile-worker` to `e0deac18a` (its tip was solely my commit; nothing of its own was lost), and re-verified a clean tree before the verdict call. Repair and merge must confirm the leaf branch still points at the reviewed head.
