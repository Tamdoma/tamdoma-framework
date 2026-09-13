# Plan: manifest-lint

Debate off (`debate: "no"`); synthesized directly from brief, design, intake A64/A71/A98, and the live tree.

## Decisions

- **D1 — Lint home.** New checks go inside the existing `input-manifest-vocabulary` describe in `.claude/hooks/tests/validate-handoff-schema.test.ts`. The brief's `test-input-manifest-vocabulary.ts` name is stale: commit 9247e844a folded that file into the per-module owner, and this leaf is blocked-by `remaining-module-tests`, which owns the fold. Recreating a `test-*.ts` file would also escape `bun test` glob discovery. Note for review: brief criterion 1 names the old file; the owner file is the same surface.
- **D2 — Object rule is lint-side, not runtime.** `validateManifestStructure` in `validate-handoff-schema.ts` is called at dispatch (line ~1449); adding a required-object rejection there would break ~10 un-owned manifests (design-pick-from-pool, write-network-link-plan, dev-build-astro, test-audit-technical-seo, meta-create-skill, arch-differentiate-satellite-anatomy, arch-discover-page-schema, design-create-design-system, design-create-mockup, arch-define-entity) on their next handoff. The rule therefore lives in the test scan, and `validate-handoff-schema.ts` type rules stay unchanged. Design owns the file; the owned change is the vocabulary surface the test exercises, not a runtime behavior change.
- **D3 — Rule 1 (A64): `type: object` rejected on any manifest input.** Required and optional alike — F26's contract is that a handoff is a file and cannot carry an object, which is true for optional inputs too. All live offenders outside the four owned manifests go into a new `KNOWN_OBJECT_INPUT_DEFECTS` set keyed `skill[/subroutine]:key`; stale entries fail (tripwire pattern from `agent-lane-scope-tripwires.test.ts`).
- **D4 — Rule 2 (A71): subroutine-required vs skill-optional.** For every `prefix-name` skill, any key in a subroutine's `inputs.required` or `inputs.variants[].required` that appears in the owning SKILL.md `inputs.optional` is an error. Live scan shows ~90 pre-existing conflicts across 8 skills (arch-create-analytics-config, design-create-mockup, dev-build-astro, dev-build-redirects, test-audit-backlink-portfolio, test-audit-journey-strategy, test-audit-technical-seo, test-verify); all go into `KNOWN_REQUIRED_OPTIONAL_CONFLICTS` keyed `skill/subroutine:key`. `_shared` subroutines are exempt — no owning skill manifest exists.
- **D5 — Rule 3 (A98): runner read-keys vs manifest.** For each runner script — a `.ts`/`.mjs`/`.js` under a skill's `scripts/` that reads `inputs.*`, plus `_shared` library scripts referenced by skill prose — extract keys matching `inputs.<key>`, `inputs['<key>']`, and `*Field(inputs, '<key>')`, and check each against the owning skill's declared keys (required + optional + variants[].required). For `_shared` scripts, the owning manifest is the invoking skill's (found by grepping skill markdown for the script path). Live drift — e.g. image-slot-coverage reads `dist_path`/`project_path`/`image_slots_path` undeclared by test-verify; content-quality-core reads `unit_specs_path`/`proper_noun_evidence_path` undeclared by test-content-quality — goes into `KNOWN_RUNNER_KEY_DEFECTS` keyed `script:key`. Producer-handoff reads (keys read off a referenced upstream handoff, not the invocation handoff) are allowlisted the same way.
- **D6 — Four manifests retyped in place.** `type: object` → `type: path`, key names unchanged, descriptions adjusted to say "path to". Callers pass a file path; the subroutine reads the file. Keeping key names avoids a rename blast radius across routes and prose.
- **D7 — Scan coverage extended to `_shared/subroutines/**/*.md`.** The existing scan only walks `prefix-name` skill dirs; `unit-spec-generation.md` is one of the four offenders and would otherwise escape the lint.
- **D8 — `checksums.json` regenerated last** via `bun .claude/hooks/scripts/generate-checksums.ts` (lesson: regenerate after rebase, not before).

## Read-first paths

