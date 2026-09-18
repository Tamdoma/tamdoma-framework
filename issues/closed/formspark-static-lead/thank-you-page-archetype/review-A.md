# Review A: thank-you-page-archetype

Base: `bb020aacf48ecc6b84f452ce777a9d4b6efe067d`
Reviewed head: `9febe9a54` — "emit /thank-you/ and /form-error/ archetype pages on form wiring"
Diff: 17 files, +307/−58. `debate: no`; no positions/rebuttal artifacts expected or present.

## Verification evidence

- `bun run hooks:parity` — 17 pass, 0 fail (rerun, code changed).
- `bun run contracts:verify` — `contracts: ok` (pre-existing `outputs_written` warnings in `test-audit-backlink-portfolio`, unrelated).
- `bun run hooks:selftest` — 1498 pass, 0 fail across 101 files (rerun; absent from report's command list).
- `bun run test:nonindexable-archetypes` — `[PASS]`; `bun run test:sitemap-finalizer` — `[PASS]` ×2.
- `bun run test:mpa-navigation` — exit 0; Playwright 5 passed; all 15 gates pass; 5 trace.zip artifacts present.
- `FORMSPARK_FORM_ID` confirmed absent from framework `.env` (10 lines, no Formspark key).
- No `AREA.md` files in the diff; the area-file path check is vacuous.

## Findings

### Nits

- **N1 — Criterion 4 unverified (accepted).** The `?form=<form-key>` query carrier on `_redirect` is unproven against real Formspark behavior. Report records "skipped by operator decision"; the implementer transcript confirms the operator chose to skip after no form id was provided, and plan L1 marks it unverifiable without one. The diff implements the planned carrier correctly, so the residual risk is an accepted limitation, not a defect. If Formspark drops the query, criterion 3's carrier must switch to per-form paths per the brief — flagged for the operator and the `thank-you-lead-trigger` leaf.
- **N2 — Report omits `hooks:selftest`.** Configured `checks` include `selftest`; the report's command list does not. Rerun here: 1498 pass, 0 fail. Gap closed by this review; not material to correctness.

## Checked against plan and live contracts

- **D1/D8:** finalize reordered collect(6) → stamp(7) → emit(8) → JSON-LD(9) → manifest(10) → section-content(11) → return(12); emission gated on non-empty `form_entries`; project overrides win; batch workers never emit. Matches.
- **D2:** `thank_you_path` optional in `forms-config-v1` (v1.1.0); finalize emits one page per distinct path (first entry wins on collision); shared `/thank-you/` only when ≥1 entry lacks the path; `/form-error/` always shared. Matches.
- **D3:** `form-key` derivation identical in `formspark.md` Step 3 (from `form_name`) and finalize Step 8.3 (from entry `name` — same value). Matches.
- **D4:** `site_url` optional input, `HALT: MISSING_INPUT` when `mode: static` without it (same conditional-requirement pattern as `botpoison_public_key`); `_redirect`/`_error` shapes correct; `page-assembly.md` gains both pass-through inputs and Step 6 forwards them. Matches.
- **D5:** kit `thank-you.astro` renders through `BaseLayout` (`noIndex={true}`), inline script `?form=` → `BAKED_FORM_KEY` → `dataset.formKey` on `#main-content`; `const BAKED_FORM_KEY = '';` ships empty; query wins over baked. Generated layout (`pattern-layout-template.astro:171`) carries `id="main-content"`, so the script cannot null-deref under the kit contract. Matches.
- **D6:** hidden inputs confined to the static branch; AJAX branch untouched. Matches.
- **D7:** `form-error` added to `nonindexable-archetypes.json` segments; positive case added to `cases.json`; `prune-sitemap-noindex.js` unchanged and proven by the fixture sitemap test. Matches.
- **D9:** fixture pages data-driven like `404.astro` (own JSON, `noIndex={true}`); `FormsparkForm.astro` posts to `https://submit-form.com/fixture-form` with the three hidden inputs; `ContactForm`/`mpa.spec.ts`/`run.js` untouched; spec covers all four C5 assertions. The stub mocks the external provider, not the unit under test. Matches.
- **D10:** probe skipped per N1.
- **D11:** `outputs_written` gains both conditional pages; per-form paths documented in prose only. Matches.
- **Design exclusions:** no GTM triggers, sessionStorage flag, `form_submit` listener, AJAX removal, or consent changes in the diff.
- **Report accuracy:** all claimed commands rerun green; known limitations (extensionless fixture routes, doc-driven negative, missing standing-design.md) are stated and accurate.

## Verdict

nits

## Merge evidence (slot A, phase=merge)

- Remote state: `origin/main` had advanced to `25cb88fe3` (`ajax-mode-retirement` + `us-jurisdiction-default` + a check.fix). Rebase required.
- Rebase target: `origin/main` = `25cb88fe3a08e9d81de8f43d18c70a1767eece19`. Prior reviewed head: `9febe9a54`. Resolved head: `be080909f`.
- Conflicts: `forms-config.md` and `formspark.md` (version + Step 3/Return Values). Resolution kept both true sides: ajax-mode-retirement's static-only surface (v2.0.0) plus this leaf's `site_url`/`thank_you_path` additions re-applied unconditionally — `site_url` now `Required: Yes` since static is the only mode; versions bumped `2.0.0` → `2.1.0`; `INVALID_MODE` halt stays removed; usage example gains `site_url`. Auto-merged `page-assembly.md` had two stale `mode` references post-retirement; corrected (drop `with mode`, `required there`). `INDEX.md` auto-merged cleanly.
- `git range-diff bb020aacf..9febe9a54 25cb88fe3..be080909f` — single commit, `!` only in context lines; both sides preserved.
- AKROGON_BASE after refresh: `25cb88fe3a08e9d81de8f43d18c70a1767eece19`.
- Checks (all configured, run in worktree post-rebase):
  - `bun run hooks:parity` — 17 pass, 0 fail.
  - `bun run contracts:verify` — `contracts: ok` (pre-existing warnings in `test-audit-backlink-portfolio`, unrelated).
  - `test` / `test_changed` — same parity+contracts commands; `AKROGON_BASE` guard satisfied.
  - `bun run hooks:selftest` — 1498 pass, 0 fail across 101 files.
  - `bun run test:nonindexable-archetypes` — PASS; `bun run test:sitemap-finalizer` — PASS ×2.
  - `bun run test:mpa-navigation` — exit 0; Playwright 5 passed; all 15 gates pass.
- Advisory: none configured.
