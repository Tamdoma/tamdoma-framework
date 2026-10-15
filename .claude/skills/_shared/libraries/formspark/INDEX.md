# Formspark Provider Contract Index

Sole normative home of Formspark provider facts for the framework. Wiring
(`forms/formspark`), validation (`validation/form-integration`), and blueprint
text cite rule IDs from this index; they never restate provider rules.

Facts verified against <https://documentation.formspark.io/> on 2026-07-02.
Each rule cites its official documentation section. Rules marked
`observed-behavior` are pinned from reproduced production evidence and are not
covered by official documentation; re-verify them empirically, not by doc diff.

## Rules

| rule_id | category | severity | source |
|---|---|---|---|
| endpoint-shape | wiring | required | /setup/ |
| named-inputs | wiring | required | /setup/ |
| static-post | wiring | required | /setup/ |
| ajax-json-headers | delivery-evidence | required | /examples/ajax; /troubleshooting/common-issues |
| ajax-json-body | delivery-evidence | required | /examples/ajax |
| no-raw-formdata | wiring | hard-fail | /troubleshooting/common-issues; observed-behavior |
| control-fields | wiring | optional | /customization/redirection; /customization/notification-email |
| source-fields | wiring | required | internal-contract |
| upload-field | wiring | optional | internal-contract |
| botpoison | spam-protection | optional | /setup/spam-protection; /examples/ajax |
| status-header | delivery-evidence | evidence | observed-behavior |

## endpoint-shape

The submission endpoint is `https://submit-form.com/<form-id>`. The form ID is
issued per form in the Formspark dashboard (form Setup section) and terminates
the action URL. `https://submit-form.com/echo` is a provider test endpoint that
accepts any payload without a real form ID; it must never appear in shipped
markup.

## named-inputs

Every `input`, `select`, and `textarea` inside the form must carry a `name`
attribute; unnamed fields deliver no data. Names starting with an underscore
are reserved control fields, hidden from the dashboard and notification emails.
The one permitted exception is the unnamed `input[type=file]` emitted by
the `upload-field` snippet; see `upload-field`.
Per official troubleshooting guidance, empty submissions are ignored by
Formspark — a form whose fields all lack names submits successfully and
delivers nothing.

## static-post

Static (full-page) submission sets the form `action` to the endpoint and
submits as a regular HTML form post (URL-encoded body), with a
`type="submit"` button present. No JavaScript, headers, or body encoding work
is required in this mode.

## ajax-json-headers

Probe transport: the validator's delivery probe is a server-side direct POST
and must send both headers:

- `Content-Type: application/json`
- `Accept: application/json`

Official troubleshooting states that on a header mismatch Formspark "may treat
the body as something other than JSON and silently discard it" while still
returning HTTP 200 — the request looks successful and no submission is
recorded.

## ajax-json-body

Probe transport: the validator's delivery probe is a server-side direct POST
with a JSON string body (`JSON.stringify(payload)`). Control fields (see
`control-fields`) travel as keys inside the JSON payload rather than as hidden
inputs.

## no-raw-formdata

Passing a raw `FormData` object as the fetch/XHR body is prohibited. It
encodes as `multipart/form-data`, which Formspark silently discards: the
response is HTTP 200 with `formspark-status: empty` and no submission is
recorded (see `status-header`). Converting through
`new URLSearchParams(new FormData(form))` is a legitimate URL-encoded body and
is not covered by this prohibition.

## control-fields

Reserved underscore-prefixed fields, sent as hidden inputs:

- `_redirect` — post-submission redirect URL. Full-page submissions only;
  ignored when `Accept: application/json` is sent.
- `_append` — set `"false"` to stop submission data being appended to the
  redirect URL query string (default appends).
- `_error` — custom error-page URL; inherits `_redirect` when omitted.
- `_email.subject`, `_email.from`, `_email.template.title`,
  `_email.template.footer` — notification-email customization. `_email.from`
  accepts only alphanumerics, spaces, dashes, and underscores, and changes the
  display name only.

Usage note: `_redirect` and `_error` must be absolute URLs built on
`<site_url>` at emit time; the `source-fields` load-time fill script
rewrites their origin to the served origin so one build works on every host.
`_append=false` keeps submitted field values out of the redirect URL.

## source-fields

Every emitted form carries seven hidden fields plus a load-time fill script:
`page_url`, `landing_url`, `utm_source`, `utm_medium`, `utm_campaign`,
`utm_term`, and `utm_content`. No field name starts with `_`. The
canonical markup is `source-fields.html` in this directory: emitters
substitute the `%%PAGE_URL%%` token in `page_url`'s `value` with
`<site_url><route>` and mark the form with `data-source-fields`. The
snippet's fill script is page-scoped — emit it once on every page (the
layout in Astro), after the form markup — so the first-URL capture below
runs even on pages that carry no Formspark form.

