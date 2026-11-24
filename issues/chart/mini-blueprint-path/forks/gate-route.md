# Gate repairs inside a mini-blueprint (#816)

## Question

Q1. Should a walk review carry the matching blueprint phase identity (1a), or should the repair tool accept direct handoffs through one (skill, route) table (1b), or should the plan become a temporary blueprint (1c)?
Q2. Who decides the match: `handoff-resolver.ts draft` by script, scoped to `repairs_with` phases earlier than the current slot, refusing current or later slot (2a), or a planner plan key (2b)?
Q3. `gate-repairs.ts run-dir` on a direct handoff: shared lookup, exit 1 naming the phase on a match, `NOT_REPAIRS_GATE` on no match or no blueprint state (3a), or today's plain exit 1 (3b)?

### Carries

Seed decision #816 (forks/seed-816.md). Signposts 3a, 4a, 5a, 6a. Lock 4: admin-design-mini-blueprint adds no runtime mode, schema field or persistent plan artifact. #779 D1 (operator, 2026-11-20): keep `phaseAdmitsSkill` strict.

## Findings

Merged notes: slots/forks-merged.md (F1, F2). Rebuttals: slots/forks-rebuttal-B.md D1-D11, slots/forks-rebuttal-C.md items 1-3.
- Research (better-than-training, 2026-11-22): `handoff-route.ts` `resolveHandoffPhaseDetailed` refuses non-blueprint mode; `gate-repairs.ts` `runDir` exits 1; `REPAIR_OWNERS` holds `missing_fields`, `component`, `design` only (B D1, A checked); Buffalo `ext-mb-r14..r18` batch handoffs ran `mode: blueprint` for `development-data-extraction` during `site-client-review` with no state change (A, B); `validate-phase-sequence.ts` `validateSlotPosition` allows an earlier slot with "Returning to phase", no rewind (A checked); `posttool-core.ts` `checkedProgression` refuses out-of-slot completion, INFO only (A, B, C); `check-variant-count-proofs.ts` case 3 asserts blueprint-mode walk handoffs (A, B, C); `check-gate-run-receipts.ts` pins the test-verify epilogue hash (C), so 1b's epilogue change needs a re-record (B D4).
- C's gap for 1a: `phase-actor.ts` `parseEffectivePhases` is unavailable without blueprint state; no walk without state is on record (B D5).

## Taken

A's pick under autopilot, 2026-11-22: 1a, 2a, 3a.

- 1a: a walk phase whose (skill, route) matches exactly one phase of the state's effective blueprint that declares `repairs_with` carries that phase's `mode: blueprint`, `blueprint`, `phase` and `scope`; every other walk phase stays direct. Reason: reuses `run-dir`, `emit`, `batch-lane.ts repair` and the #779 owner guard with no third identity shape and no epilogue change (signpost 3a, "simplify" reading). Rejected: 1b (render repair handoffs would skip `phaseAdmitsSkill`, reversing #779 D1; `blueprint: "direct"` corrupts round-bound chains; epilogue hash and recordings re-record), 1c (breaks lock 4, largest), report-only conversion (against the lock). Cost: a walk on a workspace with no blueprint state still writes no repair list (loud, per 3a).
- 2a: `handoff-resolver.ts` `draft` derives the identity by script: unique match on a `repairs_with` phase earlier than the state's current slot writes it; a match on the current slot or a later phase is refused naming the phase; no match leaves the handoff as drafted. The runbook says every walk phase handoff is drafted through `draft` and the planner chooses no mode. No-state walks keep the planner-named blueprint of "Design Request Walk"; state wins when present. Rejected: 2b (the planner chose `direct` wrongly once, planner log :332; a script would still check the value), 2c (the hand step that failed).
- 3a: `run-dir` on a direct handoff calls the same lookup function `draft` uses: a match exits 1 naming the phase the handoff should carry; no match or no blueprint state prints `NOT_REPAIRS_GATE`. The test-verify epilogue text does not change. Rejected: 3b (workers improvise "report only" lines, 13 Buffalo logs).
- Binding mechanisms: the slot refusal in `draft`; one lookup function shared by `draft` and `run-dir`; a proof that runs the same gate twice in sequence (record rules, B PF3).
- Standing dissent: C on 1a (prefers a direct-accepting table for stateless workspaces).

