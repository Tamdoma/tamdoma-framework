# Plan: wireframe-traceability-script

Debate off (`debate: "no"`); synthesized directly from brief and design. Verified live: the gate logic exists only inside `scripts/verify-section-traceability-fixtures.ts` and reads a `templates:` manifest key that no producer writes — the authoritative manifest shape is `units[]` (`compute-template-batches.md:85-96`, consumed by `manifest-enforcement.ts`, `sync-manifest.sh`, `make-batch-handoffs.sh`). A worker running the gate on live deliverables today would crash on `manifest.templates` being undefined, confirming the seeded report. `kit/contracts.md:120-148` still maps every template type to exactly one file stem.

## Decisions

- **D1 — Gate script.** New `.claude/skills/arch-create-wireframe/scripts/verify-section-traceability.ts` (bun, `import.meta.main` CLI guard per `run-risk-scan.ts` convention). Flags: `--manifest <path> --output <dir> --research <path> --ia <path>` plus `--json`. Exit 0 = PASS, 1 = FAIL, 2 = usage/IO error (missing flag, unreadable file, malformed manifest). Human output `[PASS]` / `[FAIL] <CODE>: <detail>` lines; `--json` prints `{ verdict, codes, details }` for programmatic callers. Gate logic moves verbatim from the fixtures script: sidecar existence, public↔sidecar ID parity both directions, `source_tier` closed enum, `source_name` resolution against tier-appropriate upstream `section_key`, consensus omission waiver check. `sectionIdsFromMarkdown` moves with it; `assertHookParse` stays fixture-side (it validates fixture markdown shape, not traceability).
- **D2 — Manifest shape.** The gate reads `manifest.units[]` rows with `status === 'complete'` — the shape `compute-template-batches` writes and `sync-manifest.sh`/`make-batch-handoffs.sh`/`manifest-enforcement.ts` already consume. Per row: `template_type` scopes research/IA/waiver lookups, `wireframe_stem` resolves `wireframes/<stem>.md` and `_section-source-map/<stem>.yaml` under `--output`. `units` absent or not an array → exit 2 naming the field (fail loud, no `templates:` fallback — that shape was never produced). All eight existing fixture `manifest.yaml` files convert from `templates:` to `units:` rows carrying `unit_id`, `unit_type: template-type`, `path`, `template_type`, `wireframe_stem`, `status`.
- **D3 — Multi-stem = multiple rows.** One template type MAY occupy several `units[]` rows, one per emitted stem. Each row keeps `unit_type: template-type`, its own `path` and `wireframe_stem`, and a unique `unit_id` — `<template_type>/<wireframe_stem>` for split rows, plain template type for single-stem rows (unchanged). This is the least invasive reading of "a list of stems per template": `path` stays scalar so `sync-manifest.sh` per-row disk checks and `make-batch-handoffs.sh` missing-file filtering work unchanged, per-stem status tracking comes free, and `unit_id` stays unique for `manifest-enforcement.ts`. Note for review: the done-criterion says "allows a list of stems per template" — rows are the list; a literal `wireframe_stems: [...]` field was rejected because it breaks scalar `path`, per-stem status, and both shared manifest scripts. Gate semantics unchanged: every completed row is checked independently; consensus coverage is per-row with same-template waivers (a split stem that legitimately omits a consensus section waives it, same as today).
- **D4 — contracts.md.** Section Source Sidecar Contract: manifest example gains a second row showing a split template; prose states a template type may expand to multiple stems as multiple `units[]` rows and that `manifest.yaml` is the authoritative stem list for downstream skills. Mapping tables: note that rows marked expandable map to one or more stems per the IA; mark SERVICE-AREA and SERVICE-AREA-COMBO expandable (county/city split per the IA cannibalization strategy). Sidecar path stays per-stem `_section-source-map/<wireframe_stem>.yaml`.
- **D5 — finalize/section-traceability.md.** Replace inline Steps 1–5 gate logic with the script invocation: `bun .claude/skills/arch-create-wireframe/scripts/verify-section-traceability.ts --manifest <manifest_path> --output <output_path> --research <section_research_path> --ia <ia_sections_path>`; non-zero exit → `HALT` with the printed codes. Inputs/outputs frontmatter unchanged; validation checklist reworded to script delegation (script ran, exit 0, codes recorded in log).
- **D6 — Doc alignment.** `kit/process-wireframing.md`: "one wireframe per template type" → one per manifest row/stem (:80, :133); manifest-row recording line (:88) gains the multi-row note. `prep/compute-template-batches.md`: Step 3 documents that a template type the IA splits into several stems produces one `units[]` row per stem with `unit_id` `<template_type>/<wireframe_stem>`; checklist line :116 gains the multi-row case. `finalize/wireframe-merge.md`: waiver collection reads each completed row's sidecar per stem (:62, :70 — wording already stem-based, verify only).
- **D7 — Fixtures script rewrite.** `verify-section-traceability-fixtures.ts` keeps fixture discovery, `expected.json` contract, and `assert_hook_parse`; all gate logic is deleted. Per scenario it `spawnSync(process.execPath, [gateScript, '--manifest', …, '--output', scenarioRoot, '--research', …, '--ia', …, '--json'])` — the dev-lens-connector fixture pattern — parses the JSON verdict/codes, and compares against expected. This exercises the real CLI the subroutine invokes, including arg parsing.
- **D8 — New fixture-multi-stem.** `test/section-traceability/fixture-multi-stem/` with SERVICE-AREA split into `service-area-county` + `service-area-city` rows. Scenario `pass`: both stems' sections backed, consensus sections covered or waived across the pair → PASS. Scenario `unbacked-section` (subdirectory with full file set, mirroring `fixture-seed-failure-recreated`): city stem emits a section with no sidecar record → FAIL `UNBACKED_SECTION`.
- **D9 — package.json.** Append both script paths to the `skills:typecheck` file list (the new gate and the rewritten fixtures script are currently uncovered). `test:section-traceability` unchanged — it still runs the fixtures script, which now feeds the gate.

