# Leaf review B: outcome-dir-output

## unit-verdict-blocks

- F1 Missing criterion: a replay with an unchanged log re-creates the dead state. `recordOutcomes` (`unit-outcomes.ts`) skips an attempt whose `attempt_id` and `log_fingerprint` are already stored, and `attempt_id` is the handoff id. Criterion 3's natural fix is delivering the missing file, which leaves the log untouched. On recheck `evaluateUnits` returns `complete`, the skip keeps the store at `unresolved`, and the brief compares against the returned outcome. Consequence: verdict `passed`, store `unresolved`, coverage refuses, recheck says "completion already passed", log-collision blocks. That is #875's end state. A same-handoff re-dispatch hits it too when the new log is byte-identical, which design-log-outputs makes likely. Comparing against the store instead blocks forever. Add a criterion: after the missing output is delivered with the log unchanged, recheck completes and the store reads `complete`. The fix home is the skip in `recordOutcomes`, which this leaf owns.

- F2 Wrong claim in the binding text. Taken 2a, copied verbatim into design.md, says "Handled inside `artifactRevisionFor` so every read of a declared output treats a directory as not delivered". `domainCheck` builds `empty` by calling `readArtifactBytes` on every path before it tests `missing`, so a directory still raises EISDIR there for a done unit. The brief names both reads, so the two texts disagree. Consequence: an implementer following the binding text fails criterion 1. Correct 2a to name the read both paths share (`readArtifactBytes`).

- F3 Wrong claim about `design-satellite-homepage/test/package-log.test.ts`. The binding avoidance lists it as an old proof pinning the directory raise. Its one test expects `complete` and pins nothing this leaf changes. Consequence: both leaves edit one file with no blocked-by. Remove it from this leaf.

- F4 Ownership gap. The test that does pin the raise is `.claude/workspaces/seo/satellite-network/test/unit-outcomes-declared.test.ts`. "Owned surfaces ... and their tests" does not reach that directory. Name it.

- F5 Criterion 4 names "permission denied" as the throw. Mode bits do not deny root, so the red-first proof depends on the uid running the suite. A path under a regular file raises ENOTDIR from `fileBytes` on any uid. Drop the parenthesis or name that case.

- F6 Missing consumer: the step commit. `freezeStepOutputs` (`step-commit.ts`) reads `verified_units`, and `commitVerifiedStepOutputs` runs only when `completion` is computed. Today a multi-unit dispatch with one unproven unit commits. After this leaf it does not, and `verified_units` is emptied for the proven siblings too. I did not trace whether a later rerun of only the unproven unit commits the siblings' files. The design's consumer list must state it, or a criterion must prove it.

## design-log-outputs

- F7 `package-log.test.ts` is this leaf's, not an open question. It splits each `## Log` section on its yaml fence and matches the placeholder line this leaf deletes, so it fails on the prose change. Criterion 3 proves the same thing (`evaluateAttempt` over the instructed outputs reads `complete`). Consequence as drafted: two tests for one criterion, or a failing test found late. State that criterion 3's proof replaces the old test.

No disagreement with the rest.
