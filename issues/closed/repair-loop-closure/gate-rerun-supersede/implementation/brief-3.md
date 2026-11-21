# Brief 3 — unit U1: repairAcceptedByGateRerun + boundGateRepairs in advance-phase.ts (gate-rerun-supersede)

Worktree: /home/ivan/.akrogon/worktrees/framework/gate-rerun-supersede-u1 (detached at leaf HEAD 895cb24353 — includes the U2 and U3 commits)

## 1. Goal

Plan decisions D1 + D2 + D5: a failed repair-lane dispatch record is superseded by a later clean rerun of the gate that issued its repairs, so `advance-phase.ts --gate-handoff <rerun>` advances with no operator answer, and nothing else closes.

## 2. Numbered acceptance criteria

All criteria are proven by the already-committed tests in `.claude/hooks/tests/failure-path-close.test.ts` (8 tests named `gate: ...` at the file end). The whole file must go green, in particular:

1. `gate: a clean rerun of the issuing gate supersedes a failed repair record after recheck` — advances, `residue_acceptances` stays empty.
2. `gate: a split-envelope repair record closes on the rerun that shared its receipt folder` and `gate: an unsplit-envelope repair record closes on the rerun that overwrote repairs.json` — advance (these depend on the batch-lane frozen-copy change that has already landed on your base).
3. Refusal battery stays refused: rerun that still lists repairs; rerun over different scope or route; later success of a different producer; candidate whose parsed handoff is null; repair record whose `manifest_path` is not a frozen copy; unresolved hard break on the failed record (refusal message must contain `hard-break` — it comes from the triage path, meaning the gate-rule loop must let the failed record through via supersession while the hard-break triage line still refuses).
4. `bun run hooks:typecheck` clean. No other test file may regress (the C4 stamp fix is already on your base; do not touch it).

## 3. Read-first list

- `.claude/workflow/scripts/advance-phase.ts`:
  - `recordSuperseded` (~L347) — insert the new call after the `liveHit` early return, before the `attempt_records` scan.
  - `isRepairRecord` (~L328) — repair record = view with non-null `repairs_envelope`.
  - `checkGateRule` (~L681) — the inline repairs.json scan (~L713-740) is the code to extract.
  - `repairsEnvelopeFor`, `viewFor`, `HandoffView`, `candidateClear`, `sameBlueprintIdentity`, `parseHandoffFile` — existing helpers; reuse, don't reimplement.
  - `triageRefusals` (~L882) — its `replaced` set already calls `recordSuperseded`, so your new path automatically marks superseded repair records' leftovers stale. No change needed there; verify by test.
  - `supersededWindows` (~L773) — repair records have `units.length === 0` via their handoff items? VERIFY: emitted repair handoffs carry `work.items` with `unit_id`s, so they DO have units; check whether `unitsProvenComplete` picks them up too (harmless either way — recordSuperseded covers them).
- `.claude/hooks/infrastructure/residue-triage.ts` — `candidateClear` signature (~L711): `candidateClear(state, { key, log_path, opened_at, completed_at?, failure_evidence?, completion_outcome? }, fresh)`.
- `.claude/hooks/infrastructure/handoff*.ts` — `parseHandoffFile`, `ParsedHandoff` (has `.id`, `.skill`, `.scope`, `.route`, `.inputs`, `.outputs`, `.phase`, `.blueprint`, `.mode`).
- `.claude/skills/_shared/scripts/gate-repairs.ts` — `gateReceiptDirs(handoff, phaseOutputs)` and `GateHandoffLike`; `parseRepairsEnvelope` in `repairs-envelope.ts`.
- `.claude/hooks/tests/failure-path-close.test.ts` — the 8 `gate: ...` tests plus `seedFailedRepair`/`seedGate`/`stageRepair`/`writeEnvelope` helpers at the end are the contract; read them fully.
- `ponytail.md` in the implement-issue skill folder.

## 4. Change list and needed interfaces

Exactly one file: `.claude/workflow/scripts/advance-phase.ts`.

