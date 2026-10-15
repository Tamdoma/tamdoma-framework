# Blind notes: form-uploads / declaration (slot C)

One field name, authored once before page batches run, carried by the existing form-key chain into markup and `forms.yaml`. Deploy derives its capability from that same `forms.yaml` at prep and only records the result. No new file, no new schema version, no second place to declare uploads.

## Q1: Where a file field is declared, and which build step reads it

### Pick

Add one optional field with the same name at every hop: `file_upload_field: "<name of the hidden input Formspark receives>"` (Stopsol example: `crtezi`).

1. Authored in `prep/forms-provision`: it already enumerates rendered forms from composition maps and joins each purpose against the business lane (`goals/conversion.md`). When that inventory shows an attachment field, the step writes `file_upload_field` into the form's `form-keys.yaml` row. An attachment field with no resolvable submitted name joins the existing `FORMSPARK_INPUT_PROBLEMS` halt, before any provision call.
2. `prep/compute-batch-assignments` stamps the row onto manifest units as today (row verbatim minus `routes`; no script change).
3. `page-assembly` step 6 forwards `file_upload_field` from the unit's `form_keys` entry to `forms/formspark`, exactly like `site_url` and `thank_you_path` today. It does not read `field_mapping`.
4. `forms/formspark` is the step that reads and acts: when the input is present it emits the upload block (unnamed picker plus hidden input named with the field value, per a new Formspark library rule) and includes `file_upload_field` in the returned `forms-config-v1` entry. Absent input changes nothing.
5. `finalize/forms-declaration` merges the entry into `forms.yaml` unchanged. It is still the single writer and needs no edit.

Version handling: `forms-config.md` doc version 2.1.0 to 2.2.0, `$schema` stays `forms-config-v1`. Optional fields `thank_you_path` and `key_env` were added under v1 the same way, and `write-policy.ts` hard-fails any other `$schema` string. `form-keys-v1` stays v1 (additive optional row field). Subroutine doc versions bump minor where text changes (`forms-provision` 1.1.0, `forms/formspark` 3.2.0).

Cost: five docs in the prep-to-finalize chain change instead of one schema doc, and the first upload build pays one extra CSP rebuild (pitfall P5 below).

### Rejected

- Declare only in `forms-config` (`forms.yaml`): `forms.yaml` is written by finalize after page assembly, so nothing upstream can read it to emit the markup. It can only be the downstream record, never the source.
- `file_upload: r2` (INTAKE F8 example): names a backend, not the submitted field. Markup, validation, and Formspark all need the hidden input's name; the backend is fixed by the deploy-shape Taken.
- Pass and parse `field_mapping`: page-assembly never passes it, `forms/formspark` declares the input but its process never reads it, and the file is writer prose for landing pages. Parsing prose in page batches is the fragile path; the machine inventory already exists in prep.
- Declare in composition section props only: needs a composition contract change and a new reader in page batches, while prep already re-enumerates the same sections. Prep is the cheaper single reader.
- New `forms-config-v2`: breaks every v1 consumer (`write-policy.ts` `$schema` check, finalize new-document creation, validation) to add one optional field.
- A separate upload subroutine: a new route and dispatch for one conditional emission block inside the subroutine that already emits the form. The conditional block plus a library rule is enough.

### Evidence

