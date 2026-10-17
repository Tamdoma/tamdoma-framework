# Brief: upload-form-declaration

## What
A form can declare one optional attachment field, for example `file_upload_field: crtezi`, carried through the existing forms pipeline:
- `prep/forms-provision` identifies the attachment field from its inventory of compositions joined to `goals/conversion.md`, halts on unclear cases, and writes it on the form's `form-keys.yaml` row.
- `compute-batch-assignments` stamps it unchanged and `page-assembly` step 6 forwards it.
- `forms/formspark` emits one unnamed `input[type=file]` picker, the named hidden input that carries the links, the upload script and one hidden `_email.template.title` input whose text says attached files are deleted after the retention days, and returns the field in its entry. `_email.template.footer` takes no text and is not emitted. (retention-notice Taken)
- `finalize/forms-declaration` stays the single writer and writes `file_upload_field` to forms.yaml. `$schema` stays `forms-config-v1`, and `forms-config.md` goes from 2.1.0 to 2.2.0.
- `FORM_FIELDS` in `write-policy.ts` accepts the field, and its presence contributes `connect-src 'self'`.
- The field name must not start with `_` or collide with the form's other inputs, including source fields. `named-inputs` accepts exactly one unnamed `input[type=file]` paired with the declared hidden input. `validation/form-integration` fails any other unnamed input and any named file input.
- The upload script reads the upload path, allowed types, byte cap, file count and retention days from the framework's `kit/upload-settings.json`. It sends each file as upload-kit's request (raw body, URI-encoded `x-file-name`) and reads `url` from the JSON reply. (A,B,C) It joins links with spaces. While any upload is running, submit is disabled. (A,B) On any failed upload (429, any other non-2xx status, a non-JSON body or a network failure) it shows an upload failure and the form still submits without the failed files. When one file of a selection fails and another succeeds, the links that succeeded stay in the hidden field, the script names the files that failed, and submit is allowed. (operator 2a)

Consumes from upload-kit (blocked-by): `kit/upload-settings.json` keys and the upload request and reply shape. Consumes from formspark-proof-upload-field (blocked-by): the runner's `file_upload_field` expectation.

## Why
Tamdoma/tamdoma-framework#111: the build must know which form takes drawings and emit the browser side of the upload, while forms without the field stay exactly as today. Deploy (upload-deploy-record) reads the declared field from forms.yaml to decide whether a site gets the upload capability.

## Done-criteria
1. One real run of the existing forms-provision proof runner (`.claude/workflow/scripts/run-formspark-build-wiring-proof.ts`) with two new cases on a retained ready fixture, checked with the `file_upload_field` expectation from formspark-proof-upload-field. (operator 1a) A quote form whose conversion goal asks for drawings gets `file_upload_field` on its `form-keys.yaml` row, and an unclear attachment case halts before any Formspark write. (A,B,C)
2. The offer-forms doc-contract test (`DOC_CONTRACTS` in `dev-build-astro/test/offer-forms/run-fixtures.ts`) ties `file_upload_field` and its rules to `prep/forms-provision`, `prep/compute-batch-assignments`, `phases/page-assembly` step 6, `forms/formspark`, `finalize/forms-declaration`, `validation/form-integration` and `forms-config.md` 2.2.0.
3. A form wired with the field has one unnamed `input[type=file]` picker, the named hidden input, the upload script and one `_email.template.title` input naming the retention days. A form without the field is byte-identical to today's.
4. form-integration fails a second unnamed input, a named file input, a field name starting with `_` and a field name equal to another input of the form, including a source field. It also fails a second `_email.template.title` input on an upload form and that input on a form without the field. (retention-notice Taken)
5. The generated CSP for a forms.yaml entry with the field includes `connect-src 'self'`, and an unknown field still fails.
6. In headless Chromium under the generated policy with zero CSP violations:
   - Choosing two allowed files, with the upload route served by the real `kit/upload-worker.mjs` over fake bindings, fills the hidden field with both links joined by a space, and the real URL-encoded submit body carries them. (B)
   - Submit stays disabled while an upload is running. (A,B)
   - A failed upload (429, a 404 or 405 asset error, a non-JSON body, a network failure) shows the upload failure and the form still submits without files.
   - One file uploaded and one failed in the same selection: the hidden field carries only the successful link, the page names the failed file, and the form submits. (operator 2a)
   - Files over the byte cap or the file count are refused in the browser before any upload.
