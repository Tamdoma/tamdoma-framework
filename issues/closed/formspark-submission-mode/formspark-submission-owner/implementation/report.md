# Implementation report: formspark-submission-owner

Base: `0bde7fe637326d74c36e718787f5623dc61b7549`
Head: `9d7d6366e` on branch `formspark-submission-owner`

## Changed files and reasons

- `.claude/skills/_shared/libraries/formspark/INDEX.md` — `botpoison` (:93-115) rewritten: two protected modes stated as alternatives with one submission owner each and exact markup; undeclared `spam_protection` adds nothing. `status-header` (:117-133) rewritten: header not exposed via `Access-Control-Expose-Headers`, browser success must not depend on it, unexposed header is unavailable evidence; per-transport evidence contract (AJAX = one request + response status + inline success; static = navigation to provider confirmation page; direct HTTP probe keeps reading the header server-side). D1, D2.
- `.claude/skills/_shared/subroutines/forms/formspark.md` — Step 3 rewritten as mode × declared-protection matrix: static+declared → SDK binding only; ajax+declared → explicit challenge, `_botpoison` in JSON body, never `data-botpoison-public-key`; undeclared → plain wiring, no Botpoison artifacts. D3.
- `.claude/skills/_shared/subroutines/validation/form-integration.md` — `MIXED_SUBMISSION_OWNER` always-on static check added to Step 3: FAIL a form carrying `data-botpoison-public-key` while a submit handler posts to its Formspark action, with file and line for both. Return Values rewritten: PASS = UI flow verified + delivery verified; WARN = UI flow verified + `delivery-unverified` with reason. Step 5 no-live-probe untouched. D4, D5.
- `.claude/skills/_shared/subroutines/validation/fixtures/formspark/` — new self-contained Playwright suite (9 files + `.gitignore`): `serve.mjs` stdlib static server for `webServer`; `botpoison-stub.mjs` replicating the real import-time auto-submit (delegated submit listener → challenge → hidden `_botpoison` input → `HTMLFormElement.prototype.submit.call(form)`) plus default-export `Botpoison` class; five fixture pages covering all four mode × protection combinations plus mixed markup; `formspark.spec.ts` with 8 tests; `playwright.config.ts` (chromium only, `trace: 'on'`, `video: 'off'`). D6.
- `.claude/skills/AREA.md` — one Non-obvious patterns line for the new fixture-suite pattern (33 lines, under the 40 cap).

## Commands run

- `AKROGON_BASE=0bde7fe637326d74c36e718787f5623dc61b7549 bun run hooks:parity` — 14 pass, 0 fail, exit 0 (run by both workers and again by B after all edits).
- `bun run contracts:verify` — `contracts: ok`, exit 0; only pre-existing `test-audit-backlink-portfolio` malformed-`outputs_written` warnings, identical at baseline.
- `cd .claude/skills/_shared/subroutines/validation/fixtures/formspark && npx playwright test` — 8 passed (2.9s), exit 0:

```text
  ✓  1 [chromium] › ajax unprotected: one JSON request, no navigation, inline success
  ✓  2 [chromium] › ajax botpoison: one JSON request with _botpoison, SDK inert without attribute
  ✓  3 [chromium] › ajax botpoison challenge failure restores UI, sends no request
  ✓  4 [chromium] › ajax http failure restores UI, sends no second request
  ✓  5 [chromium] › ajax double click sends one request
  ✓  6 [chromium] › static unprotected navigates exactly once
  ✓  7 [chromium] › static botpoison: SDK sole submitter, navigates once with _botpoison
  ✓  8 [chromium] › mixed: SDK plus AJAX handler double-submits and redirects
  8 passed (2.9s)
```

Trace artifacts: 8 `trace.zip` files under `.claude/skills/_shared/subroutines/validation/fixtures/formspark/test-results/` (gitignored, `preserveOutput: 'always'`).

## Worker returns folded in

- Worker 1 (brief-1, doc rewrites): 3 files changed, parity 14/14, contracts ok, no limitations, no unverified criteria. Verified by B: diffs match D1-D5, `forms-config.md` untouched.
- Worker 2 (brief-2, fixture suite): 9 files + `.gitignore`, 8/8 specs green, parity and contracts green. Deviations accepted by B: (a) `@playwright/test` resolution uses a gitignored `node_modules` shim package re-exporting global `playwright@1.63.0` `./test` plus `.bin/playwright` symlink — the brief's plain directory-symlink recipe fails (playwright-core loads without the test API); (b) static/mixed fixture actions post directly to `submitted.formspark.io` instead of simulating the real `submit-form.com` → 302 hop — the asserted signature (one navigation; two submissions + redirect) is unchanged. Both recorded in `plan.md` Implementation notes.

## Known limitations

- Static and mixed fixture forms post directly to `submitted.formspark.io`; the real provider flow is POST `submit-form.com` → 302 → confirmation page. The submission-owner signature the suite asserts is unaffected.
- The `MIXED_SUBMISSION_OWNER` check is doc-level static analysis executed by an agent; the Playwright suite cannot execute it. The mixed fixture's double-submit-plus-redirect signature is the negative-test evidence that the markup class is real and detectable.
- Protected forms remain delivery-unverified by design (locked fork forecloses live submissions); WARN cap and `not asked — Botpoison declared` unchanged.
- The ad-hoc Playwright run needs the gitignored `node_modules` shim (or a consumer install of `@playwright/test`); the suite is not wired into `framework:verify:core` by design.

## Unverified criteria

None. All five done-criteria verified: criteria 1-3 by doc diffs, criterion 4 by the 8 green specs, criterion 5 by parity + contracts exit 0.
