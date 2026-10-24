# Sub-brief U4: forms-provision repair before the collected halt

## 1. Goal

`dev-build-astro/subroutines/prep/forms-provision.md`: a malformed key or owner that prep derives itself is repaired and revalidated under the repair rule before the `FORMSPARK_INPUT_PROBLEMS` halt (plan D9). Brief done-criterion 7. One file: `.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md`.

## 2. Numbered acceptance criteria

1. The halt-collection paragraph after the derive list says: a malformed `key` or `owner` problem that prep derives itself is repaired and revalidated against `integrations/formspark/input.ts`'s rules under the repair rule (`common-boilerplate.md#halt-protocol`) before any halt.
2. After repair, every remaining problem — malformed key or owner surviving the bound, missing or unclear purpose, missing recipients, unclear attachment-field declarations — is still collected and reported in one `HALT: FORMSPARK_INPUT_PROBLEMS` before any provision call; no partial creates happen.
3. `The operator fixes the briefs and reruns` is deleted.
4. Lowercase pins `repair`, `revalidat` (substring covers repaired/revalidates/revalidate), `FORMSPARK_INPUT_PROBLEMS`, `no partial` all present; `The operator fixes the briefs` absent.
5. `bun test ./.claude/hooks/tests/repair-rule-text.test.ts -t "criterion 7:"` passes (2 tests).

## 3. Read-first list

- `.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md` — the "Collect every malformed key..." paragraph and Validation Checklist.
- `integrations/formspark/input.ts` — `isWellFormedKey`, `expectedOwner`, `duplicate-key`: prep-derived problem kinds are `invalid-key`, `invalid-owner`, `duplicate-key`; purpose/recipients/attachment come from operator `goals/conversion.md`.
- `.claude/hooks/tests/repair-rule-text.test.ts` — committed pins.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Edit the paragraph currently reading "Collect every malformed key, missing or unclear purpose, missing-recipients case, and unclear attachment-field declaration and report ALL of them in one halt — before any provision call" plus the following line `The operator fixes the briefs and reruns; no partial creates ever happen.`:

- Keep the one-halt-before-any-call shape.
- Route the prep-derived subset (`key`/`owner` problems, which `input.ts` reports as `invalid-key`, `invalid-owner`, `duplicate-key`) through repair-and-revalidate under the repair rule first; only what survives the bound joins the halt.
- Keep purpose/recipients/attachment problems as operator-collected halts.
- End the paragraph naming that no partial create happens; drop the operator-fixes line entirely.
- Update the Validation Checklist bullet `All input problems reported in one FORMSPARK_INPUT_PROBLEMS halt — zero provision calls` only if it would contradict the repair step; it stays true (repaired problems never reach the halt).

## 5. Do-not, reasons and exceptions

- Do not change `input.ts` or any script: no `.ts` edits anywhere in this leaf.
- Do not widen what prep repairs: only key/owner it derives itself; operator files stay operator halts (design D9).
- Do not touch the `FORMSPARK_PROVISION_ACTION_NEEDED`/`FORMSPARK_PROVISION_FAILED` flows: out of scope.
- A repair rule that would void operator-owned input is a mismatch returned to A.

Reasons and exceptions restated: one markdown file; operator problems keep halting; mismatch returns.

## 6. Ordered steps

1. Read the subroutine, `input.ts` problem types, and the test. (AC1-4)
2. Edit the collection paragraph. (AC1-3)
3. Check the Validation Checklist line. (AC2)
4. Run the targeted tests; iterate. (AC5)
5. Commit the file alone.

Advisory size: 1 file, under 8 turns.

## 7. Commands

```bash
bun test ./.claude/hooks/tests/repair-rule-text.test.ts -t "criterion 7:"
```

Green is the pass; red for a missing pin means the wording lacks the token — fix the text, never the test. Red outside these assertions returns a mismatch.

## 8. Done-when, evidence and report

AC1-5 green at your commit. Keep command output through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
