# Design: upload-deploy-record

## Binding decisions, verbatim
Source chart: issues/chart/form-uploads (CHART.md, INTAKE.md). Each fork's Taken section that touches this leaf follows verbatim. Taken lines that call a probe "pending" or "required before handoff" ran on 2026-10-15. Their records are in the fork Findings and in deploy-shape Proofs, linked from readiness.yaml `proofs`. The operator dropped the custom-domain host of the proof grant ("1a", botpoison-csp Findings).

Exclusions for this leaf: wrangler renders, review-off and go-live proofs, bucket creation, the lifecycle rule, the go-live upload probe, the review handoff text and the join-keeps-config test belong to upload-deploy-config. `UPLOAD_SCOPE_UNSUPPORTED` and the EmDash and offer halts belong to upload-scope-guards. The form field and browser side belong to upload-form-declaration. The Worker and settings files belong to upload-kit. From storage-abuse this leaf owns only the Q3 stale-record halt.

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

### Fork: deploy-shape (issues/chart/form-uploads/forks/deploy-shape.md)

#### Taken
Operator 2026-10-15: "1a |"

Q1, 1a: the upload handler runs inside the site Worker as an explicit capability of the existing deploy skill, only for sites whose forms declare a file field. Uploads and downloads stay same-origin on the workers.dev host and the production domain, with one Worker and one deploy per site. Uploads are unavailable while Lens review mode is on. Binding:
- A site without a file field renders prep, review and go-live configs byte-identical to today's, with no Worker, binding or bucket.
- An upload site keeps its entry, ASSETS binding, upload paths and R2 binding through prep, bring-up, review-off, go-live and a repository-triggered rebuild. Review renders today's Lens config unchanged. The review-off assertion (`deploy-core.ts:2759-2770`), `static_config_proof` (`:2854`), the go-live renderer (`:641-649`) and the domain-attach rewrite (`:3170-3174`) prove these for upload sites. The shared renderer (`_shared/libraries/cf-workers-deploy/index.ts:94-114`) stays unchanged.
- Production `run_worker_first` lists only the exact upload and download paths. Any other request that reaches the entry falls through to ASSETS.
- An upload declaration contributes `connect-src 'self'` to the generated CSP.
- Required probes before handoff, done 2026-10-15 (Findings P1 to P3): a throwaway Worker with main, assets and R2 deployed through Workers Builds, R2 bucket create and delete, and an R2 lifecycle rule add.
- Amended 2026-10-15 by [review composition](review-composition.md) Taken: review was removed from the phases that carry uploads, and the composed review entry was dropped.
- Foreclosed: a separate upload Worker, a service-binding proxy, uploads inside the Lens wrapper or a hand-edited `main`, a third runtime or a separate deploy skill.

### Fork: storage-abuse (issues/chart/form-uploads/forks/storage-abuse.md)

#### Taken
Operator 2026-10-15: "1a | 2a | 3a | 4a |"

Q1, 1a: anyone holding the random link can open the file until it expires. The owner reads links in the Formspark email and often forwards them, so a link-based scheme is the only one that fits without a login. Binding:
- The bucket stays private, with no public bucket access, no r2.dev domain and no listing. Files are served only by the site Worker's download path.
- Object keys are `YYYY-MM-DD/<uuid>.<ext>`. The sanitized display name lives in object metadata and is used only in the `Content-Disposition` filename, so client names stay out of links, logs and the Formspark field.
- Downloads keep `attachment`, `nosniff`, `x-robots-tag: noindex`, `cache-control: private, no-store` and a server-chosen Content-Type.
- Object keys and file contents are never logged.
- Foreclosed: Cloudflare Access or password login, R2 presigned URLs, HMAC-signed links.

