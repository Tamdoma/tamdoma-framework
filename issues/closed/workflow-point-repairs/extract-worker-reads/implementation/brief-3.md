# Sub-brief U3: repair findings carry `context_paths`

## 1. Goal

Implement plan D5: `test-verify/subroutines/verify/content-extraction-coverage.md` supplies `context_paths` on `missing_fields` findings so `dev-extract-batch` repair handoffs satisfy `reads.repair`. Doc-only change.

## 2. Numbered acceptance criteria

1. The paragraph resolving a failing data file to its extraction batch unit (currently "the unit supplies `unit_id`, `path`, and `spec_path`") additionally names `context_paths` as unit-supplied.
2. The repair-unit construction passes `context_paths` through from the matched manifest unit, same as `spec_path` — no new lookup logic is described.

## 3. Read-first list

- `.claude/skills/test-verify/subroutines/verify/content-extraction-coverage.md` :55-70 — repairs mapping and manifest-unit resolution paragraph
- `.claude/skills/_shared/scripts/gate-repairs.ts` — findings spread into envelope entries (`{ ...f }`)
- `.claude/skills/_shared/scripts/repairs-envelope.ts` :84-96 — envelope entries spread into units (`{ ...e }`)
- `.claude/skills/dev-extract-batch/SKILL.md` — `reads.repair` will declare `context_paths` (sibling unit U2 lands it)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `.claude/skills/test-verify/subroutines/verify/content-extraction-coverage.md` only.

Interface: repairs-envelope entries and findings pass extra keys through verbatim; declaring the key in the resolution text is the whole supply chain.

Must land first: nothing. Consumed by: `batch-lane repair` for `dev-extract-batch` (validates `reads.repair` inside `emitHandoffs`).

## 5. Do-not, reasons and exceptions

- Do not edit other verify subroutines — `component-coverage.md` findings are `unmappable` by design and produce no extraction repair units; exception: none.
- Do not change `gate-repairs.ts` or `repairs-envelope.ts` — passthrough already exists; exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

1. Read the repairs-mapping section of the file.
2. Update the resolution sentence to list `context_paths` alongside `unit_id`, `path`, `spec_path`.
3. Run the Commands section; commit.

Advisory size: 1 file, under 4 turns.

## 7. Commands

`AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062 && bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Resolution text names `context_paths`; commands pass.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
