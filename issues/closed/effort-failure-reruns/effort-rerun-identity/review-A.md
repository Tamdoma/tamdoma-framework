# Review A: effort-rerun-identity

Base reviewed: f963877cc5f7822da2b1eee8372788fafb7a30b2 (AKROGON_BASE)
Head reviewed: 3dae6a765656ee61587c31d75af3b1a8b9d76452 (branch effort-rerun-identity, 6 commits ahead)

## Evidence

- Full diff `f963877cc..HEAD` inspected: 6 product files (+~110/-55 net) and 4 test files. Judged against brief done-criteria 1–7, design standing decisions D1–D7, and plan.md's wave map.
- Report: `implementation/report.md` — criteria proofs cite `bun test --isolate` on the four test files (132 pass / 0 fail) and `akrogon verify` green on 3dae6a765 (receipt log `implementation/check-cheap-1792574932738-3540479.log`).
- Proof-command correction (un-isolated 4-file run → `bun test --isolate`): judged under the plan.synthesis proof-command rule. Same tests and cases; the `--isolate` form is the repo's configured runner semantics (`hooks:selftest`, `hooks:parity` use it); the composed-run failure reproduced identically on a detached base worktree with the OLD test files, so the flake is a pre-existing cross-file state leak, not leaf-caused; deliberate-break sensitivity held (the criterion reds were shown on base — the original red runs were already effectively one file per run, so every criterion was proven red in an isolated-equivalent run). Correction accepted.
- Spot checks of live surfaces: `phaseOf` in effort-evidence-reconcile.ts; `reconcileBlocked` ordering (cleared own-failure no longer self-blocks progression — matches pre-change ordering); `clearEffortFailure(dispatchId)` call sites in recheck-completion.ts (verified drain reaches `recordEffortEvidence` via `completeDispatchResult` — D5 confirmed); `argumentKind === null` emits registry WARN + selftest FAIL, so the predicate's null-as-non-handoff arm matches repo semantics; no other `status === 'verified'` resolution site exists outside the four changed clear sites.
- Doc surfaces: `.claude/hooks/AREA.md` (only file in the touched dirs) names no effort-failure behavior claim that changed; header comments updated in rule and reconcile files. No documented behavior changed beyond the intended rule/reconcile descriptions.

## Fix / Nit judgment against the criteria

- Criteria 1, 2 (admission at least one): `entries.some` + shared predicate; new cases cover both-handoffs, third-handoff, other-phase, other-skill blocking with both ids listed.
- Criterion 3 (verified rerun clears only matching failure, respelled path): `clearMatchingEffortFailures` in `recordEffortEvidence`; respelled-path and mismatch-rerun tests pass.
- Criterion 4 (positional, record-less inline): predicate skips path arm for `argumentKind !== 'handoff'`; record-less pretool branch clears on `verified` only. New positional fixture mirrors `admin-*` shape.
- Criterion 5 (claimed/pruned record): pretool `reconcileOneInline` + reconcile pending entry + deferred arm all run the shared clear on verified; covered by three new tests.
- Criterion 6 (#324 phase-close): new phase-advance test drives real `advance-phase.ts` CLI twice — refusal naming remaining failure, then `p1 -> p2`.
- Criterion 7 (recorded path vs no-path rerun): predicate requires non-null equal normalized path on both arms; covered at admission and clearing.
- `no-model-request` keeps own-id `clearEffortFailure` at both reconcile sites and pretool — exclusion honored.
- Repointed positional admission case (`dev-a` → `POS_SKILL`): expectation change with cited source (design rerun-identity decision; under the new semantics a handoff-kind failure storing raw args is a false expectation — the same rerun could not have cleared it). Trailer cites it.
- Minor redundancies noted but below Nit bar: redundant own-id `clearEffortFailure` before `completeDispatch` in `reconcilePendingEntry` (pre-existing shape, idempotent); `phaseOf` degrade-to-direct-mode on an absent handoff file is the same fallback the failure writer itself uses, so keying is consistent.

## Verdict

`ready`. No Fixes, no Nits.

## Verification cited

- `check criteria-proof` corrected form: 132 pass / 0 fail on head (report.md; run under lane worktree).
- `verify cheap: 0` on 3dae6a765 — `implementation/check-cheap-1792574932738-3540479.log`.
- Red proofs on main recorded in plan.md; deliberate-break log `check-c7-clearing-break-1792574048933-3491248.log`.
