# Brief 4: summary checker + repairs wiring

## 1. Goal

Build `check-review-summary.ts --self-test` and the literal repair-handoff fixture plus `design-variant-batch` repair reads per plan D11, D12, D13.

## 2. Numbered acceptance criteria

1. `kit/scripts/check-review-summary.ts --self-test` checks the summary state rules: all 3 variants present, `accepted` matches the verdicts, at most one repair per variant, a variant converged again after `repair: repaired` must be `repair: halted`.
2. Self-test fixtures cover: a summary where all 3 variants share a hard-requirement section is accepted (shared structure never a repair target); an isolated repair and its recheck recorded in `summary.recheck`.
3. `test/repair-fixtures/` holds literal `repairs.json` + `objective.txt`; this exact command writes one handoff per repaired variant: `bash .claude/skills/_shared/scripts/make-repair-handoffs.sh <fixture>/repairs.json .temp/homepage-variant-process/rendered-variant-review/handoffs fixture__mockups-repair 1 <fixture>/objective.txt .spec/testing/logs/homepage-variant-process mockups design-variant-batch`.
4. `check-batch-reads.ts design-variant-batch <items>` passes on those handoff items and fails when `path` is missing.
5. `design-variant-batch/SKILL.md` gains `repairs: {functional: build/variant-builder, distinctness: build/variant-builder}` and `reads.repair: [path, spec_path, tokens_path, content_files, ia_path]`; its Work section says a repair reads only its own previous file and brief, and may read its own `asset_paths` and `reference_path`, never sibling variants.
6. Each repairs entry carries full inputs: `unit_id`, `kind`, `items`, `path`, `spec_path`, `tokens_path`, `content_files`, `ia_path`, `asset_paths`, `reference_path`; `path` is filename relative to `output_dir` (repo-absolute, leading `/`); all other paths repo-relative.

## 3. Read-first list

- Plan D11-D13 + Interfaces (summary schema, repairs shape) in the authoritative `plan.md`
- Brief-3's landed `rendered-variant-review.md` repairs/summary section (shapes must match)
- `.claude/skills/design-compose-batch/SKILL.md` batch frontmatter (~13-25, repairs/reads shape to copy)
- `.claude/skills/_shared/scripts/check-batch-reads.ts` (pass/fail semantics) and `make-repair-handoffs.sh` usage
- `.claude/skills/design-variant-batch/SKILL.md` Work Turn 2 (~42)
- /home/ivan/.pi/agent/skills/implement-issue/ponytail.md

## 4. Change list and needed interfaces

- New `.claude/skills/test-audit-design-impeccable/kit/scripts/check-review-summary.ts`: `bun ... --self-test` runs inline summary fixtures through the state-rule checker; also accepts `--summary <path>` for single-file check (exit 0/1). Summary schema: `{schema: variant-review-summary-v1, accepted, variants: [{id, file, files: [{path, sha256}], p1: pass|fail, p2: distinct|converged, repair: none|pending|repaired|halted, evidence}], recheck: {repaired: string|null, p1: [], p2: []}}`.
- New `test/repair-fixtures/repairs.json`: `{blueprint, output_dir, units_per_batch: 1, repairs: [...]}` with one `functional` and one `distinctness` entry carrying all criterion-6 keys; paths must resolve for `check-batch-reads` (use real repo files: point `tokens_path`/`content_files`/`ia_path` at small existing files or fixture-local files that exist).
- New `test/repair-fixtures/objective.txt`: one-paragraph repair objective.
- `design-variant-batch/SKILL.md`: frontmatter `batch.repairs` + `batch.reads.repair`, Work Turn 2 repair sentence.
- Log dir `.spec/testing/logs/homepage-variant-process` must exist or be created by the test run; handoffs go to `.temp/homepage-variant-process/rendered-variant-review/handoffs`.

## 5. Do-not, reasons and exceptions

- Do not edit `design-create-mockup` subroutines (variant-builder is referenced, not changed). Exception: none.
- Do not invent a new handoff shape; reuse `make-repair-handoffs.sh` semantics exactly. Exception: none.
- Do not change scope or an interface; return a mismatch with evidence instead. Exception: a revised brief from B authorizing the change.
- Restated: builder untouched, stock handoff script semantics, mismatches return with evidence unless B revises this brief.

## 6. Ordered steps

1. Write `check-review-summary.ts` with the four state rules + `--self-test` fixtures (criteria 1-2). Run red (break one rule expectation), then green.
2. Edit `design-variant-batch/SKILL.md` frontmatter + Work sentence (criterion 5).
3. Write `repair-fixtures/repairs.json` + `objective.txt` (criteria 3, 6); run the exact criterion-3 command; verify one handoff per repaired variant.
4. Run `check-batch-reads.ts design-variant-batch <items>` on the emitted items (pass), then with `path` removed (fail) (criterion 4).
5. Run section 7 commands.

Advisory size: 5 files, under 16 turns.

## 7. Commands

- `export AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c && bun run hooks:parity && bun run contracts:verify` (this is the changed-tests command; there is no `test_changed` script)
- Targeted: `bun .claude/skills/test-audit-design-impeccable/kit/scripts/check-review-summary.ts --self-test`

## 8. Done-when, evidence and report

Done when criteria 1-6 hold with pasted output of the self-test, the literal handoff command, both `check-batch-reads` runs, and `test_changed`. Handoff artifact path: `.temp/homepage-variant-process/rendered-variant-review/handoffs/`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