## Read-first

- `.claude/skills/arch-create-wireframe/scripts/verify-section-traceability-fixtures.ts` — gate logic to extract; fixture runner contract to keep
- `.claude/skills/arch-create-wireframe/kit/contracts.md` — sidecar contract :55-95, mapping tables :113-160
- `.claude/skills/arch-create-wireframe/subroutines/finalize/section-traceability.md` — subroutine to convert to script invocation
- `.claude/skills/arch-create-wireframe/subroutines/prep/compute-template-batches.md` — authoritative `units[]` manifest shape :85-96
- `.claude/skills/arch-create-wireframe/kit/process-wireframing.md` — per-template wording :80-133, checklist :291-293
- `.claude/skills/arch-create-wireframe/subroutines/finalize/wireframe-merge.md` — waiver promotion :49-70
- `.claude/skills/_shared/scripts/sync-manifest.sh` and `make-batch-handoffs.sh` — per-row `path`/`unit_id` consumers that fix the multi-row design
- `.claude/hooks/infrastructure/enforcement/rules/manifest-enforcement.ts` — `units[]`/`unit_id` contract
- `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` — `spawnSync(process.execPath, …)` fixture pattern
- `.claude/skills/arch-create-wireframe/test/section-traceability/` — eight existing fixtures to convert
- `issues/chart/website-run-defects/INTAKE.md:755-790` — seeded report (county/city split, manifest authority)
- `learnings/LESSONS.md` — leaf artifacts write to the registered checkout's issues tree, not the worktree

## Interfaces

- CLI: `verify-section-traceability.ts --manifest <path> --output <dir> --research <path> --ia <path> [--json]` → exit 0 PASS / 1 FAIL / 2 usage-or-IO; stdout `[PASS]` or `[FAIL] <CODE>: <detail>` lines, or `--json` `{"verdict":"PASS"|"FAIL","codes":[...],"details":[...]}`.
- Manifest row (`units[]`): `{ unit_id, unit_type: "template-type", path: "wireframes/<stem>.md", template_type, wireframe_stem, status }`; split rows share `template_type`, differ in `unit_id`/`path`/`wireframe_stem`.
- Sidecar `_section-source-map/<wireframe_stem>.yaml`: `{ sections: [{id, source_tier, source_name}], omission_waivers: [{section_id, source_tier, source_name, reason, template}] }` — unchanged.
- Halt codes unchanged: `SOURCE_MAP_MISSING`, `UNBACKED_SECTION`, `INVALID_SOURCE_TIER`, `UNADDRESSED_CONSENSUS_SECTION`.
- `expected.json` scenario contract unchanged: `{ name, path, expect, codes, assert_hook_parse? }`.