- `.claude/hooks/tests/validate-handoff-schema.test.ts` — `input-manifest-vocabulary` describe (~line 1442), `KNOWN_MANIFEST_DEFECTS`, `scanSkillManifests`/`scanSubroutineManifests` helpers to extend.
- `.claude/hooks/validation/validate-handoff-schema.ts` — `validateManifestStructure` (~477), `manifestInputsToValidate`, export block (~1520). Read-only; no edits expected.
- `.claude/hooks/infrastructure/skill-registry.ts` — `getSkillRegistry`, `getSkillInputs`, `findSkillFiles`.
- `.claude/hooks/infrastructure/subroutine-registry.ts` — `loadSubroutineInputs`.
- `.claude/docs/input-manifests.md` — manifest schema reference.
- `learnings/history/2026-09-12-routed-subroutine-manifest-replacement.md` — routed subroutine manifests replace the skill manifest.
- `issues/chart/website-run-defects/INTAKE.md` — A64 (line 84), A71 (111), A98 (221) verbatim.

## Interfaces

Existing exports suffice: `getSkillRegistry`, `getSkillInputs`, `loadSubroutineInputs`, `validateManifestStructure`. New test-local helpers inside the describe: `collectInputEntries(manifest)` (required + optional + variants[].required with section labels), `runnerInputKeyReads(filePath)` (regex extraction), `runnerOwningSkills(scriptPath)` (skill-dir containment, else prose grep for `_shared` scripts). No validator signature changes.

## Ordered checklist

| # | File | Change | Criterion |
|---|------|--------|-----------|
| 1 | `.claude/hooks/tests/validate-handoff-schema.test.ts` | Extend `input-manifest-vocabulary`: `_shared` subroutine walk; `KNOWN_OBJECT_INPUT_DEFECTS`, `KNOWN_REQUIRED_OPTIONAL_CONFLICTS`, `KNOWN_RUNNER_KEY_DEFECTS` sets seeded from live scans; three new tests (object rejection, required-vs-optional, runner keys) plus stale-allowlist failures | 1 |
| 2 | `.claude/skills/arch-create-analytics-config/SKILL.md` | `analytics_requirements` → `type: path` | 2 |
| 3 | `.claude/skills/arch-create-analytics-config/subroutines/prep/analyze-requirements.md` | `analytics_requirements` → `type: path` | 2 |
| 4 | `.claude/skills/_shared/subroutines/prep/unit-spec-generation.md` | `unit_type_map`, `shared_context` → `type: path` | 2 |
| 5 | `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` | `word_count_targets` → `type: path` | 2 |
| 6 | `.claude/hooks/checksums.json` | Regenerate via `generate-checksums.ts` | 3 |

## Acceptance criteria

1. The vocabulary describe rejects `type: object` on required inputs (fixture-level unit test on a synthetic manifest, plus the live scan), rejects a subroutine-required key that the owning skill marks optional, and checks each runner's read keys against the skill manifest — each with at least one negative fixture case and one live-tree assertion.
2. No `type: object` remains in the four named manifests; the live scan passes with the allowlists carrying only pre-existing debt outside them.
3. `bun run hooks:selftest` exits 0.

## Verification

- `bun run hooks:selftest` (done-criterion 3; runs the owner file).
- `bun run hooks:typecheck`.
- `bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=e84cb611378bd537cb5c07c7fe352b8f66e02c21` (configured `test_changed` check).
- `bun .claude/hooks/scripts/generate-checksums.ts` then `bun .claude/hooks/infrastructure/checksum-utils.ts verify`.

## Open limitation

Pre-existing `type: object` inputs (~20 entries, incl. `arch-create-analytics-config/apply/execute-api-sequence` `desired_state`), required-vs-optional conflicts (~90), and runner-key drift (image-slot-coverage, mockup-paragraph-coverage, content-quality-core, others) outside the four owned manifests are catalogued in the allowlists, not fixed. Fixing them is debt for future leaves; the lint prevents new instances.

## Notes for review

- Brief criterion 1 names `test-input-manifest-vocabulary.ts`; the file was folded into `validate-handoff-schema.test.ts` by the blocking leaf's consolidation. Same surface, owner-file convention.
- Brief says "four live `type: object` offenders"; the four are manifests (files), containing five optional entries total. `execute-api-sequence.md`'s required `desired_state` object is allowlisted, not retyped — it sits outside the named four and retyping it changes the apply-route contract.
