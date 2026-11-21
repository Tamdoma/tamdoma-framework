# Design: gate-rerun-supersede

## Binding decisions, verbatim

Chart: issues/chart/repair-loop-closure.

### Seed decision #792: A passing gate rerun cannot supersede failed repair-batch records, and recheck restamps completed_at (forks/decision-792.md)

#### Operator decision (Ivan Juras, 2026-11-20)

1. A failed repair-lane record (`isRepairRecord`: `inputs.manifest_path` parses as a repairs envelope) is superseded by a later clean run of the gate that wrote its repairs. The gate is the record whose handoff id equals the envelope's `gate_handoff_id`. The later run must have the same skill, scope and route, the same phase and blueprint, must open after the failed record's `completed_at`, must be `candidateClear`, and must have a bound `repairs.json` with `repairs: []`. It is implemented as `repairAcceptedByGateRerun` in `.claude/workflow/scripts/advance-phase.ts`, called from `recordSuperseded`. Both readers get it: the gate-rule loop and the leftover filter in `triageRefusals`, so the batch's leftovers go stale with no operator answer. The repairs.json lookup moved out of `checkGateRule` into `boundGateRepairs`, which both callers use.
2. `finalizeDispatch` (`.claude/hooks/infrastructure/hook-state-tracking.ts`) stamps `completed_at` only when the record has none, or when the outcome changes. A same-outcome recheck keeps the original stamp, because recheck never reruns the worker. Re-stamping on an outcome change stays, because `residue-triage.ts:779` needs it.
3. Kept as they are:
   - An operator acceptance still voids when its bound artifact changes (`residueDisposition`).
   - The ordering stays "gate opened after the repair closed", not "after it opened", so a gate that read files while a worker was still writing never counts.
   - Hard breaks still need unit proof.
   - A different producer's success still never supersedes.

Rejected:
- Recording shared-file units as `not_run`. That hides a real failed attempt and leaves every other cross-skill repair stuck.
- An apply-change record naming the units it repaired. That is a second ledger, and the gate is already the acceptance authority (parallel.md:197).

Consulted: AGY (Neon) and Claude Code Fable 5.2 high. Both proposed fix 1. Fable proposed the narrowed fix 2. AGY's alternative (`??=`, plus ordering by `opened_at`) was not adopted.

Verified on Buffalo Exterminators:
- `failure-path-close.test.ts` has 3 new cases: the gate rerun supersedes; a rerun that still lists repairs refuses; a rerun over a different scope refuses. The positive case fails without the fix.
- `close-attempt-records.test.ts` has 1 new case: a same-outcome recheck keeps the stamp, and an outcome change restamps.
- hooks:verify: 5503 pass, 0 fail.
- Live: render-verify was rerun once on the unchanged build (60c61783: PASS, `repairs: []`). `advance-phase.ts --from development-render-verify --gate-handoff <60c61783>` then advanced to seo-validation with no operator answer for the failed batch records.

Done when: a #778 shared-file repair round (repair batch reports failed, parent repairs via apply-change, rebuild, gate rerun passes with `repairs: []`) closes with `advance-phase.ts --gate-handoff <rerun>` and no operator answer, including after the failed record was rechecked.

seed decision from Tamdoma/tamdoma-framework#792, taken at import on 2026-11-20, not asked, decided by ivanjuras

### 792 cases beyond the Buffalo tests (forks/supersede-cases.md)

