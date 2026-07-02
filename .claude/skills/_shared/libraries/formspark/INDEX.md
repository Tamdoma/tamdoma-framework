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
| ajax-json-headers | wiring | required | /examples/ajax; /troubleshooting/common-issues |
| ajax-json-body | wiring | required | /examples/ajax |
| no-raw-formdata | wiring | hard-fail | /troubleshooting/common-issues; observed-behavior |
| control-fields | wiring | optional | /customization/redirection; /customization/notification-email |
| honeypot | spam-protection | recommended | /setup/spam-protection |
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
Per official troubleshooting guidance, empty submissions are ignored by
Formspark — a form whose fields all lack names submits successfully and
delivers nothing.

## static-post

Static (full-page) submission sets the form `action` to the endpoint and
submits as a regular HTML form post (URL-encoded body), with a
`type="submit"` button present. No JavaScript, headers, or body encoding work
is required in this mode.

## ajax-json-headers

JavaScript/AJAX submission must send both headers:

- `Content-Type: application/json`
- `Accept: application/json`

Official troubleshooting states that on a header mismatch Formspark "may treat
the body as something other than JSON and silently discard it" while still
returning HTTP 200 — the request looks successful and no submission is
recorded.

## ajax-json-body

The AJAX request body must be a JSON string (`JSON.stringify(payload)`).
Control fields (see `control-fields`) travel as keys inside the JSON payload
rather than as hidden inputs.

## no-raw-formdata

Passing a raw `FormData` object as the fetch/XHR body is prohibited. It
encodes as `multipart/form-data`, which Formspark silently discards: the
response is HTTP 200 with `formspark-status: empty` and no submission is
recorded (see `status-header`). Converting through
`new URLSearchParams(new FormData(form))` is a legitimate URL-encoded body and
is not covered by this prohibition, though the sanctioned AJAX recipe is the
JSON body from `ajax-json-body`.

## control-fields

Reserved underscore-prefixed fields, sent as hidden inputs (static mode) or
JSON keys (AJAX mode):

- `_redirect` — post-submission redirect URL. Full-page submissions only;
  ignored when `Accept: application/json` is sent.
- `_append` — set `"false"` to stop submission data being appended to the
  redirect URL query string (default appends).
- `_error` — custom error-page URL; inherits `_redirect` when omitted.
- `_email.subject`, `_email.from`, `_email.template.title`,
  `_email.template.footer` — notification-email customization. `_email.from`
  accepts only alphanumerics, spaces, dashes, and underscores, and changes the
  display name only.

## honeypot

Spam-trap field named `_honeypot` or `_gotcha` (or a custom name configured in
form settings), hidden via `style="display:none"` with `tabindex="-1"` and
`autocomplete="off"`. A submission with a value in this field is silently
ignored. JavaScript-executing bots can bypass it; Botpoison or Turnstile are
the provider-recommended stronger options.

## status-header

Submission responses carry a `formspark-status` response header:

- `ok` — the submission was parsed and recorded.
- `empty` — the body parsed as empty and the submission was dropped, even
  though the HTTP status is 200.

This header is not documented at <https://documentation.formspark.io/>; it is
pinned from reproduced production behavior (two shipped sites whose multipart
submissions returned 200 + `formspark-status: empty` with nothing recorded).
It is the only delivery evidence a validator can assert without dashboard
access.
