# Upload declaration

## Question
Q1: Where is a file field declared (forms-config field, version bump) and which build step reads it, given page-assembly passes no field_mapping today?

Q2: How does the deploy skill learn that a site has uploads: a `worker.uploads` entry in project-deploy.yaml (C), or a manifest the build emits from the declaration (A), keeping one authoritative source (B)? The bucket name defaults to `<worker.name>-uploads` (C).

### Carries
- forms.yaml single writer (issues/closed/forms-declaration-route/forms-declaration-route/design.md:7).
- named-inputs rule needs a file-picker exception.
- [deploy shape](deploy-shape.md) Taken 2026-10-15 "1a |": the deploy capability turns on only for sites whose forms declare a file field.

## Findings
See INTAKE.md Agent findings.
- Exchange 2026-10-15 at 28d1f011c: [A](../slots/declaration-A.md), [B](../slots/declaration-B.md), [C](../slots/declaration-C.md), [merged](../slots/declaration-merged.md), rebuttals [B](../slots/declaration-rebuttal-B.md) and [C](../slots/declaration-rebuttal-C.md).
- Q1 path (A,B,C): `prep/forms-provision` identifies the attachment field from its existing inventory of compositions joined to `goals/conversion.md`, halting on unclear cases (C rebuttal RB4). It writes the field on the form's `form-keys.yaml` row, which `compute-batch-assignments` stamps unchanged, and `page-assembly` step 6 forwards it to `forms/formspark`. That routine emits the unnamed picker, named hidden input and upload script, and returns the key in its entry. `finalize/forms-declaration` stays the single writer. `$schema` stays forms-config-v1, the doc goes 2.1.0 to 2.2.0, and `FORM_FIELDS` (`write-policy.ts:104-116`) accepts the key. `field_mapping` is unused.
- Q1 shape disputed: one field name with framework-wide limits (C, A) vs a per-form list with its own limits (B). The required marker and limits ownership decide it (C rebuttal RB1).
- Q2 (B,C, A withdrew deriving at every step): prep reads forms.yaml from `workspace` (`deploy-handoff.schema.json:46`, `forms-declaration.md:22`) and records a generated `worker.uploads: { bucket_name }`, because bring-up and go-live handoffs have no workspace and remote Builds have no `.spec`. The bucket name stays fixed once recorded. Prep halts when a recorded `worker.uploads` matches no declaration, and when `runtime: emdash` meets an upload declaration (C).
- Unnamed picker: in the URL-encoded POST a named file input sends its filename, not bytes. The exception covers one unnamed picker paired with the declared hidden field (B rebuttal R2).
- Not changed here: finalize never drops entries outside its run (`forms-declaration.md:62`), so a deleted upload form keeps uploads on and fails safe (B R1, C RB2). CSP compiles before finalize writes forms.yaml (`phases/setup.md:88`), caught by `csp-freshness` (`post-build-gate.md:123-127`) for every new form (B R3).

## Taken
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