D2 — extract `boundGateRepairs` from `checkGateRule` verbatim (keep `parseHandoffFile` for phaseOutputs, `gateReceiptDirs`, the `gate_handoff_id` match):

```ts
function boundGateRepairs(handoff: ParsedHandoff): {
  found: { path: string; envelope: RepairsEnvelope } | null;
  tried: string[];
} {
  let found: { path: string; envelope: RepairsEnvelope } | null = null;
  const tried: string[] = [];
  const phaseHandoffPath = handoff.inputs?.phase_handoff_path;
  const phaseOutputs: Record<string, unknown> | null = typeof phaseHandoffPath === 'string'
    ? ((parseHandoffFile(phaseHandoffPath)?.handoff.outputs ?? null) as unknown as Record<string, unknown> | null)
    : null;
  for (const dir of gateReceiptDirs(handoff as unknown as GateHandoffLike, phaseOutputs)) {
    const candidate = path.join(dir, 'repairs.json');
    if (!fs.existsSync(candidate)) continue;
    tried.push(candidate);
    try {
      const { envelope } = parseRepairsEnvelope(candidate);
      if (envelope.gate_handoff_id === handoff.id) {
        found = { path: candidate, envelope };
        break;
      }
    } catch {
      // A repairs file that cannot parse is not this run's acceptance record.
    }
  }
  return { found, tried };
}
```

`checkGateRule` calls `boundGateRepairs(latest.handoff)` and keeps its existing refusal text and `tried` list exactly (do not reword). `RepairsEnvelope` type is already imported/usable in the file (check the existing `import('../../skills/_shared/scripts/repairs-envelope').RepairsEnvelope` inline type and top imports).

D1 + D5 — new function called from `recordSuperseded`:

```ts
function repairAcceptedByGateRerun(
  entry: PhaseRecord, records: PhaseRecord[], state: HookStateData, fresh?: { phaseEnteredAt: number }
): boolean {
  const view = viewOf(entry);
  if (!isRepairRecord(view) || view === null) return false;
  const closedAt = entry.record.completed_at;
  if (closedAt === undefined) return false;
  // Mechanical rule (leaf-review correction): the manifest_path basename must
  // be the frozen copy '<gate_handoff_id>.<basename>'; anything else fails closed.
  const envelope = view.repairs_envelope;  // non-null per isRepairRecord
  if (view.manifest_path === null) return false;
  if (!path.basename(view.manifest_path).startsWith(envelope.gate_handoff_id + '.')) return false;
  const repairHandoff = entry.handoff;      // may be null; fail closed below
  if (repairHandoff === null) return false;
  // Origin gate: first record whose parsed handoff id is the envelope's gate id.
  const origin = [...records].find((other) => other.handoff?.id === envelope.gate_handoff_id)?.handoff
    ?? Object.values(state.attempt_records ?? {})
        .map((attempt) => parseHandoffFile(attempt.handoff_path)?.handoff ?? null)
        .find((handoff) => handoff?.id === envelope.gate_handoff_id)
    ?? null;
  if (origin === null) return false;
  const originSkill = origin.skill;
  // Candidate: same skill/scope/route as the origin, phase + blueprint
  // admitted, opened after the failed record closed, clear, with a bound
  // repairs.json carrying repairs: [].
  const candidateOk = (candidateHandoff: ParsedHandoff | null, candidateView: HandoffView | null, openedAt: number): boolean =>
    candidateHandoff !== null && candidateView !== null
    && openedAt > closedAt
    && candidateView.skill === originSkill
    && candidateHandoff.scope === origin.scope
    && candidateHandoff.route === origin.route
    && boundGateRepairs(candidateHandoff).found?.envelope.repairs.length === 0;
  if (records.some((other) => candidateOk(other.handoff, viewOf(other), other.record.opened_at)
      && candidateClear(state, { key: other.key, log_path: other.record.log_path, opened_at: other.record.opened_at, completed_at: other.record.completed_at, failure_evidence: other.record.failure_evidence, completion_outcome: other.record.completion_outcome }, fresh))) {
    return true;
  }
  return Object.values(state.attempt_records ?? {}).some((attempt) => {
    const parsed = parseHandoffFile(attempt.handoff_path)?.handoff ?? null;
    const attemptView = viewFor(attempt);
    if (!candidateOk(parsed, attemptView, attempt.opened_at)) return false;
    if (attemptView!.phase !== view.phase) return false;
    if (typeof attemptView!.blueprint !== 'string' || typeof view.blueprint !== 'string' || !sameBlueprintIdentity(attemptView!.blueprint, view.blueprint)) return false;
    return candidateClear(state, { key: attempt.dispatch_id, log_path: attempt.log_path ?? null, opened_at: attempt.opened_at, completed_at: attempt.completed_at, failure_evidence: attempt.failure_evidence, completion_outcome: attempt.completion_outcome }, fresh);
  });
}
```

