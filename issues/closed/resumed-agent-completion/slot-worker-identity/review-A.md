# Review A: slot-worker-identity

Base: `8a80781b4` (merge-base with `origin/main`); reviewed head: `7227380b25a0a4881a7a047c923ffb7cce9807a7` (2 commits: test-first `eb8f1abd4`, product `7227380b2`).

## Findings

None. No Fix, no Nit.

## Evidence

**Decisions vs diff.** D1: `resolveDispatchIdentity(invokedSkill, source: ParsedHandoff | string | null)` reads `handoff.skill` only; null/missing-file/empty-skill fall back to `invokedSkill` (`hook-state-tracking.ts:548`). All five call sites feed the handoff they hold: `skill-completion.ts:209` `handoff ?? dispatch?.handoff_path`, `handoff-schema.ts:50` and `phase-sequence.ts:74` `invocation.handoff ?? invocation.handoffPath`, `pretool-skill.ts:154` and `effort-evidence-reconcile.ts:101` `ctx.argsPath`. `recheck-completion.ts` unchanged per D3 — its replay reaches the new resolver through `completeDispatchResult`. Grep shows no old-signature callers. D2: `SlotDispatch.worker` removed; grep of `slot_dispatches` outside tests touches only `hook-state-core.ts`/`hook-state-tracking.ts` — no `.worker` reader remains. D4: sessionless slot dispatch now refused `slot-unattributable` at `pretool-skill.ts runAdmission` before the claim block; `parseHandoffFile` returns null on unreadable paths so empty `argsPath` sources resolve to the slot name safely. D5 contract test present.

**Done-criteria.** C1/C2 red on the merge-base `8a80781b4` (reverified this pass in a temp worktree with the head test file: C1 `blocked` `LOG_FACTS_UNRESOLVED` naming `meta-batch-slot-1` vs `write-batch`; C2 recheck reports unresolved), green on head — `implementation/check-c1-resumed-completion-1792571532063-2626025.log`, `check-c2-recheck-worker-1792571535094-2631615.log`. C3 green head and base as expected (contract guard): `check-c3-same-skill-1792571537725-2635183.log`. C4 green: `check-c4-claim-cap-1792571541037-2637613.log`.

**Checks.** `akrogon verify` receipt green on `7227380b2`: `implementation/check-cheap-1792571576124-2642413.log`. One inconsistent check recorded in `implementation/report.md` (pre-rebase flake `block-ledger-write-failed`, retried green — both logs kept).

**Tests vs criteria.** All criteria carry a real-boundary proof through the real `completeDispatchResult` path and a spawned `recheck-completion.ts`. Deleted assertions (`worker preserved`, `worker recorded`) are cited to D2's field removal in the `Test-Change:` trailers. `pathsFor` fixture change routes logs under the worker dir, matching the shape the completer asserts.

**Docs/index.** No doc names `slot_dispatches` or `resolveDispatchIdentity`; `git grep` in `docs/` empty. `.claude/hooks/AREA.md` describes surfaces generically — no documented behavior changed, no pointers died.

## Verdict: ready
