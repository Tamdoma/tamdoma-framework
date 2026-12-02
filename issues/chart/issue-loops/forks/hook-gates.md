# Hook gates that refuse legal work (#957, #995, #996)

## Question

The block from an accepted complaint can only be cleared by an operator, `log-collision` refuses legal re-dispatches, and source-text pins refuse refactors that keep behavior the same. This round settles each of the three.

### 1 · When should an accepted checker complaint stop counting as accepted (#957)?

When the operator answers "good enough", the hook records an acceptance. Today the acceptance turns void when `website/manifest.yaml` changes, even for a rename. After that, every other skill is blocked, and both recoveries the block names fail. Evidence: `residue-triage.ts` `manifestCurrent` and `bindingsCurrent`, written at `verification-gates.ts:233`.

Research: better-than-training · repo code read 2026-12-02 · `residueDisposition` voids on any binding mismatch, `applyAnswerToState` re-hashes the stored problem bindings, and `runCoversFinding` returns false when `recordedAt` is null and `run.entered_at` is set (B, `hook-state-tracking.ts:2451-2457`) · this showed the defect has three parts, not one.

- **1a (recommended)** Drop the manifest binding from the currency check. A re-answer on a void problem says why it is void instead of reporting `recorded`. A completed rerun of the skill retires complaints it no longer reports, also when no pending record exists. It wins because each part fixes a step the operator actually took in #957, and the first part deletes code.
- **1b** Only drop the manifest binding. Re-answering and rerunning stay broken for the other bindings.
- **1c** Also narrow `verification-gate-failure.ts` so direct-mode complaints do not block other skills. This adds a branch for a state that 1a already removes.

Pitfalls avoided: dropping the binding reopens the #492 argument. The sibling bindings (attempt, evaluator, build, artifacts) stay on purpose. Each changes only when the checker's input, the checker or the output changes, and then the complaint is about something else. The leaf design states this reason. A rerun that retires complaints could hide a real one. That is ruled out because a complaint is retired only when a completed run of the same skill, gate and phase covers it and no longer reports it.

### 2 · Delete `log-collision`, or narrow it (#995)?

The guard refuses a dispatch whose declared log already holds a DONE log. It blocked #995 (drifted units could not re-dispatch) and the documented #957 rerun, and earlier #433 and #496. Evidence: `pretool-skill.ts:401-460`, and `skill-completion.ts` `isStaleLog`, which already refuses to credit a log older than the dispatch.

Research: better-than-training · `skill-completion.ts:290`, `:1073-1090` read 2026-12-02 · posttool never credits a stale log to a new dispatch, so the guard duplicates that protection · this made deletion the safe option.

- **2a (recommended)** Delete the guard and the code that handles its block code in `design-prep.ts`, `run-satellite-cadence-capture.ts`, `blueprint-run.ts` and `run-analytics-preflight-inputs-proof.ts`. It removes one gate behind four reports.
- **2b** Narrow it to admit drifted units. This adds a second reader of the unit store inside admission.

Pitfalls avoided: a second run that finishes on the same log could advance a phase twice. The leaf's done-criterion runs that case and shows one completion and one advance.

### 3 · What happens to the source-text pins (#996)?

`hook-runtime-overhead.test.ts:78-95` and `verification-gates.test.ts:582-763` read hook source files and match names and guard text. They failed a refactor that kept behavior the same.

Research: better-than-training · the seed and C's read of `verification-gates.test.ts:582-609` (four `readFileSync(...).includes(...)` tests) · B's keep list was the same form signpost 2a deletes · it changed the pick to delete with no conversion.

- **3a (recommended)** Delete every source-text assertion in those ranges, with no replacement. Runtime tests that execute the hook stay.
- **3b** Convert some into runtime tests. That adds tests for properties no recorded regression shows.

Pitfalls avoided: deleting a test that guards a real past regression. The leaf names, for each deleted case, the runtime test that still catches the same harm, or states that the case only pinned source text.

Reply `1a 2a 3a`.

Challenge check: B would add part three to 1 (narrow direct-mode blocking). C rejected it because 1a removes the state it covers. B would keep and convert some pins. C showed they are the same form 2a deletes. The remaining risk is unknown users of the `log-collision` code beyond the four found by grep, which the leaf's plan re-greps.

### Carries

- Signposts: forks/signposts.md (1a, 2a, 3a with the 2026-12-02 correction, 4a).
- Slot positions: slots/map-merged.md § Chart 1, slots/map-rebuttal-B.md § Forks, slots/map-rebuttal-C.md R3, R4, R12.

## Findings

