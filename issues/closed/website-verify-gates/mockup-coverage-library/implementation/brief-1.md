# Sub-brief 1: defect fixtures + harness passthrough

## 1. Goal

Create the five `kit/fixtures/defects/*` fixtures from plan.md checklist items 1–5 and make the existing harness pass extra producer-handoff inputs, so each new fixture demonstrably fails on the current (pre-fix) library while all 20 existing fixtures still pass.

## 2. Acceptance criteria

1. Five new fixture directories exist under `.claude/skills/_shared/libraries/mockup-paragraph-coverage/kit/fixtures/defects/`, each with `content/manifest.yaml`, content file(s), `mockups/*.html`, `expected.json`.
2. `scripts/verify-fixtures.ts` merges an optional `producer_inputs` object from `expected.json` into the generated producer handoff `inputs` (one-line spread; extend the `ExpectedFixture` interface).
3. `bun .claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.ts` output shows the 5 new fixtures FAIL and all 20 existing fixtures PASS. Paste the output.

## 3. Read-first list

- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.ts` (harness: producer handoff gets `subroutines`, `inputs.content_path`, `inputs.output_path`, `outputs.deliverable_dir`, `outputs.log_path`; test-verify handoff gets `inputs.phase_handoff_path`, `outputs.log_path`)
- `kit/fixtures/edge/per-page-mockup-pair/` (multi-page fixture shape to copy: `content/{home,about,services}.md`, `mockups/{homepage,about,services}.html`)
- `kit/fixtures/known-pass/basic/` (minimal fixture shape)
- `kit/fixtures/edge/heavy-markup/` (inline-markup fixture)
- `issues/open/website-verify-gates/mockup-coverage-library/plan.md` decisions D1–D5
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

New files only, plus ~3 lines in `verify-fixtures.ts`:

- `ExpectedFixture` gains `producer_inputs?: Record<string, unknown>`; the generated producer handoff `inputs` spreads it: `inputs: { content_path: ..., output_path: ..., ...(expected.producer_inputs ?? {}) }`.
- Fixture `expected.json` files assert post-fix truth: `status`, `mode`, and where relevant `failed_files`/`skipped_statuses`. The harness already checks `existsSync(logPath + '.mockup-coverage.json')` — leave that; the new fixtures must fail on the *behavioral* assertion (status/mode/failed_files), not only the path check. Verify each new fixture's failure line is caused by the defect, not a harness bug: read the runner's actual report if a failure looks wrong.

Fixture specs (post-fix expected values):

1. `defects/pages-filter/` — mode `per-page-mockup`. `expected.json`: `{"status":"pass","mode":"per-page-mockup","producer_inputs":{"pages":["homepage"]}}`. Manifest units: `home.md` (page_type homepage) + `about.md` (page_type about). Mockups: `homepage.html` containing home prose, `about.html` existing but missing about prose. Pre-fix failure: unmatched/missing about content → fail or halt. Post-fix: about filtered out → pass.
2. `defects/section-comment/` — variant mode. Writer `sample.md` has `<!-- section: hero -->` comment lines between real paragraphs; mockup contains only the real prose. Expected `pass`. Pre-fix: comment text counted as paragraph → MISSING → fail.
3. `defects/table-blockquote-units/` — variant mode. Writer has a `|`-table (header row + separator + 2 data rows) and a blockquote `> quote text` / `>` / `> — attribution`. Mockup renders each row in a separate `<div class="card">` and the attribution in a `<footer>`. Expected `pass`. Pre-fix: whole-table and whole-quote units MISSING → fail.
4. `defects/markdown-stripped/` — variant mode. Writer paragraph containing `[link text](https://x)`, `**bold**`, `` `code` ``; mockup renders the plain text. Expected `pass`. Pre-fix: markdown syntax in normalized text → MISSING → fail.
5. `defects/sentence-split/` — variant mode. One writer paragraph with two sentences; mockup puts sentence 1 in one element and sentence 2 in a separate card. Expected `pass`. Pre-fix: whole-paragraph unit MISSING → fail.

Keep fixture prose ≥ 12 normalized chars per unit (MIN_PROSE_CHARS) and realistic. Reuse the manifest shape `units: [{path, page_type}]`.

## 5. Do-not

- Do not touch `scripts/lib/*` — this brief proves the defects exist; fixing them is brief-2.
- Do not convert the harness to `bun:test` — that is brief-2.
- Do not weaken an `expected.json` to make a fixture pass pre-fix; the point is red evidence.
- Return a mismatch with evidence instead of changing scope; exception is a revised brief from B.

## 6. Ordered steps

1. Read harness + two example fixtures.
2. Edit `verify-fixtures.ts` (interface + spread).
3. Create the five fixtures.
4. Run the harness; confirm exactly the 5 new fixtures FAIL and 20 existing PASS; if a new fixture unexpectedly passes or an existing one fails, diagnose and fix the fixture.

Advisory size: ~16 new files + 1 edited file, under 40 turns.

## 7. Commands

`AKROGON_BASE=dc6688cb7813a1607919f172d3d9706f75a6a743` then `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` — plus the fixture harness run in criterion 3 (the real evidence).

## 8. Done-when, evidence and report

All criteria met with pasted harness output showing 5 FAIL lines under `defects/` and 20 PASS lines elsewhere.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
