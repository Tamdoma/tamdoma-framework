# Sub-brief U7: purchase-facts exit-1 repair

## 1. Goal

`write-content/subroutines/prep/extract-unit-specs.md`: a `check-purchase-facts.ts` exit 1 against a readable, complete record re-emits `inputs.purchase_facts` verbatim and reruns the checker under the repair rule before the spec is marked failed (plan D12). Brief done-criterion 10. One file: `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`, only the paragraph after "Record present and complete".

## 2. Numbered acceptance criteria

1. The paragraph currently reading `After the product specs are written, run bun .claude/skills/write-content/scripts/check-purchase-facts.ts <spec> <record> once per emitted product spec. A nonzero exit rewrites that spec to status: failed, reason: PURCHASE_FACT_MISMATCH, drops inputs.purchase_facts and inputs.product_record_path, and the unit joins the Step 7 PREP-FAILED UNITS block.` is rewritten so:
   - exit 1 against a readable, complete record re-emits `inputs.purchase_facts` verbatim from the record and reruns the checker under the repair rule (`common-boilerplate.md#halt-protocol`); the spec is rewritten to `status: failed`, `reason: PURCHASE_FACT_MISMATCH` (keys dropped, Step 7 `PREP-FAILED UNITS`) only when the mismatch remains after the bound;
   - exit 2 (usage or input error) is routed by its cause — a malformed call fixes the call, a missing or unparseable file routes to that file's own handling — and is never labelled `PURCHASE_FACT_MISMATCH`.
2. Lowercase pins `re-emit`, `rerun`, `exit 2`, `PURCHASE_FACT_MISMATCH` present in the file.
3. `bun test ./.claude/hooks/tests/repair-rule-text.test.ts -t "criterion 10:"` passes (1 test).

## 3. Read-first list

- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` — the "Ecommerce Purchase Facts Admission (Step 2.9)" block; only the final paragraph of it changes.
- `.claude/skills/write-content/scripts/check-purchase-facts.ts` — exit 0 equal, exit 1 per-key diff lines, exit 2 usage/missing-file/unparseable-YAML (`InputError`). Read the exit-code comment at the top.
- `.claude/hooks/tests/repair-rule-text.test.ts` — committed pins.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Rewrite only the `After the product specs are written...` paragraph of Step 2.9 per AC1; keep the `purchase_facts is admission data, never a depth field, so Step 6.5 does not scan it.` tail. Keep the earlier bullets (PRODUCT_RECORD_MISSING, PURCHASE_FACT_MISSING, not_applicable) untouched.

Pins: `re-emit`, `rerun`, `exit 2` (lowercase — write `exit 2`, not `Exit 2`), `PURCHASE_FACT_MISMATCH`.

## 5. Do-not, reasons and exceptions

- Do not edit `check-purchase-facts.ts` or any `.ts`: no code edits.
- Do not change the earlier Step 2.9 bullets: the record-completeness handling stays.
- Exit 2 must not become a mismatch path or a silent retry: routed by cause (locked in the brief line and the leaf review correction).
- A contradiction (e.g., a case where exit 1 is not prep-fixable) returns a mismatch.

Reasons and exceptions restated: one paragraph; exit 2 by cause, never a mismatch label; mismatch returns.

## 6. Ordered steps

1. Read the subroutine paragraph, the checker's exit semantics, and the test. (AC1-2)
2. Rewrite the paragraph. (AC1-2)
3. Run the targeted test. (AC3)
4. Commit the file alone.

Advisory size: 1 file, under 8 turns.

## 7. Commands

```bash
bun test ./.claude/hooks/tests/repair-rule-text.test.ts -t "criterion 10:"
```

Green is the pass; red for a missing pin means wording lacks the token — fix text, never the test. Red outside this assertion returns a mismatch.

## 8. Done-when, evidence and report

AC1-3 green at your commit. Keep command output through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
