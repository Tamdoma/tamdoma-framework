# Brief 2: U2 — landing branch text in the two writing-verify subroutine docs

## 1. Goal

The two `writing`-route subroutine docs describe the landing input contract, finding shape and no-repair-unit rule for the copy-verify phase (plan D8, brief criterion 3). Docs only; no code.

## 2. Numbered acceptance criteria

1. `content-writing-coverage.md` tells the executing agent: when the write handoff's `skill` is `write-draft-landing-copy`, the checker reads the landing deliverable through the landing census (`outputs.deliverable_dir`), its findings name `page`, `section` and `producer` (`write-draft-landing-copy`) with no `unit_id`, and no write-content unit resolution or repairs items are emitted — `copy-verify` is not in `ROUTE_KINDS`, so no repairs file exists.
2. `proper-noun-consistency.md` gains a landing branch: the landing check's evidence sources are the writer's declared evidence inputs (`campaign_brief_path`, `testimonials_path`, `voc_research_path`, `approved_copy_path`, `voice_path`) plus `/.spec/shared/business/customers/testimonials.md` when present plus `proper_noun_evidence_path`; findings name the page, section and `write-draft-landing-copy`, and the batch-unit resolution paragraph does not apply.
3. No existing sentence becomes false: website manifest flow, exit codes (0/1/2), repairs mapping for `content-writing-verify`, and `HALT:` rules stay accurate.

## 3. Read-first list

- `.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md` — Run block `:34-40`, finding shape `:40-42`, coverage_basis `:65`, repairs mapping + unit resolution `:67-79`.
- `.claude/skills/test-verify/subroutines/verify/proper-noun-consistency.md` — evidence read `:44-45`, coverage_basis `:65`, unit resolution `:72-79`.
- `.claude/skills/test-verify/scripts/check-writing-pages.ts` — the shape these docs describe (landing branch being added by the sibling unit; the doc text must match plan.md D1–D5).
- Leaf `plan.md` D1–D5, D8 — binding text for the landing contract (copy the facts in, do not point at it).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: the two `.md` files. No shared test resource.

- `content-writing-coverage.md`:
  - In the Run block or right after it: a route-selection line — "When the write handoff's `skill` is `write-draft-landing-copy`, the same script reads the landing deliverable directory (`outputs.deliverable_dir`) through the landing census: required files `landing-page.md`, `disclaimer.md`, `privacy-policy.md`, `prep/section-sequence.md`; a missing file is a `section-missing` finding naming it."
  - Finding-shape line: extend the `{"findings":[...]}` sentence — landing findings carry `page`, `section`, `producer`, `check`, `kind`, `detail` and no `unit_id`; manifest findings carry `unit_id`.
  - Unit-resolution paragraph: add "Landing findings (`skill: write-draft-landing-copy`) name the producer and skip unit resolution: `copy-verify` is not in `ROUTE_KINDS`, so no findings.json or repairs.json is written for them."
- `proper-noun-consistency.md`:
  - Add a `## Landing branch` section after the Cross-reference list: evidence sources (writer's declared inputs listed above + shared testimonials path + `proper_noun_evidence_path`), landing spec index (`landing-page.md` authored, legal pages preserved), findings name page/section/`write-draft-landing-copy` with no `unit_id`, no write-content unit resolution, missing native evidence on a page with named proof is a `proper-noun-source` finding not a HALT.
  - Keep the batch-unit paragraph and `content-writing-verify` repairs table for the manifest branch.

## 5. Do-not, reasons and exceptions

- Do not edit `check-writing-pages.ts` or any test/fixture: U1 owns the script; the docs describe it.
- Do not weaken or contradict the manifest-branch text: criterion 4 keeps website behavior and its docs accurate.
- Do not register `copy-verify` in `ROUTE_KINDS` or describe a repairs file for it: the design excludes a landing repair loop.
- Do not add new frontmatter inputs: the gate already supplies `phase_handoff_path`, `previous_phase_handoff_path`, `proper_noun_evidence_path`.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A. Reasons restated: docs-only scope, manifest text stays true, no landing repairs, no new inputs.

## 6. Ordered steps

Advisory size: 2 files, under 12 turns.

1. Edit `content-writing-coverage.md` per section 4 (criteria 1, 3).
2. Edit `proper-noun-consistency.md` per section 4 (criteria 2, 3).
3. Re-read both files start to end against criterion 3.

## 7. Commands

No test runner for doc edits. Verification is the re-read in step 3 plus A's fresh copy-verify session (not yours to run).

## 8. Done-when, evidence and report

Both files updated and internally consistent; report lists the edited lines and why, with a one-line quote of each inserted clause. Commit both files.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
