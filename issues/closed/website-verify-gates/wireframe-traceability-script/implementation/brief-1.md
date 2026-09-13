# Sub-brief 1: gate script + fixture manifest conversion

## 1. Goal

Create `.claude/skills/arch-create-wireframe/scripts/verify-section-traceability.ts` — the real section traceability gate — and convert all 8 existing fixture `manifest.yaml` files from `templates:` to the authoritative `units:` shape. Plan D1, D2.

## 2. Acceptance criteria

1. `verify-section-traceability.ts` parses `--manifest <path> --output <dir> --research <path> --ia <path>` and `--json`; missing required flag → exit 2 with usage naming the flag.
2. Gate logic identical to current `runGate` in `verify-section-traceability-fixtures.ts` except: manifest read is `manifest.units[]` filtered `status === 'complete'` (row fields `template_type`, `wireframe_stem`); `units` absent or not an array → exit 2 naming `units`; sidecar/wireframe paths resolve under `--output`; research/IA read from `--research`/`--ia` paths.
3. Exit 0 on PASS (`[PASS]` line), exit 1 on FAIL (`[FAIL] <CODE>: <detail>` per detail), exit 2 on usage/IO error. `--json` prints `{"verdict":"PASS"|"FAIL","codes":[...],"details":[...]}` to stdout instead of human lines.
4. All 8 fixture `manifest.yaml` files rewritten to `units:` rows: `unit_id` = template type, `unit_type: template-type`, `path: wireframes/<stem>.md`, `template_type`, `wireframe_stem`, `status: complete` (preserve each fixture's existing status value). Top-level `blueprint: fixture`, `skill: arch-create-wireframe`, `status: in_progress` per `compute-template-batches.md` shape.
5. Manual run: gate on `fixture-pass` root → exit 0; on `fixture-unbacked-section` → exit 1 with `UNBACKED_SECTION`; on `fixture-source-map-missing` → exit 1 `SOURCE_MAP_MISSING`; on `fixture-invalid-source-tier` → exit 1 `INVALID_SOURCE_TIER`; on `fixture-unaddressed-consensus` → exit 1 `UNADDRESSED_CONSENSUS_SECTION`; on `fixture-unaddressed-consensus-waived` → exit 0; on `fixture-seed-failure-recreated/initial` → exit 1 `UNBACKED_SECTION`, `/repaired` → exit 0; on `fixture-template-type-file-stem-bridge` → exit 0.

## 3. Read-first

- `.claude/skills/arch-create-wireframe/scripts/verify-section-traceability-fixtures.ts` — copy `runGate`, `sectionIdsFromMarkdown`, `sourceKeys`, `hasConsensusWaiver`, `addCode`, types; leave `assertHookParse` and fixture discovery behind.
- `.claude/skills/arch-create-wireframe/subroutines/prep/compute-template-batches.md` lines 85-96 — authoritative `units[]` manifest shape.
- `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts:132` — `import.meta.main` CLI guard convention.
- `.claude/skills/arch-create-wireframe/test/section-traceability/` — 8 fixture dirs.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- NEW `.claude/skills/arch-create-wireframe/scripts/verify-section-traceability.ts`. Arg parser: iterate argv, `--flag value` pairs, `--json` boolean. `runGate(manifestPath, outputDir, researchPath, iaPath): { verdict, codes, details }`. CLI body under `if (import.meta.main)`.
- EDIT 8 files `test/section-traceability/fixture-*/**/manifest.yaml` → `units:` shape above. `fixture-seed-failure-recreated` has two (`initial/`, `repaired/`).
- Interfaces: manifest row `{ unit_id, unit_type, path, template_type, wireframe_stem, status }`; YAML via `js-yaml` (already imported in fixtures script).

## 5. Do-not, reasons and exceptions

- Do NOT keep a `templates:` fallback — the shape was never produced; silent tolerance hides the real defect. Exception: none.
- Do NOT add `assert_hook_parse` to the gate — it validates fixture markdown shape, not traceability; it stays in the fixtures script (brief-2). Exception: none.
- Do NOT touch `verify-section-traceability-fixtures.ts`, docs, or `package.json` — owned by brief-2/brief-3. Exception: none.
- Do NOT change halt codes, waiver matching, or consensus coverage semantics — behavior must be identical per row. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

Reasons restated: no silent tolerance of dead shapes, no scope bleed into other briefs, no semantic drift in the extracted gate. The only exception to any exclusion is a revised brief from B.

## 6. Ordered steps

1. Write `verify-section-traceability.ts` (criteria 1-3). ~1 file.
2. Convert 8 fixture manifests (criterion 4). Mechanical.
3. Run the 9 manual gate invocations (criterion 5) — this is the red/green evidence: each fixture's expected verdict/codes must match.
4. Run commands in section 7.

Advisory: ~10 files, under 40 turns.

## 7. Commands

```text
AKROGON_BASE=33223fd343b1b84dd0aaa1eee07ab6f09d121a3b bun run hooks:parity && bun run contracts:verify
```

Plus the manual gate invocations from criterion 5 (targeted check for this change; `bun run test:section-traceability` still runs the OLD fixtures script until brief-2, so do not rely on it).

## 8. Done-when, evidence and report

Gate script exists with correct exit codes on all 9 fixture roots; manifests converted; commands green.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
