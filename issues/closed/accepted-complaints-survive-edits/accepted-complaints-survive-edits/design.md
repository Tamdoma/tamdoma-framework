# Design: accepted-complaints-survive-edits

## Binding decisions, verbatim

Copied from the chart `issues/chart/issue-loops/`. A's picks and corrections are A's under the operator's Full autopilot grant (2026-12-02), never operator words.

### Signposts (forks/signposts.md, Taken, excerpt)

1a: Keep a report when current code on a live path still has the defect, and fix it by changing or deleting that code. 2a: Narrow blocking authority to deterministic invariants read from one source of truth. Delete checks that pin source form rather than runtime behavior, and duplicate vetoes. Untouchable: client-original write protection, secrets, live-change and spend grants.

### Hook gates, question 1 (forks/hook-gates.md, Taken with the 2026-12-02 correction)

Answer 1a: drop the manifest binding from the currency check. A re-answer on a void problem says why it is void instead of reporting `recorded`. A completed rerun of the skill retires complaints it no longer reports, also when no pending record exists.

Reason: each part fixes a step the operator took in #957, and the first part deletes code. Foreclosed: 1b (only drop the binding: re-answering and rerunning stay broken for the other bindings), 1c (narrow `verification-gate-failure.ts` for direct mode: a branch for a state 1a removes).

Binding decisions as corrected:
- Manifest binding: stop writing it (`verification-gates.ts` where `ctx.manifest` is set, and in `bindingsFor`) and delete `manifestCurrent` and its call in `bindingsCurrent`. A `bindings.manifest` already stored on existing problems stays in place and is ignored. The `bindings_sha` hash stays over the stored object as it is. Stripping the stored field would void every existing acceptance in every consumer.
- The attempt, evaluator, build and artifact bindings stay. Each changes only when the checker's input, the checker or the output changes, and then the complaint is about something else.
- Void re-answer: `applyAnswerToState` refuses a `good enough` answer whose problem disposition is void. It writes no acceptance, leaves `pending_verification_gates` untouched, and `record-residue-acceptance.ts` lists it under `refused` with the voiding binding as the reason.
- [corrected at leaf review, (B,C)] The refusal tests the two causes an answer cannot cure, not the disposition status. `residueDisposition` returns `void` only when an acceptance exists, so a never-accepted complaint with a changed artifact reads `open` (B). And a phase re-entry or a `bindings_sha` mismatch is cured by the answer itself, since `applyAnswerToState` re-stamps `entered_at` and `bindings_sha` (C). So before writing anything on a `good enough` answer, `applyAnswerToState` calls `artifactCurrent(problem)` and then the existing per-binding checks in the order artifact, attempt, evaluator, build, and refuses naming the first that fails. `Disposition` and `residueDisposition` keep their shape.
- Orphan retirement: for a checker problem with no pending record, the entry-window clause of `runCoversFinding` does not apply. It retires when a current completed run (`gateRunCurrent`) of the same skill, gate and phase covers its unit scope and did not produce its key. The pending-finding path keeps `runCoversFinding` unchanged. B's extra date check is not taken, because a current run that did not produce the key already proves the complaint is gone.

Exclusions: `log-collision` (leaf drop-log-collision-guard) and source-text tests (leaf drop-source-text-pins) are not this leaf's.

### Standing design

Installed path: /home/ivan/.akrogon/releases/dbd2bc02cb7c63076db2b6d55967f0fe078765b5/skills/chart-issues/assets/standing-design.md.

Interpretation: criteria 1, 3 and 5 are bug fixes and show their own test failing on the base and passing after. Criteria 2 and 4 guard the change against voiding stored or re-entered acceptances. All are proven at the real boundary: the hook state functions through `residueDisposition`, the pretool Skill admission and the `record-residue-acceptance.ts` CLI. Tests use temporary state files and the existing hook test fixtures, no new machinery. No live run and no model call.

## Leaf architecture

Owned surfaces: `.claude/hooks/infrastructure/residue-triage.ts` (`manifestCurrent`, `bindingsCurrent`, `applyAnswerToState`), `.claude/hooks/infrastructure/verification-gates.ts` (the `ctx.manifest` write and `bindingsFor`), `.claude/hooks/infrastructure/hook-state-tracking.ts` (the checker-problem retire loop), `.claude/workflow/scripts/record-residue-acceptance.ts` (result classification), and their own tests under `.claude/hooks/tests/` and beside the script.

Changed state and its consumers:
- `TriageBindings.manifest` is no longer written. In `verification-gates.ts` only the `ctx.manifest` assignment and the `bindingsFor` copy go. `ctx.evaluator` is set inside the same manifest-path branch and stays (B). Readers: `manifestCurrent` (deleted). `hook-state-core.ts` keeps the optional field in the type so stored problems still parse. Open for the plan: any other reader of `bindings.manifest` found by grep.
- `residueDisposition` no longer voids on the manifest. Consumers: close, Skill admission (`verification-gate-failure.ts`) and effort reconciliation read the same disposition and need no change.
- `applyAnswerToState` gains a refused outcome naming the failing check. Consumer: `record-residue-acceptance.ts`, which already has a `refused` list, and skips its `pending_verification_gates` delete for a refused answer. Open for the plan: the exact refused return shape, keeping the existing `refused` output keys.
- The retire loop retires orphan checker problems under the rule above. Consumer: `verification-gate-failure.ts` reads unretired problems. The pending-finding loop after it is unchanged.

