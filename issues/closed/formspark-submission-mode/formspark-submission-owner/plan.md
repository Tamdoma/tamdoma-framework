# Plan: formspark-submission-owner

Debate off (`debate: "no"`); synthesized directly from brief and design. The fix is a contract correction across three docs plus a shipped Playwright fixture suite: the `botpoison` rule must state the two protected modes as mutually exclusive alternatives with one submission owner each, the `status-header` rule must stop presenting a CORS-unexposed header as browser evidence, the wiring subroutine must emit exactly one owner per mode, and the validator must FAIL mixed markup statically.

## Read first

- `.claude/skills/_shared/libraries/formspark/INDEX.md` — whole file; `botpoison` (:93-115) and `status-header` (:117-133) are the rewrite surfaces. Rule table (:12-24) needs no new row: both rules keep their IDs.
- `.claude/skills/_shared/subroutines/forms/formspark.md` — Step 3 (:79-91) is the only process change; Step 2's dashboard question and Step 4's single-writer handoff stay.
- `.claude/skills/_shared/subroutines/validation/form-integration.md` — Step 3 static gate (:44-58) is where `MIXED_SUBMISSION_OWNER` lands; Return Values (:170-184) gains the UI-flow/delivery distinction; Step 5 no-live-probe (:78-120) stays untouched.
- `.claude/skills/_shared/schemas/forms-config.md` — read to confirm `mode` + `spam_protection` already carry the matrix; no edit.
- `issues/seeds/17-formspark-contract-and-form-integration.md` — the reproduced bug: SDK import-time listener calls `HTMLFormElement.prototype.submit`, uncancellable by `preventDefault`; OPTIONS preflight shows no `Access-Control-Expose-Headers`.
- `issues/chart/formspark-submission-mode/forks/submission-owner.md` — locked fork "2a | 3a": two modes one owner each, deterministic browser tests, no live submissions.
- `.claude/skills/dev-build-astro/libraries/testing-setup.md` (:120-190) — consumer Playwright conventions the fixture config follows.
- `learnings/LESSONS.md` — leaf artifacts go to the registered checkout (2026-09-13); `bun test` needs `./` prefix (2026-09-13).

## Interfaces

```text
forms-config-v1 (unchanged): mode: static | ajax; spam_protection: botpoison (optional)
Validator verdict: MIXED_SUBMISSION_OWNER — FAIL with file and line of the
  data-botpoison-public-key attribute and the conflicting submit handler.
Stub SDK contract (fixture): import-time delegated submit listener on
  form[data-botpoison-public-key] → challenge → hidden _botpoison input →
  HTMLFormElement.prototype.submit.call(form); default export class Botpoison
  with challenge(): Promise<string>.
```

## Decisions

- D1 — `botpoison` rule rewrite (INDEX.md:93-115). State the two protected modes as alternatives with one submission owner each and exact markup: (a) static + declared → `<script src="https://unpkg.com/@botpoison/browser" async>` + `data-botpoison-public-key` on `<form>`; the SDK is the sole submitter and no custom submit handler is emitted. (b) AJAX + declared → load the library, `await botpoison.challenge()`, send `_botpoison` inside the JSON body per `ajax-json-body`; `data-botpoison-public-key` must not appear because the attribute alone activates the SDK's auto-submit listener, which finishes with a native `form.submit()` no `preventDefault` can cancel. State that an undeclared `spam_protection` adds nothing: no script, no attribute, no challenge call. Criterion 1.
- D2 — `status-header` rule rewrite (INDEX.md:117-133). Keep the header values (`ok`/`empty`/`spam`) and the observed-behavior pinning, but state: `formspark-status` is not exposed via `Access-Control-Expose-Headers`, so cross-origin browser JavaScript reads `null`; browser success must not depend on it, and an unexposed header is unavailable evidence, not a failure signal. Define evidence per transport: AJAX evidence is one request, the response HTTP status, and the inline success state; static evidence is navigation to the provider confirmation page; direct HTTP evidence (the Step 5 probe) follows its own contract and still reads the header server-side. Criterion 1.
- D3 — `forms/formspark.md` Step 3 rewrite (:79-91). Emit by mode × declared-protection matrix: static + declared → SDK binding only (script + attribute, no submission JavaScript); ajax + declared → explicit challenge with `_botpoison` in the JSON body and no `data-botpoison-public-key`; either mode + undeclared → that mode's plain wiring with no Botpoison artifacts. Steps 2 and 4 unchanged; `forms-config.md` gains no field. Criterion 2.
- D4 — `MIXED_SUBMISSION_OWNER` blocking check in `form-integration.md` Step 3 (:44-58). Always-on static inspection, same class as the existing `no-raw-formdata` gate — no browser, no consent: FAIL a form carrying `data-botpoison-public-key` while a submit handler posts to its Formspark action, reporting file and line for both the attribute and the handler. Criterion 3.
- D5 — PASS conditions distinguish "UI flow verified" from "delivery unverified" (:170-184 and the Step 7 report contract). PASS = UI flow verified + delivery verified via consented probe; WARN = UI flow verified + `delivery-unverified` marker and reason (probe declined/unavailable/errored, or `not asked — Botpoison declared`). The no-live-probe rule stays verbatim. Criterion 3.
- D6 — Playwright fixture suite at `.claude/skills/_shared/subroutines/validation/fixtures/formspark/` (new directory; the subroutine has no fixture dir today). Contents: `playwright.config.ts` (headless Chromium only, `trace: 'on'`, `video: 'off'`, `webServer` serving the fixture pages statically); five fixture pages — `static-unprotected`, `static-botpoison`, `ajax-unprotected`, `ajax-botpoison`, `ajax-mixed` (SDK attribute + Formspark submit handler); one spec file. The SDK is stubbed by routing `unpkg.com/@botpoison/browser` to a stub replicating the real import-time auto-submit behavior; `submit-form.com/**` is intercepted to count requests and respond without exposing `formspark-status`. Assertions: AJAX success sends exactly one request with the header absent from the response and no navigation; challenge failure and HTTP failure restore the UI and send no second request; double click sends one request; static mode navigates exactly once; unprotected fixtures never request the SDK; the mixed fixture submits twice and redirects to `submitted.formspark.io` — the issue-17 signature proving the markup is a true positive for `MIXED_SUBMISSION_OWNER`. `@playwright/test` stays a consumer dev dependency: the framework `package.json` gains no dependency and the suite runs ad-hoc via `npx playwright test` in the fixture directory. Criterion 4.
- D7 — Verification. `bun run hooks:parity && bun run contracts:verify` must exit 0 (baseline confirmed green 2026-09-18: parity 14/14, contracts ok with pre-existing warnings). Ad-hoc fixture run with locally installed Playwright browsers; traces retained under the fixture output dir. Criterion 5.

