# Leaf review, slot C

## accepted-complaints-survive-edits

- V1. The void re-answer rule is misstated and would break the normal re-accept. `residueDisposition` returns `void` for four causes (`residue-triage.ts:620-644`): phase re-entry (`entered_at` differs), `artifactCurrent`, `bindings_sha` mismatch, `bindingsCurrent`. A re-answer cures two of them, because `applyAnswerToState` re-stamps `entered_at` and `bindings_sha` (`residue-triage.ts:262-275`). "Refuses a `good enough` answer whose problem disposition is void" (design, and criterion 3's condition) therefore refuses the legitimate re-accept after a phase re-entry.
  - Fix, decision text: refuse only when the disposition would still be void after the answer is applied, which means `artifactCurrent` or `bindingsCurrent` fails.
  - Fix, brief: add a criterion. A `good enough` re-answer on a complaint that is void only because the phase was re-entered is recorded and reads `accepted`.
- V2. "The voiding binding named in the reason" has no source today. `bindingsCurrent` (`residue-triage.ts:595-603`) and `artifactCurrent` (`:336`) return a bare boolean and `Disposition` carries no reason. The implementer must guess between widening `Disposition` (three consumers) and re-running the checks one by one.
  - Fix, design: name it. `applyAnswerToState` calls the existing per-binding checks in order and names the first that fails (artifact, attempt, evaluator, build). `Disposition` is unchanged.
- V3. Design line "the time to compare in `applyAnswerToState` is the same `fresh` context" is moot once V1 is fixed. The two voids that remain do not read `fresh`. Delete the line, or the implementer threads a parameter nothing uses.

## drop-log-collision-guard

- V4. Criterion 4 cannot pass within ownership. "No comment in the repo gives the guard as a reason" also covers `design-satellite-homepage/test/design-prep.test.ts:1179,1210,1692`, which name the guard in comments and are not in the owned surfaces. Command: `grep -n log-collision .claude/skills/design-satellite-homepage/test/design-prep.test.ts`. `issues/` and `learnings/history/` also hold the word as history.
  - Fix: add that test file's comments to owned surfaces, and scope the criterion to code under `.claude` and `integrations`.
- V5. Criterion 3 names a test case ("the cross-worktree block-ledger case") and describes test upkeep, not an outcome. Fix: move it to the design as an owned-surface note. If an outcome is wanted, state it as "a PreToolUse refusal in one worktree is still recorded in the shared block ledger".
- V6. Criterion 2, first half, leaves the end state open. With the log not rewritten, `skill-completion.ts:290-295` yields `NO_LOG: log at … predates this run`. The criterion says only "does not advance". Fix: name the result the operator sees (the completion is blocked with that NO_LOG evidence), so the implementer does not have to decide whether a silent no-op counts.

## drop-source-text-pins

- V7. The brief contradicts the binding decision it copies. Taken says the cases are "deleted with no replacement" and 3a says "no conversion". The brief's What and criteria 2 and 3 allow a replacement runtime test per case with a "recorded past regression", found by `git log -L` or `-S` over 12 cases. That is a judgment the implementer must make 12 times, with no rule for what counts as recorded, and it is the conversion 3b that was foreclosed.
  - Evidence for the simpler reading: the standing design's own clause covers these cases as "a false or outdated expectation" deleted "with its reason". All 12 listed titles are text reads of hook source (command: an `awk` pass over both files for `readFileSync(` or `readRepoFile(` inside each `test(`). A text match never executed the regression it was added for, so it guards nothing at runtime.
  - Fix: either drop the replacement path (criterion 2 becomes: the report lists each deleted case with the runtime test that covers the harm, or states it pinned text only; criterion 3 goes), or record the door's reading as a dated correction in `forks/hook-gates.md` Taken so the decision and the brief agree. I recommend the first.
- V8. Title list: none. The 12 titles match the source-text cases in both files. The other text-reading tests there read `settings.json`, a gate JSON or kit docs, and correctly stay.
