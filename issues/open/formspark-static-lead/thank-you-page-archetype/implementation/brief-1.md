# Brief 1: contract surfaces — kit templates, archetype registry, formspark wiring docs

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/thank-you-page-archetype`

## 1. Goal

Implement plan decisions D3, D4, D5, D6, D7 and the doc-side of D1/D2: the two kit page templates, the `form-error` archetype segment, and the `forms/formspark` + `forms-config` + library contract changes that carry `_redirect`/`_error`/`_append=false` and `thank_you_path`.

## 2. Acceptance criteria

1. `kit/thank-you.astro` and `kit/form-error.astro` exist, modeled on the finalize 404 template: `BaseLayout` import, `noIndex={true}`, one friendly H1, a homepage link, self-contained (no project data imports).
2. `thank-you.astro` carries exactly one inline script (`is:inline`) that sets `data-form-key` on `<main id="main-content">` (owned by BaseLayout) from `?form=` first, then a `BAKED_FORM_KEY` constant shipped as `''`; attribute set only when the resolved key is non-empty.
3. `kit/nonindexable-archetypes.json` `segments` gains `form-error`; `scripts/fixtures/nonindexable-archetypes/cases.json` gains a positive `form-error` case. `bun run test:nonindexable-archetypes` passes.
4. `forms/formspark.md` Step 3 static branch emits hidden inputs `_redirect` = `<site_url>/thank-you/?form=<form-key>` (or `<site_url><thank_you_path>?form=<form-key>` when `thank_you_path` is supplied), `_error` = `<site_url>/form-error/`, `_append` = `"false"`. AJAX branch unchanged.
5. `forms/formspark.md` inputs gain optional `site_url` (required when `mode: static` → `HALT: MISSING_INPUT`, same pattern as `botpoison_public_key`) and optional `thank_you_path`; Step 4 entry gains `thank_you_path` when supplied. `form-key` = `name` lowercased, non-`[a-z0-9]` runs → `-`, trimmed.
6. `forms-config.md` per-form table gains optional `thank_you_path` (route path for a per-form thank-you page; `_redirect` uses it instead of `/thank-you/`).
7. `libraries/formspark/INDEX.md` `control-fields` gains a usage note: `_redirect`/`_error` must be absolute URLs; `_append=false` keeps submitted field values out of the redirect URL.
8. Frontmatter `version` bumped `1.0.0` → `1.1.0` in `formspark.md`, `forms-config.md` (additive changes).

## 3. Read-first

- `issues/open/formspark-static-lead/thank-you-page-archetype/plan.md` (D1–D8) — in the registered checkout, not the worktree
- `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md` Step 3 (404 template shape to mirror)
- `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` (`<main id="main-content">` at :171)
- `.claude/skills/_shared/subroutines/forms/formspark.md`, `_shared/schemas/forms-config.md`, `_shared/libraries/formspark/INDEX.md`
- `.claude/skills/dev-build-astro/kit/nonindexable-archetypes.json`, `scripts/verify-nonindexable-archetypes.js`, `scripts/fixtures/nonindexable-archetypes/cases.json`
- `/home/ivan/.agents/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- NEW `.claude/skills/dev-build-astro/kit/thank-you.astro` — 404-shaped page + the D5 script:
  ```html
  <script is:inline>
    const BAKED_FORM_KEY = '';
    const key = new URLSearchParams(location.search).get('form') || BAKED_FORM_KEY;
    if (key) document.getElementById('main-content').dataset.formKey = key;
  </script>
  ```
  (exact constant line `const BAKED_FORM_KEY = '';` — finalize substitutes it for per-form pages)
- NEW `.claude/skills/dev-build-astro/kit/form-error.astro` — 404-shaped, no script.
- EDIT `kit/nonindexable-archetypes.json` — append `"form-error"` to `segments`.
- EDIT `scripts/fixtures/nonindexable-archetypes/cases.json` — add `{ "route": "/form-error", "matches": true }`.
- EDIT `_shared/subroutines/forms/formspark.md` — frontmatter inputs + version, Step 3 static bullet, Step 4 entry field.
- EDIT `_shared/schemas/forms-config.md` — `thank_you_path` row + version.
- EDIT `_shared/libraries/formspark/INDEX.md` — `control-fields` usage note.

## 5. Do-not, reasons and exceptions

- Do NOT touch the AJAX branch of `formspark.md` Step 3 — `_redirect` is ignored under `Accept: application/json` and `ajax-mode-retirement` owns that branch.
- Do NOT change `prune-sitemap-noindex.js` or `pattern-sitemap-finalizer.cjs` — they prune on built `noindex` meta, which `noIndex={true}` already produces.
- Do NOT add `thank_you_path` handling to `validation/form-integration.md` — not an owned surface; it validates `action` only.
- Do NOT write `forms.yaml` anywhere — single-writer contract lives in finalize.
- Do NOT invent a `form-key` derivation other than D3's slug rule.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

Restated: AJAX untouched, no script/finalizer edits, no validator edits, no forms.yaml writes, no alternate slug rules; mismatches come back to B, not scope changes.

## 6. Ordered steps

1. `kit/nonindexable-archetypes.json` + `cases.json` → run `bun run test:nonindexable-archetypes` (green). Criterion 3.
2. `kit/thank-you.astro`, `kit/form-error.astro` → eyeball against 404 template. Criteria 1–2.
3. `formspark.md` inputs + Step 3 + Step 4 + version. Criteria 4–5.
4. `forms-config.md` row + version. Criterion 6.
5. `INDEX.md` usage note. Criterion 7.
6. `bun run hooks:parity && bun run contracts:verify` — must pass.

Advisory: ~7 files, under 30 turns.

## 7. Commands

```bash
AKROGON_BASE=bb020aacf48ecc6b84f452ce777a9d4b6efe067d
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun run test:nonindexable-archetypes
```

## 8. Done-when, evidence and report

All criteria met, both commands green, pasted results. Limitations explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
