# Sub-brief 2: fixtures script rewrite + fixture-multi-stem

## 1. Goal

Rewrite `verify-section-traceability-fixtures.ts` so it only discovers fixtures and spawns the real gate CLI, and add `fixture-multi-stem` covering a SERVICE-AREA template split into two stems. Plan D7, D8. Depends on brief-1 (gate script + converted manifests already exist).

## 2. Acceptance criteria

1. `verify-section-traceability-fixtures.ts` contains no gate logic: no `runGate`, `sourceKeys`, `hasConsensusWaiver`, `sectionIdsFromMarkdown`, `sourceTiers`, `addCode`, or halt-code emission. It keeps fixture discovery (`expected.json` scan), `assertHookParse`, and the `PASS/FAIL <name>` result lines + final `[PASS] section traceability fixtures verified`.
2. Per scenario it runs `spawnSync(process.execPath, [gateScript, '--manifest', <scenarioRoot>/manifest.yaml, '--output', scenarioRoot, '--research', <scenarioRoot>/_section-research.yaml, '--ia', <scenarioRoot>/ia-sections.yaml, '--json'], { encoding: 'utf8' })`, parses stdout JSON `{verdict, codes}`, and compares verdict + sorted codes to expected. Non-zero exit with unparseable stdout counts as fail with stderr in the message.
3. `fixture-multi-stem/` exists with `expected.json` scenarios: `multi-stem-pass` (path `.`, PASS, `assert_hook_parse: true`) and `unbacked-section` (path `unbacked-section`, FAIL `UNBACKED_SECTION`).
4. Root fixture: `manifest.yaml` with two `units[]` rows — `unit_id: SERVICE-AREA/service-area-county` + `SERVICE-AREA/service-area-city`, both `unit_type: template-type`, `template_type: SERVICE-AREA`, `status: complete`, `path`/`wireframe_stem` per stem. `wireframes/service-area-county.md` + `service-area-city.md` (numbered `## Sections`), matching `_section-source-map/*.yaml` sidecars, `_section-research.yaml` + `ia-sections.yaml` keyed `SERVICE-AREA`. Every public section backed; consensus sections covered or waived.
5. `unbacked-section/` subdirectory: same files but `wireframes/service-area-city.md` emits one section with no sidecar record → `UNBACKED_SECTION`.
6. `bun run test:section-traceability` exits 0.

## 3. Read-first

- `.claude/skills/arch-create-wireframe/scripts/verify-section-traceability.ts` — the CLI to spawn (from brief-1).
- `.claude/skills/arch-create-wireframe/scripts/verify-section-traceability-fixtures.ts` — keep discovery/`assertHookParse`/reporting; delete gate internals.
- `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts:624-640` — `spawnSync(process.execPath, …)` pattern.
- `.claude/skills/arch-create-wireframe/test/section-traceability/fixture-pass/` and `fixture-seed-failure-recreated/` — fixture file shapes; subdirectory-scenario pattern.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- EDIT `.claude/skills/arch-create-wireframe/scripts/verify-section-traceability-fixtures.ts` — strip gate logic to a feeder.
- NEW `.claude/skills/arch-create-wireframe/test/section-traceability/fixture-multi-stem/{expected.json,manifest.yaml,_section-research.yaml,ia-sections.yaml,wireframes/service-area-county.md,wireframes/service-area-city.md,_section-source-map/service-area-county.yaml,_section-source-map/service-area-city.yaml}` and `unbacked-section/` mirror.
- Gate JSON contract: `{"verdict":"PASS"|"FAIL","codes":[...],"details":[...]}` on stdout, exit 0/1/2.

## 5. Do-not, reasons and exceptions

- Do NOT modify the gate script — a CLI defect is a mismatch returned to B, not a local fix. Exception: revised brief from B.
- Do NOT change `expected.json` files of the 8 existing fixtures — their contracts stand. Exception: none.
- Do NOT import gate internals — the fixtures script must exercise the real CLI the subroutine invokes. Exception: none.
- Do NOT touch docs or `package.json` — owned by brief-3. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

Reasons restated: the feeder must test the real CLI surface, existing fixture contracts are frozen, and scope stays inside this brief. The only exception to any exclusion is a revised brief from B.

## 6. Ordered steps

1. Rewrite the fixtures script as feeder (criteria 1-2) → `bun run test:section-traceability` green on existing fixtures.
2. Build `fixture-multi-stem` root pass scenario (criteria 3-4) → suite green.
3. Add `unbacked-section/` scenario (criterion 5) → suite green with the FAIL expectation met.
4. Run commands in section 7.

Advisory: ~12 files, under 45 turns.

## 7. Commands

```text
bun run test:section-traceability
AKROGON_BASE=33223fd343b1b84dd0aaa1eee07ab6f09d121a3b bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Feeder script green on all fixtures including multi-stem; commands green.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
