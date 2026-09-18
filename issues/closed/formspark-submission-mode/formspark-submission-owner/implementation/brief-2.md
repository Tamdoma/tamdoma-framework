# Brief 2: Playwright fixture suite (formspark-submission-owner)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/formspark-submission-owner`

## 1. Goal

Ship a self-contained Playwright fixture suite proving the four mode × protection combinations each have exactly one submission owner, and that mixed markup double-submits (the issue-17 signature). Plan decision D6.

## 2. Numbered acceptance criteria

1. `playwright.config.ts` in the fixture dir: headless Chromium only, `trace: 'on'`, `video: 'off'`, `webServer` serving the fixture pages statically.
2. AJAX success fixture: exactly one request to `submit-form.com/**`, `formspark-status` absent from the response, no navigation, inline success state shown.
3. AJAX challenge-failure and HTTP-failure fixtures: UI restored (form re-enabled, error state shown), no second request.
4. Double click on AJAX submit sends one request.
5. Static mode fixture navigates exactly once (to `submitted.formspark.io`).
6. Unprotected fixtures never request `unpkg.com/@botpoison/browser`.
7. Mixed fixture (SDK attribute + Formspark submit handler): submits twice and redirects to `submitted.formspark.io` — the negative-test signature.
8. `npx playwright test` in the fixture dir exits 0; trace artifacts on disk.

## 3. Read-first list

- `.claude/skills/dev-build-astro/libraries/testing-setup.md` (:120-190) — consumer Playwright conventions the config follows.
- `.claude/skills/dev-build-astro/kit/pattern-playwright.config.template.ts` — config shape to copy.
- `.claude/skills/_shared/libraries/formspark/INDEX.md` — rules `endpoint-shape`, `ajax-json-headers`, `ajax-json-body`, `botpoison` (post-brief-1 rewrite) for the exact markup each fixture page carries.
- `issues/seeds/17-formspark-contract-and-form-integration.md` (in the registered checkout `/home/ivan/Work/infra/tamdoma/framework/issues/seeds/`) — the real SDK behavior to replicate.
- `/home/ivan/.agents/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

All new files under `.claude/skills/_shared/subroutines/validation/fixtures/formspark/`:

- `serve.mjs` — minimal stdlib `node:http` static file server for the fixture pages; Playwright `webServer` launches it. No dependency.
- `botpoison-stub.mjs` — stub SDK served for `unpkg.com/@botpoison/browser` requests. Replicates the real import-time behavior: a delegated submit listener on `form[data-botpoison-public-key]` that solves the challenge, injects a hidden `_botpoison` input, and calls `HTMLFormElement.prototype.submit.call(form)` (uncancellable by `preventDefault`). Also a default-export `Botpoison` class with `challenge(): Promise<string>`; challenge failure is test-controlled via a page-set global (e.g. `window.__BOTPOISON_FAIL__`).
- Five fixture pages (static HTML + inline script): `static-unprotected.html`, `static-botpoison.html`, `ajax-unprotected.html`, `ajax-botpoison.html`, `ajax-mixed.html`. AJAX pages post JSON (`Content-Type: application/json`, `Accept: application/json`), disable the submit button while pending, restore UI on failure, show inline success on 200. `ajax-botpoison` imports the SDK, calls `challenge()`, puts `_botpoison` in the JSON body, and carries no `data-botpoison-public-key`. `ajax-mixed` carries `data-botpoison-public-key` AND the AJAX submit handler. `static-botpoison` carries the script tag + attribute, no submit handler.
- `formspark.spec.ts` — the spec. Route `**/unpkg.com/@botpoison/browser**` → stub; route `**/submit-form.com/**` → count requests, fulfill 200 JSON (or configured failure) with no `formspark-status` header; route `**/submitted.formspark.io/**` → fulfill a stub confirmation page. Assert per criteria 2-7.
- `playwright.config.ts` — criterion 1.

## 5. Do-not, reasons and exceptions

- Do not add `@playwright/test` or any dependency to the framework `package.json` — it is a consumer dev dependency (locked design). The spec imports `@playwright/test`; the ad-hoc run resolves it via a `node_modules/@playwright/test` symlink to the global `playwright@1.63.0` package (create the symlink inside the fixture dir or worktree root, gitignored — check `.gitignore` covers `node_modules`).
- Do not make real network requests — every external URL (`unpkg.com`, `submit-form.com`, `submitted.formspark.io`) is intercepted.
- Do not edit any file outside the fixture dir — doc changes are brief 1's scope.
- Do not weaken assertions to make tests pass — a red spec means the fixture or stub is wrong; fix the fixture, not the assertion.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. Restated: these exclusions exist because dependencies, network isolation and file scope are locked by the design; the only escape is a revised brief.

## 6. Ordered steps

1. `serve.mjs` + `botpoison-stub.mjs`. Criterion 1 prerequisite.
2. Five fixture pages. Criteria 2-7 markup.
3. `formspark.spec.ts` + `playwright.config.ts`. Criteria 1-7.
4. Create the `@playwright/test` symlink (section 5) and run `npx playwright test` in the fixture dir. Criterion 8. Iterate until green.
5. Confirm traces exist under the fixture output dir.

Advisory size: about 8 files, under 35 turns.

## 7. Commands

`AKROGON_BASE=0bde7fe637326d74c36e718787f5623dc61b7549 && bun run hooks:parity && bun run contracts:verify`

Plus the fixture run: `cd .claude/skills/_shared/subroutines/validation/fixtures/formspark && npx playwright test`

## 8. Done-when, evidence and report

All eight criteria met; `npx playwright test` exits 0 with pasted output; the section-7 command exits 0; trace artifact paths listed.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
