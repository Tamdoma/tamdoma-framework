# Rebuttal D: completion-records

Slot D, 2026-11-20, framework main 4e5832fe2c. Disagreements only. Every code claim is my own read on that commit (tier better-than-training) unless marked.

## Fork deliverable-excuse (#763)

Q1: none.

Q2 (differ item 1): I withdraw my O2. The merged reason for O2 ("hashing reason text voids acceptances on wording") argues against my own rejected O6. It does not answer B's O3, which binds bytes and not text.

- P1 The revision half of O3 is right and the mechanism already exists.
  - Evidence: `residueDisposition` in `.claude/hooks/infrastructure/residue-triage.ts` voids an acceptance when `problem.bindings` is set and `acceptance.bindings_sha` differs from its hash, and when `bindingsCurrent` fails. `artifactsCurrent` compares each `bindings.artifacts` path to a sha, and a deleted file voids. `recordDeliverableOutcome` in `deliverable-verification.ts` sets no `bindings`, so `artifactCurrent` (opaque 16-hex revision) is the only check and it always returns true.
  - Evidence: `residue-triage.md`, "The operator decides per problem": accepted residue is "scoped to the named obligations, the artifact revision, and the accepting operator". Decision-792 item 3 (operator, 2026-11-20) keeps "an operator acceptance still voids when its bound artifact changes".
  - Consequence if built as O2: after the Q1 fix, an acceptance does more than admit. It closes the step, commits and promotes. A file accepted with placeholder text and then rewritten, still failing, is committed and promoted with no new answer. That contradicts the doc and the lock.
  - Pick: `recordDeliverableOutcome` sets `bindings.artifacts` for a failing path whose file exists. A missing file gets no binding. This also closes my F6 case (accepted as missing, later present with placeholder text): the re-recorded problem gains bindings, the old acceptance's `bindings_sha` no longer matches, and it voids. No reason text is hashed.
  - Cost: old acceptances on existing files void once and are asked again (6a, fail loud). The plan must confirm that re-recording an existing problem updates its `bindings` (`applyTriageProblems`, which I did not re-read for this point) and the minimum `TriageBindings` shape.

- P2 The attempt half of O3 should use the existing `bindings.attempt` only, not "any re-admission".
  - Evidence: `attemptCurrent` in `residue-triage.ts` compares the handoff id and `inputs_sha`. An identical rerun at the same handoff keeps both.
  - Consequence if built as "re-admission needs a fresh answer": an identical rerun where the same file is still missing asks the operator the same question again. Phase re-entry already voids.

Pitfalls, proof: none.

## Fork left-walk-entry (#765)

Facts: none.

Q1 (differ item 2): I keep O1 and disagree with O2.

- P3 The recovery O2 names refuses in the seed's own case.
  - Evidence: `closeEndedSession` in `.claude/workflow/scripts/stop-excluded-worker.ts` throws `STOP_EXCLUDED_TASK_DIR_MISSING` when `sessionTasksDir` does not exist. `sessionTasksDir` resolves under `CLAUDE_CODE_TMPDIR` or `os.tmpdir()/claude-<uid>/<slug>/<session>/tasks`. The function's own comment says every refusal leaves hook state byte-identical. The seed (practitioner, 2026-11-20) hit the refusal two weeks after the run.
  - Consequence if built as O2: the refusal text points the operator at a command that refuses once the temp dir is gone. The only exit left is the hand deletion the seed reports. The seed stays open.

- P4 When the O2 recovery does succeed it writes new blocking state for a walk that is over.
  - Evidence: `closeSessionEndedAttempt` in `hook-state-tracking.ts` writes a hard-break fact and a triage problem. `enterBlueprintChecked` in `hook-state-checkpoint.ts` deletes blueprint dispatch records and the checkpoint gate. In the part I read it deletes no `triage_problems` and no `hard_breaks`. `residueDisposition` returns `hard-break` for that problem with no acceptance path.
  - Consequence: a hard break that cannot be accepted enters the next walk. Whether a reader in the next walk blocks on it I did not trace (low confidence).

- P5 B's reason ("a later success cannot prove the old worker stopped") is true and already ignored everywhere else.
  - Evidence: `deleteBlueprintPhaseRecords` deletes unfinished records of departed phases at every non-final advance with no proof, and `checkedProgression` in `posttool-core.ts` advances without reading siblings (merged Facts, A verified the `advancement.to !== 'completed'` branch).
  - Consequence if built as O2: the final phase alone demands proof, and only at the next entry, after the walk's outputs were already used. The demand protects nothing at that point.

Q2, pitfalls: none.

## Fork phase-writer (#773)

Q1: one correction to my own map. I wrote that `upsertProgressionField` is "top-level only by construction". It only replaces top-level keys, but it also deletes lines. See Q2.

Q2 (differ item 3): B's fact is right. Two points in the merged text are wrong, and the fix belongs in this leaf, in the helper.

- P6 "Adopting it for `phase` makes that reachable on every advance" is wrong. It is reachable on every advance on main today.
  - Evidence: `advanceFromChecked` and `rewindChecked` already call `upsertProgressionField` for `active_skill` and `phase_entered_at`. `reconcileChecked` calls it for up to 2 fields and `enterBlueprintChecked` for 19.
  - Evidence: I ran the helper's source, copied unchanged, in memory. Upserting `phase` deleted the comment line, the blank line, a `"quoted-key": 1` line and a `hyphen-key:` mapping with its child that followed it. Upserting `active_skill` and `phase_entered_at`, as main does today, deleted a comment after `active_skill` and a trailing `notes-2: keep` root key after `phase_entered_at`.
  - Consequence if the chart treats this as new reach from O1: the leaf guards only the two new call sites and the same loss stays on the four existing writers.

- P7 B's fallback ("else a column-zero scalar replacement in the isolated frontmatter") should be rejected.
  - Consequence: it is the anchored-regex option the merged notes already reject (a second writer for the same fields), and it leaves the helper's loss in place for `active_skill`, `phase_entered_at`, reconcile and entry.
  - Pick: fix the skipper in `upsertProgressionField`. After a replaced key it drops only lines that belong to the old value: lines that start with a space or tab, and column-zero `- ` sequence items. Any other line ends the skip and is kept. All callers get the fix through one function.
  - Cost: a few lines in one function. The plan must check block values that the framework itself writes (`renderBlueprintBindings`) still replace cleanly.

- P8 "Test unchanged siblings first" passes on today's fixtures and proves nothing.
  - Evidence (lookup, test inventory): no fixture has a comment, blank line, quoted key or hyphenated key directly after a written field. RW2 in `manual-phase-close.test.ts` has a plain nested mapping below `phase:`.
  - Consequence: the leaf goes green with the loss still shipped. The done-criterion fixture needs those four line kinds directly after each of `phase`, `current_phase_index`, `active_skill` and `phase_entered_at`, and must assert them byte-identical after advance, rewind, reconcile and entry.

Pitfalls, proof: covered by P8.

## Split

One change. The #773 leaf's outcome becomes "progression writes change only the named top-level fields and keep every other frontmatter line", which now includes the helper fix. Still one leaf, no blocked-by. The P1 binding work sits in the #763 leaf because it edits the same function (`recordDeliverableOutcome`) and shares its fixture. If A splits it out, neither part consumes the other's output.

## Recorded only

none.

## Summary of where I moved

1. Item 1: from O2 to B's O3, narrowed to existing `bindings.artifacts` plus `bindings.attempt` (P1, P2).
2. Item 2: O1 stands. O2's named recovery refuses in the seed's own case (P3).
3. Item 3: fix the helper's skipper in this leaf. The loss is already live on main (P6).
