---
plan: plan.synthesis
slot: A
phase: plan.synthesis
shape: serial-solo
---

# plan.synthesis — effort-from-transcript

## Scope

Trust the transcript only for effort evidence. Delete every host-payload
effort read (`hookEffortLevel`, `effortLevelOf`, `observed.hook_effort_level`,
`reason: 'hook-effort-mismatch'`, stored `effort_level` on held/suspended
stops), let a mismatch store the same deferred progression `unverified`
stores, delete the spawn-blocking `effort-failure` branch, and give both
re-reads (reconcile + `recheck-completion.ts`) a live-dispatch drain that
completes the held dispatch on `verified`.

Design decisions honored: 1a (hook level deleted everywhere), 2a
(cross-spawn block deleted), 3a (reconcile clears only on `verified`),
plus the 2026-11-22 correction: the mismatch stores a deferred
progression (the same one `unverified` stores), which reconcile already
targets — no new effort-failure target is added.

## Credentials

`akrogon status effort-from-transcript` prints no `Missing:` lines; the
design names no credentials. Nothing blocks.

## Read first

1. `.claude/hooks/infrastructure/effort-evidence.ts` — `buildForkEvidence`,
   `ForkObservationInput`, `collectObserved`, `waitForForkComplete`
2. `.claude/hooks/infrastructure/effort-guard.ts` — `classifyEvidence`,
   `EvidenceObserved`
3. `.claude/hooks/posttool/skill-completion.ts` — effort branch in the
   completer, `recordEvidence`, `effortEligible`, `completeDispatchResult`
4. `.claude/hooks/scripts/effort-evidence-reconcile.ts` —
   `applyDeferredProgression`, `rebuildInput`, `recordEffortEvidence`
5. `.claude/hooks/scripts/recheck-completion.ts` — `replayDeferred`
6. `.claude/hooks/infrastructure/hook-state-tracking.ts` —
   `clearEffortFailure`, `recordSuspendedStop`, `holdPendingStop`,
   `finalizeDispatch`, `replayCommand`; interfaces in `hook-state-core.ts`
   (`SuspendedStop`, `PendingSkillStop`, `DeferredProgression`,
   `hardBreakKey`, `effortProblemId`, `writeHardBreakFact`)
7. `.claude/hooks/posttool/{posttool-skill,posttool-taskstop-skill,subagentstop-skill}.ts`
   — the three payload readers
8. `.claude/hooks/tests/harness/{paged-prompt,ledger-transcripts}.ts` —
   transcript fixtures the criterion proofs reuse

Docs: `docs/reference-index.md` names none of the deleted terms (checked);
no doc file needs an edit for this leaf.

## Units

Serial-solo: one unit. Every wave would hold a single unit anyway — the
deletion, the deferral and the drain share `skill-completion.ts`,
`hook-state-*` and the same fixture files, so no wave of two is possible.
implement-issue's rule: A implements the plan itself, no workers.

### U1 — transcript-only effort evidence

Owned paths:
- `.claude/hooks/infrastructure/effort-guard.ts`
- `.claude/hooks/infrastructure/effort-evidence.ts`
- `.claude/hooks/infrastructure/hook-state-core.ts`
- `.claude/hooks/infrastructure/hook-state-tracking.ts`
- `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts`
- `.claude/hooks/posttool/{posttool-skill,posttool-taskstop-skill,subagentstop-skill,skill-completion}.ts`
- `.claude/hooks/scripts/{effort-evidence-reconcile,recheck-completion}.ts`
- test files listed under Verification (shared test resource: the
  `effort-evidence.jsonl` temp spec + `fixtures/effort-from-transcript/`)

Prerequisite: test commit `1e07af293a` (landed, red on main).

## Decisions

- **D1**: `applyDeferredProgression` drains live dispatches the same way
  for mismatch and unverified deferrals — one path, no per-reason branch.
- **D2**: `effortFailureRerunMatch` + `clearMatchingEffortFailures` stay;
  verified rerun still clears the matching failure. Only the cross-spawn
  block goes.
- **D3**: TaskStop writes no ledger stop, so its re-read uses the
  ledger-free `legacyTerminalEvidence` → transcript handback tail; the
  stored `last_assistant_message` on the deferred entry covers a
  plain-text tail for both stop kinds.
