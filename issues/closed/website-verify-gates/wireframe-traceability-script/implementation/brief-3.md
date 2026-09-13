# Sub-brief 3: docs + package.json typecheck

## 1. Goal

Update the kit contract, finalize subroutine, and adjacent docs to the multi-stem manifest contract and script invocation; add both scripts to `skills:typecheck`. Plan D4, D5, D6, D9.

## 2. Acceptance criteria

1. `kit/contracts.md` Section Source Sidecar Contract: manifest example shows a template type expanded to two `units[]` rows; prose states a template type may expand to multiple stems as multiple `units[]` rows (unique `unit_id` `<template_type>/<wireframe_stem>` for split rows) and that `manifest.yaml` is the authoritative stem list for downstream skills. Mapping tables: SERVICE-AREA and SERVICE-AREA-COMBO marked expandable to one or more stems per the IA (e.g., county/city split); other rows unchanged.
2. `subroutines/finalize/section-traceability.md`: Steps 1-5 replaced by the invocation `bun .claude/skills/arch-create-wireframe/scripts/verify-section-traceability.ts --manifest <manifest_path> --output <output_path> --research <section_research_path> --ia <ia_sections_path>`; non-zero exit → `HALT` with the script's printed codes. Frontmatter inputs/outputs unchanged; validation checklist reworded to script delegation (script ran, exit 0, codes recorded in log).
3. `kit/process-wireframing.md`: "one wireframe per template type" → one per manifest row/stem (:80, :133); manifest-row recording (:88) notes multi-row expansion.
4. `subroutines/prep/compute-template-batches.md`: Step 3 documents that a template type the IA splits into several stems produces one `units[]` row per stem (`unit_id` `<template_type>/<wireframe_stem>`); checklist :116 covers the multi-row case.
5. `subroutines/finalize/wireframe-merge.md`: verify waiver collection wording already reads per-stem sidecars; fix only if it says per-template.
6. `package.json` `skills:typecheck` gains `.claude/skills/arch-create-wireframe/scripts/verify-section-traceability.ts` and `.claude/skills/arch-create-wireframe/scripts/verify-section-traceability-fixtures.ts`; `bun run skills:typecheck` exits 0.

## 3. Read-first

- `issues/open/website-verify-gates/wireframe-traceability-script/plan.md` (registered checkout) — D4/D5/D6/D9 exact intent.
- `.claude/skills/arch-create-wireframe/kit/contracts.md` :55-95, :113-160.
- `.claude/skills/arch-create-wireframe/subroutines/finalize/section-traceability.md`, `finalize/wireframe-merge.md`, `prep/compute-template-batches.md`.
- `.claude/skills/arch-create-wireframe/kit/process-wireframing.md` :80-135, :285-295.
- `package.json` :92 (`skills:typecheck` file list).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- EDIT the five docs above + `package.json`. No code changes.
- Script CLI (from brief-1): `--manifest --output --research --ia [--json]`, exit 0/1/2.

## 5. Do-not, reasons and exceptions

- Do NOT rewrite subroutine frontmatter inputs/outputs — the handoff contract is unchanged; only the process body delegates to the script. Exception: none.
- Do NOT rename `wireframe_stem` or add a `wireframe_stems` field — multi-stem is multiple rows, per plan D3. Exception: none.
- Do NOT touch scripts, fixtures, or other skills' docs — owned by brief-1/2 or out of leaf scope. Exception: none.
- Do NOT delete the mapping tables — they remain the default single-stem mapping; the change adds expandability + manifest authority. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

Reasons restated: contract change is additive (rows + authority), frontmatter and field names are frozen, scope is docs plus one package.json line. The only exception to any exclusion is a revised brief from B.

## 6. Ordered steps

1. `contracts.md` edits (criterion 1).
2. `section-traceability.md` rewrite to script invocation (criterion 2).
3. `process-wireframing.md`, `compute-template-batches.md`, `wireframe-merge.md` edits (criteria 3-5).
4. `package.json` `skills:typecheck` (criterion 6) → `bun run skills:typecheck` green.
5. Run commands in section 7.

Advisory: ~6 files, under 30 turns.

## 7. Commands

```text
bun run skills:typecheck
AKROGON_BASE=33223fd343b1b84dd0aaa1eee07ab6f09d121a3b bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Docs reflect multi-stem manifest authority and script invocation; typecheck and blocking checks green.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
