# Intake: formspark-submission-mode

## Scope
Every generated Formspark form has exactly one submission owner per mode and the validator rejects a form with two. Single destination.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#17

## Source: Tamdoma/tamdoma-framework#17

# Formspark contract and form-integration validation cannot represent or detect conflicting submission modes

Source: Tamdoma/tamdoma-framework#17
URL: https://github.com/Tamdoma/tamdoma-framework/issues/17

Unverified intake.

## Observation

A live contact form wired per `_shared/libraries/formspark/INDEX.md` submitted successfully but navigated the visitor away to `https://submitted.formspark.io/?_formId=...&_status=OK` instead of staying on the page and showing its success banner.

The form carried `data-botpoison-public-key` on the `<form>` element (the `botpoison` rule's static-form snippet) while also running the AJAX path from the same rule: `import Botpoison from '@botpoison/browser'`, `await botpoison.challenge()`, and a `fetch` POST of `_botpoison` in the JSON body.

`@botpoison/browser` runs an initializer at import time. It installs a submit listener on every form carrying `data-botpoison-public-key`, solves the challenge, injects a hidden `_botpoison` input, and completes with a native `form.submit()`. Because that listener is bound during module evaluation, it runs before the component's own `submit` listener, so the component's `event.preventDefault()` never takes effect and the browser performs a plain static POST.

Both paths are documented in the `botpoison` rule as the static option and the AJAX option. The rule does not say they are alternatives, and nothing fails when both are present: the submission is recorded, so the form looks correct under a delivery check while the on-page success/error banners, the `form_submit` dataLayer push and the GA4 `generate_lead` tag bound to it are all silently bypassed.

Separately, the `status-header` rule's `formspark-status` header is not readable from browser JavaScript. An `OPTIONS` preflight to `https://submit-form.com/<form-id>` returns `access-control-allow-origin: *` with no `Access-Control-Expose-Headers`, so `response.headers.get('formspark-status')` is `null` on every cross-origin AJAX submission. A handler written to the rule cannot distinguish `ok` from `empty`. A `spam` rejection still surfaces, via the documented HTTP 500 on JSON transport.

## Location

Repository `Tamdoma/tamdoma-framework`. Surface: `.claude/skills/_shared/libraries/formspark/INDEX.md`, rules `botpoison` (lines 93-115) and `status-header` (lines 117-127).

Observed on consumer project `d-r-maintenance-office-cleaning` (blueprint `local-business-website`, workspace `website`), component `src/components/form-elements/FormQuoteRequest.astro`, deployed to Cloudflare Workers.

## Reproduction

Deterministic, reproduced three times.

1. Wire an AJAX Formspark form per the `botpoison` rule: set `data-botpoison-public-key` on the `<form>`, import `@botpoison/browser`, and post JSON with `_botpoison` from a `submit` listener that calls `preventDefault()`.
2. Build and serve, then submit the form.
3. The page navigates to `https://submitted.formspark.io/?_formId=<id>&_status=OK`. The success banner never shows and the form's own handler never completes.
4. Rename the attribute to anything the library does not scan for, rebuild, and submit again. The submission stays on the page, `fetch` returns 200, the success banner un-hides and the form resets.

For the header: `curl -s -i -X OPTIONS https://submit-form.com/<form-id> -H "Origin: https://<site>" -H "Access-Control-Request-Method: POST" -H "Access-Control-Request-Headers: content-type"` returns 204 with `access-control-allow-origin: *` and no `Access-Control-Expose-Headers`.

## Expected behavior

The `botpoison` rule states that static mode and AJAX mode are alternatives and must not be combined, and that in AJAX mode the public key must not be placed on `data-botpoison-public-key`, because that attribute alone activates the library's static mode and takes over submission. A rule ID covering the conflict would let `validation/form-integration` FAIL a form that carries both rather than passing it on delivery evidence alone.

The `status-header` rule notes that `formspark-status` is not exposed via CORS and is therefore unreadable from browser JavaScript on cross-origin AJAX submissions, so a client-side handler cannot treat it as delivery evidence.

## Urgency

High. A form wired exactly to the documented rule is silently degraded: the visitor leaves the site for a provider page, the designed success and error states never render, and `form_submit` / `generate_lead` analytics never fire, so lead measurement undercounts while delivery checks pass. It affects any AJAX form using Botpoison, which is the blueprint default.

Workaround applied on the consumer project: carry the key on `data-botpoison-key` instead, read it as `form.dataset.botpoisonKey`, and leave `data-botpoison-public-key` off the form entirely.

## Agent findings
Inspected 2026-09-18 at HEAD 16184d20a.
- `_shared/schemas/forms-config.md:42,45,74` defines `static | ajax` and Botpoison. `_shared/subroutines/forms/formspark.md` Step 3 applies library rule `botpoison` for both modes. `_shared/libraries/formspark/INDEX.md:93-115` presents declarative SDK binding and AJAX challenge handling without mutual exclusion (both).
- Botpoison browser SDK 1.0.0 `createAutoSubmit` uses a delegated submit listener, resolves the challenge, then calls `HTMLFormElement.prototype.submit.call(form)`. A `preventDefault` in another listener cannot cancel that programmatic native submit (B, source inspected).
- `formspark/INDEX.md:117-133` treats `X-Formspark-Status` as delivery evidence. Browser JS cannot read an unexposed custom header. Server-side probes can (B).
- `_shared/subroutines/validation/form-integration.md:78-108` forbids a Botpoison live probe and yields WARN; PASS conditions at `:172-183` conflate working UI with verified delivery (B).
- Open leaf `issues/open/forms-declaration-route/forms-declaration-route` owns where `forms.yaml` lives, not these semantics (both).