- **D4**: `seedMismatchDeferral` in the tests writes the
  `hook-effort-mismatch` reason by hand because the writers are deleted in
  the same commit; the drain side never re-reads `hook_effort_level`.
- **D5**: `DeferredProgression.last_assistant_message` is optional; stored
  `effort_level` on already-held stops is left unread (transient state,
  no migration).
- Rejected: keeping `hook_effort_level` in `observed` for debugging (the
  field is the bug's instrument); a separate mismatch-deferral kind (the
  same entry is what reconcile already drains).

## Edits

**`effort-guard.ts`**: delete `hookEffortLevel` from `EvidenceObserved`;
delete `hookOk` and the `hook-effort-mismatch` arm in `classifyEvidence`.

**`effort-evidence.ts`**: delete `ForkObservationInput.hookEffortLevel`;
drop `hook_effort_level` from `observed` in `buildForkEvidence` and the
hook arm of `mismatchReason`.

**`hook-state-core.ts`**: delete `effort_level` from `SuspendedStop`,
`PendingSkillStop` and the `Pick` shapes carrying it; add
`last_assistant_message?: string | null` to `DeferredProgression`.

**`hook-state-tracking.ts`**: drop `effort_level` in `holdPendingStop` and
`recordSuspendedStop` callers; in `clearEffortFailure` also
`delete state.hard_breaks?.[hardBreakKey('effort', phase, dispatchId, detail)]`
with the failure's own fields (import `hardBreakKey` beside `effortProblemId`).

**`skill-completion.ts`**: on `verdict.status === 'mismatch'` call
`putDeferredProgression(dispatchId, { skillName, logPath, handoff_path,
opened_at, last_assistant_message: verdict?.lastAssistantMessage ?? null })`
before `setEffortFailure`; the blocked notice reads
`EFFORT_MISMATCH — effort evidence mismatch (${verdict.reason}); recheck
with ${replayCommand(dispatch)}` (mismatch) / stays `EFFORT_UNVERIFIED`
for unverified; `clearMatchingEffortFailures` unchanged.

**`posttool-taskstop-skill.ts`**: delete `effortLevelOf` and its evidence
input line.

**`subagentstop-skill.ts`**: delete `effortLevelOf`, the `raw.effort.level`
read, `effort_level` in the `recordSuspendedStop` and `holdPendingStop`
payloads.

**`posttool-skill.ts`**: drop `effort_level` capture on held stops and the
`hookEffortLevel: held.effort_level ?? null` evidence input in the
early-stop drain.

**`verification-gate-failure.ts`**: delete the `effort-failure` branch
(`effortFailureRerunMatch`/`listEffortFailures` usage and block message).

**`effort-evidence-reconcile.ts`**: delete the `hook_effort_level` read in
`rebuildInput`; pass `lastAssistantMessage: deferred.last_assistant_message
?? existing` into `rebuildRecord`; in `applyDeferredProgression`, when
`resolveDispatchByWindowKey` finds the live dispatch, run the completer
drain (gate rerun + `completeDispatchResult` without `effortEvidence`) so
`verified` finalizes `completion_outcome: 'passed'`.

**`recheck-completion.ts`**: `replayDeferred` passes
`deferred.last_assistant_message` into `buildForkEvidence` for the
ledger-free (`legacyTerminalEvidence`) path; on `verified`, drain through
`applyDeferredProgression` instead of state deletion only.

## Criterion proofs

All run under `bun test --isolate` (the suite's own runner flag; plain
multi-file `bun test` shares module state). Size: seconds each. Rerun
trigger for criterion 1's fixture: a change to the classifier's field
contract, the delivery prompt format, or the record itself — the capture
command in `fixtures/effort-from-transcript/README.md` re-records it.

