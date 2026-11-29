# Review A: matcher-owns-label-pair

Initial review, slot A, blind. Base `650f863be5dbc7eea683a231a2edb2ded989a0a1` (current `origin/main`, equals the branch merge-base); reviewed head `a10547d65a7706e80dfe42e930e5023e12d159ee` (two commits: `cd60266e5c` test proofs, `a10547d65a` product fix).

## Verdict: ready

No Fixes, no Nits.

## Judgment against plan, brief and design

**Locked design**: 1a implemented exactly — the pair is derived from `sentence.normalized` inside `matchSentence` (one `: ` occurrence by first-`indexOf` plus a second-occurrence disqualify, label ≤ 80 characters, `/[.!?]/` rejection, non-empty sides), the fallback runs only after direct containment fails, and both sides must appear in the corpus. `WriterSentence.pair`, `labelBodyPair` and both spreads are deleted; the render word-stream fallback in `coverage-core.ts` is untouched (fork Q2 exclusion holds); 2a holds — no word-stream fallback entered the mockup matcher. `mockup-paragraph-coverage/INDEX.md` step 10 states the rule accurately against the code, including the bodyless-still-fails clause.

**Criterion 1**: the fixture's variant-01 has real intervening text between the label `<h3>` and body `<p>`, so direct containment fails and only the pair rule can match; the CLI test spawns the real `run-coverage.ts` process and asserts per-mockup per-spelling verdicts from the written report. Red on base is recorded in plan.md (`check mockup-criteria-red-base`: `COVERAGE fail matched=2 missing=4`, both spellings MISSING), green after (`check mockup-coverage-criteria-head` on head). I reran the criterion file independently on the reviewed head: `check review-verify-criteria: 0 implementation/check-review-verify-criteria-1795913210342-37491.log` — 41 pass 0 fail. The label `Meridian booking note` appears exactly once per mockup in its own element, so the uniqueness mechanism holds.

**Criterion 2**: the deliberate-break evidence is the right form — the base misses for the wrong reason, so the violation edit (a matcher checking only the label) was the only way to show the test holds the body requirement, and its red output (`COVERAGE pass matched=6 missing=0` where exit 1 with two MISSING was required) proves the test catches exactly the failure mode the binding mechanism names. The edit was confined to `matcher.ts` and discarded before the test commit; the final diff contains no trace of it.

**Criterion 3**: census suite green on head with the kit byte-identical (the leaf diff touches no `render-paragraph-coverage/kit/` path); the planning-time parity run (28/28 PASS under the new matcher) answers the design's open question with direct evidence rather than argument. The scan test's limitation (name-keyed, exact spread shape) is recorded in plan.md D5 and the report; it is a regression detector for the locked deletion outcome, layered under typecheck, and is a legitimate function check, not a model-choice proxy.

**Tests vs acceptance criteria**: no criterion lacks a test that would catch its failure; the CLI test is at the real boundary the brief locks (the CLI process and its written report); no mocks; the bug fix shows fail-before/pass-after and the deliberate break; the `Test-Change:` trailer on `cd60266e5c` names the file and states no existing expectation changed — verified: the diff adds blocks only, edits nothing pre-existing in `verify-fixtures.test.ts`; the product commit touches no test path and needs none.

**Proof-command fidelity**: `implementation/report.md` runs the commands plan.md names (the focused criteria command, both validator npm scripts), proof reruns happened on the committed head after the product commit, and `akrogon verify` returned `verify leaf a10547d65a...: green` with setup and cheap exit 0. No test was skipped, filtered or disabled; no runner configuration changed.

**Docs**: the only affected docs are the two INDEX.md files, both edited; mockup INDEX step 10 matches the implementation clause for clause (`exactly one ': '` separator, 80-character cap, `.`/`!`/`?` exclusion, both sides render, fallback only after verbatim containment fails); render INDEX's "Typed Payloads" line stays accurate because the split behavior survives in the shared matcher. Live listing check: no `AREA.md` in the diff. Grep across `.claude`, `docs`, `integrations`, `shared` finds no other doc referencing the split rule or the pair field. No documented behavior beyond these pages changed.

**Widening semantics**: the fallback now applies to any writer sentence with exactly one `: `, not only list items. This is the fork's accepted scope (monotone, MISSING→MATCHED only, no re-judging of passed work), and the mockup fixture suite staying green under the planning simulation is evidence no existing verdict depended on the narrower reach. A colon-sentence whose sides happen to render in unrelated text can now match where it previously missed — inherent to the binding decision's any-position-in-corpus semantics, locked at charting; not a finding.

**Lessons**: no `learnings/LESSONS.md` line removal in the diff, nothing to judge. No reusable lesson found in this review.

## Evidence summary

- Diff inspected whole: 11 files, 112 insertions, 28 deletions across the two commits.
- Independent run on the reviewed head: `check review-verify-criteria: 0` — 41/41 pass.
- Kept logs read: red-base, violation-red, head-green, render-suite-green, cheap-verify-green; all consistent with the report's claims.
- No red checks with no cause in the diff encountered during review; the brief land-run wait (`waiting for framework/activate-workspace-target-line land`) resolved and is not a failure.
