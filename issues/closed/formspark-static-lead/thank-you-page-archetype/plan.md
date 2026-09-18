# Plan: thank-you-page-archetype

Synthesis slot B, `debate: no` — built directly from brief.md and design.md.
Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/thank-you-page-archetype` (base `bb020aacf`, includes merged `astro-mpa-generation`).

## Decisions

- **D1 — Single-writer emission in finalize.** `finalize/page-assembly-finalize` emits `src/pages/thank-you.astro` and `src/pages/form-error.astro` from new kit templates when the collected `form_entries` are non-empty, and emits neither when empty. Project-authored files at those paths are left unchanged (same override rule as the 404 writer). Batch workers never emit these pages.
- **D2 — Per-form `thank_you_path`.** `forms/formspark` gains optional input `thank_you_path`; the `forms-config-v1` entry records it. Finalize emits one thank-you page per distinct `thank_you_path` at that route; the shared `/thank-you/` page is emitted only when at least one entry lacks `thank_you_path`. `/form-error/` is always shared.
- **D3 — `form-key` derivation.** `form-key` = `name` lowercased, runs of non-`[a-z0-9]` collapsed to `-`, leading/trailing `-` trimmed. Carried as `?form=<form-key>` on the `_redirect` URL.
- **D4 — `site_url` input.** `forms/formspark` gains optional manifest input `site_url`, required when `mode: static` (`HALT: MISSING_INPUT` otherwise — same conditional-requirement pattern as `botpoison_public_key`). `_redirect` = `<site_url>/thank-you/?form=<form-key>` (or `<site_url><thank_you_path>?form=<form-key>`); `_error` = `<site_url>/form-error/`. `phases/page-assembly` gains optional `site_url` and `thank_you_path` pass-through inputs; Step 6 forwards them.
- **D5 — `data-form-key` carrier.** `kit/thank-you.astro` renders through `BaseLayout` (which owns `<main id="main-content">`) plus one inline script: `key = new URLSearchParams(location.search).get('form') || BAKED_FORM_KEY`, then `document.getElementById('main-content').dataset.formKey = key` when non-empty. Template ships `const BAKED_FORM_KEY = '';` — the shared copy stays byte-identical; finalize substitutes the constant's value for per-form pages. Query wins over baked so criterion-3 per-form pages keep working.
- **D6 — Static branch only.** Step 3's static branch emits the three hidden inputs (`_redirect`, `_error`, `_append`=`"false"`). The AJAX branch is untouched — `_redirect` is ignored under `Accept: application/json` and `ajax-mode-retirement` owns that branch.
- **D7 — Archetype registry.** `kit/nonindexable-archetypes.json` gains `form-error` (`thank-you` already present). `scripts/fixtures/nonindexable-archetypes/cases.json` gains a `form-error` positive case. `prune-sitemap-noindex.js` needs no change — it prunes built routes whose robots meta contains `noindex`, which `noIndex={true}` produces.
- **D8 — Manifest ordering.** Finalize's form-entry collection (current Step 9) must run before the `.indexability-intent.json` write (current Step 8), because emitted archetype routes join the manifest. Reorder: collect entries → stamp segments → emit archetype pages → write manifest listing stamped routes plus emitted routes (`reason: "nonindexable-archetype:<terminal-segment>"`).
- **D9 — Fixture = `test/mpa-navigation`.** Add `src/pages/thank-you.astro` and `src/pages/form-error.astro` (data-driven like `404.astro`, `noIndex={true}`), a `FormsparkForm.astro` component on the contact page posting to `https://submit-form.com/<fixture-id>` with the three hidden inputs, and spec cases: both pages carry `noindex`, `dist/sitemap.xml` omits them, hidden inputs present, and a stubbed `submit-form.com` POST 302s to `_redirect` (rewritten to the fixture origin) landing on `/thank-you/?form=<key>` with `data-form-key` set. `run.js` unchanged; existing gates must stay green.
- **D10 — Criterion-4 probe.** Direct POST to `https://submit-form.com/$FORMSPARK_FORM_ID` with `_redirect` carrying `?form=x` and `_append=false`; record the observed `Location`/final URL verbatim in the report. If the query is dropped: default carrier switches to per-form `/thank-you/<form-key>/` pages (baked key, no query), and `thank_you_path` entries likewise drop the query.
- **D11 — `outputs_written`.** Finalize frontmatter gains conditional entries for `[output_path]/src/pages/thank-you.astro` and `form-error.astro`. Per-form `thank_you_path` outputs are dynamic and documented in prose only — the contract cannot express them.

