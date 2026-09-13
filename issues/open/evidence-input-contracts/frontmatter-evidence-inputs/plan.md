# Plan: frontmatter-evidence-inputs

Debate off (`debate: 'no'`); synthesized directly from brief.md and design.md.

## Decisions

- **D1 — `verify/proper-noun-consistency.md` gains frontmatter declaring three required path inputs.** `phase_handoff_path`, `previous_phase_handoff_path`, `proper_noun_evidence_path`, each `type: path` with a description. `previous_phase_handoff_path` is `required`, not optional: its read condition ("when the verification compares a writing phase to an upstream design or composition phase") is content-dependent and `variants.when` supports only equality/membership on a handoff field or input value, so rule B puts it in `required`. Note for review: this is stricter than the skill manifest's `optional` and tighter than criterion 1's literal two-key list.
- **D2 — Review procedure for every subroutine doc.** For each `.claude/skills/*/subroutines/**/*.md` (461 files across 43 skills, plus `_shared`/`_template` per the brief's glob), enumerate the path-typed evidence or reference inputs the doc reads. A file needs an `inputs:` block when it reads a path input the effective manifest does not already require, or when a read condition must be encoded. A new block carries the complete contract for that entry — every inherited prerequisite the subroutine reads (e.g. `phase_handoff_path`), plus `variants`/`one_of` it participates in — because a subroutine manifest replaces the skill manifest for that entry (`validate-handoff-schema.ts:1179`). Placement: unconditional read → `required`; condition expressible as `variants.when` equality/membership → `variants[].required`; any other condition (presence of another input, content-dependent) → `required`; read only when supplied → `optional`. Every entry gets `key`, `type`, `description`.
- **D3 — Known test-verify declarations (agent verifies against each doc, does not trust this list).** `content-writing-coverage`, `meta-content-coverage`, `nav-render-coverage`, `css-output-coverage`, `report-coverage`: `phase_handoff_path` + `previous_phase_handoff_path` required (read unconditionally or under non-expressible conditions). `image-coverage`: `phase_handoff_path` required; `known_external_allowlist`, `approved_image_sources`, `local_provenance_exceptions`, `previous_phase_handoff_path` optional (read only when supplied). `remediation-coverage`: `phase_handoff_path` + `execution_plan_path` required. `invariant-adherence`: `phase_handoff_path` required (`operator_invariant_refs` is a handoff field, not an input — confirm). `component-coverage`, `content-extraction-coverage`, `mockup-content-coverage`, `render-coverage`: `phase_handoff_path` required. `redirect-continuity`: already declared, needs descriptions (D5).
- **D4 — Scanner rule `subroutine_input_shape`, blocking.** New `FindingKind` in `scan-skill-shape.ts`; `FINDING_CLASSIFICATION` entry `'blocking'`; not added to `ShapeChecks` (blocking kinds are absent from the shape_checks contract — `cross_skill_lane` precedent). For every discovered subroutine, parse frontmatter and check each `inputs` entry across `required`, `optional`, `variants[].required`, `variants[].optional` for non-empty-string `key`, `type`, `description`. No catalog-table check, no type-value validation (`validateManifestStructure` owns that at dispatch). Unparseable or absent frontmatter produces no finding from this rule.
- **D5 — Shipped-set descriptions.** Add `description` to the 19 entries lacking it: `dev-build-redirects/subroutines/phases/{emit-map,propose-map,review-and-freeze}.md` and `test-verify/subroutines/verify/redirect-continuity.md`. Required for T-LIVE/`bun run skills:scan` to stay green under D4.
- **D6 — Scanner tests in `scan-skill-shape.test.ts`.** Fixture partitioned skill whose subroutine `inputs.required` entry lacks `type` → `subroutine_input_shape` violation, exit 1. Entry missing `description` → same. Well-formed entries across all four sections → clean. Shipped-set pass is covered by existing T-LIVE.
- **D7 — Validator tests in `validate-handoff-schema.test.ts` (`handoff-schema-subroutine-contracts`).** (a) Direct-mode handoff `skill: test-verify`, `route: writing`, `phase_handoff_path` placeholder supplied, `proper_noun_evidence_path` omitted → errors contain `Missing required input: proper_noun_evidence_path`. (b) `resolveEffectiveInputManifest(handoff, ['verify/proper-noun-consistency'])` lists all three D1 keys in `required` — retention proven before any union. (c) Table-driven single-entry assertion per subroutine given new frontmatter: its declared required/optional/variant/one_of keys resolve through `resolveEffectiveInputManifest`. (d) Multi-entry union test over the `writing` route entries. (e) Variant tests on `test-route-fixture`: new fixture subroutine with `inputs.variants[].required` path entry; handoff where `when` holds → `Missing required input`; where it does not → absent-tolerant.
- **D8 — `bun run generate:deps` then diff check.** `git diff --stat -- .claude/workflow/skill-dependencies.yaml` must show generated changes or nothing. The producer map iterates `contract.produces` from SKILL.md frontmatter; subroutine `inputs` do not reach it, so a `last_updated`-only or empty diff is expected (`contracts:verify` normalizes `last_updated`).
- **D9 — Report and artifact paths.** The leaf report lists every reviewed subroutine with declared keys and a one-line rationale; none skipped. All leaf artifacts (this plan, implementation report) are written to the authoritative checkout `issues/` tree, never the worktree (lesson 2026-09-13).

## Read-first

- `.claude/hooks/validation/validate-handoff-schema.ts` — `resolveEffectiveInputManifest` :1169, `validateManifestInput` :849, `isManifestVariantActive` :679, `validateVerifiedInputs` :938, `validateRouteContracts` :1304
- `.claude/hooks/infrastructure/subroutine-registry.ts` — `loadSubroutineInputs` :140, `resolveRouteEntries` :134
- `.claude/hooks/types/contracts.ts` — `InputManifest`, `ManifestEntry`, `ManifestVariant`, `OneOfGroup` :1-34
- `.claude/hooks/scripts/scan-skill-shape.ts` — `FindingKind`, `FINDING_CLASSIFICATION`, `findSubroutines`, `scanRepo`
- `.claude/hooks/tests/scan-skill-shape.test.ts` — `setupFixture`/`partitionedTree`/`run` helpers, T-LIVE
- `.claude/hooks/tests/validate-handoff-schema.test.ts` — `handoff-schema-subroutine-contracts` describe :2832, `writeRouteFixtureSkill` :3156, `createPlaceholder` :3046, `makeSubroutineHandoff` :3331
- `.claude/skills/test-verify/SKILL.md` — skill manifest `inputs:` and `routes:` (writing route = `verify/content-writing-coverage` + `verify/proper-noun-consistency`)
- `.claude/skills/test-verify/subroutines/verify/proper-noun-consistency.md` — first file
- `learnings/LESSONS.md` — routed-subroutine manifest replacement, `bun test` needs `./` prefix, leaf artifacts in authoritative checkout, `variants[].optional` under-modelled in `ManifestVariant`

## Interfaces

- `resolveEffectiveInputManifest(handoff: HandoffObject, subroutineEntries: string[]): InputManifest | null` — unchanged; union via flatMap over per-entry manifests.
- `loadSubroutineInputs(skillName, subroutineId): InputManifest | null` — unchanged; null falls back to skill manifest.
- New finding kind `subroutine_input_shape` on `Finding.kind`; message names file and missing field.
- Subroutine frontmatter `inputs:` shape = `InputManifest` (`required`/`optional`/`variants`/`one_of`).

## Checklist

1. `proper-noun-consistency.md`: add frontmatter per D1. Add criterion-1 tests (D7a, D7b).
2. `scan-skill-shape.ts`: add `subroutine_input_shape` per D4. Add D6 tests. Add D5 descriptions.
3. Subroutine review per D2, skill by skill, starting with remaining `test-verify` files per D3. For each file given new frontmatter, extend the D7c table with its expected keys.
4. `test-route-fixture` variant subroutine + criterion-3 tests (D7e); `writing`-route union test (D7d).
5. `bun run generate:deps`; check criterion-6 diff.
6. Run verification below; write leaf report per D9.

## Done-criteria mapping

- Criterion 1 → step 1 (frontmatter + tests D7a/D7b).
- Criterion 2 → steps 3-4 (D7c table + D7d union test).
- Criterion 3 → step 4 (D7e fixture variant tests).
- Criterion 4 → step 6 (report per D9).
- Criterion 5 → step 2 (D4 rule + D6 tests + D5 fixes).
- Criterion 6 → step 5 (D8).
- Criterion 7 → step 6 (`bun run skills:scan`, `bun run hooks:selftest`).

## Verification

- `bun test ./.claude/hooks/tests/scan-skill-shape.test.ts` — 0 failures (`./` prefix required; bare path is a name filter).
- `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` — 0 failures.
- `bun run skills:scan` — exit 0.
- `bun run hooks:selftest` — exit 0.
- `bun run hooks:parity && bun run contracts:verify` — blocking `checks.test`.
- `git diff --stat -- .claude/workflow/skill-dependencies.yaml` — generated-only or empty.

## Open limitation

The declaration pass is agent judgment over prose; the scanner enforces entry shape, not declaration completeness. A subroutine that keeps reading an undeclared path input stays invisible to validation until noticed — the design accepts this (prose inference in the scanner is foreclosed).

Behavioral change worth review: declaring `previous_phase_handoff_path` required on test-verify subroutines makes it mandatory on every route containing them (`writing`, `render`, `foundation`, `mockup-content`, `report-coverage`), where the skill manifest previously treated it as optional. Orchestrator docs already instruct supplying it when the subroutine needs upstream context; rule B removes the optionality.