Fill happens once at page load, never on submit:

- `page_url` is the full `location.href` of the form page, query included.
  Its static `value` is the substituted build-time URL, so a no-JavaScript
  submit is never blank.
- `landing_url` is the first URL opened in the tab, kept in
  `sessionStorage` under the key `landing_url`. First write wins; later
  pages never overwrite it.
- The five `utm_*` fields (`utm_source`, `utm_medium`, `utm_campaign`,
  `utm_term`, `utm_content`) parse from `landing_url`'s query; absent
  parameters submit as empty strings. A parameter-free landing still records
  `landing_url`.
- A throwing `sessionStorage` access takes exactly one fallback branch:
  `landing_url` is `location.href`, `utm_*` parses from it, and the form
  still submits.
- Every present `_redirect` and `_error` input gets its origin rewritten
  to `location.origin`, preserving pathname, query, and fragment, so the
  emitted `<site_url>` absolute values post to the host actually serving
  the page. Absent or unparseable fields are skipped without throwing.

## upload-field

An entry declaring `file_upload_field` (forms-config-v1) emits the canonical
snippet `upload-field.html` inside the form, substituting `%%UPLOAD_FIELD%%`
with the declared name and `%%UPLOAD_PATH%%`, `%%UPLOAD_ACCEPT%%`,
`%%UPLOAD_MAX_BYTES%%`, `%%UPLOAD_MAX_FILES%%`, and
`%%UPLOAD_RETENTION_DAYS%%` from `dev-cf-workers-deploy/kit/upload-settings.json`.
The snippet carries:

- One unnamed `input[type=file]` — the single `named-inputs` exception,
  allowed only when paired with the hidden carrier below. A file picker
  must never carry a `name`: file bytes are not form fields, and a named
  file input posts a useless filename string.
- One hidden input named by `file_upload_field`; the script writes the
  uploaded file links space-joined into it, so Formspark receives links,
  not files.
- One hidden `_email.template.title` input set to "New submission.
  Attached files are deleted after <retention> days." The snippet emits no
  `_email.template.footer` input: the retention notice is a show/hide
  detail and that control field takes no text here, so it is not emitted.
- An inline script that uploads each picked file to the same-origin
  `uploadPath` endpoint (`POST` raw file body, `x-file-name` header
  carrying the URI-encoded name), collects each `{"url"}` reply, and
  refuses over-count or over-size picks before any request. The form's
  submit control stays `disabled` only while an upload is pending; the
  script never intercepts the form post — the Botpoison SDK remains the
  sole submitter (`botpoison`).

## botpoison

Formspark's Botpoison integration uses a public key in client-side wiring and
a secret key configured by the operator in the Formspark dashboard. The public
key is a non-secret client identifier; the dashboard secret remains
operator-owned and must not be emitted by the framework.

Static + declared `spam_protection`: the Botpoison SDK is the sole submitter.
Emit exactly this binding and no custom submit handler:

```html
<script src="https://unpkg.com/@botpoison/browser" async></script>
<form data-botpoison-public-key="<botpoison-public-key>">...</form>
```

An undeclared `spam_protection` adds nothing: no script, no
`data-botpoison-public-key` attribute, no challenge call.

At runtime the SDK fetches `https://api.botpoison.com`, which is why a
site CSP must grant that origin via `connect-src` alongside the
`unpkg.com` `script-src` grant for the loader.

Official sources:

- <https://documentation.formspark.io/setup/spam-protection.html#botpoison>

## status-header

Submission responses carry a `formspark-status` response header:

- `ok` — the submission was parsed and recorded.
- `empty` — the body parsed as empty and the submission was dropped, even
  though the HTTP status is 200.
- `spam` — the submission completed but dashboard-side spam protection
  rejected it and it was not recorded. Reproduced transport shapes are HTTP
  500 on JSON transport and a 302 redirect to the provider error page on
  static transport; these are observations, not provider guarantees.

This header is not documented at <https://documentation.formspark.io/>; it is
pinned from reproduced production behavior (two shipped sites whose multipart
submissions returned 200 + `formspark-status: empty` with nothing recorded).

The header is not exposed via `Access-Control-Expose-Headers`, so
cross-origin browser JavaScript reads `null` for it. Browser success must not
depend on `formspark-status` being readable; an unexposed header is
unavailable evidence, not a failure signal. Browser evidence follows its own
contract per transport: AJAX evidence is one request, response HTTP status,
and inline success state; static evidence is navigation to the provider
confirmation page. A direct HTTP probe keeps reading the header server-side,
where it remains the only delivery evidence a validator can assert without
dashboard access.
