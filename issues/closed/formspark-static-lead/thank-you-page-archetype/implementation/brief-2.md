# Brief 2: emission docs + mpa-navigation fixture e2e

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/thank-you-page-archetype`

## 1. Goal

Implement plan decisions D1, D2, D8, D9, D11: page-assembly pass-through inputs, finalize's archetype-page emission and manifest ordering, and the `test/mpa-navigation` fixture proving the built-site behavior end to end.

Depends on brief-1 outputs (already landed): `kit/thank-you.astro`, `kit/form-error.astro`, `form-error` in `nonindexable-archetypes.json`, `forms/formspark` `site_url`/`thank_you_path` inputs.

## 2. Acceptance criteria

1. `subroutines/phases/page-assembly.md` frontmatter gains optional `site_url` and `thank_you_path` inputs; Step 6 (form wiring, ~:131) passes them plus `mode` to `forms/formspark` and notes that returned entries trigger finalize's archetype emission. Version bumped to `1.1.0`.
2. `subroutines/finalize/page-assembly-finalize.md` reorders so form-entry collection (current Step 9) runs before the `.indexability-intent.json` write (current Step 8): collect → stamp segments → emit archetype pages → write manifest. Renumber steps and update the validation checklist to match.
3. New emission step: when collected `form_entries` are non-empty, copy `../../kit/form-error.astro` to `src/pages/form-error.astro` (skip when project-authored file exists); emit `src/pages/thank-you.astro` when any entry lacks `thank_you_path`; emit one page per distinct `thank_you_path` at `src/pages/<path>.astro` with `const BAKED_FORM_KEY = '<form-key>';` substituted (form-key = entry `name` slugified: lowercase, non-`[a-z0-9]` runs → `-`, trimmed). No entries → emit nothing.
4. `.indexability-intent.json` lists stamped routes plus every emitted archetype route, `reason: "nonindexable-archetype:<terminal-segment>"`.
5. `outputs_written` frontmatter gains conditional entries for `[output_path]/src/pages/thank-you.astro` and `[output_path]/src/pages/form-error.astro`; per-form paths documented in prose only. Version bumped to `1.1.0`.
6. Fixture: `test/mpa-navigation/src/pages/thank-you.astro` and `form-error.astro` added, data-driven like `404.astro` (own `src/data/pages/*.json`, `noIndex={true}`); thank-you page carries the same `data-form-key` script as the kit template.
7. Fixture: new `src/components/FormsparkForm.astro` on the contact page — plain static POST to `https://submit-form.com/fixture-form` with named inputs and hidden `_redirect`=`http://localhost/thank-you/?form=fixture-contact`, `_error`=`http://localhost/form-error/`, `_append`=`false`. Existing `ContactForm` untouched.
8. Fixture spec: new `e2e/form-archetype.spec.ts` asserts (a) `/thank-you/` and `/form-error/` serve `<meta name="robots" content="noindex">`, (b) `dist/sitemap.xml` omits both routes, (c) the form's three hidden inputs are present with expected values, (d) a stubbed `submit-form.com` POST that 302s to the posted `_redirect` (rewritten to the fixture origin) lands on `/thank-you/?form=fixture-contact` with `data-form-key="fixture-contact"` on `<main>`.
9. `bun run test:mpa-navigation` passes with all existing gates green; trace artifacts recorded.

## 3. Read-first

- `issues/open/formspark-static-lead/thank-you-page-archetype/plan.md` (D1, D2, D8, D9, D11) — registered checkout
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` (Step 6, inputs frontmatter)
- `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md` (Steps 6–11, `outputs_written`, validation checklist)
- `.claude/skills/dev-build-astro/test/mpa-navigation/` — `src/pages/404.astro`, `src/data/pages/404.json`, `src/components/ContactForm.astro`, `src/pages/contact.astro`, `e2e/mpa.spec.ts`, `playwright.config.ts`, `run.js`, `astro.config.mjs`
- `.claude/skills/_shared/subroutines/validation/fixtures/formspark/formspark.spec.ts` (route-stub pattern)
- `/home/ivan/.agents/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- EDIT `subroutines/phases/page-assembly.md` — frontmatter optional inputs `site_url` (string), `thank_you_path` (string); Step 6 forwards `site_url`, `thank_you_path` to `forms/formspark`; note entries trigger finalize emission; version `1.1.0`.
- EDIT `subroutines/finalize/page-assembly-finalize.md` — reorder per criterion 2, new emission step per criterion 3, manifest routes per criterion 4, `outputs_written` per criterion 5, version `1.1.0`, checklist updated.
- NEW `test/mpa-navigation/src/pages/thank-you.astro`, `form-error.astro`, `src/data/pages/thank-you.json`, `src/data/pages/form-error.json` — mirror `404.astro`/`404.json` shape; thank-you includes the kit `data-form-key` script verbatim.
- NEW `test/mpa-navigation/src/components/FormsparkForm.astro` — static POST form per criterion 7.
- EDIT `test/mpa-navigation/src/pages/contact.astro` — render `<FormsparkForm />` alongside `ContactForm`.
- NEW `test/mpa-navigation/e2e/form-archetype.spec.ts` — per criterion 8. Stub: `page.route('**/submit-form.com/**')` → parse `_redirect` from urlencoded post body → `route.fulfill({ status: 302, headers: { location: new URL(redirect).pathname + new URL(redirect).search } })`.
- `run.js`, `playwright.config.ts`, `astro.config.mjs` — unchanged (spec auto-discovered, sitemap finalizer already wired).

## 5. Do-not, reasons and exceptions

- Do NOT modify `ContactForm.astro` or `mpa.spec.ts` — existing assertions cover its JS-intercepted behavior; add a sibling component instead.
- Do NOT add pages to composition maps or navigation — archetype pages are IA-free by design (like the fixture 404).
- Do NOT write `.indexability-intent.json` in the fixture — the archetype-intent gate is not in `run.js`; sitemap pruning keys off built `noindex` meta.
- Do NOT change `run.js` gate list — new pages must pass existing gates as-is; if a gate fails on the new pages, fix the pages, not the gate.
- Do NOT emit robots meta via `slot="head"` anywhere — `noIndex={true}` on `BaseLayout` is the only declaration path.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

Restated: existing form/spec/gates untouched, no IA/nav entries, no intent manifest in fixture, `noIndex={true}` only; mismatches come back to B.

## 6. Ordered steps

1. `page-assembly.md` inputs + Step 6 + version. Criterion 1.
2. `page-assembly-finalize.md` reorder + emission + manifest + `outputs_written` + version + checklist. Criteria 2–5.
3. Fixture pages + data JSONs + `FormsparkForm.astro` + contact page wiring. Criteria 6–7.
4. `e2e/form-archetype.spec.ts`. Criterion 8.
5. `bun run test:mpa-navigation` — green including all gates; record trace paths. Criterion 9.
6. `bun run hooks:parity && bun run contracts:verify` — must pass.

Advisory: ~9 files, under 40 turns.

## 7. Commands

```bash
AKROGON_BASE=bb020aacf48ecc6b84f452ce777a9d4b6efe067d
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun run test:mpa-navigation
```

## 8. Done-when, evidence and report

All criteria met, commands green, pasted results, trace artifact paths recorded. Limitations explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