## Note for review

- Brief names the header `X-Formspark-Status`; the live rule and intake pin `formspark-status`. The plan uses the live name; the rewrite keeps the rule's existing header name.
- Brief line refs (:93-115, :117-133, :172-183, :78-108) match the current files at base 0bde7fe63.
- The validator is a subroutine doc executed by an agent; the Playwright suite cannot execute `MIXED_SUBMISSION_OWNER` itself. The mixed fixture's double-submit-plus-redirect signature is the negative-test evidence that the markup class is real and detectable.

## Ordered checklist

1. `.claude/skills/_shared/libraries/formspark/INDEX.md` — rewrite `botpoison` (:93-115) per D1. Criterion: rule states two alternatives with exact markup each and that undeclared `spam_protection` adds nothing.
2. `.claude/skills/_shared/libraries/formspark/INDEX.md` — rewrite `status-header` (:117-133) per D2. Criterion: states unexposed-header unavailability and the per-transport evidence contract.
3. `.claude/skills/_shared/subroutines/forms/formspark.md` — rewrite Step 3 per D3. Criterion: mode × protection matrix; `forms-config.md` untouched.
4. `.claude/skills/_shared/subroutines/validation/form-integration.md` — add `MIXED_SUBMISSION_OWNER` to Step 3 (D4) and rewrite Return Values (D5). Criterion: check present with file+line reporting; PASS/WARN distinguish UI-flow from delivery; Step 5 probe text unchanged.
5. `.claude/skills/_shared/subroutines/validation/fixtures/formspark/` — config, five fixture pages, spec (D6). Criterion: every assertion in D6 present; unprotected fixtures carry no SDK reference.
6. Ad-hoc run: `npx playwright test` in the fixture dir. Criterion: all specs pass; mixed fixture shows two submissions + `submitted.formspark.io` redirect; traces recorded.
7. `bun run hooks:parity && bun run contracts:verify`. Criterion: exit 0.

## Verification

- `bun run hooks:parity && bun run contracts:verify` — exit 0 (criterion 5).
- `npx playwright test` inside `.claude/skills/_shared/subroutines/validation/fixtures/formspark/` — all specs green, trace artifacts on disk.
- `grep -n "MIXED_SUBMISSION_OWNER" .claude/skills/_shared/subroutines/validation/form-integration.md` — present.
- `grep -n "data-botpoison-public-key" .claude/skills/_shared/subroutines/forms/formspark.md` — appears only in the static-declared branch and the AJAX prohibition.

## Open limitation

Protected forms remain delivery-unverified by design: the WARN cap and `not asked — Botpoison declared` stay, and no deterministic test can prove provider-side recording without a live submission, which the locked fork forecloses.

## Implementation notes

2026-09-18, constraints found at implement time:

- `@playwright/test` is not a framework dependency (D6/D7). The spec imports `@playwright/test` per the consumer convention in `testing-setup.md`; the ad-hoc run resolves it through a gitignored `node_modules/@playwright/test` shim package re-exporting the globally installed `playwright@1.63.0` `./test` entry plus a `.bin/playwright` symlink (a plain directory symlink fails: playwright-core loads without the test API). Nothing is added to `package.json`.
- Fixture output dirs (`node_modules/`, `test-results/`, `playwright-report/`) are gitignored by a `.gitignore` inside the fixture dir; `test-results/` is not covered by the root `.gitignore`.
- The fixture suite needs a static file server for Playwright `webServer` (D6). A minimal stdlib `node:http` server script ships inside the fixture directory; no dependency.
- The stub SDK replicates the real import-time behavior exactly (D6 Interfaces): a delegated submit listener on `form[data-botpoison-public-key]` that solves the challenge, injects a hidden `_botpoison` input, and calls `HTMLFormElement.prototype.submit.call(form)`; plus a default-export `Botpoison` class with `challenge()`. Challenge failure is test-controlled via a page-set global.
- `submitted.formspark.io` navigation is also intercepted (D6): the provider confirmation page is external and must not be fetched for real.
