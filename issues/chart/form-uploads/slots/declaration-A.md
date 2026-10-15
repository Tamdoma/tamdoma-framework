# declaration, slot A notes

Written before reading B or C. Facts gathered 2026-10-15 at 28d1f011c.

## Q1 pick: one optional per-form key in forms-config-v1, emitted by the Formspark routine
- The Formspark routine (`_shared/subroutines/forms/formspark.md:87-110`) already returns each form's forms-config-v1 entry, and the finalize forms-declaration route is the only writer of forms.yaml (`finalize/forms-declaration.md:58-67`, lock in `issues/closed/forms-declaration-route/.../design.md:7`). Add one optional key, for example `file_upload: { field: <hidden input name> }`. When it's set, the routine emits the unnamed picker, the named hidden input and the upload script, and returns the key in the entry. Forms without the key render as today.
- Reason: forms.yaml is already the single declaration that the CSP writer reads (`csp/scripts/write-policy.ts:118-163`), so one key there drives markup, CSP and deploy. It's additive and optional, so `$schema: forms-config-v1` stays. The doc version bumps minor (2.1.0 to 2.2.0), and `FORM_FIELDS` (`write-policy.ts:104-116`) gains the key so rule 5 (`:127-131`) accepts it.
- Cost: the routine needs an input that says the form takes files. Today no production file defines form field names, and `field_mapping` is declared but never read (`formspark.md:30,134`, `validation/form-integration.md:210`). The input has to come from where the form is specified (the unit's form key in `unit-specs/form-keys.yaml` written by `prep/forms-provision.md`), not from a new free-standing file.
- Fixed by the framework, not declared per form: extension allowlist, size cap and link joining with spaces (INTAKE F3, F10). Their values belong to storage-abuse.

## Q2 pick: deploy derives uploads from forms.yaml, with no second flag
- Deploy reads no forms.yaml today (grep), but it already reads the build output and offers.yaml form entries (`deploy-core.ts:1298-1325`). One shared function, "does any forms.yaml entry declare file_upload", decides the capability at prep and at every later config render. The bucket name is derived as `<worker.name>-uploads`. `deploy.yaml` (`data/project-deploy.schema.json`, `additionalProperties: false`) gains no field.
- Reason: a `worker.uploads` flag in deploy.yaml would be a second source that can disagree with the forms (a form added later wouldn't get its Worker, or a removed form would keep its bucket). Deriving removes that whole class.
- Cost: deploy now depends on the forms.yaml path and shape. If forms.yaml is missing, that means no uploads, which matches today's no-forms sites.

## Rejected
- `worker.uploads` in deploy.yaml written by prep from the handoff: a second source, as above.
- A marker file the build writes into dist: dist is served publicly, and it duplicates forms.yaml.
- A new forms-config-v2: the change is one optional key, and a major bump forces every reader and fixture to move.

## Evidence
- better-than-training, `_shared/schemas/forms-config.md:27-47,70-85`: the entry shape, optional keys and rules 1-6. Only rules 1, 4 and 5 are coded, in `write-policy.ts:121,127-131,145-147`.
- better-than-training, `_shared/libraries/formspark/INDEX.md:35-42`: `named-inputs` requires `name` on every input. The picker must have none so no bytes reach Formspark, so the rule needs a named exception for the declared upload picker.
- better-than-training, `INDEX.md:44-49,71-78`: the static POST is URL-encoded, and raw FormData is silently dropped. The upload links travel as one ordinary named field.
- better-than-training, `write-policy.ts:147-160` with `hooks/tests/csp-build-materialization.test.ts:75`: a Botpoison form emits explicit connect-src without `'self'`, so the `file_upload` key must contribute `connect-src 'self'` (deploy-shape Taken).

## Pitfalls and what removes each
- A file picker with a `name` sends bytes, or fails, inside a URL-encoded POST. Fix: the named-inputs exception applies only to the declared upload picker, and form-integration checks that it has no name.
- Declaration and Worker disagree. Fix: derive the capability from forms.yaml at every render, never from a stored flag.
- A page batch writes forms.yaml. Fix: unchanged, the routine returns the key and finalize writes it.
- Two upload forms on one site name different hidden fields. That's allowed: the field is per form and the Worker is per site.

## Questions the fork doesn't ask
- Where does "this form takes drawings" first enter: the business intake for form keys, or the page section design? This decides the routine's new input.
- Does an offer page (owner `offer/<slug>`) with uploads on a hub site turn on the hub Worker's capability? This goes to upload scope.
