# Brief: formspark-proof-upload-field

## What
The forms-provision proof runner, `.claude/workflow/scripts/run-formspark-build-wiring-proof.ts`, can check the attachment field a case writes:
- `FormKeyExpect` (`:235`) gains an optional `file_upload_field`.
- When a case sets it, `verifyFormKeys` (`:246-284`) fails unless the form-keys.yaml row with that key carries exactly that field name. The failure names the key, the expected name and the written value.
- When a case does not set it, the field is not inspected, so every existing case and verdict stays as it is.

Nothing else in the runner changes: no new seed shape, `CASES` row, pooling, planting or dispatch.

## Why
Tamdoma/tamdoma-framework#111: upload-form-declaration proves with one real run that forms-provision writes the attachment field, and today's runner never inspects that field. The operator chose on 2026-10-15 to ship this check as its own leaf first ("1a | 2a |", handoff review Q1).

## Done-criteria
1. In `.claude/workflow/scripts/check-formspark-build-wiring-proof.test.ts`, a form-keys.yaml row carrying the expected `file_upload_field` passes `verifyFormKeys`.
2. In the same file, a row missing the field and a row naming a different field each fail, with a failure naming the key and both values.
3. Every existing test in that file passes unchanged, and no existing `CASES` row is edited.
