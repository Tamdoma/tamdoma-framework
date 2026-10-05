# Rebuttal A: spec-mutation-anchors

## Forks

One substantive fork: helper (A) versus inline assertions (B). Everything else agrees — literal `split`/`replace` counting, two added assertions per test, counterexample on spec copies, 4a proof, anchors stay protected.

### Resolution: keep the shared `replaceAnchor` helper

The design explicitly sanctions it ("a small shared helper in that file ... is allowed if both tests use it"), and both proposed edits are byte-identical in logic. A helper guarantees the two guards stay semantically identical — one future change to anchor semantics cannot silently update one test and not the other. Inline duplicates two copies of the same guard for no behavioral gain. B's counter, that inline keeps failure context beside the mutation, does not survive inspection: Bun reports the failing `expect` line inside the helper plus the call stack, so the diagnostic still names the anchor and points at the failing test.

This resolves as a design-sanctioned preference, not a defect in B. Either implementation satisfies the brief; A's is chosen for single-source guard logic.

## Conceded points from B

- B's proof discipline is stricter and correct: the proof script must run the actual saved old test source and the actual candidate test source, not a reimplemented imitation. A's position named the four parts but did not spell this out; adopt it.
- Redirect only `readSpec` (or the spec path) to scratch; keep cwd at the worktree so corpus, emitter and hook reads stay real. Adopt.
- On the negative run, require the diagnostic to identify the anchor (don't pin Bun's whole output wording) and prove the setup actually reworded the scratch spec first, so a harness/import failure can't masquerade as a rejection. Adopt.
- Duplicate-anchor counterexample: run a copied spec with the anchor doubled and require the count assertion to reject it. Worth adding to part 2.
- F3 live evidence is verified: 17 `test(` and 19 `expect(` calls in the file today, so 23 executed assertions after the repair, and `bun test` requires the `./` prefix per the standing lesson.

## No other forks

B's claim that neither anchor is released from protection matches the design ("an anchor stays protected until no test reads it"); both anchors remain read after this leaf. B's scope (one file, no checker edits, no spec edits) matches A's.
