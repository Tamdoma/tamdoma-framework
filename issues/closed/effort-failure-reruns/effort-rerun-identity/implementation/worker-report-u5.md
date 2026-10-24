# Worker report U5: shared clear in effort-evidence-reconcile + recheck confirmation

## Summary

Verified rebuilds in effort-evidence-reconcile.ts now clear through the shared
rerun-identity pair `clearMatchingEffortFailures`; no-model-request arms keep
the own-id `clearEffortFailure`; the file header no longer claims "clears only
that dispatch_id's entry". The shared pair (effortFailureRerunMatch +
clearMatchingEffortFailures, exported via hook-state.ts) is present at HEAD.

## Changed files and reasons

- `.claude/hooks/scripts/effort-evidence-reconcile.ts` (owned path)
  - Header: "clears only that dispatch_id's effort_failures entry" -> "clears
    that dispatch_id's effort_failures entry plus every stored failure matching
    the shared rerun identity" (criterion 4).
  - Import: added `clearMatchingEffortFailures` to the hook-state import;
    `clearEffortFailure` retained for the no-model-request arms (criterion 3).
  - `reconcilePendingEntry`: verified arm runs
    `clearMatchingEffortFailures(dispatchId, entry.skill, phaseOf(entry.ctx.argsPath), entry.ctx.argsPath !== '' ? entry.ctx.argsPath : null)`;
    no-model-request keeps `clearEffortFailure(dispatchId)`. The
    reconcileBlocked check, its `blocked:` return, and the record-less
    sub-branch (no second clear) are unchanged (criterion 1).
  - `main` deferred branch: verified arm runs
    `clearMatchingEffortFailures(dispatchId, latest.skill, phaseOf(latest.handoff_path), latest.handoff_path)`;
    no-model-request keeps `clearEffortFailure(dispatchId)` (criterion 2).

## Recheck confirmation (D5)

`recheck-completion.ts` `replayDeferred` needs no change. Its verified drain
calls `completeDispatchResult(dispatch, {..., effortEvidence, recheck: true}, held)`
with a non-null dispatch and a defined `effortEvidence`, so the guard in
`skill-completion.ts` `completeDispatchResult` (line 216,
`ctx.recheck !== true || ctx.effortEvidence !== undefined`) runs
`recordEffortEvidence`, whose verified arm calls
`clearMatchingEffortFailures(dispatchId, dispatch.skill || skillName, phase, handoffPath)`
(skill-completion.ts:902). The shared clear is reached through the completer;
the outer `clearEffortFailure(dispatchId)` in `replayDeferred` is a no-op
subset and was left untouched per the do-not-edit rule.

## Tests run

All commands run under `akrogon run-check --name u5-reconcile` from the
worktree root:

1. `bun install --frozen-lockfile --backend=copyfile`
   check u5-reconcile: 0 .../check-u5-reconcile-1792574632438-3513381.log
2. `bun run hooks:typecheck` (tsc --noEmit -p tsconfig.hooks.json)
   check u5-reconcile: 0 .../check-u5-reconcile-1792574636476-3513566.log
3. `bun test ./.claude/hooks/tests/effort-evidence-reconcile.test.ts`
   11 pass, 0 fail, 81 expect() calls — including the two previously-red
   older-failure cases ("verified record-less pending rerun clears the older
   same-handoff failure only" and "a verified deferred rebuild clears the
   older same-handoff failure only").
   check u5-reconcile: 0 .../check-u5-reconcile-1792574638202-3513703.log

## Known limitations

None known.

## Unverified criteria

None. Criteria 1–5 verified by the diff and the three green checks above.
