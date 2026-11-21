# Final-shape check D: completion-records

Slot D, 2026-11-20, framework main 4e5832fe2c. Disagreement only. Every code claim is my own read on that commit (tier better-than-training). Nothing in the repo was run or edited. Two small in-memory checks are named where used.

## [C]1 deliverable bindings (#763)

Three cases break as written.

- K1 The binding key and the checked file can be two different paths, which makes the excuse unreachable.
  - Path and function: `artifactsCurrent` in `.claude/hooks/infrastructure/residue-triage.ts` resolves each `bindings.artifacts` key with `resolveDeclaredArtifact` (`.claude/skills/_shared/libraries/repo-paths/index.ts`): repo-rooted unless the path starts with `.spec` or is an existing absolute path. A null `fileSha` returns false. `runDeliverableVerification` in `deliverable-verification.ts` finds a placeholder file through `remappedObligationPath(key, promotion)` and then under each `outputRoots` prefix, and pushes the row with `path: key`, the unmapped obligation path. `recordDeliverableOutcome` receives only `{ path, source }`. It has no promotion roots and no output roots.
  - Case: a placeholder failure on an output declared relative to an output root, or on a shared-promoted output. If the writer binds `item.path`, `resolveDeclaredArtifact(item.path)` points at a file that does not exist.
  - Consequence: `artifactsCurrent` is false on every read. The acceptance is void the moment it is recorded. The operator accepts, the recheck blocks, and it repeats. That is #763's symptom on the one failure class that has bytes.
  - What removes it: the scan that read the file reports the path it read, as a repo-relative path, in the failure row. The binding uses that path. Done-criterion: accept a placeholder failure on an output found under an output root, then recheck, and it closes.

- K2 "A missing file gets none" keeps an old answer alive when an accepted file is deleted.
  - Path and function: `applyTriageProblems` in `hook-state-core.ts` replaces the whole problem on re-record and keeps only `answer`, `answered_by` and `date`. `residueDisposition` compares `bindings_sha` only when `problem.bindings !== undefined`, and `bindingsCurrent` returns true for undefined bindings.
  - Case: an existing file with placeholder text is accepted. The file is then deleted. The re-recorded problem has the same id and, if "none" means no `bindings` at all, no bindings.
  - Consequence: the answer given for a placeholder file now excuses a missing file, and the completion commits and promotes. This contradicts the Taken avoidance line "changed bytes of an accepted existing file" stays blocked.
  - What removes it: every deliverable problem carries `bindings`, with `artifacts: {}` for a missing file. `TriageBindings.artifacts` is a required field anyway. The sha comparison then always runs.
  - Conflict with a Taken line: "old acceptances on existing files void once" becomes "every old deliverable acceptance voids once". An old acceptance holds the hash of `null`, which matches no bindings object.

- K3 The two writers of the same problem must produce the same bindings, and today they call verification differently.
  - Path and function: `evaluateVerificationDisposition` in `posttool-core.ts` calls `runDeliverableVerification(logPath, handoff, skill, promotion)`. `deliverableRefusal` in `.claude/hooks/userprompt/userprompt-controls.ts` calls it with three arguments, no promotion roots, and re-records on every checkpoint Approve.
  - Case: a checkpoint phase with shared output. The completion is excused, promotion moves the file, the gate arms and the phase stays current. Approve re-records the problem. If the binding differs (other path, other sha, or no attempt binding), `applyTriageProblems` installs it and the stored `bindings_sha` no longer matches.
  - Consequence: Approve is refused after the recheck already passed, with nothing changed by anyone. This conflicts with the Taken line "an identical rerun of the same attempt keeps its answer". Combined with K1 it does not clear on a second answer.
  - What removes it: the binding is computed in one place from the verification result, so both callers store the same object. Done-criterion: excused completion at a checkpoint phase with shared output, then Approve, with no second answer. Confidence is medium. I did not trace what Approve's verification finds after a promotion on main today.

One smaller point. "A failing file that exists" must mean a regular file. The `deliverable directory is empty` row names an existing directory, and `fileSha` returns null for it.

## [C]2 entry filter (#765)

One case leaves the avoidance mechanism unreachable. The rest holds: the seed's own case passes (hook state is per workspace through `specPath`, same workspace `seo`, leaving blueprint `satellite-network-v2`), and the existing test "enter: refuses while unfinished blueprint-mode records stay open" stays green because its record sits in the current slot.

- K4 "Its phase is history of that walk" depends on the leaving blueprint still resolving to the same phase list.
  - Path and function: `readResidueFreshness` in `residue-triage.ts` returns `walkPhases` only when the blueprint resolves, and treats the walk as completed only when `snapshot.phase === 'completed' && snapshot.currentPhaseIndex === resolution.phases.length`. Otherwise it returns `{ phaseEnteredAt }` alone, and `phaseIsHistory` is false for every phase.
  - Case: the walk completes with an orphan record. Before the next entry a framework update adds or removes a phase in that blueprint, or removes the blueprint, or the saved extension selection stops resolving. The seed had two weeks between completion and entry.
  - Consequence: nothing is history, entry refuses again, and recheck still refuses the left phase. #765 returns after any update that touches the finished blueprint.
  - What removes it: for a record that names the leaving blueprint, the saved `phase: completed` of the leaving snapshot decides. `buildWalkReceipt` in `walk-receipt.ts` already uses exactly that test for `finished`. A mid-walk leave keeps the `phaseIsHistory` test. Done-criterion: a completed walk whose blueprint gained a phase, with an unfinished record, enters.

No conflict with [C]1, [C]3 or the Taken answers.

## [C]3 helper skip rule (#773)

One case breaks as written.

- K5 "Keeps every other line" turns an interior blank line or comment of the old value into the end of the skip, and the lines after it are kept as orphans.
  - Path and function: `upsertProgressionField` in `hook-state-checkpoint.ts`, called by `enterBlueprintChecked` for 19 fields, including `extension_selection_log`, `selection_log`, `selected_extension_ids` and `blueprint_bindings`.
  - Case: the old value is a block that holds a blank line or a column-zero comment, for example a log row with a two-paragraph block string. No framework renderer writes that shape (`renderBlueprintBindings`, `renderSelectionLog` and `renderRetiredList` write indented single lines). `extension_selection_log` rows have no script writer in the repo. `admin-select-extensions/SKILL.md` has the agent write them, so the shape is agent-written.
  - Consequence: entry writes `extension_selection_log: []`, keeps the blank line, then keeps the indented rest of the old value. I parsed that result with the repo's js-yaml in memory: "bad indentation of a mapping entry". The same happens with a comment line inside an old sequence. The workspace state.md stops parsing right after entry, so `parseWorkspaceStateSnapshot` returns no phase and every hook loses the walk. Main's helper drops these lines today, so this would be a regression.
  - What removes it: while skipping, hold blank and comment lines. Drop them when a continuation line (indented, or a column-zero `-` item) follows. Keep them when any other line or the end of the frontmatter follows. The Taken fixture still passes byte-identical, because there the comment and blank line are followed by a key.
  - Done-criterion to add: replacing a block value that has an interior blank line and an interior comment leaves frontmatter that parses and holds no line of the old value.

No conflict with [C]1, [C]2 or the Taken answers.

## Split

none.

## What to change before handing the leaves

1. [C]1: bind the path the scan actually read (K1), give every deliverable problem a `bindings` object (K2), and compute it in one place for both callers (K3).
2. [C]2: for the leaving blueprint, let the saved `phase: completed` decide (K4).
3. [C]3: hold blank and comment lines until the next line shows whether they were inside the old value (K5).