- Repo-live, 2026-10-15, HEAD `28d1f011c`: `forms-config.md` per-form table has no upload field and rule 5 rejects unknown fields; `write-policy.ts:104-131` is the only code allowlist (`FORM_FIELDS`) and hard-checks `$schema: forms-config-v1`.
- Repo-live, 2026-10-15: `forms-declaration.md` merges collected entries keyed by (`action`, `source`) and preserves entries from other runs; `forms/formspark.md` Step 4 returns the entry and never writes `forms.yaml`. So the declaration must enter through the entry, which means through a `forms/formspark` input.
- Repo-live, 2026-10-15: `page-assembly.md:204` passes only `form_key`, `owner`, `site_url`, `thank_you_path`; `forms-provision.md` Step 1 is the only step that inventories forms against business goals, and Step 3 publishes the `form-keys-v1` rows that `compute-batch-assignments.md` Step 4.4 stamps verbatim onto units.
- Official doc, fetched 2026-10-15, https://documentation.formspark.io/setup/file-uploads.html : "Formspark stores a link to your uploaded file, not the file itself... A submission that carries the file itself is rejected with a 400 error." The submitted value is a normal named field holding a URL, which is why the declaration must carry that field's name and the picker must stay unnamed.
- Intake-reported (unverified), INTAKE F1-F3: prototype works with an unnamed picker and one named hidden input; links are space-joined because HTML form encoding rewrites newlines. Supports one string field name, no per-file field list.

### Pitfalls

- P1. A named picker sends file bytes to Formspark (400 per the doc above; multipart is also discarded per library rule `no-raw-formdata`). Removed by scoping the `named-inputs` exception to exactly one `input[type=file]` without `name`, paired in the same upload block with a hidden input whose `name` equals the declared `file_upload_field`. `validation/form-integration` FAILs any other unnamed input and any named file input.
- P2. A field name starting with `_` becomes a control field hidden from notification emails (library `named-inputs`), and a name colliding with the seven `source-fields` names corrupts source tracking. Removed by a schema rule: no leading underscore, and validation checks the name against the form's other input names.
- P3. Copy gains an attachment field after provision ran, so `form-keys.yaml` is stale. Removed the same way stale keys are handled today: rerun `prep/forms-provision`; a rendered picker with no declaration FAILs in validation (P1 pairing check), so staleness cannot ship silently.
- P4. One string allows one file field per form. A form needing two separate attachment fields is not representable. Accepted limit: no current form needs two; a list is an additive change later.
- P5. Pre-build CSP (`phases/setup`) reads `forms.yaml` before the first finalize writes the new field, so the first upload build compiles without `connect-src 'self'`. Removed by the existing `csp-freshness` gate: it exits `CSP_STALE`, the build owner reruns write-policy and rebuilds. Cost is one extra build, only on the build that first declares uploads.

### Questions the fork does not ask

- Who owns the limits (accepted types, max files, max size): one kit constant shared by browser script and server, or per-form values? If per-form, the field becomes an object, so this must be settled before the string shape is frozen. My pick assumes kit constants.
- Can a visitor submit with zero files picked? The prototype allows it (empty hidden value). If some form requires at least one file, the declaration needs a required marker now, not later.
- Does the Formspark provision receipt change? It should not: Formspark needs no file configuration, the link is a normal field. Confirming this keeps `integrations/formspark` and the receipt out of the change list.

## Q2: How the deploy skill learns a site has uploads

### Pick

`forms.yaml` is the only authority. Deploy prep reads it and derives the capability; `worker.uploads` in project-deploy.yaml exists only as prep's recorded result, never as an authored input.

1. Prep already receives `workspace`, so it resolves the canonical forms path `/.spec/workspaces/<workspace>/deliverables/development/forms/forms.yaml` itself. No deploy-handoff schema change.
2. Any entry with `file_upload_field` means uploads on. Prep writes `worker.uploads: { bucket_name: <recorded name, else "<worker.name>-uploads"> }` into the producer baseline it already regenerates each prep (`emit-deploy-config` steps 5-7). `uploads` is not added to `PROJECT_DEPLOY_OWNED_REGIONS`; like `workers_dev_post_go_live` it is a prep-owned value with no downstream writer, recomputed on every prep.
3. Later phases (bring-up, review, go-live) read the recorded config as they do today; their handoffs carry no `workspace` and need none.
4. No `forms.yaml`, or no entry with the field, means no `worker.uploads` key at all, which is what keeps non-upload sites byte-identical (deploy-shape Taken).
5. `_schema_version` stays `"4.0.0"`: one optional object under `worker`, additive like `runtime` and `emdash`.

