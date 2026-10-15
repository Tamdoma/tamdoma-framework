# Design: upload-scope-guards

## Binding decisions, verbatim
Source chart: issues/chart/form-uploads (CHART.md, INTAKE.md). Each fork's Taken section that touches this leaf follows verbatim. Taken lines that call a probe "pending" or "required before handoff" ran on 2026-10-15. Their records are in the fork Findings and in deploy-shape Proofs, linked from readiness.yaml `proofs`. The operator dropped the custom-domain host of the proof grant ("1a", botpoison-csp Findings).

Exclusions for this leaf: from emdash-scope, the preserved `worker.uploads` region, the schema entry and the join kit check belong to upload-deploy-record, and the join-keeps-config test to upload-deploy-config. The second-round EmDash work ("Nothing is built now"), the notes in the two EmDash charts (made by the chart door) and the filed EmDash forms seed (#269) are not this leaf's. From declaration, only the amendment that moves the EmDash halt into this shared check applies here.

### Fork: emdash-scope (issues/chart/form-uploads/forks/emdash-scope.md)

#### Taken
Operator 2026-10-15, after the plain re-explanation: "1a | 2a | 3a | 4a |". The first-round reply (above) gave 1a and asked about EmDash uploads. The second round's 1a answers that question.

First round Q1, 1a: uploads only on static sites deployed in create mode. EmDash sites, offers whose own forms declare an upload field, and static-to-EmDash conversion of an upload site are refused. Binding:
- One new halt `UPLOAD_SCOPE_UNSUPPORTED`, registered in `dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` and the deploy error schema beside `UPLOAD_KIT_MISMATCH`. Its context names the deploy mode, the offer when joining and the recorded bucket when one exists.
- One shared check reads both the forms.yaml upload declaration and a recorded `worker.uploads`, and runs before any write: in prep after the preserved projection is read (static and EmDash branches), in join prep, and at the top of the EmDash bring-up branch for a hand-edited runtime. It halts on `runtime: emdash` with a declaration or a recorded bucket, and on a join whose bound offer's forms declare an upload field.
- `worker.uploads` is a preserved owned region in the prep projection (`deploy-core.ts:353-417`) and a schema entry under `worker` (`data/project-deploy.schema.json:77`), so no prep rerun drops it silently.
- Kit checks and upload renders run only for a recorded `worker.uploads` on the static runtime.
- Tests: static create with an upload declaration and `offer_slug` but no recorded hub succeeds, plain joins and `join_stage: draft` are unchanged, `HUB_CHECK_FAILED` still never falls back to create, EmDash prep with a declaration only and with a recorded bucket only both halt before any write.

Second round Q1, 1a: when an EmDash site later needs attachments, it uses the same private bucket approach, not the EmDash media library. Nothing is built now. Binding for the later work:
- The kit worker dispatches the exact upload paths before the EmDash handler, the way it dispatches redirects (`dev-build-astro/kit/emdash/pattern-emdash-worker.ts:52-68`). The EmDash render adds the second private bucket and `ratelimits` bindings beside `MEDIA` only for upload sites. Same handler, settings, 30-day rule and email links.
- EmDash forms come first, since EmDash sites have no form today. A fixed quote form in the page template may be enough.
- The static upload file is not reshaped now for EmDash reuse.
- Foreclosed: the EmDash media library for visitor files (staff-only upload routes, public files, no expiry, no DWG or DXF), and a separate upload Worker beside EmDash.

Q2, 2a: a plain offer can join a hub that has uploads. Binding:
- When the hub records `worker.uploads`, join prep and join bring-up run the upload kit byte check (working bytes before local steps, committed HEAD bytes before the push) and halt `UPLOAD_KIT_MISMATCH` on a difference.
- An offer whose own forms declare an upload field still halts `UPLOAD_SCOPE_UNSUPPORTED` (Q1).
- Tests: a plain offer joins an upload hub and the hub's committed config keeps the upload entry, paths and bindings, and a changed kit file halts the join.
- Foreclosed: refusing every join onto an upload hub (B's pick).

Q3, 3a: conversion of an upload site is stopped by the deploy check before anything live changes. Binding:
- The Q1 check in EmDash prep and at the top of EmDash bring-up is the stop. `launch-preflight` may already have switched the runtime and turned review off (`dev-build-emdash/scripts/launch-core.ts:215-220`), and the halt text says to undo that locally.
- Notes are added to [emdash-convert-fit fit scope](../../emdash-convert-fit/forks/fit-scope.md) and [emdash-live-adoption adoption path](../../emdash-live-adoption/forks/adoption-path.md): their up-front checks refuse a site with a recorded `worker.uploads`, and any later path that keeps uploads proves old email links still work after conversion.
- Foreclosed: a conversion-start check in this chart (B's pick).

Q4, 4a: file a seed for contact forms on EmDash sites, the first step for EmDash attachments. Filed as https://github.com/Tamdoma/tamdoma-framework/issues/269.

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
- All proofs run in `dev-cf-workers-deploy/test/` with the existing fake wrangler and fixture projects (`bun run test:cf-workers-deploy`, part of `framework:verify:core`), and `test/emdash-profile.test.ts` for the EmDash branches. "Before any write" is shown by the fake wrangler logging no call and the project files, including an existing `public/_headers` under a handoff with `dist_root`, staying unchanged. (B)
- Each halt is new behavior: removing the check turns its test red. The unchanged-behavior criterion (4) runs existing join and `HUB_CHECK_FAILED` tests plus the new static-create case.
- Join context writes hub-check evidence before join prep (`deploy-core.ts:1540`). That is diagnostic evidence, not a write for this check. (A,B)

## Leaf architecture
Owned surfaces, all under `.claude/skills/dev-cf-workers-deploy/`:
- `scripts/deploy-core.ts`: one shared check reading the forms.yaml upload declaration (the reader upload-deploy-record adds) and a recorded `worker.uploads`. Callers: `runPrep` at the reordered read point upload-deploy-record adds, before the `public/_headers` write (B), on both branches; `runJoinPrep` for the bound offer's forms; and the top of `runEmdashBringUp`. On the EmDash branch and in join it runs before, and instead of, the stale-record halt. (C)
- `scripts/libraries/halt-codes.ts` and `data/deploy-error.schema.json`: `UPLOAD_SCOPE_UNSUPPORTED` beside `UPLOAD_KIT_MISMATCH`, with context fields for mode, offer and bucket.
- `kit/quickref.md`: the halt and its local undo text.

Open for the plan:
- Where join prep reads the bound offer's own forms declaration.
- The halt wording, keeping the mode, offer, bucket and the launch-preflight undo.