### 2026-11-22 correction after the final-shape check (../slots/final-shape-B.md, ../slots/final-shape-C.md)

A's corrections under autopilot, one batch.

- The lookup reads workspace state whatever `--mode` the draft passes, and it writes the mode itself: an earlier match gives the phase's `mode: blueprint`, `blueprint`, `phase`, `scope`; no match gives `mode: direct` with no `blueprint` key. The derivation path skips `resolveDraftIdentity`'s active-phase branch (B X1).
- Derivation and the slot refusal apply only to a draft that names no `phase`. A draft with an explicit `--phase` keeps `resolveExplicitPhaseIdentity` as today, which is how "Design Request Walk" drafts its real blueprint phases (B X2). Replaces "No-state walks keep the planner-named blueprint": a blueprint-mode handoff without blueprint state is blocked on main (`validate-phase-sequence.ts` `resolveMissingCanonicalBlueprint`) (C 1).
- The lookup returns one of three answers: earlier match, current-or-later match, none. `run-dir` on a direct handoff: earlier match exits 1 naming the phase to carry; current-or-later match exits 1 with the same slot refusal `draft` prints; none prints `NOT_REPAIRS_GATE`, exit 0 (B X3, C 4).
- No current slot (`current_phase_index` null, or the finished state `phase: completed` with index past the last phase) counts every phase as earlier. `validate-phase-sequence.ts` `validateResolvedTarget` accepts the finished state as past every slot instead of blocking it as out of range, so a walk on a finished site can dispatch the derived handoff (B X3, C 2, A checked `validateResolvedTarget` on main).
- A derived handoff resolves every blueprint phase input it injects. With `blueprint_bindings: {}` and the project name only in the overlay (Buffalo's case), no `[project]` stays in the drafted handoff (C 3).
- Cost restated: a walk on a workspace with no blueprint state, or a review with no repairs match, gets `NOT_REPAIRS_GATE`, exit 0, and the epilogue writes no repair list. That is today's documented non-repairs outcome, not a loud failure (C 1).

### 2026-11-22 correction after the leaf review (../slots/leaves-review-B.md, ../slots/leaves-review-C.md)

A's corrections under autopilot, one batch. Supersedes "whatever `--mode` the draft passes" and "only to a draft that names no `phase`" above.

- Derivation runs only on a draft with `--mode direct` and no `--phase`. A `--mode blueprint` draft keeps `resolveDraftIdentity` as today, active-phase branch included (B W1, C 1).
- The runbook drafts every walk phase handoff through `draft --mode direct`, except the "Design Request Walk", whose "Walk rules" bullet (`mode: blueprint`, named blueprint) stays unchanged. No plan key names a phase (lock 4). The leaf does not edit `admin-design-mini-blueprint/SKILL.md` (B W2, W3).
- The record proof runs two distinct handoffs of the same gate in sequence through admission, bind and completion, then `run-dir`, `write-findings` and `emit` (B W4, C 2).
- `draft` `effectiveProject` reads the overlay's `project_name`, so injected blueprint phase inputs resolve when only the overlay names the project (B W5).
- Repair handoffs `batch-lane.ts repair` emits from a derived gate pass `validate-handoff-schema.ts` and the phase-sequence check, also in the finished state (C 3).

### 2026-11-22 correction after final-shape check 2 (../slots/final-shape-2-B.md, ../slots/final-shape-2-C.md)

A's corrections under autopilot, narrowing only.

- Derivation writes the four identity fields only (`mode: blueprint`, `blueprint`, `phase`, `scope`) and injects no blueprint phase inputs. The walk handoff's own inputs stay as drafted. Reason: `development-render-verify` declares `page_mockups_path`, which `draft` would inject as a design directory Buffalo does not have (B Y1, ran on main). A hand-shaped blueprint copy of `83a62e88` is VALID on main (B).
- Supersedes the `effectiveProject` correction: with nothing injected, no `[project]` needs resolving, and the "Resolver Command" project-source rule set by closed leaf draft-handoff-identity (#450, #451) stays as is (B Y2).
- `admin-mini-blueprint/SKILL.md` is not edited. Its one mode line governs the planner's own handoff, not walk phase handoffs (B, C).
