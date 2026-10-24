# Sub-brief U5: backlink analysis repair before propagation

## 1. Goal

Route refusals caused by artifacts an earlier step of the same route wrote through the repair rule before the HALT propagates (plan D10), in three files under `.claude/skills/test-audit-backlink-portfolio/subroutines/`: `phases/whole-skill-analysis.md`, `analysis/disavow-tail-build.md`, `analysis/diff-vs-prior-run.md`. Brief done-criterion 8.

## 2. Numbered acceptance criteria

1. `whole-skill-analysis.md` steps 13 and 14 and its `## HALT Propagation` section: a refusal caused by an artifact an earlier step of the same route wrote (for example a malformed `analysis/disavow-legit-marks.json` or `analysis/coverage-unclear-marks.json` written at step 13 or 11) reruns that producing step and the refusing step under the repair rule (`common-boilerplate.md#halt-protocol`) before the HALT propagates. Every other leaf HALT and rebuild refusal still propagates unchanged.
2. `disavow-tail-build.md` step 6: same repair-before-propagate line for a refusal caused by a same-route artifact (the marks file is the concrete case: `legit-marks-malformed`). The blanket "do not retry by editing run files" wording is replaced so repair is permitted; hand-editing pulled run files stays forbidden.
3. `diff-vs-prior-run.md` step 3: `do not retry` is deleted and only the hand-edit ban remains — wording like `Hand-editing pulled run files or the prior pack stays forbidden`; the file contains the lowercase token `hand-edit` and does not contain `do not retry`. The repair-rerun decision for artifacts stays with the caller (`whole-skill-analysis.md`).
4. Each of the three files contains the lowercase token `repair` where the repair route is described (diff-vs-prior-run may carry it only inside its narrowed line or not at all — the test requires `repair` only in the first two files).
5. `bun test ./.claude/hooks/tests/repair-rule-text.test.ts -t "criterion 8:"` passes (3 tests).

## 3. Read-first list

- `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md` — steps 13-14 and HALT Propagation.
- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md` — step 6 plus the agent-written stage inputs (legit-marks file shape above it).
- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/diff-vs-prior-run.md` — step 3.
- `.claude/hooks/tests/repair-rule-text.test.ts` — committed pins.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- `whole-skill-analysis.md`: amend steps 13 and 14 propagation sentences to "propagates unchanged, except a refusal caused by an artifact an earlier step of this route wrote — that step and this one rerun under the repair rule first"; add the same sentence to `## HALT Propagation`. Token `repair` must appear.
- `disavow-tail-build.md` step 6: keep "propagates the builder's HALT:/refusal line unchanged"; replace `do not retry by editing run files` with the repair-before-propagate clause plus the hand-edit ban (hand-editing pulled run files stays forbidden). Token `repair` must appear.
- `diff-vs-prior-run.md` step 3: `A non-zero exit propagates the script's refusal (CODE: <detail>) unchanged; hand-editing pulled run files or the prior pack stays forbidden.` — the repair-rerun decision belongs to the caller in `whole-skill-analysis.md`. Token `hand-edit` present, `do not retry` absent.

## 5. Do-not, reasons and exceptions

- Do not add repair to pulled run files or the prior pack: hand-editing them stays forbidden on every path (brief criterion 8).
- Do not touch the HALT condition lists in `disavow-tail-build.md` or the exit-gate step 20: only the propagation/retry wording is owned.
- Do not edit `build-disavow.ts` or `diff-vs-prior-run.ts`: no `.ts` edits.
- Gate findings and validator HALTs (step 20) keep propagating: out of scope.
- A refusal class that is not same-route-artifact-caused returns a mismatch if the wording cannot stay accurate.

Reasons and exceptions restated: wording only on the three named regions; hand-edit ban intact; mismatch returns.

## 6. Ordered steps

1. Read the three files and the test. (AC1-4)
2. Edit `whole-skill-analysis.md`. (AC1)
3. Edit `disavow-tail-build.md` step 6. (AC2)
4. Edit `diff-vs-prior-run.md` step 3. (AC3)
5. Run the targeted tests; iterate. (AC5)
6. Commit all three files in one commit.

Advisory size: 3 files, under 14 turns.

## 7. Commands

```bash
bun test ./.claude/hooks/tests/repair-rule-text.test.ts -t "criterion 8:"
```

Green is the pass; red for a missing pin means wording lacks the token — fix text, never the test. Red outside these assertions returns a mismatch.

## 8. Done-when, evidence and report

AC1-5 green at your commit. Keep command output through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
