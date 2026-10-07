# Intake: form-status-archetypes

## Scope
Form status pages use the project's own layout, language and main landmark while keeping lead and thank-you behavior.

One fork. Territory code M11 in the 2026-10-06 opening map (Stopsol build, release dbfc9b7db, framework HEAD 09f8b8047).

## Provenance
- GitHub: Tamdoma/tamdoma-framework#167
- Operator: 2026-10-06 chart-issues note "I just pulled a new series of issues that were found during the project build in a consumer repo. We need to consolidate and chart them all out." Split approved 2026-10-06.

## Source: Tamdoma/tamdoma-framework#167
# Kit thank-you.astro and form-error.astro do not fit the project layout: missing required props, hardcoded #main-content, English copy

Source: Tamdoma/tamdoma-framework#167
URL: https://github.com/Tamdoma/tamdoma-framework/issues/167

Unverified intake.

## Observation
page-assembly-finalize Step 8 copies `.claude/skills/dev-build-astro/kit/thank-you.astro` and `kit/form-error.astro` byte-identical into `src/pages/`. In Stopsol this produced:
- 2 `astro check` errors (ts2322): the project BaseLayout requires `ctaHref`, the kit pages do not pass it.
- English copy (`Thank You`, `Your submission was received.`, `Return Home`) on an `sr-Latn` site.
- `kit/thank-you.astro:48` runs `document.getElementById('main-content').dataset.formKey = key`. The project layout uses `id="glavni-sadrzaj"`, so every `?form=upit` landing throws a TypeError.
- verify-astro-architecture --strict fails Checks 2, 3 and 5 on both pages.
- The project already had `src/components/form-elements/FormStatus.astro` (built in component-build for exactly these pages), which the kit copy ignores.

## Location
dev-build-astro, `subroutines/finalize/page-assembly-finalize.md` Step 8, `kit/thank-you.astro`, `kit/form-error.astro`. Stopsol, phase development-page-assembly-finalize, 2026-10-05.

## Reproduction
Run page-assembly-finalize on any project whose layout has required props, a localized main landmark id or non-English content. Always.

## Expected behavior
Archetype pages are generated from the project's own layout contract, language, main landmark id and status component, with copy from page data, so they pass astro check and the architecture checks.

## Urgency
Blocks the phase gates. Workaround: operator rebuilt both pages with the project FormStatus component and Serbian copy.

## Agent findings
- Hardcoded English and main-content id; deferred analytics cannot be detected by static script presence (LESSONS:70) (B).
- Cross-cutting: Stopsol's local framework patches target release dbfc9b7db and several conflict with HEAD; leaves are designed from HEAD, never ported from the Stopsol diff (A,B).
