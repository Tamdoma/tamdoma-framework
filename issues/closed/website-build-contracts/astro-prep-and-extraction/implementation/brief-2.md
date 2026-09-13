# Brief 2: extract-template-family.ts + fixtures

## 1. Goal

New deterministic script `scripts/extract-template-family.ts` that extracts content for every page of one template family from the writer deliverable, plus a fixture suite proving it. Plan D3, D8. Leaf criteria 2 and 5 (script half).

## 2. Acceptance criteria

1. `bun .claude/skills/dev-build-astro/scripts/extract-template-family.ts --family <slug> --composition <templates/[type].json> --writer <deliverables-dir> --out <project-root> [--meta-lookup <path>]` writes `src/data/<family>/<slug>.json` for every page listed in the family, deterministically (same inputs → byte-identical outputs).
2. The script applies the existing deterministic rules: truncate at `<!-- METADATA -->` (fallback patterns from `_shared/constants/metadata-boundary.json`), parse `<!-- section: {id} -->` markers (`_shared/constants/section-markers.json`), resolve `content_mapping` section IDs from the `template-composition-v1` composition, project blocks to `shape_kind` per `_shared/schemas/section-shape-contract.ts` (import the TS directly — bun runs it), apply composition `props`/`images` overrides, run required-field validation, and apply `meta-lookup.json` route-keyed title/description override when `--meta-lookup` is passed.
3. Non-conforming input exits non-zero with the same HALT codes the phase doc uses (`SECTION_SHAPE_MISMATCH`, `SECTION_FIELD_EMPTY`, `UNRESOLVED_CONTENT_SOURCE`, `COMPOSITION_IGNORED`, `BLOCK_DETECTION_GAP` escalation).
4. `test/extract-template-family-fixtures/` contains a three-family + one-CUSTOM fixture; a `verify-extract-template-family-fixtures` runner (following the existing `verify-*-fixtures` convention) asserts one script extraction per family produces all family pages and that the CUSTOM page is not script-extracted. `package.json` gains `test:extract-template-family`.
5. `bun run test:extract-template-family` passes; the runner demonstrates red→green (a deliberately broken fixture case fails).

## 3. Read-first

- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` — Step 3 Mode A rules the script implements (template branch only; CUSTOM N:1 slicing is out of scope)
- `.claude/skills/dev-build-astro/kit/contracts.md` — parser registry, data file output schema, key derivation
- `.claude/skills/_shared/schemas/section-shape-contract.ts` — shape vocabulary, required_fields
- `.claude/skills/_shared/constants/section-markers.json`, `metadata-boundary.json`
- `.claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js` — fixture-runner convention to copy
- `.claude/skills/dev-build-astro/test/canonical-data-source-fixtures/` — fixture layout convention
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- NEW `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` — single-file CLI; parse args, read composition JSON (`template-composition-v1`: `contentArea.sections[]` with `content_mapping`, `conditional`, `props`, `images`), read each page's writer markdown under `--writer`, emit per-page JSON data files under `--out/src/data/<family>/<slug>.json`. Deterministic ordering: sort page slugs; stable JSON stringify with sorted keys is acceptable if the existing convention uses it — check a sibling script first.
- NEW `.claude/skills/dev-build-astro/test/extract-template-family-fixtures/<case>/` — fixture dirs with composition JSON + writer markdown + expected outputs.
- NEW `.claude/skills/dev-build-astro/scripts/verify-extract-template-family-fixtures.ts` (or `.js` matching sibling convention) — iterates cases, runs the script, diffs outputs, prints PASS/FAIL per case.
- EDIT `package.json` — add `test:extract-template-family` script line.

## 5. Do-not

- Do not touch subroutine docs, SKILL.md, blueprints, or `compute-content-batch-assignments.md` — other units own them.
- Do not implement CUSTOM-page logic (N:1 slicing, `custom/*.json` compositions) — the script is template-family only.
- Do not add dependencies; use `node:fs`/`node:path` and the existing `_shared` TS/JSON contracts.
- Do not write `navigation.json`, `site-chrome.json`, or shared datasets — the prepass owns those.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from B.

## 6. Ordered steps

1. Read the contracts and one sibling fixture runner; derive the fixture cases first (criterion 4): pass case per family shape, one `SECTION_SHAPE_MISMATCH` fail case, one `SECTION_FIELD_EMPTY` fail case.
2. Write the script (criteria 1–3).
3. Write the runner + fixtures; run red (fail case) then green (criterion 5).
4. Add the package.json script; run it.

Advisory size: ~4 files plus fixtures, under 40 turns.

## 7. Commands

`: "AKROGON_BASE=5ca6ba2030a1ad5a040424f2134ee8c6ee3fd2f5" && bun run hooks:parity && bun run contracts:verify` plus `bun run test:extract-template-family`.

## 8. Done-when, evidence and report

All criteria verified; red/green evidence pasted; `test:extract-template-family` output pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