Live `records` are already phase + blueprint admitted by `handoffRecords`, so `candidateOk` for live records needs no phase/blueprint check; attempt candidates get the explicit check shown. Blueprint check for live records is still fine to add if it reads cleaner — your call, keep the semantics identical.

In `recordSuperseded`, after `if (liveHit) return true;` and before the `attempt_records` scan, insert:

```ts
if (repairAcceptedByGateRerun(entry, records, state, fresh)) return true;
```

Sketch is normative in semantics, not literal text: satisfy it with the file's own style. Notes:
- `view.repairs_envelope` is non-null when `isRepairRecord` is true (see its body).
- `entry.handoff` on a `PhaseRecord` is `ParsedHandoff | null` (check the type); the null handoff must fail closed (criterion: null parsed handoff never supersedes, symmetric for the failed record itself).
- `attempt` objects carry `handoff_path`, `opened_at`, `completed_at`, `log_path`, `dispatch_id`, `failure_evidence`, `completion_outcome` — check the type in the file.
- Keep the generic same-skill `liveHit` first: a clean rerun of the repair worker itself still supersedes by the old path.

Owned paths: `.claude/workflow/scripts/advance-phase.ts`. Chunks that must land first: the U2 (`completed_at` conditional) and U3 (frozen copy) commits — already on your base.

## 5. Do-not, reasons and exceptions

- Do not edit any test file: the `gate: ...` tests are committed; a red that stays red when the code is correct is a mismatch returned to A with evidence.
- Do not weaken any existing refusal: scope/route/skill equality, `candidateClear`, `repairs.length === 0`, frozen-basename rule, null-handoff fail-closed are all locked.
- Do not touch `finalizeDispatch`, `closeSessionEndedAttempt`, `batch-lane.ts`, `recordSupersededByRerun`, `uncoveredRequiredGates`, or `pendingRefusals` internals — different units/scope.
- Do not change `recordSuperseded`'s generic ordering beyond the one inserted call; generation records must take zero new paths.
- Standing exclusion: never run `git stash` in the worktree; to set work aside, commit it as a WIP commit, then before returning `git reset --soft <creation commit>` and make the unit's one returned commit.
- Any deviation needs a revised brief from A first; otherwise return a mismatch with evidence.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Run the targeted test file; note the 3 remaining reds: the C1 supersede test (still refuses: `neither superseded nor accepted`), C2-T1, C2-T2.
3. Extract `boundGateRepairs` in `checkGateRule`; rerun — nothing changes (pure refactor).
4. Add `repairAcceptedByGateRerun` + the `recordSuperseded` call.
5. Rerun; all `gate: ...` tests green, no regressions.
6. `bun run hooks:typecheck`.
7. Commit as one commit: `feat(gate-rerun-supersede): supersede a failed repair record on the clean rerun of its issuing gate`. No Test-Change trailer (no test file changed by this commit).

Advisory size: 1 file (~80 lines net), under 25 turns.

## 7. Commands

```bash
bun test --timeout=30000 --isolate ./.claude/hooks/tests/failure-path-close.test.ts
bun run hooks:typecheck
```

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

All criteria green in your worktree; one commit on the detached HEAD; report below filled.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