Cost: `deploy-core.ts` gains a `forms.yaml` reader (YAML parsing and a named-file failure, no lenient fallback), and prep gains one halt case (P7).

### Rejected

- Hand-authored `worker.uploads` as the declaration: a second source that can disagree with `forms.yaml` both ways (upload form with no bucket, bucket with no upload form). Any cross-check against `forms.yaml` makes the authored entry redundant, so keep only the derived one.
- A build-emitted upload manifest: a second file copied from the entries finalize just merged. Finalize preserves entries from other runs and offers in `forms.yaml`; a per-run manifest loses them unless it is recomputed from the merged `forms.yaml`, at which point it is a copy with its own schema, writer, and staleness. Reading `forms.yaml` does not threaten its single writer; `write-policy.ts` and `validation/form-integration` already read it.
- Deploy scans built HTML for the upload block: prep does not build and `output_dir` may not exist (`emit-deploy-config` step 1). Rendered markup is evidence, not a declaration.
- Every deploy phase reads `forms.yaml` and nothing is recorded: bring-up and go-live handoffs have no `workspace` input (`deploy-handoff.schema.json`), so this forces handoff schema changes in every phase and requires `forms.yaml` present at go-live. The recorded projection avoids both.

### Evidence

- Repo-live, 2026-10-15: `project-deploy.schema.json` is closed (`additionalProperties: false` at every level, `_schema_version` const `"4.0.0"`), with `worker.runtime`/`worker.emdash` as the additive-optional precedent; `contracts.ts:106-107,146-190` mirrors the type and lists owned regions, with prep-owned constants explicitly outside them.
- Repo-live, 2026-10-15: `emit-deploy-config.md` steps 3-7: prep validates the existing config, merges only downstream-owned regions into a fresh producer baseline, then writes `wrangler.jsonc` and the config. A prep-derived `uploads` fits the baseline side with no new writer.
- Repo-live, 2026-10-15: `deploy-handoff.schema.json` prep requires `workspace`; bring-up and go-live do not accept it. Derivation can therefore happen only at prep, which is why the result must be recorded.
- Repo-live, 2026-10-15: `write-policy.ts` `formsContributions` already reads `forms.yaml` post-build and fails naming the file on unknown fields. One more reader of the same file is an established pattern, and the same edit adds the upload field to `FORM_FIELDS` plus the `connect-src 'self'` contribution the deploy-shape Taken requires.
- Taken, deploy-shape, 2026-10-15: capability on only for sites whose forms declare a file field; non-upload sites render byte-identical configs; one Worker and one deploy per site.

### Pitfalls

- P6. Worker renamed after the bucket exists: re-deriving `"<worker.name>-uploads"` points at a new empty bucket and orphans stored files. Removed by stickiness: prep recomputes only presence from `forms.yaml`; once `bucket_name` is recorded it is kept verbatim.
- P7. Upload field removed from the form after files are stored: silently dropping `worker.uploads` removes the download path while old submissions still hold links. Removed by a prep halt when a recorded `worker.uploads` no longer matches any declaration, naming the bucket; actual bucket deletion stays with the storage fork, never a silent prep side effect.
- P8. Several forms or offers declare file fields: derivation is any-entry, one bucket per site Worker. Per-form buckets would multiply bindings for no current need.
- P9. `runtime: emdash` plus an upload declaration: the static upload entry must not render into an EmDash config (emdash-scope fork). Until that fork is taken, prep should halt on this combination rather than guess.
- P10. Someone hand-edits `worker.uploads` in deploy.yaml: harmless because prep overwrites the producer baseline every run; the edit survives only until the next prep, and presence still comes from `forms.yaml`.

### Questions the fork does not ask