A's pick under full autopilot, 2026-11-20, not operator words: 8a. Both T1 and T2 close as the lock's text reads (origin = the record whose handoff id equals the envelope's `gate_handoff_id`), each a done-criterion. Also done-criteria: an unresolved hard break still blocks; a candidate with a null parsed handoff never supersedes. Rejected 8b: every unsplit shared-folder round would block again, the defect #792 removes. Standing dissent: B (8b).

Correction 2026-11-20 (A's pick after the final-shape check, slots/final-check-B.md F1): the repair handoff carries no gate id (`batch-lane.ts repair` passes only `manifestRel`), so the origin rests on a file a later run can overwrite. The repair record's origin is fixed at staging: `batch-lane.ts repair` stages from a frozen copy of the envelope it validated, so `manifest_path` always parses to the issuing gate's envelope. T1 and T2 then close through the true origin, and an overwrite by a run of a different scope or route refuses (new done-criterion). Open for the plan: where the copy lives and that every reader of a repair record's `manifest_path` accepts it. B's dissent (8b) is resolved by this.

Correction 2026-11-20 (A's pick after the second check, slots/final-check-2-B.md F1, final-check-2-D.md N1): the frozen copy covers repairs staged after the leaf lands. A repair record staged before it whose issuing gate cannot be established from its `manifest_path` is never superseded and stays open (fails closed; the operator exits in forks/gate-exits.md apply). The copy sits in the gate's receipt directory (`gateReceiptDirs` binds the directory, not the basename) under a basename carrying the gate handoff id, so a later round cannot overwrite it. Readers of a repair record's `manifest_path` to keep working: `repairsEnvelopeFor` (advance-phase.ts), `check-batch-lane-trace.ts`, `lib/satellite-trial-ledger.ts`.

Correction 2026-11-20 (A's pick after leaf review, slots/leaf-review-B.md F1, F2, leaf-review-D.md F1 to F4): the frozen copy's basename is unique per `repair` call (gate handoff id plus source envelope basename), because Repair Lane step 4 calls `repair` several times per gate. The fail-closed rule is mechanical: a repair record whose `manifest_path` is not a frozen copy is never superseded by a gate rerun. The hard-break case refuses the close in `triageRefusals`, not at the gate rule. `check-batch-lane-trace.ts` is not a reader.

### Leaf split (forks/leaf-split.md)

A's pick under full autopilot, 2026-11-20, not operator words: 10a, one issue `repair-loop-closure` with five leaves: `gate-rerun-supersede` (#792, forks/supersede-cases.md), `page-unit-from-page-map` (#777), `shared-cause-repair-rule` (#778 D1, lock-corrections Q1, Q2 worker side), `upstream-findings-to-operator` (#779, lock-corrections Q3, Q4), `repair-gate-exits` (#772, gate-exits Q6, Q7, #778 D2/D3 parent side) blocked by `gate-rerun-supersede` because its text states that leaf's supersession. All five GitHub identities in every leaf's `sources` (one completion owner). Rejected 10b: bundles mix outcomes provable alone. Standing dissent: B (four leaves).

Correction 2026-11-20 (slots/final-check-D.md F4): `repair-gate-exits` is blocked by `gate-rerun-supersede`, `shared-cause-repair-rule` and `upstream-findings-to-operator`.

### Session signposts, applicable lines (forks/signposts.md, A's picks under full autopilot)

- 2a, adapting mechanics to main's contracts (C Q9 9a), and where the map finds a site shape a lock's proof did not cover that breaks on main or the consumer copy, the leaf carries that case as a done-criterion with one right answer and A records the fix as a dated correction (D Q1 O2, narrowed to found breaks). Reason: the consumer diff is two "add issues" commits over 208 files and carries hunks already on main (D P2); the operator asked for anticipated breakages. Rejected 2b, a live Korvat run (D O3).
- 4a. Reason: removing over adding; #772 and #762 both have a producer-side fix (D P4, C P4). Rejected 4b.
- 5a, with re-records batched per recording family behind the leaves that change its inputs (D Q2 O2, C Q8 8a), and recorded evidence tied to its captured inputs (B Q1 O1). Reason: price and speed; six earlier charts already wait on paid grants. Rejected 5b.
- 6a. Reason: consumer repos are outside the destination; migrations are unasked scope. Rejected 6b.
Hard limits: no edit in any consumer repo; no live mutating outside call (Cloudflare, registrars, Lens, hosting ledger) without a grant on a throwaway target; no paid DataForSEO call; paid model runs only inside an operator-approved leaf grant; recordings are re-recorded, never hand-patched; no real client review text or reviewer names in fixtures.

/home/ivan/.akrogon/releases/a52d3dad76ee78769b62a18c6798a84030a75a18/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- Deterministic close logic; no model or outside stage, no recording, no grant, no paid or live call.
- Each criterion is proven by a case in the existing hook tests (`failure-path-close.test.ts`, `close-attempt-records.test.ts` and the batch-lane tests), using temporary directories; no new runner or fixture factory.
- The positive supersede case fails with the new call removed (deliberate break); the restamp case fails with the old unconditional stamp.
- Buffalo's four test cases are reference only; they give each run its own folder, so the shared-folder cases are new.

## Leaf architecture

Owned surfaces (framework main):
- `.claude/workflow/scripts/advance-phase.ts`: `repairAcceptedByGateRerun(entry, ...)` reached from `recordSuperseded` only (not `recordSupersededByRerun`), so the gate-rule loop and `triageRefusals` both get it; reads `viewOf(entry)`, `isRepairRecord(view)` and the cached `view.repairs_envelope`; scope comes from the parsed `PhaseRecord.handoff`, and a null handoff never matches; `boundGateRepairs` holds the lookup `checkGateRule` does inline today and both callers use it.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` `finalizeDispatch`: the stamp hunk from the lock (`completed_at` set when absent or the outcome changes). Only caller: `skill-completion.ts` `finalizeDispatchRecord`, which always passes an outcome. `closeSessionEndedAttempt` snapshots `completed_at: undefined` and does not rely on a restamp (A,B,D).
- `.claude/skills/_shared/scripts/batch-lane.ts` `repair`: after `GATE_HANDOFF_ID_MISMATCH` and `GATE_RECEIPT_UNBOUND` pass, write the validated envelope bytes to the receipt directory under a basename carrying the gate handoff id plus the source envelope's basename (unique per `repair` call: Repair Lane step 4 calls `repair` once per producer group and once on `repairs.operator.json` with the same gate), and pass that path as `manifestRel` to every staged handoff (A,B,D). `gateReceiptDirs` binds the directory, not the basename (`check-gate-run-receipts.ts`).

Consumers that rely on the changed state:
- Readers of a repair record's `manifest_path`: `repairsEnvelopeFor` (advance-phase.ts) and `lib/satellite-trial-ledger.ts` `linksOf` (A,B,D). `check-batch-lane-trace.ts` never reads it (B,D). Unit outcomes are read from `path.dirname` of the manifest path (`residue-triage.ts`, `unit-outcomes.ts`), which is why the copy stays in the receipt directory (D). Open for the plan: trace `verification-gates.ts`, `manifest-enforcement.ts` and `declared-output-window.ts`, listed by search only (D).
- `.claude/hooks/tests/batch-scripts.test.ts` "repair emits repair units with extra keys passed through" asserts the original mutable path verbatim; that expectation becomes false with the frozen copy and is replaced by one that the emitted path resolves to the validated contents (B).
- Supersession and hard breaks: `checkGateRule` runs before `triageRefusals` in `decide`; `recordSuperseded` has no hard-break check, and the hard-break refusal stays in `triageRefusals` (`hardBreakReplaced`) (B,D).
- Repair Lane step 4 (`parallel.md`) writes `repairs.<producer>.json` and `repairs.operator.json` before calling `repair`; they stay the parent's inputs and are not read at close.
- `residue-triage.ts` needs the restamp on outcome change (lock item 2).

Exclusions:
- `residueDisposition` voiding, the "gate opened after the repair closed" order, hard-break unit proof, and "a different producer's success never supersedes" stay as they are (lock item 3).
- The Repair Lane text that states this supersession: `repair-gate-exits`.
- Buffalo's other diffs in `hook-state-tracking.ts` (Buffalo is older there) and its `REPAIR_OWNERS.composition` line.
- Consumer repos (signposts 6a).

Verification: `bun test` on the touched hook test files, then `bun run hooks:verify` and `bun run hooks:typecheck`.
