# Brief 3: lead-trigger Playwright fixture

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/thank-you-lead-trigger

## 1. Goal

Materialize the end-to-end check (plan D5, criterion 4, notes N1/N2): a static fixture site + local Formspark stub + GTM stub proving one `generate_lead` per form key per session.

## 2. Acceptance criteria

1. `bun run test:lead-trigger` exits 0 and prints a trace artifact path under `test-results/`.
2. Spec assertions, in order: (a) POST `/contact` through the stub → lands on `/thank-you/?form=contact` → exactly one `generate_lead` recorded with `form_name: 'contact'`; (b) `page.reload()` → still one lead, and the URL no longer contains `form=`; (c) fresh `page.goto('/thank-you/')` without `form=` → zero new leads; (d) second submission with `form=quote` in the same session → one more lead (total 2).
3. The fixture page loads the real GTM snippet (fake id `GTM-FIXTURE`) and Playwright `page.route` fulfills `**/googletagmanager.com/gtm.js**` with the local stub — no external network.
4. The thank-you page carries `data-form-key="fixture"` on `<main>` and inlines the seed by reading `dev-build-astro/kit/thank-you-lead-seed.js` at fixture-assembly time (run.js reads the kit file and writes it into `dist/`, or the page `<script src>`s the copied file — either way the tested code is the kit file's content, not a copy-paste).

## 3. Read-first list

- `.claude/skills/dev-build-astro/test/mpa-navigation/run.js` — copy this runner shape (node http server, spawn playwright, trace discovery)
- `.claude/skills/dev-build-astro/test/mpa-navigation/playwright.config.ts` and `package.json` — copy, strip Astro/bfcache bits
- `.claude/skills/dev-build-astro/test/mpa-navigation/e2e/mpa.spec.ts` — route-stub + evaluate patterns
- `.claude/skills/dev-build-astro/kit/thank-you-lead-seed.js` — the file under test (written by brief 2; if absent, return a mismatch)
- `/home/ivan/.agents/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

New directory `.claude/skills/dev-build-astro/test/lead-trigger/`:

- `site/contact.html`: `<form method="POST" action="/formspark-stub">` with hidden `_redirect` = `/thank-you/?form=contact`, one text input, submit button. A second form (or second page `quote.html`) posting `_redirect` = `/thank-you/?form=quote`.
- `site/thank-you/index.html`: `<head>` = GTM snippet (`GTM-FIXTURE`) then `<script src="/thank-you-lead-seed.js">`; `<main data-form-key="fixture">`.
- `site/gtm-stub.js` (served at the route Playwright fulfills): reads `location.pathname`/`location.search`; if pathname is `/thank-you/` and search contains `form=`, pushes `{event:'generate_lead', form_name: <dlv form_name from dataLayer>, form_location: <dlv form_location>}` to `window.__leads` (init `[]`). Emulates: Page View trigger fires once per load; tag reads dlv vars pushed by the seed.
- `run.js`: copy mpa-navigation's; serve `site/` + copy `../../kit/thank-you-lead-seed.js` into the served root; POST `/formspark-stub` → read `_redirect` from urlencoded body → `302` to it; run `bunx playwright test --project=chromium`; print trace paths; no gate list.
- `e2e/lead.spec.ts`: the four assertions; `page.route` for gtm.js before first goto; read leads via `page.evaluate(() => window.__leads)`.
- `playwright.config.ts`: `testDir: './e2e'`, `workers: 1`, `trace: 'on'`, `video: 'off'`, chromium project, `baseURL` from env.
- `package.json`: `devDependencies: { "@playwright/test": "1.63.0" }` (match mpa-navigation's version).
- Root `package.json`: add `"test:lead-trigger": "node .claude/skills/dev-build-astro/test/lead-trigger/run.js"` next to `test:mpa-navigation`.

`run.js` must `bun install` fixture deps when `node_modules` is missing (copy mpa-navigation's block). If `bunx playwright test` fails for missing browsers, run `bunx playwright install chromium` once and record it in the report.

## 5. Do-not, reasons and exceptions

- Do not Astro-build the fixture: static HTML keeps it minimal; the seed is plain JS.
- Do not modify `thank-you-lead-seed.js` to make a test pass: a seed defect is a mismatch return to B.
- Do not edit `mpa-navigation` or any file outside `test/lead-trigger/` + root `package.json`.
- Do not assert on GA4/network beacons: `window.__leads` is the transport observer.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

## 6. Ordered steps

1. Write `site/` files + `gtm-stub.js` (criteria 3, 4).
2. Write `run.js`, `playwright.config.ts`, `package.json`, root script (criterion 1).
3. Write `e2e/lead.spec.ts` (criterion 2).
4. `bun install` in fixture dir; run `bun run test:lead-trigger` from repo root; iterate to green.

Advisory size: ~7 files, under 35 turns.

## 7. Commands

```
AKROGON_BASE=bb020aacf48ecc6b84f452ce777a9d4b6efe067d bun run hooks:parity && bun run contracts:verify
bun run test:lead-trigger
```

## 8. Done-when, evidence and report

`bun run test:lead-trigger` green with pasted output and trace path; all four spec assertions pass.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
