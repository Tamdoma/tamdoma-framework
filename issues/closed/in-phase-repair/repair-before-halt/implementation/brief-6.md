# Sub-brief U6: provider finalize repair routes

## 1. Goal

Let corrected agent-written observations, pools and provider records go back to their producing step under the repair rule (plan D11) in `.claude/skills/arch-discover-providers/subroutines/finalize/build-providers-file.md` and `dilutor-fit.md`. Brief done-criterion 9.

## 2. Numbered acceptance criteria

1. `build-providers-file.md` step 4: the line `Surface the stderr line and any stdout comparison table verbatim; do not retry, patch inputs, or re-rank.` is rewritten so a refusal whose remedy is a corrected agent-written observation, pool or provider record (for example `PROVIDERS_GBP_INVALID`'s corrected-or-null observation remedy) goes back to the step of the same skill that wrote it under the repair rule (`common-boilerplate.md#halt-protocol`); after the bound the refusal still surfaces verbatim. Ranking decisions (`CLIENT_NOT_RANKABLE`, `PROVIDER_SEARCH_INSUFFICIENT`) and genuine sourcing shortages still stop. The old sentence is gone verbatim.
2. `dilutor-fit.md` step 1 exit-1 sentence: `fix the pools or providers, never the fit. Surface it verbatim and stop` becomes: a `DILUTOR_FIT_PREVIEW_FAILED` whose remedy is a corrected pool or provider record returns to the step that wrote that record under the repair rule, then the preview reruns; the refusal still surfaces verbatim after the bound. The string `never the fit. Surface it verbatim and stop` is gone verbatim. Genuine sourcing shortages (`INSUFFICIENT_AUTHORITIES` at step 2) still stop.
3. Both files contain the lowercase token `repair`.
4. `bun test ./.claude/hooks/tests/repair-rule-text.test.ts -t "criterion 9:"` passes (2 tests).

## 3. Read-first list

- `.claude/skills/arch-discover-providers/subroutines/finalize/build-providers-file.md` — steps 4-5.
- `.claude/skills/arch-discover-providers/subroutines/finalize/dilutor-fit.md` — step 1 exit-1, step 2 halt line, step 3 rerun line (already re-judges and reruns: the precedent shape).
- `.claude/hooks/tests/repair-rule-text.test.ts` — committed pins.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Two small edits:

- `build-providers-file.md` step 4: keep the halt-code listing and "Surface the stderr line and any stdout comparison table verbatim"; replace the retry ban with the repair route above. Exit-2 CLI usage error step unchanged.
- `dilutor-fit.md` step 1: replace the tail of the exit-1 sentence per AC2; steps 2-4 unchanged (step 2 already surfaces `HALT:` lines and never patches observations; step 3 already re-judges and reruns for `DILUTOR_FIT_JUDGMENTS_INVALID`/`DILUTOR_FIT_INVALID` — note nothing needs adding there).

Pins: `repair` in both files; `do not retry, patch inputs, or re-rank` absent; `never the fit. Surface it verbatim and stop` absent.

## 5. Do-not, reasons and exceptions

- Do not make ranking or fit judgments retryable: ranking decisions and genuine sourcing shortages still stop (brief criterion 9).
- Do not edit `build-providers.ts` or `dilutor-fit.ts`: no `.ts` edits.
- Do not extend repair past same-skill-produced records: operator-supplied `operator_ranking` content is operator-owned.
- A remedy that is not agent-writable returns a mismatch with evidence.

Reasons and exceptions restated: two targeted edits; judgments and shortages keep halting; mismatch returns.

## 6. Ordered steps

1. Read both files and the test. (AC1-3)
2. Edit `build-providers-file.md` step 4. (AC1)
3. Edit `dilutor-fit.md` step 1. (AC2)
4. Run the targeted tests; iterate. (AC4)
5. Commit both files in one commit.

Advisory size: 2 files, under 10 turns.

## 7. Commands

```bash
bun test ./.claude/hooks/tests/repair-rule-text.test.ts -t "criterion 9:"
```

Green is the pass; red for a missing pin means wording lacks the token — fix text, never the test. Red outside these assertions returns a mismatch.

## 8. Done-when, evidence and report

AC1-4 green at your commit. Keep command output through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