- Bucket creation timing: does prep create the R2 bucket, or only record the name and let bring-up create it (the EmDash resource pattern records IDs at bring-up)? The declaration only needs the name recorded; creation ownership belongs with the deploy-shape work but should be named there.
- Review-host links after go-live are carried by storage-abuse, but the declaration side has a matching hole: nothing in `forms.yaml` or deploy config records which host issued a stored link. Confirm no declaration field is needed for that, so it is not added later under pressure.
- Should an offer-joined form (`owner: offer/<slug>`) be allowed to declare uploads into the hub site's single bucket? The declaration travels in the offer's own entry today with no special case; forbid or allow explicitly before the first offer tries it.

## Trace: intake to markup, CSP, and deploy config

1. Business intake says the quote form takes drawings: shared business lane briefs and the form's copy/field list. Today this is prose only; no machine marker exists.
2. `prep/forms-provision` inventories rendered forms from composition maps against `goals/conversion.md`, provisions each form once, and writes `form-keys.yaml`. New: the attachment field becomes `file_upload_field` on that form's row, or an input-problems halt.
3. `prep/compute-batch-assignments` stamps rows onto manifest units; page batches receive `form_keys` and never read the map.
4. `page-assembly` forwards the field; `forms/formspark` emits the form: unnamed picker, hidden input named `file_upload_field`, upload script per the new library rule. Botpoison static flow unchanged; Formspark receives space-joined links, never file bytes.
5. `finalize/forms-declaration` (single writer, unchanged) merges the returned entry into `forms.yaml`.
6. CSP: `write-policy.ts` reads `forms.yaml`, accepts the new field, and contributes `connect-src 'self'` (fetch) for the same-origin upload endpoint. First upload build goes through the `CSP_STALE` rerun loop (P5).
7. Deploy prep reads `forms.yaml`, derives `worker.uploads` with bucket `"<worker.name>-uploads"` (sticky once recorded), and renders the Worker entry and R2 binding per the deploy-shape Taken. No declaration, no key, byte-identical static config.
8. `validation/form-integration` proves the chain rendered-to-declared: declared field pairs with exactly one unnamed picker and its named hidden input.

## Files that change

- `.claude/skills/_shared/schemas/forms-config.md` — optional `file_upload_field`, validation rule (no leading underscore), doc version 2.2.0, `$schema` unchanged.
- `.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md` — derive the field in Step 1 inventory, publish it in the `form-keys-v1` row in Step 3, input-problems halt case.
- `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md` — Step 4.4 row shape and manifest example only; stamping logic already verbatim.
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` — step 6 and offer-wiring list forward `file_upload_field`; one checklist line.
- `.claude/skills/_shared/subroutines/forms/formspark.md` — new optional input, Step 3 upload-block emission, Step 4 entry includes the field only when supplied.
- `.claude/skills/_shared/libraries/formspark/INDEX.md` — `named-inputs` scoped exception plus a new file-upload rule citing the Formspark file-uploads doc.
- `.claude/skills/_shared/libraries/formspark/` (new snippet file beside `source-fields.html`) — canonical upload block and browser script the rule points at.
- `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts` — `FORM_FIELDS` gains `file_upload_field`; its presence contributes `connect-src 'self'`.
- `.claude/skills/_shared/subroutines/validation/form-integration.md` — picker/hidden pairing check against the declared field (P1, P2).
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` — optional `worker.uploads { bucket_name }`; `_schema_version` unchanged.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` — `worker.uploads` type; deliberately not an owned region.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — prep derivation from the canonical `forms.yaml` (presence, sticky bucket name, P7/P9 halts).
- `.claude/skills/dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md` — derivation step in the procedure.
- Tests: `.claude/hooks/tests/csp-*.test.ts` (field accepted, `connect-src 'self'` contributed, unknown field still fails), `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` plus fixtures (derivation on/off, sticky name, removal halt, non-upload output byte-identical).

No change: `finalize/forms-declaration.md`, `finalize/page-assembly-finalize.md`, `data/deploy-handoff.schema.json`, the Formspark provision receipt, or the shared cf-workers-deploy renderer (per deploy-shape Taken).