Q2, 2a: files live 30 days. This keeps normal storage at cents and caps how long junk from an attack stays. Binding:
- Bring-up adds one bucket-wide lifecycle rule with `wrangler r2 bucket lifecycle add <bucket> <rule-name> --expire-days 30 --force`, following the list, add if absent, re-list pattern in `admin-emdash-fleet/scripts/run-setup.ts:66-88,135-142`, and halts when the rule is absent after adding.
- The download route refuses a file whose key date is more than 30 days old, because physical deletion is asynchronous with no published maximum.
- Every notification email from an upload form carries a footer, via the Formspark control field `_email.template.footer`, saying attachments are deleted after 30 days.
- The retention days, the lifecycle rule, the download check and the footer text read one framework constant.
- Amended 2026-10-15 by [retention notice](retention-notice.md) Taken: `_email.template.footer` takes no text (failed read-back in Findings), so the notice is the email heading set by `_email.template.title`, built from the same constant.
- Required probe, done 2026-10-15 (Findings, P1): lifecycle add and list read-back on a throwaway bucket, with bucket delete and an absence read-back as cleanup.
- Foreclosed: 90 days, no lifecycle rule.

Q3, 3a: no code deletes uploaded files or buckets. The lifecycle rule empties leftover storage, so a delete path would add risk without need. Binding:
- When a recorded `worker.uploads` matches no declaration, prep halts naming the bucket and both causes: the field was removed, or forms.yaml is missing or stale. The operator confirms removal by clearing the recorded `worker.uploads`. The next deploy drops the upload paths and bindings, and old links stop working then. Deleting the empty bucket stays an optional manual step.
- Shutdown (`dev-cf-pages-deploy/scripts/shutdown-core.ts`) and teardown (`admin-satellite-network-decommission`) are unchanged.
- Uploads are unavailable while Lens review mode is on. The workers.dev host can still issue links outside review mode (bring-up before review, the pre-DNS upload probe), so it takes test submissions only and the review handoff says so. If a real lead used it, the operator saves that lead's files before go-live turns workers.dev off. Go-live tests a production-issued link. Amended 2026-10-15 by [review composition](review-composition.md) Taken.
- Foreclosed: the operator deleting the bucket before the halt clears, a retire-uploads mode, a shutdown export-and-delete step, forcing workers.dev to stay on.

Q4, 4a: rate limits, no bot check and no new secret. It's the smallest control that holds a single script, and the type and size checks stay. Binding:
- The rendered upload config adds Workers `ratelimits` bindings: 10 uploads per 60 seconds per visitor IP, 30 uploads per 60 seconds per site, and a looser per-IP download limit. Keys include the host, so sites sharing a namespace don't share counters. Over the limit returns 429. Wrangler 4.36.0 or later is required, and the deploy skill pins 4.143.1 (`dev-cf-workers-deploy/data/wrangler-version.txt`). The prototype ran 4.54.0.
- Kept prototype checks: the same-origin Origin check as a browser filter, the extension allowlist pdf, jpg, jpeg, png, webp, dwg, dxf, Content-Type from a server map, the actual-bytes size check, empty-body rejection and 405/404 handling. A malformed name or key returns 400 instead of throwing.
- Limits are framework constants in one module read by the Worker handler and the generated browser script: 15 MiB per file in bytes, with the shown text derived from it, and 5 files per form, enforced in the browser only.
- On any failed upload (429, any other non-2xx status, a non-JSON body or a network failure) the browser script shows an upload failure and the form still submits without the files. Widened 2026-10-15 by [review composition](review-composition.md) Taken, because review returns an asset error, not 429.
- Amended 2026-10-15 at the handoff review, operator "1a | 2a |" (Q2, 2a): when one file of a selection uploads and another fails, the links that succeeded stay in the field, the script names the files that failed, and submit is allowed. Reason: the lead keeps the drawing that worked and the client sees what to retry. Foreclosed: clearing every link on any failure.
- Done-criterion: throttling observed under sequential traffic from one key, with no exact rejection count, since the binding is per location and approximate.
- Required probe, done 2026-10-15 (Findings, rate-limit proof, and deploy-shape P3): a throwaway Worker deployed with the `ratelimits` key in its wrangler config returns 429 on the deployed host, joined to the deploy-shape Workers Builds probe.
- Accepted cost: a many-IP attack can reach the Free account cap of 100,000 requests a day, writing about 1.5 TB a day and, sustained, about $675 a month of storage at the published $0.015/GB-month. It can also 429 the account's other Workers for the rest of that day. On Workers Paid there is no daily stop. The operator did not state the plan.
- Foreclosed: a Durable Object daily quota ledger, Botpoison verification in the Worker, Turnstile, WAF rules.
- Not added: an unscanned-files warning in the footer, `zip` in the allowlist, an EU-jurisdiction bucket and a billing alert. Each was offered and not chosen.