- (A,B,C) delete `log-collision` and the #996 pins.
- (A,C) drop the manifest binding. (B) adds orphan retirement and the void re-answer. (C, R3) accepts the void re-answer and rejects direct-mode narrowing.
- (C, R12) `verification-gates.ts:233-236` writes the manifest, attempt, evaluator and build bindings the same way.
- (A) `isStaleLog` already refuses a stale log as a new dispatch's product.

## Taken

A's pick under Full autopilot, 2026-12-02: 1a 2a 3a.

Reasons: each choice deletes code or fixes the exact step that failed in the reports (signposts 1a, 2a). Rejected: 1b leaves the operator's two named recoveries broken, 1c adds a branch for a removed state, 2b adds a second store reader, 3b adds tests with no recorded regression. Standing dissent: none after the rebuttals (B conceded the dispositions, C accepted the void re-answer).

Binding decisions carried into the leaves:
- The manifest binding is not written, stored or checked as acceptance currency. The attempt, evaluator, build and artifact bindings stay.
- `record-residue-acceptance.ts` never reports `recorded` for an answer whose disposition stays void. It prints the binding that voided it.
- A completed gate run of the same skill, gate and phase that no longer reports a checker complaint retires it, also when no pending record exists.
- `log-collision` and every consumer of its block code are deleted.
- The source-text cases in `hook-runtime-overhead.test.ts` and `verification-gates.test.ts` are deleted with no replacement. Runtime tests stay.

Correction 2026-12-02 (A, after the final-shape check, slots/hook-gates-final-B.md and hook-gates-final-C.md). These replace the matching binding decisions above. Earlier text kept.
- [corrected, C D2] Manifest binding: stop writing it (`verification-gates.ts` where `ctx.manifest` is set, and in `bindingsFor`) and delete `manifestCurrent` and its call in `bindingsCurrent`. A `bindings.manifest` already stored on existing problems stays in place and is ignored. The `bindings_sha` hash stays over the stored object as it is. Stripping the stored field would void every existing acceptance in every consumer.
- [corrected, B 2, C D3] Void re-answer: `applyAnswerToState` refuses a `good enough` answer whose problem disposition is void. It writes no acceptance, leaves `pending_verification_gates` untouched, and `record-residue-acceptance.ts` lists it under `refused` with the voiding binding as the reason.
- [corrected, C D1, B 4] Orphan retirement: for a checker problem with no pending record, the entry-window clause of `runCoversFinding` does not apply. It retires when a current completed run (`gateRunCurrent`) of the same skill, gate and phase covers its unit scope and did not produce its key. The pending-finding path keeps `runCoversFinding` unchanged. B's extra date check is not taken, because a current run that did not produce the key already proves the complaint is gone.
- [corrected, B 1] `log-collision`: the four scripts named in 2a do not handle the block code. They number distinct log paths or reset pre-dispatch state, and `design-prep.test.ts` relies on that numbering. They stay. Only comments that give the guard as the reason are corrected. `block-ledger.test.ts` moves its cross-worktree ledger case to a PreToolUse block that survives. The plan checks whether `retired_completion_notices` keeps a reader after the delete (C note).
- [corrected, B 3] #996 pins: delete these source-text cases by title. `verification-gates.test.ts`: "skill-completion.ts does not contain skipVerificationGates", "skill-completion.ts does not contain execSync", "the gate executor uses spawnSync", "the gate executor uses process.execPath for bun binary", "skill-completion.ts consumes verification before core progression dispatch", "deliverable verification remains deferred until after verification gates in the extracted flow", "deliverable verification is guarded by !verificationGatesFailed", "shared-promotion failure blocks advancement in posttool-core.ts", "gate consume fails closed: applicability errors and unrun gates block", "the gate executor supports evidence gate type". `hook-runtime-overhead.test.ts`: "deliverable verification rename is wired through runtime", "skill-completion wraps commitStepOutputs in a fail-open boundary". Tests that run hook code or read settings.json stay.

Correction 2026-12-02 (A, after the leaf review, slots/leaf-review-B.md and leaf-review-C.md):
- [corrected, B,C] Void re-answer: the refusal tests the two causes an answer cannot cure, not the disposition status. Before writing anything on a `good enough` answer, `applyAnswerToState` calls `artifactCurrent(problem)` and then the per-binding checks in the order artifact, attempt, evaluator, build, and refuses naming the first that fails. This also covers a never-accepted complaint, which reads `open` and not `void` (B). A phase re-entry or a `bindings_sha` mismatch is cured by the answer and is recorded (C).
- [corrected, B,C] #996: 3a stands as written. The deleted cases get no replacement. Standing design's false-expectation line covers them, because a text match never ran the behavior it was added for.
- [corrected, B] `retired_completion_notices` stays. `completionNoticeRecords` reads it.
