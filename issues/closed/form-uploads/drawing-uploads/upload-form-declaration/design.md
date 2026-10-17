# Design: upload-form-declaration

## Binding decisions, verbatim
Source chart: issues/chart/form-uploads (CHART.md, INTAKE.md). Each fork's Taken section that touches this leaf follows verbatim. Taken lines that call a probe "pending" or "required before handoff" ran on 2026-10-15. Their records are in the fork Findings and in deploy-shape Proofs, linked from readiness.yaml `proofs`. The operator dropped the custom-domain host of the proof grant ("1a", botpoison-csp Findings).

Exclusions for this leaf: the Worker, the bucket, the lifecycle rule, deploy renders, `worker.uploads`, kit copy and checks and scope halts belong to upload-kit, upload-deploy-record, upload-deploy-config and upload-scope-guards. From storage-abuse this leaf owns only the Q2 retention notice (as amended by retention-notice) and the Q4 browser limits and failure handling. From review-composition it owns only the Q1 browser failure handling and reading the framework's settings copy (Q2). The runner's `file_upload_field` expectation belongs to formspark-proof-upload-field.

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

### Fork: retention-notice (issues/chart/form-uploads/forks/retention-notice.md)

#### Taken
Operator 2026-10-15: "1a |"

Q1, 1a: the retention notice is the email heading, set by `_email.template.title`. It's one hidden setting, it puts no fixed text into every lead's stored data, and it adds no name to the form's inputs. Binding:
- `forms/formspark` emits one hidden `_email.template.title` input only on a form that declares `file_upload_field`. Its text is built from `retentionDays` in `kit/upload-settings.json`, for example "New submission. Attached files are deleted after 30 days."
- An upload form carries exactly one `_email.template.title` input, the framework's. form-integration fails a second one, and fails the input on a form without `file_upload_field`. (B rebuttal)
- No browser-script change. `_email.template.footer` is not emitted, and `formspark/INDEX.md` notes that it is a show/hide switch.
- Required probe: the T1 submission above, with the operator's email read-back.
- Foreclosed: a named notice field, the subject, a custom Formspark template, notice text in the links value, text in `_email.template.footer`.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf:
- The pipeline steps are model instructions. Following the source-fields precedent (`issues/closed/formspark-source-url/source-fields`), the instructions that only carry or emit the field are proven by the offer-forms doc-contract test and by emitted-markup fixtures. Picking the attachment field from conversion.md is a model judgment, so done-criterion 1 runs it for real through the existing proof runner `.claude/workflow/scripts/run-formspark-build-wiring-proof.ts` (A,B,C). The run uses the runner's default pool of consumer roots, which already carry the operator's trust acceptance (`DEFAULT_CONSUMER_POOL`, `:77-88`, so no new trust step), its call-log budgets (`checkCallExpectation`, `:164-190`) and its verdicts from the run log plus form-keys.yaml. The ready case uses the `get-only` budget on retained fixture `DflCxYxDi`, and the unclear case halts with no Formspark write. Inputs, grant and retained fixture are in readiness.yaml. The `file_upload_field` expectation in `verifyFormKeys` (`:246-284`) comes from prerequisite leaf formspark-proof-upload-field. (operator 1a)
- Writer and checker share one rule: the field and name rules live in `forms-config.md` and `formspark/INDEX.md`, forms-provision and forms/formspark cite them, and form-integration checks the same rules. The browser script and the Worker read one settings file, `kit/upload-settings.json` (upload-kit). (A,B,C)
- Browser behavior is the product of done-criterion 6, proven with Playwright headless Chromium, trace on, in an existing fixture. The success case serves the upload route with the real `kit/upload-worker.mjs` over fake R2 and rate-limit bindings, so the browser script and the Worker cannot pass against two different stubs. (B) Failure cases use a route answering 429, 404, 405, a non-JSON body and an aborted request. The test reads the real submitted body. No live submission: the charting probes P5 and T1 proved the real path and the retention heading.
- CSP posture already allows inline scripts (`write-policy.ts`, `POSTURE`), so the upload script adds only `connect-src 'self'`.
- File overlap is not a dependency: botpoison-csp-origins (L1) also edits `formsContributions` in `write-policy.ts` and the CSP hook tests. Whichever leaf lands second rebases onto the first and keeps both contributions. No blocked-by. (A; C F12 proposed an order)

## Leaf architecture
Owned surfaces:
- `.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md`: identify the attachment field per form from the composition inventory joined to `goals/conversion.md`, halt on unclear cases, write `file_upload_field` on the `form-keys-v1` row.
- `prep/compute-batch-assignments.md`: already stamps the map row verbatim minus `routes`, so the field reaches each unit. Only the documented row shape changes.
- `phases/page-assembly.md` step 6 and `finalize/forms-declaration.md`: forward and merge the field.
- `.claude/skills/_shared/subroutines/forms/formspark.md` and `_shared/libraries/formspark/INDEX.md`: a new canonical snippet in `_shared/libraries/formspark/` for the picker, hidden input, upload script and `_email.template.title` input, and the `named-inputs` exception. The heading text names the retention days from `kit/upload-settings.json`. `INDEX.md` notes that `_email.template.footer` is a show/hide switch.
- The upload script: one POST per file with the raw file as the body and the URI-encoded name in `x-file-name`, `url` read from the JSON reply, links joined by a space, a pending-upload count that keeps submit disabled until every upload settles. (A,B,C; prototype `issues/chart/form-uploads/INTAKE.md:257-277`) On a mixed result it keeps the successful links and names the failed files. (operator 2a)
- `_shared/schemas/forms-config.md` 2.1.0 to 2.2.0, `$schema` still `forms-config-v1`. `write-policy.ts` `FORM_FIELDS` and the `connect-src 'self'` contribution.
- `_shared/subroutines/validation/form-integration.md`: the unnamed-input and file-input checks and the name rules.
- Tests: `dev-build-astro/test/offer-forms/run-fixtures.ts` (`DOC_CONTRACTS`, wiring fixtures), a Playwright fixture (`dev-build-astro/test/mpa-navigation`, run by `test:mpa-navigation`, or `_shared/subroutines/validation/fixtures/formspark`), the CSP writer tests, and two `CASES` rows in the proof runner (`:463`).

Open for the plan:
- How the build reads the settings values into the emitted script (import at build time or token substitution).
- Which Playwright fixture hosts done-criterion 6.
- The two case seeds, built from today's `IntentSpec` fields (`:410-415`) and the generated `conversion.md` (`:583`). If a case needs a new seed shape, that part is runner machinery and goes back to the operator. (C)
