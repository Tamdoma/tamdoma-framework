# Implementation report: thank-you-page-archetype

Base: `bb020aacf48ecc6b84f452ce777a9d4b6efe067d` · Head: `9febe9a54` · Mode: subagents (2 sequential workers)

## Changed files and reasons

- `.claude/skills/dev-build-astro/kit/thank-you.astro` (new) — shared thank-you template; `noIndex={true}` on BaseLayout plus inline script setting `data-form-key` on `<main id="main-content">` from `?form=` then `BAKED_FORM_KEY` (D5).
- `.claude/skills/dev-build-astro/kit/form-error.astro` (new) — shared form-error template, same 404-derived shape, no script.
- `.claude/skills/dev-build-astro/kit/nonindexable-archetypes.json` — `form-error` added to `segments` (D7).
- `.claude/skills/dev-build-astro/scripts/fixtures/nonindexable-archetypes/cases.json` — positive `form-error` fixture case.
- `.claude/skills/_shared/subroutines/forms/formspark.md` (v1.1.0) — optional `site_url` (required when `mode: static` → `HALT: MISSING_INPUT`) and `thank_you_path` inputs; Step 3 static branch emits `_redirect` = `<site_url>/thank-you/?form=<form-key>` (or `<site_url><thank_you_path>?form=<form-key>`), `_error` = `<site_url>/form-error/`, `_append` = `"false"`; Step 4 entry carries `thank_you_path`; `form-key` = `form_name` slugified (D3, D4, D6).
- `.claude/skills/_shared/schemas/forms-config.md` (v1.1.0) — optional `thank_you_path` field (D2).
- `.claude/skills/_shared/libraries/formspark/INDEX.md` — `control-fields` usage note: absolute `_redirect`/`_error`; `_append=false` keeps submitted values out of the URL.
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` (v1.1.0) — optional `site_url`/`thank_you_path` pass-through inputs; Step 6 forwards them to `forms/formspark` and notes entries trigger finalize emission.
- `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md` (v1.1.0) — reordered collect(6) → stamp(7) → emit(8) → JSON-LD(9) → manifest(10) → section-content(11) → return(12); Step 8 emits `form-error.astro` + shared `thank-you.astro` byte-identical and one page per distinct `thank_you_path` with `BAKED_FORM_KEY` substituted; project overrides win; no entries → nothing emitted; manifest lists stamped + emitted routes; `outputs_written` gains both conditional pages (D1, D2, D8, D11).
- `test/mpa-navigation/src/pages/{thank-you,form-error}.astro` + `src/data/pages/{thank-you,form-error}.json` (new) — fixture archetype pages, data-driven like `404.astro`, `noIndex={true}` (D9).
- `test/mpa-navigation/src/components/FormKeyScript.astro` (new) — kit `data-form-key` script verbatim as a component; inline `<script>` in a page file trips the composition-only strict gate.
- `test/mpa-navigation/src/components/FormsparkForm.astro` (new) — static POST to `https://submit-form.com/fixture-form` with the three hidden inputs; `ContactForm` untouched.
- `test/mpa-navigation/src/pages/contact.astro` — renders `<FormsparkForm />`.
- `test/mpa-navigation/e2e/form-archetype.spec.ts` (new) — noindex on both routes, sitemap omission, hidden-input values, stubbed `submit-form.com` 302 → `/thank-you/?form=fixture-contact` with `data-form-key` on `<main>`.

## Commands run

- `bun run test:nonindexable-archetypes` → `[PASS] nonindexable-archetype fixtures verified`
- `bun run test:sitemap-finalizer` → `[PASS] sitemap finalizer architecture fixtures verified` + `[PASS] sitemap finalizer fixtures verified`
- `bun run hooks:parity` → 17 pass, 0 fail
- `bun run contracts:verify` → `contracts: ok` (24 pre-existing `outputs_written` warnings in `test-audit-backlink-portfolio`, unrelated)
- `bun run test:mpa-navigation` → exit 0; Playwright 5 passed (4 new + existing MPA spec); all 15 gates pass (composition-coverage, astro-architecture, 404, data-granularity, markdown-leak, h1-meta-content, motion-coverage, sitemap, nonindexable-archetypes, nav-closure, consent-lifecycle, analytics-id, script-execution, schema-conformance, mockup-prefix)

## Artifacts

Playwright traces (worktree, gitignored): `.claude/skills/dev-build-astro/test/mpa-navigation/test-results/*/trace.zip` — 4 new form-archetype traces + 1 MPA trace.

## Known limitations

- Fixture spec asserts on extensionless `/thank-you`/`/form-error` (the fixture's `run.js` static server maps file routes only); the stub strips the trailing slash when rewriting `_redirect` to the fixture origin. Hidden `_redirect` keeps the criterion-3 trailing-slash value.
- The "no form wired emits no pages" negative is doc-driven with no automated gate (plan L2); covered by the emission step's explicit empty-entries branch and review.
- `issues/assets/standing-design.md` cited by design.md does not exist (plan L3).

## Unverified criteria

- **Criterion 4 (staging measurement):** skipped by operator decision — no Formspark form id was provided and `FORMSPARK_FORM_ID` is absent from the framework `.env`. The query-key carrier (`?form=<form-key>` on `_redirect`) is unproven against real Formspark behavior; if Formspark drops the query, criterion 3's carrier must switch to per-form paths per the brief.
