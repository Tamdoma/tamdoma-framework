# Design: formspark-proof-upload-field

## Binding decisions, verbatim
Source chart: issues/chart/form-uploads (CHART.md, INTAKE.md). The declaration fork's Taken section follows verbatim. This leaf comes from its 2026-10-15 handoff amendment (Q1, 1a).

Exclusions for this leaf: everything else in the declaration Taken belongs to upload-form-declaration and upload-deploy-record. The two new `CASES` rows, their seeds and the real run belong to upload-form-declaration.

### Fork: declaration (issues/chart/form-uploads/forks/declaration.md)

#### Taken
Operator 2026-10-15: "1a | 2a |"

Q1, 1a: a form declares one optional field name for the upload links, for example `file_upload_field: crtezi`. File types, size cap and file count are framework constants shared by the browser script and the Worker, and an attachment is always optional per submission. It's the smallest change, and no current form needs more. Binding:
- `prep/forms-provision` identifies the attachment field from its existing inventory of compositions joined to `goals/conversion.md`, halting on unclear cases, and writes it on the form's `form-keys.yaml` row. `compute-batch-assignments` stamps it unchanged, `page-assembly` step 6 forwards it, and `forms/formspark` emits the unnamed picker, the named hidden input and the upload script and returns the field in its entry. `finalize/forms-declaration` stays the single writer.
- `$schema` stays `forms-config-v1`, `forms-config.md` goes from 2.1.0 to 2.2.0, `FORM_FIELDS` (`write-policy.ts:104-116`) accepts the field, and its presence contributes `connect-src 'self'`.
- The field name must not start with `_` or collide with the form's other inputs, including source fields. `named-inputs` gets one exception: a single unnamed `input[type=file]` paired with the declared hidden input. form-integration fails any other unnamed input or any named file input.
- Links are joined with spaces, and the real URL-encoded body is tested.
- Amended 2026-10-15 at the handoff review, operator "1a | 2a |" (Q1, 1a): forms-provision's choice of the attachment field is proven by one real run of `.claude/workflow/scripts/run-formspark-build-wiring-proof.ts` with two cases. The runner's `file_upload_field` check ships first in its own prerequisite leaf, `formspark-proof-upload-field`, proven by one good and one broken output. Reason: new proof machinery ships in its own leaf. Foreclosed: doc-contract proof only, and writing the check inside the product leaf.
- Foreclosed: a per-form list with its own limits and a required switch, `field_mapping`, a forms-config-v2.

Q2, 2a: deploy prep reads forms.yaml from `workspace` and records a generated `worker.uploads: { bucket_name }` in deploy.yaml, defaulting to `<worker.name>-uploads`. Later phases and remote Builds read the recorded value. Binding:
- No upload declaration means no `worker.uploads` key, and the plain static config stays byte-identical.
- The recorded `bucket_name` never changes once written.
- Prep halts naming the bucket when a recorded `worker.uploads` matches no declaration, and halts when `runtime: emdash` meets an upload declaration.
- Amended 2026-10-15 by [upload scope](emdash-scope.md) Taken: the EmDash halt also fires on a recorded `worker.uploads` without a declaration, uses `UPLOAD_SCOPE_UNSUPPORTED`, and runs from one shared check in every deploy branch.
- `_schema_version` stays 4.0.0, with no deploy-handoff schema change.
- Foreclosed: a hand-set uploads switch, a separate manifest file, deriving at every step.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf:
- New proof machinery ships in its own leaf, proven by one known-good case passing and one deliberate break failing, before the product leaf uses it.
- `verifyFormKeys` is a pure helper already unit-tested on fixture strings with no consumer and no network (`check-formspark-build-wiring-proof.test.ts:169-217`). This leaf's proofs stay there, with no live session and no Formspark call, run with `bun test .claude/workflow/scripts/check-formspark-build-wiring-proof.test.ts`.

## Leaf architecture
Owned surfaces:
- `.claude/workflow/scripts/run-formspark-build-wiring-proof.ts`: `FormKeyExpect` (`:235`) and `verifyFormKeys` (`:246-284`) only.
- `.claude/workflow/scripts/check-formspark-build-wiring-proof.test.ts`: the new passing and failing cases.

Open for the plan:
- The failure string's prefix, following the existing `<kind>: <key> expected <x>, got <y>` pattern (`:269`).
