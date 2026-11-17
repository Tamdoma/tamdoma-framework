# Leaf review: judgment-unit-close (slot C, as implementer)

## Disagreements

D1. Criterion 2's proof options do not reach the thing proven. The named candidate case calls only `evaluateAttempt` and `unitStatus`; it never runs advance-phase, records no residue state, and has no missing-output refusal. A new case in the unit-outcome test file cannot fix that, because a manifest close needs an admitted dispatch record matching the manifest before coverage is even read. Restrict the new case to the phase-advance test harness, or drop the advance-phase claim from the criterion.
Evidence: .claude/hooks/tests/unit-outcomes.test.ts:556-584, .claude/workflow/scripts/advance-phase.ts:479, leaf brief.md:14 and design.md:19. 2026-11-17.

D2. Criterion 1's "log `findings` are not for a model's choice" is too absolute for review units. A rendered-review unit already completes as `done` with findings naming its negative judgment, while the choice and reason sit in its review artifact. The passage must ban findings as the place the choice and reason live, and as a way to make a unit incomplete, without telling review designers to stop reporting findings. As written, the reviewing seat could enforce the absolute reading.
Evidence: .claude/hooks/tests/unit-outcomes.test.ts:577-583, leaf brief.md:13. 2026-11-17.

D3. Nothing tells the designer that a `done` judgment does not cover a real gate finding. Pending and triage refusals run after manifest coverage and still refuse the close, which is signpost 4a. The criterion 2 fixture has no gate, so a passage that reads "report done and the phase closes" would pass review and teach the wrong close rule. Add that sentence to criterion 1's required content.
Evidence: .claude/workflow/scripts/advance-phase.ts:861 and :902, leaf brief.md:13-14. 2026-11-17.

D4. Brief and design disagree on what happens if criterion 3's answer is yes. The brief is completable either way: report the answer, passage matches it. The design says the leaf stops and a code change goes back to the door. An implementer cannot satisfy both readings, and the stop is not needed for the brief's own route, since the passage already keeps the reason out of findings. Pick one before planning.
Evidence: leaf brief.md:15, leaf design.md:23. 2026-11-17.