## Read-first

- `issues/open/formspark-static-lead/thank-you-page-archetype/{brief,design}.md`
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` (Step 6, :131)
- `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md` (Steps 6–9, `outputs_written`)
- `.claude/skills/dev-build-astro/subroutines/finalize/forms-declaration.md`
- `.claude/skills/_shared/subroutines/forms/formspark.md` (Steps 3–4)
- `.claude/skills/_shared/schemas/forms-config.md`
- `.claude/skills/_shared/libraries/formspark/INDEX.md` (`control-fields`)
- `.claude/skills/dev-build-astro/kit/nonindexable-archetypes.json`, `kit/pattern-sitemap-finalizer.cjs`
- `.claude/skills/dev-build-astro/scripts/{verify-nonindexable-archetypes.js,fixtures/nonindexable-archetypes/cases.json,verify-archetype-intent.js}`
- `.claude/skills/dev-build-astro/test/mpa-navigation/` (`astro.config.mjs`, `run.js`, `src/pages/404.astro`, `src/components/ContactForm.astro`, `e2e/mpa.spec.ts`, `playwright.config.ts`)
- `.claude/skills/_shared/subroutines/validation/fixtures/formspark/formspark.spec.ts` (stub routing pattern)
- `learnings/LESSONS.md` — leaf artifacts go to the registered checkout's issues tree; criterion-named items must appear verbatim in the report

## Ordered checklist (file → criterion)

1. `kit/thank-you.astro`, `kit/form-error.astro` (new) — C1, C2
2. `kit/nonindexable-archetypes.json` + `scripts/fixtures/nonindexable-archetypes/cases.json` — C2
3. `_shared/subroutines/forms/formspark.md` — inputs, Step 3 static hidden inputs, Step 4 `thank_you_path` — C3
4. `_shared/schemas/forms-config.md` — optional `thank_you_path` field — C3
5. `_shared/libraries/formspark/INDEX.md` — `control-fields` usage note (absolute `_redirect`; `_append=false` keeps submitted values out of the URL) — C3
6. `subroutines/phases/page-assembly.md` — optional inputs + Step 6 forwarding — C1, C3
7. `subroutines/finalize/page-assembly-finalize.md` — `outputs_written`, reorder per D8, emission step, manifest routes — C1, C2
8. `test/mpa-navigation/` fixture additions per D9 — C5
9. Staging probe per D10, observed final URL recorded verbatim — C4
10. `bun run test:nonindexable-archetypes && bun run test:sitemap-finalizer && bun run hooks:parity && bun run contracts:verify` plus `bun run test:mpa-navigation` — C5, C6

## Acceptance criteria

The brief's six done-criteria stand as written. Implementation derives tests from C5's four assertions (noindex on both pages, sitemap omission, hidden inputs, stub redirect carrying the form key) and the negative checks (no entries → no pages; `thank_you_path` → that page, not the shared one).

## Open limitations

- **L1 (blocking for C4):** `FORMSPARK_FORM_ID` is absent from the framework `.env`. The implementer must obtain the operator's Formspark form id before the staging probe; without it C4 is unverifiable.
- **L2:** The "no form wired emits no pages" negative has no automated gate — emission is doc-driven. Covered by review of the finalize gate plus the fixture's positive path.
- **L3 (gap):** `issues/assets/standing-design.md` cited by design.md does not exist; treated as a missing resource, not invented.

## Dependencies

None. `ajax-mode-retirement` touches the same subroutine's AJAX branch — separate hunks, no ordering required.
