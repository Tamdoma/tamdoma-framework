# Brief 1 (unit U1, wave 1): shared lead script + dead-write removal

## 1. Goal

Create the canonical shared status-lead script `kit/status-lead.js` and remove the dead `data-form-key` write from the kit page and its only mirror. Plan decisions D2 and D4. Leaf: `status-page-generation` under `form-status-pages`.

## 2. Acceptance criteria

1. `kit/status-lead.js` exists and, when inlined before a call `initStatusLead({transport, forms})`, exposes `initStatusLead` as a global on `window`.
2. Behavior contract (unchanged from the retired kit seed except transport):
   - First load with `?form=<key>`: set `sessionStorage['lead:'+<key>]='1'` and push the lead.
   - Repeat load (flag present): strip `form`, `form_name`, `form_location` from the URL via `history.replaceState`; push nothing.
   - No `?form=`: no-op.
   - Lead payload: `{form_name: params.form_name || formKey}` plus `form_location` when present.
   - `transport: 'gtm'` → `dataLayer.push(lead)` (GTM Page View trigger reads dlv vars); `'ga4-direct'` → `gtag('event','generate_lead',lead)` via a `dataLayer.push(arguments)` stub; `'none'` or absent → no push of any kind.
   - Transport is the stamped argument only — never `document.querySelector('script[src*="gtm.js"]')` or any other DOM sniff (this is the LESSONS 2026-09-18 defect fix).
3. `kit/thank-you.astro` keeps its head seed block byte-identical (it is the #170.1 negative fixture) and loses only the trailing `<script is:inline>` block writing `dataset.formKey`.
4. `test/mpa-navigation/src/components/FormKeyScript.astro` deleted; its import and `<FormKeyScript />` usage removed from `test/mpa-navigation/src/pages/thank-you.astro`; the `data-form-key` assertion at `test/mpa-navigation/e2e/form-archetype.spec.ts`:57 removed.
5. `git grep -n "BAKED_FORM_KEY"` and `git grep -n "formKey\|data-form-key"` return no hits outside `test/offer-forms/run-fixtures.ts` (whose `formKeyFor` helper is unrelated naming — leave it).

## 3. Read-first

- `.claude/skills/dev-build-astro/kit/thank-you.astro` — the seed block to extract (:31 sniff stays in this file as the #170.1 negative fixture; do not port the sniff into status-lead.js).
- `.claude/skills/dev-build-astro/test/mpa-navigation/src/components/FormKeyScript.astro`, `src/pages/thank-you.astro`, `e2e/form-archetype.spec.ts`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces

Owns: `kit/status-lead.js` (new), `kit/thank-you.astro`, `test/mpa-navigation/src/components/FormKeyScript.astro` (delete), `test/mpa-navigation/src/pages/thank-you.astro`, `test/mpa-navigation/e2e/form-archetype.spec.ts`.

`kit/status-lead.js` is a plain script (no imports/exports — it is inlined by the later generator). Wrap in an IIFE like the kit seed; declare `function initStatusLead(opts)` and assign `window.initStatusLead = initStatusLead`. Signature: `initStatusLead({ transport, forms })` where `transport` is `'gtm'|'ga4-direct'|'none'` and `forms` is an optional `[{key,name}]` list used only to fill `form_name` when the query omits it (`forms.find(f => f.key === formKey).name` before the formKey fallback).

Do not touch `kit/form-error.astro`.

## 5. Do-not

- Do not delete or rewrite the `<script is:inline slot="head">` seed in `kit/thank-you.astro` — it is a verifier negative fixture for #170.1.
- Do not add a types/module wrapper, bundling, or tests beyond the listed greps; a downstream unit exercises the script in a real browser.
- Do not touch `page-assembly-finalize.md`, `run.js`, or any other test dir — those are other units.
- Do not alter `mpa-navigation`'s Analytics.astro, ContactForm, or other spec assertions.
- Mismatch rule: return a mismatch with evidence instead of widening scope.

These exclusions keep the negative fixture intact and confine this commit to D2/D4 mechanics; the only authorized exception is a revised brief.

## 6. Ordered steps

1. Write `kit/status-lead.js` (AC 1-2).
2. Delete the `data-form-key` block from `kit/thank-you.astro` (AC 3).
3. Delete `FormKeyScript.astro`, drop its import/use from `mpa-navigation/src/pages/thank-you.astro`, remove the `:57` assertion (AC 4).
4. Run the two greps (AC 5), then the changed-tests command.

About 5 files, ~20 turns.

## 7. Commands

`cd <worktree> && bun install` once, then:
`AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062 bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

All ACs met, greps clean, changed-tests command green. Commit only this chunk on the detached worktree HEAD; the commit changing `e2e/form-archetype.spec.ts` (test file under `e2e/`, matched by akrogon's `test-files` rule: path contains a `e2e` segment) ends with trailer `Test-Change: .claude/skills/dev-build-astro/test/mpa-navigation/e2e/form-archetype.spec.ts removed data-form-key assertion — the formKey write it asserted is deleted as dead code (design: ":48 has no reader and goes")`. If the same commit also removes `src/components/FormKeyScript.astro`/`src/pages/thank-you.astro` only the spec-file trailer is needed. Return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
