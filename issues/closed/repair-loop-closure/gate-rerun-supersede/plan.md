# Plan: gate-rerun-supersede (slot A, plan.synthesis)

Sources: brief.md, design.md (lock #792 + forks/supersede-cases.md corrections), live main 4e5832fe2c.

## Read-first

- `.claude/workflow/scripts/advance-phase.ts` — `recordSuperseded` (L347), `checkGateRule` (L681, inline repairs.json scan ~L718-740), `repairsEnvelopeFor`/`isRepairRecord`/`viewFor`/`HandoffView`, `triageRefusals` (L882, `isStaleLeftover` + `replaced` set ~L894).
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `finalizeDispatch` (L938).
- `.claude/skills/_shared/scripts/batch-lane.ts` — `repair` (L433; MISMATCH L449, UNBOUND L451, log checks L456-462, `manifestRel` uses L563/L620; `batchesAbs` L475).
- `.claude/skills/_shared/scripts/repairs-envelope.ts` — `parseRepairsEnvelope` contract.
- `.claude/skills/_shared/scripts/gate-repairs.ts` — `gateReceiptDirs` (L198; binds directory, not basename).
- `.claude/hooks/infrastructure/residue-triage.ts` — `candidateClear`/`attemptEvidenceClear` (L711/741), `hardBreakReplaced` (L793), `hardBreakProblem`/`writeHardBreakFact` (hook-state-core L299/321).
- `.claude/hooks/tests/failure-path-close.test.ts` — decide() harness (TEMP_ROOT + setRepoRootOverride + setHookField seeding).
- `.claude/hooks/tests/close-attempt-records.test.ts` — finalizeDispatch callers (L239/244/270/285).
- `.claude/hooks/tests/gate-repairs-adapter.test.ts`, `batch-scripts.test.ts` (L532 literal manifest_path assert), `batch-lane-fixtures.test.ts`, `satellite-trial-ledger.test.ts` — existing repair-call boundaries.
- `.claude/workflow/orchestrator/parallel.md` L97/L197-202 — Repair Lane step 4 (per-producer `repairs.<producer>.json` + `repairs.operator.json` calls).

## Decisions

D1 — `repairAcceptedByGateRerun(entry, records, state, fresh)` in advance-phase.ts, called from `recordSuperseded` after the generic live-record check, before the attempt scan (generic path stays first). Only runs when `isRepairRecord(viewOf(entry))` and returns True iff:

1. `view.manifest_path` is a **frozen copy**: `path.basename(manifest_path).startswith(envelope.gate_handoff_id + '.')`. Anything else (live `repairs.json`, `repairs.<producer>.json`, pre-leaf staging) → False, fail closed. (Mechanical rule, leaf-review correction.)
2. **Origin gate**: first record in `records` (then `state.attempt_records`, handoff parsed via `parseHandoffFile(attempt.handoff_path)`) whose parsed `handoff.id == envelope.gate_handoff_id` and `entry.handoff`/its parsed handoff is non-null. None → False.
3. **Candidate** (live `records` then `attempt_records`): `record.opened_at > entry.record.completed_at`; parsed handoff non-null; `viewOf(other).skill == viewOf(origin).skill`; `handoff.scope == origin_handoff.scope`; `handoff.route == origin_handoff.route`; for attempt candidates also `view.phase == view.phase` and blueprint identity (live records are already phase+blueprint admitted); `candidateClear(...)`; and `boundGateRepairs(candidate_handoff).found` exists with `repairs == []`. Any match → True.

D2 — `boundGateRepairs(handoff) -> {found: {path, envelope} | None, tried: list}` extracted verbatim from `checkGateRule` (phase_handoff_path→phaseOutputs derivation + `gateReceiptDirs` scan + `gate_handoff_id` match). `checkGateRule` calls it and keeps its existing refusal lines (tried list preserved).

D3 — `finalizeDispatch`: `if dispatch.completed_at is None or (outcome is not None and dispatch.completion_outcome != outcome): dispatch.completed_at = now`. outcome=None callers keep "stamp only when unset" (matches old effect for all existing callers — all pass an outcome). `closeSessionEndedAttempt` untouched.

D4 — `batch-lane.ts repair`: after `GATE_RECEIPT_UNBOUND` passes, `frozenAbs = join(receiptDir, str(gateId) + '.' + basename(rAbs))`; `copyFileSync(rAbs, frozenAbs)`; use `relPath(frozenAbs)` as `manifestRel` in `fitFields` and `emitHandoffs`. `batchesAbs` sidecar stays `rAbs + '.batches.yaml'`. Rationale for placement: unique per call (gate id + distinct source basenames `repairs.json` / `repairs.<producer>.json` / `repairs.operator.json`); receipt dir is the `gateReceiptDirs`-bound directory; a second round has a new gate id; same-source re-`repair` rewrites with byte-identical validated content. Source file itself is never modified.

D5 — scope/route come from `handoff.scope`/`handoff.route` of `PhaseRecord.handoff` / `parseHandoffFile` result (ParsedHandoff.scope exists; route via index-signature), NOT HandoffView (scope isn't on it). A null parsed handoff (origin or candidate) never matches — covers the "null parsed handoff" criterion and the unresolvable-but-admitted case (work_identity admitted with view, file gone).

D6 — Answers to design's "Open for the plan":
- Copy location: receipt dir + `<gate_handoff_id>.<source basename>` (D4). Readers verified:
  - `repairsEnvelopeFor` (advance-phase): parses frozen copy identically — better than before (live file could be overwritten).
  - `satellite-trial-ledger.linksOf`: reads `inputs.manifest_path` → archivedCopyOf parses it → frozen envelope still yields `gate_handoff_id`. Reads-as-before.
  - `check-batch-lane-trace.ts`: reads `receipt.extension.manifest_path` = the trace extension's generation manifest — not a repair-record reader (confirms design).
  - `verification-gates.problemRecordContext`: hashes `inputs.manifest_path` + evaluator-scope store at `dirname(manifest_path)` → frozen file exists, parses, receipt-dir store intact → OK.
  - `manifest-enforcement`: requires BOTH `manifest_path` and `unit_id`; repair handoffs have no `unit_id` → skipped → OK.
  - `declared-output-window.workIdentityFor`: copies the manifest_path string → identity now carries frozen path (consistent with what the close later parses).
  - `residue-triage`/`unit-outcomes`: `path.dirname(manifest_path)` = receipt dir → store reads unchanged (why copy stays in receipt dir).

D7 — Environment: `env_names: []`, no `Missing:` lines in `akrogon status`. No credential/grant/scope. Deterministic close logic — no model or outside stage, no recording.

## File/criteria checklist — single wave (3 units, disjoint paths, no shared test resource)

| Unit | Paths | Covers |
|---|---|---|
| U1 | `.claude/workflow/scripts/advance-phase.ts`, `.claude/hooks/tests/failure-path-close.test.ts` | C1, C2, C3 |
| U2 | `.claude/hooks/infrastructure/hook-state-tracking.ts`, `.claude/hooks/tests/close-attempt-records.test.ts` | C4 |
| U3 | `.claude/skills/_shared/scripts/batch-lane.ts`, `.claude/hooks/tests/gate-repairs-adapter.test.ts`, `.claude/hooks/tests/batch-scripts.test.ts` (assert rewrite), `.claude/hooks/tests/satellite-trial-ledger.test.ts` | C5 |

Docs affected: none (parallel.md describes the `repair` CLI args, unchanged; `manifest_path` semantics of emitted handoffs are not documented). No agent docs touched.

## Tests (written at plan.synthesis, shown red, committed before product code)

failure-path-close.test.ts additions (harness extensions: `writeHandoff` gains `extra` dict for scope/route/id; `seedRecord` gains `completionOutcome`, explicit opened/completed offsets, `handoffPath` override; new `stageRepair()` spawning real `bun batch-lane.ts repair` with `CLAUDE_PROJECT_DIR=TEMP_ROOT` after copying `_shared`,`_principles`,`write-content` skill trees and giving OTHER's SKILL.md `model/effort` + `batch:` block):

- C1 `gate: a clean rerun of the issuing gate supersedes a failed repair record after recheck` — G1 completed (report_dir R1), R=failed repair record (skill OTHER, frozen `g1id.repairs.json` with repairs, leftover problem seeded at R.log_path), recheck via `finalizeDispatch(R.key,'blocked')`, G2 clean same skill/scope/route sharing R1 dir with bound `repairs.json` `repairs:[]` → `runDecide(gateHandoff=G2.arg)` == 'advanced', no `residue_acceptances` in state. Deliberate-break noted: removing `repairAcceptedByGateRerun` call → refused (assertion of mechanism, applied manually at verify time — code path is new).
- C2-T1 `gate: split-envelope repair record closes on rerun` — real `repair` spawn on `repairs.dev-assemble-batch.json`, R seeded from emitted handoff; G2 rerun + `repairs:[]` → advanced.
- C2-T2 `gate: unsplit-envelope repair record closes on rerun after overwrite` — same but source `repairs.json`, then overwritten by G2's clean envelope before decide → advanced.
- C3a rerun `repairs:[1 finding]` → refused. C3b rerun with scope='other' (and a route='other' case) → refused. C3c later clean record of THIRD skill → refused. C3d later clean record with deleted handoff file + work_identity (untied) → refused. C3e R.manifest_path = live `repairs.json` (basename not `<gid>.`) → refused. C3f unresolved execution hard-break on R.dispatch → refused AND message contains 'hard-break' (triage path).

close-attempt-records.test.ts:
- C4 `finalizeDispatch keeps completed_at on same-outcome recheck, restamps on outcome change` — openDeclaredOutputWindow → finalize(2000,'blocked') → finalize(3000,'blocked') → assert 2000 → finalize(4000,'passed') → assert 4000/'passed'.

gate-repairs-adapter.test.ts:
- C5a `repair stages each call from a frozen per-call envelope copy` — two `repair` calls, same gate, sources `repairs.json` + `repairs.prod-a.json` → both `<gid>.<base>` copies exist, originals intact, each emitted handoff's `inputs.manifest_path` parses (parseRepairsEnvelope) to its own call's validated envelope.
- C5d `a repair unit staged from a frozen copy reads complete at close` — stage repair, evaluateAttempt on emitted handoff+log (done) → `unitStatus(dirname(frozen))` == 'complete'.
- satellite-trial-ledger.test.ts C5f: `linksOf reads a frozen-copy manifest_path` — repair handoff + frozen copy under consumer root → `links.gate_handoff_id` == gate id.
- C5b covered by existing refusal tests (MISMATCH at adapter L343, UNBOUND at L472, missing/halted log) — unchanged, must stay green.
- batch-scripts.test.ts L532: replace literal `manifest_path == .../repairs.yaml` with `parseRepairsEnvelope(resolveRepoPathField(h.inputs.manifest_path))` parses and `gate_handoff_id == 'gate-test-1'` + basename starts with 'gate-test-1.'.

## Observed red (plan.synthesis, commit f605ce00)

- `failure-path-close.test.ts` (`akrogon run-check --name fpc-red`, check log `check-fpc-red-1795205435525-3041752.log`): C1 fails at `completed_at` kept-assert (2000-style stamp 1795205335426 vs recheck 1795205335440) — the Buffalo restamp; C2-T1/C2-T2 refuse (`refused` vs `advanced`) because the emitted manifest_path is the live source, never a frozen basename; C3a-f refuse today as designed (green here: they prove the new branch can't over-supersede, and each violation mechanism is recorded in the Condition trace); C3f also shows refusal still names the unsuperseded gate record — after implementation its message must come from the hard-break triage line.
- `close-attempt-records.test.ts` (`c4-restamp`, `check-c4-restamp-1795205082286-2607329.log`): Expected 2000, Received 3000 — unconditional restamp confirmed.
- `gate-repairs-adapter.test.ts` + `batch-scripts.test.ts` (`c5-red`, `check-c5-red-1795205694167-3252992.log`): frozen copy missing (`the frozen copy sits beside its source in the bound receipt dir`), close-test manifest_path is the live source, and `manifest_path: /.temp/batch-scripts-test/gate-test-1/repairs.yaml` not starting `gate-test-1.`.
- `satellite-trial-ledger.test.ts`: the linksOf frozen-copy read passes already — a reader-compat proof, green by design. No deliberate-break red exists for C1-C3's new code path (the path does not exist yet to break); discrimination for C1 is carried by the completed_at assertion and for the supersede branch by the C3 refusal battery it must not disturb.

## Implementation notes

- 2026-11-20, D1 refinement: the live-candidate window splits identity from acceptance (corrected at check.repair after B's F1 finding, commits 272786f3d8/34283e62ef): `every` non-repair record opened after the failed record's `completed_at` must match the origin's identity (skill/scope/route, non-null handoff), and `some` of those must be clear with a bound `repairs: []`. An earlier same-gate rerun that still reports findings retains its record and vetoes nothing. Repair siblings are excluded from the window. Attempt-record candidates keep the `.some` scan. F2's split cases each pair a wrong-scope/route record with a clean g2 so each identity check is independently discriminating.

- 2026-11-20, slot B repair F1: criterion 1 and design decision #792 require a later clean run of the issuing gate. Keep the live window identity checks for criterion 3 and require one matching run to be clear with a bound empty receipt. Add a red-first case in the existing `failure-path-close.test.ts` that stages a failed repair, records an intermediate rerun with findings, and closes on the next clean rerun in the same receipt directory.

## Verification (per criterion)

| C | Command | Size | Rerun trigger |
|---|---|---|---|
| C1-C3 | `akrogon run-check --name fpc -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/failure-path-close.test.ts` | minutes | any advance-phase/hook-state change |
| C4 | `akrogon run-check --name car -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/close-attempt-records.test.ts` | seconds | finalizeDispatch change |
| C5 | `akrogon run-check --name gra -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/gate-repairs-adapter.test.ts ./.claude/hooks/tests/satellite-trial-ledger.test.ts ./.claude/hooks/tests/batch-scripts.test.ts` | minutes | batch-lane change |
| overall | `bun run hooks:typecheck` | minutes | end |

No `merge_checks` addition beyond brief (design names `hooks:verify` at implement end — recorded as implement-time verification, not a per-criterion proof).

## Condition trace (decisions vs done-criteria conditions)

- "gate opened after the repair closed": D1 step-3 `opened_at > completed_at` — violation would let a pre-repair run supersede; covered by C3c/d candidates and C1 ordering (G1 < R < G2). Existing same-skill path keeps its own ordering.
- "must be candidateClear": a blocked/failed rerun can't supersede — C3a (repairs nonempty → also not clear by envelope) and the locked rule; traced: candidateClear blocks completion_outcome=blocked or unaccepted residue.
- "bound repairs.json with repairs:[]": bound = `gate_handoff_id == candidate handoff.id` inside `gateReceiptDirs` — C3a red when nonempty; a repairs.json bound to a *different* gate id is skipped by the envelope-id match (design of the helper, unchanged).
- "same skill, scope, route, phase, blueprint": C3b/C3c cases; phase+blueprint enforced by admission for live records and explicitly for attempts.
- "manifest_path not a frozen copy → never superseded": C3e; trace: the prefix check runs before origin resolution, so content can't rescue a live-path record.
- "null parsed handoff": C3d (candidate); origin-null is symmetric → False (no case: origin's handoff file deletion also unties it in practice; rule covered by code inspection + same code path as C3d).
- "recheck keeps stamp": C4 red under old unconditional stamp.
- "nothing else closes": C3a-f each assert refused; the new branch is gated on isRepairRecord so generation records take zero new paths.
- "frozen copy contents == validated envelope": C5a asserts parse + gate id per call; bytes = copyFileSync of the post-validation source file.