### Fork: review-composition (issues/chart/form-uploads/forks/review-composition.md)

#### Taken
Operator 2026-10-15, after asking "But why would the client even upload anything there? They only upload to lens.": "1a | 2a"

Final shape checked by B and C: [brief](../slots/review-composition-final-check-brief.md), [B](../slots/review-composition-final-check-B.md), [C](../slots/review-composition-final-check-C.md). All their points were accepted into the binding below.

Q1, 1a: no uploads during Lens review. The owner gives feedback in Lens and has no reason to send drawings through the site form during review, so review stays exactly as today and the composed review entry is not built. Binding:
- Review renders today's Lens config for every site: `main` is the Lens wrapper, ASSETS binding, `run_worker_first: true`, no R2 and no `ratelimits`. The review renderer builds from the plain static shape, so an upload site's review config is byte-identical to a plain site's. `assertReviewConfig` and the wrapper install and check are unchanged.
- Upload fields (the upload entry as `main`, ASSETS binding, exact path array, R2 and `ratelimits` bindings) go into both deploy-core renderers for upload sites. Prep, bring-up and review-off use the pre-cutover render with no routing keys (`wranglerConfigFromProject`, `deploy-core.ts:626-638`). Go-live and the domain-attach rewrite use the go-live render (`:641-649`, `:3170-3174`). Review-off never uses the go-live render, so domains don't attach early and workers.dev stays up for the probe.
- During review an upload request reaches Lens, which returns the ASSETS error (404 page or 405, depending on the asset output). The browser script treats any failed upload as a failure and still allows submit without files (storage-abuse Taken Q4, widened). A test runs this through the real Lens config, and the pre-handoff probe records the observed status.
- Before the first DNS mutation, go-live runs one upload probe whether review was on, already off or never enabled: POST a small allowed file to `config.worker.workers_dev_url` with `Origin` set to that origin, then GET the returned link and check the download headers. With review on, it runs after the fresh review-off build and the existing widget-absent probe. The probe object stays until the lifecycle rule removes it. After domain attach, the production-issued link test stays.
- Review-off and go-live prove the upload config: an upload variant of `assertStaticReviewOffConfig` and a computed `static_config_proof` variant naming the entry, path array and bindings. The plain-site branch and proof stay unchanged.
- Foreclosed: a composed review entry, uploads inside the Lens wrapper, a review flag inside one entry, dropping Lens for upload sites.

