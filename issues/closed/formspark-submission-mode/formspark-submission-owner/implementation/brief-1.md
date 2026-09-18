# Brief 1: Contract doc rewrites (formspark-submission-owner)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/formspark-submission-owner`

## 1. Goal

Rewrite the three contract docs so a generated Formspark form has exactly one submission owner per mode, the validator rejects mixed markup, and browser evidence never depends on the CORS-unexposed `formspark-status` header. Plan decisions D1, D2, D3, D4, D5.

## 2. Numbered acceptance criteria

1. `INDEX.md` rule `botpoison` (:93-115) states the two protected modes as alternatives with one submission owner each and the exact markup of each, and states that an undeclared `spam_protection` adds nothing.
2. `INDEX.md` rule `status-header` (:117-133) states that browser success must not depend on `formspark-status` being readable, that an unexposed header is unavailable evidence, and that direct HTTP evidence follows its own contract; AJAX evidence is one request, response status, inline success state; static evidence is navigation to the provider confirmation page.
3. `forms/formspark.md` Step 3 applies the SDK binding only when mode is static and protection is declared, and the explicit challenge only when mode is ajax and protection is declared; `forms-config.md` gains no new field.
4. `validation/form-integration.md` gains a blocking check `MIXED_SUBMISSION_OWNER` that fails a form carrying both `data-botpoison-public-key` and a submit handler posting to Formspark, with file and line; PASS conditions (:170-184) distinguish "UI flow verified" from "delivery unverified"; the Step 5 no-live-probe rule (:78-120) stays unchanged.

## 3. Read-first list

- `.claude/skills/_shared/libraries/formspark/INDEX.md` — whole file; rewrite `botpoison` (:93-115) and `status-header` (:117-133). Rule table (:12-24) needs no new row.
- `.claude/skills/_shared/subroutines/forms/formspark.md` — rewrite Step 3 (:79-91) only; Steps 1, 2, 4 unchanged.
- `.claude/skills/_shared/subroutines/validation/form-integration.md` — add `MIXED_SUBMISSION_OWNER` inside Step 3 (:44-58); rewrite Return Values (:170-184); Step 5 (:78-120) untouched.
- `.claude/skills/_shared/schemas/forms-config.md` — read only, to confirm `mode` + `spam_protection` already carry the matrix; no edit.
- `/home/ivan/.agents/skills/implement-issue/ponytail.md` — read before editing.
- Existing pattern to copy: the `no-raw-formdata` gate text in Step 3 of `form-integration.md` — `MIXED_SUBMISSION_OWNER` is written in the same always-on static-gate style.

## 4. Change list and needed interfaces

- `INDEX.md` `botpoison`: (a) static + declared → `<script src="https://unpkg.com/@botpoison/browser" async>` + `data-botpoison-public-key` on `<form>`; the SDK is the sole submitter, no custom submit handler. (b) AJAX + declared → load the library, `await botpoison.challenge()`, send `_botpoison` inside the JSON body per `ajax-json-body`; `data-botpoison-public-key` must not appear — the attribute alone activates the SDK's auto-submit listener, which finishes with a native `form.submit()` no `preventDefault` can cancel. Undeclared `spam_protection` adds nothing: no script, no attribute, no challenge call.
- `INDEX.md` `status-header`: keep the `ok`/`empty`/`spam` values and observed-behavior pinning; add that the header is not exposed via `Access-Control-Expose-Headers`, so cross-origin browser JavaScript reads `null`; browser success must not depend on it; an unexposed header is unavailable evidence, not a failure signal. Evidence per transport: AJAX = one request + response HTTP status + inline success state; static = navigation to the provider confirmation page; direct HTTP probe keeps reading the header server-side.
- `forms/formspark.md` Step 3: emit by mode × declared-protection matrix — static+declared → SDK binding only; ajax+declared → explicit challenge, `_botpoison` in JSON body, no `data-botpoison-public-key`; either mode + undeclared → that mode's plain wiring, no Botpoison artifacts.
- `form-integration.md` Step 3: new bullet/paragraph for `MIXED_SUBMISSION_OWNER` — always-on static inspection, no browser, no consent; FAIL when a form carries `data-botpoison-public-key` while a submit handler posts to its Formspark action; report file and line for both the attribute and the handler.
- `form-integration.md` Return Values: PASS = UI flow verified + delivery verified via consented probe; WARN = UI flow verified + `delivery-unverified` marker and reason (probe declined/unavailable/errored, or `not asked — Botpoison declared`). Step 7 report contract already lists the marker; keep it consistent.

## 5. Do-not, reasons and exceptions

- Do not edit `forms-config.md` — the schema already carries the matrix; a new field is out of scope (locked design: no new schema field).
- Do not touch Step 5 (:78-120) of `form-integration.md` — the no-live-probe rule is locked; the fork forecloses live submissions.
- Do not add a new rule_id row to the INDEX table — `botpoison` and `status-header` keep their IDs; the check name `MIXED_SUBMISSION_OWNER` lives in the validator, not the library.
- Do not restate provider facts outside `INDEX.md` — subroutine docs cite rule IDs only (existing convention).
- Do not edit any file outside the three named docs — scope is the plan's checklist items 1-4.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. Restated: every exclusion above exists because the locked design pins scope, schema, rule IDs and the no-probe rule; the only escape is a revised brief.

## 6. Ordered steps

1. `INDEX.md` — rewrite `botpoison` section. Criterion 1.
2. `INDEX.md` — rewrite `status-header` section. Criterion 2.
3. `forms/formspark.md` — rewrite Step 3. Criterion 3.
4. `form-integration.md` — add `MIXED_SUBMISSION_OWNER` to Step 3; rewrite Return Values. Criterion 4.
5. Verify: `grep -n "data-botpoison-public-key" .claude/skills/_shared/subroutines/forms/formspark.md` shows the attribute only in the static-declared branch and the AJAX prohibition; `grep -n "MIXED_SUBMISSION_OWNER" .claude/skills/_shared/subroutines/validation/form-integration.md` present; `git diff .claude/skills/_shared/schemas/forms-config.md` empty.

Advisory size: 3 files, under 15 turns.

## 7. Commands

`AKROGON_BASE=0bde7fe637326d74c36e718787f5623dc61b7549 && bun run hooks:parity && bun run contracts:verify`

(Doc-only changes; this is the configured changed-tests command and must exit 0.)

## 8. Done-when, evidence and report

All four criteria met; the section-7 command exits 0; pasted grep evidence for the three verification greps in step 5.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
