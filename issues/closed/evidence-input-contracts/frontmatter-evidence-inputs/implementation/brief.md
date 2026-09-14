# Implementation brief: frontmatter-evidence-inputs

## 1. Goal

Every path-typed evidence or reference input a subroutine reads is declared in its YAML frontmatter `inputs`, so `resolveEffectiveInputManifest` requires it at dispatch; `scan-skill-shape.ts` gains one mechanical rule enforcing `key`/`type`/`description` on every declared entry. Plan decisions D1–D9.

## 2. Acceptance criteria

1. `test-verify/subroutines/verify/proper-noun-consistency.md` frontmatter declares `phase_handoff_path`, `previous_phase_handoff_path`, `proper_noun_evidence_path` (all `type: path`, required, with descriptions); a `test-verify` handoff on route `writing` without `proper_noun_evidence_path` fails validation with `Missing required input: proper_noun_evidence_path`; `resolveEffectiveInputManifest` for `['verify/proper-noun-consistency']` alone lists all three keys.
2. Every subroutine given new frontmatter has a single-entry effective-manifest assertion covering its declared required/optional/variant/one_of keys; a multi-entry route test shows the union on the `writing` route.
3. A variant-declared evidence input is required when its `when` holds and absent-tolerant when it does not (two tests on `test-route-fixture`).
4. The leaf report lists every reviewed subroutine with declared keys and a one-line rationale; none skipped.
5. The scanner rule fails on a fixture subroutine whose frontmatter input lacks `type`, and passes the shipped set (tests in `scan-skill-shape.test.ts`).
6. `git diff --stat -- .claude/workflow/skill-dependencies.yaml` shows only generated changes or nothing.
7. `bun run skills:scan` and `bun run hooks:selftest` exit 0.

## 3. Read-first

- `issues/open/evidence-input-contracts/frontmatter-evidence-inputs/plan.md` (authoritative checkout)
- `.claude/hooks/validation/validate-handoff-schema.ts` — `resolveEffectiveInputManifest` :1169, `validateManifestInput` :849, `isManifestVariantActive` :679, `validateVerifiedInputs` :938
- `.claude/hooks/infrastructure/subroutine-registry.ts` — `loadSubroutineInputs` :140
- `.claude/hooks/types/contracts.ts` — `InputManifest`, `ManifestEntry`, `ManifestVariant`, `OneOfGroup`
- `.claude/hooks/scripts/scan-skill-shape.ts` — `FindingKind`, `FINDING_CLASSIFICATION`, `findSubroutines`
- `.claude/hooks/tests/scan-skill-shape.test.ts` — `setupFixture`/`partitionedTree`/`run`
- `.claude/hooks/tests/validate-handoff-schema.test.ts` — `handoff-schema-subroutine-contracts` describe :2832, `writeRouteFixtureSkill` :3156, `createPlaceholder` :3046
- `.claude/skills/test-verify/SKILL.md` — `inputs:` and `routes:` maps
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Units

- brief-1: `proper-noun-consistency.md` frontmatter + criterion-1 tests (D1, D7a, D7b).
- brief-2: scanner rule + its tests + shipped-set descriptions (D4, D5, D6).
- brief-3: subroutine review, `test-*` skills (D2, D3).
- brief-4: subroutine review, all remaining skills (D2).
- brief-5: variant fixture tests, `writing`-route union test, single-entry assertion table, `generate:deps`, leaf report (D7c/d/e, D8, D9).

## 5. Do-not

- No change to `resolveEffectiveInputManifest`, `loadSubroutineInputs`, or the variant resolver (locked design).
- No catalog-table check in the scanner rule; catalog cells are prose.
- No producer-registry satisfiability error; an operator-supplied declared input with no producer is legitimate.
- No edits under `issues/` in the worktree branch; leaf artifacts live in the authoritative checkout only.
- No narrowing of the `deliverable_dir` existence exemption; sibling leaf `forward-path-exemption` owns it.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B.

## 6. Verification (B runs after workers)

- `bun test ./.claude/hooks/tests/scan-skill-shape.test.ts`
- `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts`
- `bun run skills:scan`
- `bun run hooks:selftest`
- `AKROGON_BASE=1b033431059ad5a9fb4ff483c9bf68164ba5acec` + `bun run hooks:parity && bun run contracts:verify` (test_changed)
- `git diff --stat -- .claude/workflow/skill-dependencies.yaml`
