# Implementation brief-2: hero field table + finalize gate

## 1. Goal

Add the per-page-type required hero field table to `kit/contracts.md` and the gate that consumes it in `content-extraction-finalize.md`. Plan decisions D3, D4 in `issues/open/website-verify-gates/slot-and-hero-fields/plan.md`.

## 2. Acceptance criteria

1. `kit/contracts.md` gains a "Per-Page-Type Required Hero Fields" section with a table keyed on writer manifest `page_type`: `service`, `location`, `core`, `solution`, `industry` → hero required, fields `eyebrow, heading, subheadline, ctaText, ctaHref`; `resource`, `buying-guide` → hero required, fields `eyebrow, heading, subheadline`; `custom`, `secondary`, `legal`, `product`, `category`, `comparison` → hero optional, baseline fields enforced when present; unlisted `page_type` → no gate.
2. `content-extraction-finalize.md` gains a gate step after Step 4 (content coverage), before Step 5 (return), implementing the plan D4 algorithm: for each `pages[]` entry with `status: complete`, resolve `page_type` against the table (unlisted → skip); locate the data file trying `src/data/pages/<slug>.json` (slug `homepage` aliases to `home`), then `src/data/<page_type>s/<slug>.json`, then `src/data/<page_type>/<slug>.json` — `.json` only, first match wins; hero entry = `data.sections.hero`, `data.hero`, or any `hero--<derived>` key; presence `required` with no data file or no hero entry → `HALT: HERO_REQUIRED_ABSENT:<slug>`; hero present with a required field missing or empty → `HALT: SECTION_FIELD_EMPTY:<slug>/hero:hero:<field>`; unreadable JSON → HALT naming the file.
3. The subroutine's Validation Checklist gains a matching line.
4. `bun run contracts:verify` exits 0 (covered by the §7 command).

## 3. Read-first list

- `issues/open/website-verify-gates/slot-and-hero-fields/plan.md` (D3, D4 — binding)
- `.claude/skills/dev-build-astro/kit/contracts.md` (§A storage by page type — the table's data-shape context; match existing table style)
- `.claude/skills/dev-build-astro/subroutines/finalize/content-extraction-finalize.md` (Step 4 → Step 5 insertion point, Validation Checklist)
- `.claude/skills/write-content/kit/templates.md` (per-page-type hero patterns — basis for the table)
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `kit/contracts.md`: new section after §F (end of file) or where it reads most naturally — a `###`/`##` heading plus one markdown table with columns `page_type | hero presence | required hero fields`. Follow the file's existing table style.
- `content-extraction-finalize.md`: new numbered step (e.g., "Step 4.5" or renumber-free "Step 4A" — match the file's existing convention of `Step 2.1` for inserted steps) named "Per-Page-Type Hero Field Gate", written as imperative process steps like the rest of the file, plus one Validation Checklist line.
- Manifest `pages[]` fields: `{ slug, path, page_type, route, status }`.
- Hero entry lookup: `data.sections.hero` (CUSTOM wrapper) or `data.hero` (flat template); `hero--<slug>` N:1 derived keys also count.

## 5. Do-not, reasons and exceptions

- Do not edit `section-shape-contract.ts`/`.md`, fixtures, hooks tests, `verify-composition-coverage.js`, `verification-gates.json`, or `content-extraction.md` — brief-1 owns the contract/fixtures; D9 forbids the rest; exception: revised brief from B.
- Do not invent a script for this gate — the brief specifies a documented subroutine step, not code; exception: revised brief.
- Do not add page types beyond the plan's rows or change field names (`ctaText`/`ctaHref`, not `cta`); exception: revised brief.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from B authorizing it.

## 6. Ordered steps

1. Add the per-page-type hero table to `kit/contracts.md` per criterion 1.
2. Add the gate step + checklist line to `content-extraction-finalize.md` per criteria 2–3.
3. Run the §7 changed-test command; paste output.

Advisory size: 2 files, under ~10 turns.

## 7. Commands

`AKROGON_BASE=e378be1c99b0c4c73b241c90e08aaef5c7e50d55` then `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`.

## 8. Done-when, evidence and report

Criteria 1–4 verified; changed-test command output pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
