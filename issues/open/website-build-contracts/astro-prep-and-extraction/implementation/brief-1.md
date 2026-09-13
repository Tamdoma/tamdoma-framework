# Brief 1: shared-data prepass subroutine + content-extraction slim-down

## 1. Goal

Create `subroutines/prep/shared-data-prepass.md` owning the single-writer pre-pass, and slim `phases/content-extraction.md` to consume its outputs. Plan D1, D5 (logo part). Leaf criteria 1 and 3 (logo half).

## 2. Acceptance criteria

1. `subroutines/prep/shared-data-prepass.md` exists with valid subroutine frontmatter (name `prep/shared-data-prepass`, parent_skill `dev-build-astro`, version, description, inputs, outputs) and a process covering: navigation extraction (moved Step 2.5), navigation parity (moved Step 1.6), derived canonical datasets (moved Step 2.6), meta-lookup generation (moved Step 2.7), and `site-chrome.json` generation.
2. `site-chrome.json` is written to `src/data/shared/site-chrome.json` and carries header, footer, logo, and contact chrome. Logo src resolves from the design-system deliverable's recorded logo path when present, else the brand-assets lane (`/.spec/shared/business/brand/assets/`); a "text logo" flag yields `{ type: "text", text: <business name> }`. Contact chrome comes from the business profile lane (`/.spec/shared/business/`).
3. `phases/content-extraction.md` no longer contains the producing Steps 2.5, 1.6, 2.6, 2.7; it contains a read-only consumption check: `navigation.json` and `site-chrome.json` must exist (produced by `prep/shared-data-prepass`), and the logo path is read from `site-chrome.json` — the hardcoded `/images/logo.svg` literals are gone from the doc.
4. `bun run skills:scan` passes (frontmatter validity is enforced by the scanner).

## 3. Read-first

- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` — the four steps to move, verbatim where possible
- `.claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md` — frontmatter and doc shape to copy
- `.claude/skills/dev-build-astro/subroutines/finalize/content-extraction-finalize.md` — sibling subroutine shape
- `.claude/skills/_shared/business-data-discovery.md` — business data lanes
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- NEW `.claude/skills/dev-build-astro/subroutines/prep/shared-data-prepass.md`: frontmatter inputs `output_path` (required, path_class workspace-artifact-root), `composition_maps_path`, `ia_path`, `meta_mapping_path`, `design_system_path` (optional); outputs `navigation_json_path`, `site_chrome_json_path`, `shared_datasets` (paths under `src/data/shared/`). Body: Purpose, When to Use (before any batch, single-writer), Input table, Process (the four moved steps plus a site-chrome step), Output, Validation checklist.
- EDIT `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`: remove the producing steps; replace with a "Pre-pass outputs" consumption block stating the prepass owns `src/data/shared/navigation.json`, `src/data/shared/site-chrome.json`, canonical datasets, and `meta-lookup.json`; keep the concurrency note that page workers must not rewrite shared artifacts; update the Execution Model intro to name `prep/shared-data-prepass` as the pre-pass owner; update the logo references to read from `site-chrome.json`.

## 5. Do-not

- Do not change `compute-content-batch-assignments.md` (brief 3), `media-asset-integration.md` (brief 4), SKILL.md or blueprints (brief 5). Reason: separate units own them; overlapping edits collide.
- Do not invent a new schema for site-chrome beyond header/footer/logo/contact keys; keep it a plain JSON document.
- Do not weaken any moved HALT conditions — move them verbatim.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from B.

## 6. Ordered steps

1. Read the four steps in `content-extraction.md` and the two sibling subroutine docs.
2. Write `shared-data-prepass.md` (criterion 1, 2).
3. Edit `content-extraction.md` (criterion 3).
4. Run `bun run skills:scan` (criterion 4) and the changed-test command.

Advisory size: 2 files, under 20 turns.

## 7. Commands

`: "AKROGON_BASE=5ca6ba2030a1ad5a040424f2134ee8c6ee3fd2f5" && bun run hooks:parity && bun run contracts:verify` plus `bun run skills:scan`.

## 8. Done-when, evidence and report

All four criteria verified; `skills:scan` output pasted; changed-test output pasted.

Changed files and reasons:
- `.claude/skills/dev-build-astro/subroutines/prep/shared-data-prepass.md` (new) — single-writer pre-pass subroutine owning navigation extraction (moved Step 2.5), navigation parity (moved Step 1.6), derived canonical datasets (moved Step 2.6), meta-lookup generation (moved Step 2.7), and new `site-chrome.json` generation (header/footer/logo/contact; logo resolves design-system recorded path -> brand-assets lane -> text-logo fallback; contact from `/.spec/shared/business/`).
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` (edit) — removed the four producing steps; added a "Pre-pass Outputs (Read-Only Consumption)" block with a blocking existence check on `navigation.json` + `site-chrome.json` and logo read from `site-chrome.json`; Execution Model intro now names `prep/shared-data-prepass`; Step 2 vocabulary bullet re-pointed from Step 2.6 to the prepass. All moved HALT conditions carried verbatim. `/images/logo.svg` literals removed.

Tests run:
- `bun run skills:scan` — exit 0. Summary: compliant=77 exempt=0 failures=0 shape_findings=1 regressions=0 orphans=0. The one shape finding is report-only: `dev-build-astro: INFO surjection: Subroutine missing from catalog: prep/shared-data-prepass` — the SKILL.md catalog row is owned by brief 5 (do-not list).
- `AKROGON_BASE=5ca6ba2030a1ad5a040424f2134ee8c6ee3fd2f5 bun run hooks:parity` — 36 pass, 0 fail, exit 0.
- `AKROGON_BASE=5ca6ba2030a1ad5a040424f2134ee8c6ee3fd2f5 bun run contracts:verify` — "contracts: ok", exit 0 (pre-existing warnings in test-audit-backlink-portfolio only; none for changed files).

Known limitations:
- `site-chrome.json` declares the public logo path (`/images/brand/<filename>`); the bytes copy into `public/images/brand/` is owned by brief 4 (`media-asset-integration.md`), unchanged here.
- The design-system deliverable has no dedicated machine-readable logo field today; the prepass reads a recorded logo path when the deliverable carries one, else falls back to the brand-assets lane or text logo.

Unverified criteria: none