## Ordered checklist

1. Write `scripts/verify-section-traceability.ts` per D1-D2 → manual run against `fixture-pass` root exits 0, against `fixture-unbacked-section` exits 1 with `UNBACKED_SECTION` (after step 3 converts manifests; before that, exits 2 on `units`).
2. Rewrite `verify-section-traceability-fixtures.ts` per D7 → `bun run test:section-traceability` fails only on unconverted `templates:` manifests.
3. Convert all eight fixture `manifest.yaml` files to `units:` rows per D2 → suite green.
4. Add `fixture-multi-stem` per D8 → suite green including multi-stem pass and unbacked-section fail.
5. Edit `contracts.md` (D4), `finalize/section-traceability.md` (D5), `process-wireframing.md` + `compute-template-batches.md` + `wireframe-merge.md` (D6).
6. `package.json` `skills:typecheck` addition per D9 → `bun run skills:typecheck` exits 0.
7. Full verification block below.

## Acceptance criteria

1. `scripts/verify-section-traceability.ts` exists, accepts `--manifest --output --research --ia`, exits 0/1/2 as specified; `verify-section-traceability-fixtures.ts` contains no gate logic (no `source_tier` resolution, no halt-code emission) and only feeds the gate.
2. `kit/contracts.md` allows multiple stems per template type and names `manifest.yaml` the authoritative stem list; `finalize/section-traceability.md` invokes the script instead of restating gate logic.
3. `bun run test:section-traceability` exits 0 with fixtures covering a single-stem template (`fixture-pass`), a multi-stem template (`fixture-multi-stem` pass), and an untraceable-section failure (`fixture-multi-stem/unbacked-section` plus existing `fixture-unbacked-section`).
4. `bun run skills:typecheck`, `bun run hooks:parity`, `bun run contracts:verify`, `bun run hooks:selftest` exit 0.

## Verification

```text
bun .claude/skills/arch-create-wireframe/scripts/verify-section-traceability.ts \
  --manifest .claude/skills/arch-create-wireframe/test/section-traceability/fixture-pass/manifest.yaml \
  --output .claude/skills/arch-create-wireframe/test/section-traceability/fixture-pass \
  --research .claude/skills/arch-create-wireframe/test/section-traceability/fixture-pass/_section-research.yaml \
  --ia .claude/skills/arch-create-wireframe/test/section-traceability/fixture-pass/ia-sections.yaml
# → exit 0, [PASS]

# same flags on fixture-multi-stem/unbacked-section → exit 1, FAIL UNBACKED_SECTION

bun run test:section-traceability
bun run skills:typecheck
bun run hooks:parity
bun run contracts:verify
bun run hooks:selftest
```

Expected: direct gate invocation passes a good root and fails a bad root with named codes; fixture suite, typecheck, and blocking checks stay green.

## Open limitation

Consensus coverage is enforced per emitted stem: a split stem must cover or waive each consensus section itself rather than inheriting coverage from a sibling stem — deliberate, since the waiver mechanism already expresses legitimate omission and cross-stem aggregation would let one stem's coverage silently excuse another's gap. Split-stem naming comes from the IA/worker; the contract fixes the default single-stem mapping and manifest authority, not split-stem names. Downstream skills that read the contracts.md mapping table directly still miss split stems until they switch to `manifest.yaml` — the contract now names the manifest authoritative, which is the sanctioned direction; converting those readers is outside this leaf's owned surfaces.

## Dependencies

None — `blocked-by` is empty. Collision note: sibling website-verify-gates leaves touch neighboring skill docs; edits here are localized to the sidecar contract, mapping-table notes, and the named subroutine/kit lines to minimize merge surface.