| # | Proof | Boundary | Before → after | Catches | Test | Command | Red shown |
|---|-------|----------|----------------|---------|------|---------|-----------|
| 1 | projection replays the real record | `posttool-taskstop-skill.ts` child spawn | `mismatch`+`effort_failures` → `verified`, none | hook level falsifying evidence | `effort-failures > the Buffalo run verifies…` | `check effort-c134-taskstop` log | red on main: `status: mismatch` |
| 2 | SubagentStop ignores payload level | `subagentstop-skill.ts` child spawn | `mismatch` → `verified` | same, SubagentStop path | `subagent-stop-completion > effort-hook-level` | `check effort-c2-subagentstop` log | red on main: `status: mismatch` |
| 3 | real mismatch still guarded + deferred | `completeDispatch` in-process | no deferral, `EFFORT_UNVERIFIED` notice → deferred entry + `EFFORT_MISMATCH` naming recheck | regression: mismatch no longer blocked; and the new deferral | `effort-failures > mismatch on transcript evidence defers…` | `check effort-c134-taskstop` log | red on main: deferred undefined |
| 4 | mismatch never gates a foreign spawn | `verification-gate-failure` rule | `blocks.length 1` → `0` | cross-spawn refusal returning | `verification-gate-failure > an effort mismatch failure allows an unrelated spawn` | `check effort-c134-taskstop` log | red on main: `blocks 1` |
| 5a | reconcile drains stored mismatch | `effort-evidence-reconcile.ts` CLI | `still-unverified`/hook re-mismatch → superseding `verified`, failure+fact+problem deleted, `passed` | reconcile unable to clear (the #822 stall) | `reconcile-effort-3` | `check effort-c156-rereads` log | red on main: rebuilt `mismatch` |
| 5b | printed recheck clears stored mismatch | `recheck-completion.ts` CLI | `no recorded stop for agent` refusal → `cli-replay` superseding `verified`, `passed` | TaskStop deferral unrecoverable (the #822 stall) | `reconcile-effort-4` | `check effort-c156-rereads` log | red on main: refusal, 1 record |
| 5·cond | still-wrong effort stays open | existing suite | unchanged | the drain clearing a real mismatch | `deferred dispatch rebuilding to mismatch appends and writes the failure` | same log | existing, green |
| 6 | stop message reaches rebuild | `rebuildRecord` input | `incomplete-transcript` → `verified` from stored message | final-reply worker staying `unverified` | `reconcile-effort-5` | `check effort-c156-rereads` log | red on main: 1 record |

Decision-condition checks (each traced where the decision's kept state
lives): D1 live-drain vs state-delete — proven by 5a's
`completion_outcome: 'passed'`; a drain that only deleted state leaves it
`blocked` (shown: main's deferral path). D3's non-ledger path — 5b runs
it verbatim from the printed command; a ledger-dependent re-read fails
`no recorded stop`. D5's field carrying — 6 fails without it. No
temporary edits were needed: the violation each condition guards is the
current `main` code, and every red output above is that violation's own
failing run.

## Verification

```
bun test --isolate ./.claude/hooks/tests/effort-failures.test.ts \
  ./.claude/hooks/tests/effort-evidence-reconcile.test.ts \
  ./.claude/hooks/tests/subagent-stop-completion.test.ts
bun run hooks:typecheck
bun run hooks:verify   # core: typecheck + selftest + parity + contracts
```

Brief names no whole-suite run beyond the leaf's tests and `checks`; the
suite run above covers the touched files.

## Fixture

`fixtures/effort-from-transcript/` — `capture-projection.ts` redaction
script, `buffalo-taskstop.jsonl` (283-entry projection of the real
`8e7cf6e0` fork transcript: fields kept, all text blanked, the prompt's
10 `tamdoma-context` fingerprints rewritten to `length=0` with the empty
sha256 so context delivery still verifies), `README.md` with the exact
capture command and re-record triggers.

## Red evidence (kept logs)

- `check effort-c134-taskstop: 1 …/check-effort-c134-taskstop-1795363084437-2174911.log`
  — criteria 1, 3, 4 red on main
- `check effort-c156-rereads: 1 …/check-effort-c156-rereads-1795363093587-2184408.log`
  — criteria 5, 6 red on main
- `check effort-c2-subagentstop: 1 …/check-effort-c2-subagentstop-1795363104905-2190536.log`
  — criterion 2 red on main
- `check effort-typecheck: 0 …/check-effort-typecheck-1795363124994-2213639.log`
  — test commit typechecks clean

## Limitations kept

Stored `effort_level` on pre-existing held/suspended stops is abandoned,
not migrated (transient state). The `effort_level` read of
`raw.effort.level` disappears in the same commit as its writers, so a
stop fired mid-upgrade holds a dead field harmlessly.

## Implementation notes

- 2026-11-22: Criterion 5 requires the same dispatch and a linked superseding record. Use the retained attempt identity for gate execution and completion, and link the printed recheck's new evidence to the prior record.
