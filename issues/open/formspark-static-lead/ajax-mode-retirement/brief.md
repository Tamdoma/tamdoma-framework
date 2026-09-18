# Brief: ajax-mode-retirement

## What
Formspark wiring has one mode. `ajax` is removed from `_shared/subroutines/forms/formspark.md`, the `forms-config-v1` schema, `validation/form-integration` Step 3, the library's AJAX wiring rules, the `ajax-*.html` fixtures and their spec cases. The validator keeps `ajax-json-headers` and `ajax-json-body` only as the description of its own delivery probe transport.

## Why
Formspark ignores `_redirect` on AJAX submissions, so an AJAX form can never reach the thank-you page where the lead signal now fires, and the form-side JavaScript path is the class that produced the reporter's double count (GitHub Tamdoma/tamdoma-framework#23). A one-member enum and a refused-but-declared value both leave dead branches.

## Done-criteria
1. `forms/formspark.md` has no `mode` input, no AJAX branch in Step 3 (:57-71), no `INVALID_MODE` return (:110) and no `mode: ajax` usage example (:119); its version is bumped.
2. `_shared/schemas/forms-config.md:42,58` has no `mode` field; a `forms.yaml` carrying `mode: ajax` fails schema validation with a named error naming the field.
3. `validation/form-integration.md:44-63` Step 3 inspects only hand-written submission JavaScript posting to a Formspark action and cites `no-raw-formdata`; `ajax-json-headers`/`ajax-json-body` are cited only for the validator's probe.
4. `_shared/libraries/formspark/INDEX.md` retires the AJAX wiring rules from the wiring surface while keeping the probe transport rules; `no-raw-formdata` and `botpoison` lose their AJAX branches.
5. Fixture pages `ajax-botpoison.html`, `ajax-mixed.html`, `ajax-unprotected.html` and the spec cases at `formspark.spec.ts:56-134,175-193` are deleted; the remaining static cases pass under the fixture's Playwright config (headless Chromium, trace on, no video) and the trace path is recorded.
6. `bun run hooks:parity && bun run contracts:verify` pass; no `mode: ajax` or `INVALID_MODE` string remains under `.claude/skills/`.
