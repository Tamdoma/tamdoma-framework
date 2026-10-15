# declaration, merged notes

Sources: [A](declaration-A.md), [B](declaration-B.md), [C](declaration-C.md). 2026-10-15 at 28d1f011c.

## Q1 options: where the file field is declared and read
- Agreed path (A,B,C): the requirement enters at `prep/forms-provision`, which already joins rendered forms to `goals/conversion.md` purposes (B,C), and lands on the form's `form-keys.yaml` row. `compute-batch-assignments` stamps the row onto units unchanged (B,C). `page-assembly` step 6 forwards it to `forms/formspark` (A,B,C), which emits the unnamed picker, the named hidden input and the upload script, and returns the key in its forms-config-v1 entry. `finalize/forms-declaration` stays the single writer, unchanged (A,B,C). `$schema` stays `forms-config-v1`, the doc goes from 2.1.0 to 2.2.0, and `FORM_FIELDS` in `write-policy.ts:104-116` accepts the key (A,B,C). `field_mapping` is not used, because nothing passes or reads it (A,B,C).
- Shape, single field name (C, A close): one optional string such as `file_upload_field: crtezi`. File types, size cap and file count are framework constants shared by the browser script and the Worker (A,C). One attachment field per form, and a list can be added later (C). Upload is optional per submission (C, prototype behavior). A proposed an object `{ field }` with the same meaning.
- Shape, list with per-field limits (B): `uploads: [{ field, constraints }]`, with unique names and limits chosen by storage-abuse. It supports several attachment fields and per-form limits, at the cost of more schema, validation and generated code.
- Rejected (A,B,C): a hand-written forms.yaml as intake (it's generated and single-writer), a forms-config-v2, parsing `field_mapping` prose, and inferring uploads from labels or rendered DOM. Rejected (C): a separate upload subroutine and a backend-naming key like `file_upload: r2`. Rejected (B): upload fields in the Formspark provision receipt.

## Q2 options: how deploy learns
- Derive at prep from forms.yaml and record the result (B,C). Prep already receives `workspace` (`deploy-handoff.schema.json:46`) and resolves `/.spec/workspaces/<workspace>/deliverables/development/forms/forms.yaml` (`forms-declaration.md:22`). It writes a generated `worker.uploads: { bucket_name }` into deploy.yaml (C), which is never an authored switch (B,C). Later phases read the recorded config, because bring-up and go-live handoffs carry no `workspace` (C) and remote Builds don't have the workspace `.spec` (B). `_schema_version` stays 4.0.0, the addition is optional like `runtime` (C), and there's no handoff schema change (C). B proposed an explicit declaration input to prep.
- Derive at every config render with nothing recorded (A). A withdraws this after C's handoff evidence: later phases can't read the workspace.
- Rejected (A,B,C): a hand-authored `worker.uploads` switch as a second source, a separate build-emitted manifest file (A,B,C), and scanning built HTML (C).

## Evidence
- `_shared/schemas/forms-config.md:27-47,70-85`: no upload field, and rule 5 rejects unknown keys. Only rules 1, 4 and 5 are coded, in `write-policy.ts` (A,C).
- `forms/formspark.md:87-110` returns the entry and never writes. `page-assembly.md:204` passes only form_key, owner, site_url and thank_you_path (A,B,C).
- `finalize/forms-declaration.md:58-67`: merges by (action, source), replaces same-key entries, never drops entries outside the run (A,B,C).
- Formspark file uploads (https://documentation.formspark.io/setup/file-uploads.html, read 2026-10-15): Formspark stores a link, and a submission carrying the file itself is rejected (B,C). HTML entry-list construction skips unnamed controls (B, WHATWG spec).
- `project-deploy.schema.json` is closed at every level, with `runtime` and `emdash` as the additive precedent. `contracts.ts:106-107,146-190` mirrors it (C).

## Pitfalls and what removes each
- A named picker sends bytes (Formspark 400, multipart dropped): the `named-inputs` exception covers exactly one unnamed `input[type=file]` paired with the declared hidden input, and form-integration fails any other unnamed or named file input (A,B,C).
- A field name with a leading `_` or a collision with source-field names: a schema rule plus a validation check (C, B on collisions).
- Newlines rewritten in transit: keep space-joined links and test the real URL-encoded body (B, INTAKE F3).
- A worker rename orphans stored files: the recorded `bucket_name` stays fixed once written (C).
- An upload field removed after files exist: prep halts while the recorded `worker.uploads` matches no declaration and names the bucket. Deletion stays with storage-abuse (C, B R6).
- A whole removed form leaves a stale forms.yaml entry, because finalize never drops entries outside the run: a scoped reconcile of covered routes (B). A same-key re-emit without the field already replaces it (A checked `forms-declaration.md:62`).
- The first upload build compiles CSP before finalize writes the field: the existing `csp-freshness` gate exits `CSP_STALE` and forces one rebuild (C).
- `runtime: emdash` plus an upload declaration: prep halts until upload scope settles (C, B Q6).
- A page batch writes forms.yaml: unchanged, the routine returns and finalize writes (A,B,C).
- Fields disappear between stages: one producer-to-finalize fixture compares declaration, picker pairing and the submitted field (B).

## Open questions raised
- Is an attachment ever required? The prototype allows none (B,C).
- Two routes sharing one form_key with different upload fields: support it or reject it before batching (B).
- Should an offer-joined form be allowed to turn on uploads in the hub site's bucket (A,C)? This goes to upload scope.
- Does prep create the bucket, or only record its name for bring-up to create (C)? This goes to deploy-shape implementation.

## Where slots differ
- One string with framework limits (C, A close) vs a list with per-field limits (B).
- The prep input: resolve forms.yaml from `workspace` (C) vs an explicit declaration input (B).

## Rebuttals
- B R1, accepted in part: B proposed a scoped reconcile in finalize. C RB2, accepted: that changes the merge rule that keeps other offers' entries, so it's an open scope decision, not a pitfall fix. A: it's an existing limit for every form, and a stale upload entry fails safe by keeping old links reachable. It's not fixed in this chart.
- B R2, accepted: in the URL-encoded submission a named file input sends its filename, not bytes. The unnamed picker keeps file controls out of the entry list. Formspark's page sets the URL-field model, not a universal 400.
- B R3, noted: CSP is compiled before finalize writes forms.yaml (`phases/setup.md:88`), and `csp-freshness` catches it (`post-build-gate.md:123-127`). That order already applies to every new form, so it isn't changed here.
- C RB1, accepted: limits ownership and a required marker decide the shape. Both go into the operator's Q1 choice.
- C RB3, accepted: rule 1 is the action-and-route match checked by form-integration. `write-policy.ts` codes the `$schema` check and rules 4 and 5.
- C RB4, accepted: the requirement enters through `prep/forms-provision`'s existing inventory of compositions joined to `goals/conversion.md`, with unclear cases halting. Only `field_mapping` prose and built HTML were rejected as sources.