Q2, 2a: the upload kit is copied into the site repo and checked like the Lens wrapper. Binding:
- Two files at the project root beside the wrapper: one upload Worker file (handles the exact paths, else `env.ASSETS.fetch`) and one upload settings file it imports. The operator was shown three files. The separate handler existed only for the review entry.
- The settings file is the single home for the exact upload and download paths, the R2 and `ratelimits` binding names, the file types, the per-file size in bytes, the file count and the 30 retention days. The deploy renderer reads paths and binding names from it, bring-up reads the retention days for the lifecycle rule, the Worker imports it, and the build routine reads the framework's copy to emit the browser script and email footer. Deploy installs nothing browser-facing.
- Amended 2026-10-15 by [retention notice](retention-notice.md) Taken: the email notice is the heading set by `_email.template.title`, not a footer.
- Prep copies both files for upload sites only. One owned-file inventory drives copy, byte check and the exact-file commit lists (review deploy, review-off).
- New halt `UPLOAD_KIT_MISMATCH`, registered beside `REVIEW_WRAPPER_MISMATCH`. Working-file bytes are checked against the framework originals before every local deploy or staging step (prep, bring-up, review deploy, review-off, go-live). Committed HEAD bytes are checked before every push or remote build the skill starts (bring-up, review deploy, review-off).
- Bring-up commits nothing and pushes HEAD (`scripts/libraries/repo-provision.ts:246-270`), so the kit files reach the repo by whatever commits prep's `wrangler.jsonc` today. Bring-up's HEAD check halts naming any uncommitted kit file before its first local deploy (`deploy-core.ts:2627-2638`) and push.
- Plain sites render byte-identical configs and commit lists in every phase, by test.
- Foreclosed: unchecked project-owned copies, imports into framework `.claude` paths, entries generated from strings.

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

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf:
- All proofs run in `dev-cf-workers-deploy/test/` with the existing fake wrangler and git setups (`bun run test:cf-workers-deploy`, part of `framework:verify:core`). No account is touched.
- The byte-identical plain-site criterion uses the existing deploy-core phase fixtures with their injected commit and deploy functions, comparing the plain project config and commit lists against the base revision. `test/fixtures/unchanged-output/` compares built site output (`compareSites`, `test/deploy-core.test.ts:7855-7878`), not config or commit arguments, so it is not used here. Rendered-config identity belongs to upload-deploy-config, which changes the renderers. (B)
- Each kit check is new behavior: one deliberate change to a kit file turns its test red. Prep's repair is shown by a drifted file coming back byte-identical. (C)
- "Before any write" is shown by the fake wrangler logging no call and the project files, including an existing `public/_headers`, staying unchanged. (B)
- Writer and checker share one rule: one owned-file inventory function lists the kit files for copy, byte check and commit lists.

## Leaf architecture
Owned surfaces, all under `.claude/skills/dev-cf-workers-deploy/`:
- `scripts/deploy-core.ts`:
  - `runPrep`: read forms.yaml from the handoff `workspace` and the preserved projection (`readProjectDeployOwnedProjection`) before the `public/_headers` write (`:1896-1899`), so every prep check runs before the first project write. (B) upload-scope-guards adds its scope check at this same point.
  - `projectConfigFromPrep`: keep `worker.uploads` as a preserved owned region beside the existing EmDash block, and record `{ bucket_name: <worker.name>-uploads }` only when absent.
  - The stale-record halt, on the static branch only. On the EmDash branch and in join, the scope check of upload-scope-guards runs first and this halt does not apply. (C)
  - Kit copy next to `installReviewWrapper`, then a byte check of the copied files modeled on `assertReviewWrapperMatchesKit` (`:451-460`). (C) The same check runs on working bytes and on `git show HEAD:<path>` bytes in later phases.
  - The owned-file inventory joins `reviewInstalledFiles` in the review deploy and review-off commit lists for upload sites.
  - Working-byte checks before the local step of `runBringUp`, `runReviewDeploy`, `turnReviewModeOff`, `runGoLive` and `runJoinPrep`. HEAD-byte checks before the push or remote build of `runBringUp`, `runReviewDeploy` and `turnReviewModeOff`, and at the entry of `runJoinBringUp`, which polls a deployment made by an earlier push (`:1750-1821`). (C) The join checks run when the hub's config records `worker.uploads`.
- `scripts/libraries/contracts.ts`: the optional `uploads: { bucket_name }` on the worker type (`:88`) and its entry in `PROJECT_DEPLOY_OWNED_REGIONS` (`:147`). (B,C)
- `scripts/libraries/halt-codes.ts` and `data/deploy-error.schema.json`: `UPLOAD_KIT_MISMATCH` beside `REVIEW_WRAPPER_MISMATCH`, plus the stale-record halt code.
- `data/project-deploy.schema.json`: optional `uploads: { bucket_name }` under `worker`, with no `_schema_version` change.
- `kit/quickref.md`: the new halts.

Open for the plan:
- The halt code for a recorded bucket with no declaration, registered beside `UPLOAD_KIT_MISMATCH`.
- How prep finds forms.yaml in `workspace` (`/.spec/workspaces/[workspace]/deliverables/development/forms/forms.yaml`) and treats a missing file.
