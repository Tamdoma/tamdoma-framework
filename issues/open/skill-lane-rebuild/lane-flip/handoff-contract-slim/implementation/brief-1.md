# Brief 1: contract core (D1–D6 validator half)

## 1. Goal

Land the slim handoff envelope and route-resolved validation core. Plan D1, D2 (resolver + ParsedPhase + schema), D3, D4, D5, D6.

## 2. Acceptance criteria

1. `HandoffObject`, `ParsedHandoff`, `HandoffOutputs` (`.claude/hooks/types/contracts.ts`, `types/index.ts`) no longer declare `subroutines`, `libraries`, `outputs.deliverable_path`.
2. `ParsedPhase` gains `route?: string`, loses `subroutines`; `normalizePhase` in `phase-actor.ts` parses `route`. `blueprint.schema.yaml` phase items: `subroutines` field replaced by `route` (type string, optional).
3. `subroutine-registry.ts` exports `resolveRouteEntries(skillName: string, phase: ParsedPhase | null): { route: string; entries: string[] }` — route = `phase?.route ?? 'default'`, entries = skill frontmatter `routes[route]` (parse via `getSkillByName` path + frontmatter, or add a `routes` field to `SkillInfo` in `skill-registry.ts` if cleaner). `getCanonicalSubroutines` and `loadSubroutineHandoffOutputMode` deleted. Keep `loadSubroutineOutputsWrittenResult`, `loadSubroutineInputs`, `substituteTemplateSegments`, `normalizeDeclaredOutputPath`, `outputPathSatisfiesDeclaredPath`, `subroutineFileExists`, `canonicalSubroutineMarkdownFiles`, `declaredOutputShape`, `resolveSubroutinePath`.
4. `validate-handoff-schema.ts`:
   - Handoff carrying `subroutines` → `handoff-subroutines-removed`; `libraries` → `handoff-libraries-removed`; `outputs.deliverable_path` → `handoff-deliverable-path-removed`.
   - `validateBlueprintContinuity` rewritten name-first: no name match → `phase-not-in-blueprint`; `phase.skill !== h.skill` → `skill-not-allowed-in-phase`; carried `h.scope` differing from `phase.scope` → `phase-scope-mismatch`; omitted `h.scope` with multiple same-name phases → `phase-scope-mismatch` listing candidate scopes; omitted scope with unique match → derive (no error). Mirror `inject-context.ts` `resolveRouteName` semantics.
   - Resolved phase `route` name absent from skill's `routes:` map → `phase-route-unknown` listing declared route names. Skill with `subroutines/` dir but no `routes:` map → skip (inject-context fails at dispatch; skill defect, not handoff defect).
   - Mirror rules deleted: `phase-subroutines-not-carried`, `handoff-subroutines-without-phase-controller`, length/order checks, `validateSubroutineEntries`, `SUBROUTINE_ID_PATTERN` if orphaned.
   - Parity: `deliverable_dir` accepted when every resolved `outputs_written` candidate equals or resolves inside it (normalized compare). Delete `deliverable_path` branches, `validateSubroutineOutputModes`, `hasCatalogFreeLogSkillPosture`. `declaredOutputShape` stays only for `shared-promotion` and in-phase provenance.
   - `validateHandoffOutputs`: `log_path` always required; `deliverable_dir` required unless `getSkillByName(h.skill).outputType === 'log'`; `work.items` still requires `deliverable_dir`; `outputs.ownership` handling stays (envelope keeps it? — check plan D1: ownership is NOT in the locked list; drop `outputs.ownership` acceptance → reject? No: plan keeps `outputs` object with only `deliverable_dir`/`log_path`; `ownership` was resolved from subroutine contract/skill manifest anyway. Remove the `outputs.ownership` validation branch and let `shared-promotion` resolve without it.)
   - `resolveEffectiveInputManifest` and `resolveInPhaseInputProvenance` take route-resolved entries instead of `getCanonicalSubroutines(handoff)`.
   - In-phase provenance: required `type: path` input equal to or under `outputs.deliverable_dir` → forward-path branch (security only, no existsSync). Outside `deliverable_dir`: strictly-earlier route entries' `outputs_written` (file-shaped exact match, or directory-declared path covers inputs inside it) excuse a missing path.
   - `validateSubroutineOutputParity` renamed/kept per new rule; error name `output-parity-mismatch` (brief criterion) — check what name the old code used (`subroutine-output-parity-mismatch`); use `output-parity-mismatch` per design error list.
5. Parity fixtures under `.claude/hooks/tests/harness/fixtures/` carrying `subroutines`/`deliverable_path` updated to the new envelope (drop the fields; keep the fixture's tested behavior intact).

## 3. Read-first list

- `../plan.md` decisions D1–D6
- `.claude/hooks/validation/validate-handoff-schema.ts` (whole file)
- `.claude/hooks/infrastructure/subroutine-registry.ts`, `skill-registry.ts`, `phase-actor.ts` (`ParsedPhase`, `normalizePhase`, `readEffectivePhases`)
- `.claude/hooks/types/contracts.ts`, `types/index.ts`
- `.claude/schemas/blueprint.schema.yaml` (phase items section)
- `.claude/skills/_shared/scripts/inject-context.ts` (`resolveRouteName` — mirror its semantics)
- `.claude/hooks/tests/harness/fixtures/*.json`
- ponytail.md in the implement-issue skill folder

## 4. Change list and needed interfaces

Files: `types/contracts.ts`, `types/index.ts`, `infrastructure/phase-actor.ts`, `infrastructure/subroutine-registry.ts`, `infrastructure/skill-registry.ts` (if adding `routes` to `SkillInfo`), `validation/validate-handoff-schema.ts`, `.claude/schemas/blueprint.schema.yaml`, parity fixtures JSON.

Interface: `resolveRouteEntries(skillName, phase | null) → { route, entries }`. Downstream consumers (brief-2) will call it; export it.

## 5. Do-not

- Do not touch enforcement rules, hooks, `handoff-resolver`, `shared-promotion`, `validate-parallel-execution`, `validate-phase-sequence` — brief-2 owns them. Typecheck will be red until then; that is expected and not your problem.
- Do not convert blueprint `subroutines:` lists or delete `ParsedPhase.subroutines` readers outside your files — brief-2/3.
- Do not touch test files under `.claude/hooks/tests/test-*.ts` — brief-3.
- Do not add `route` to the handoff envelope.
- Mismatch → return evidence to B.

Reasons: sequential workers share one worktree; overlapping edits collide. Exception: a revised brief from B.

## 6. Ordered steps

1. Types: drop the three fields. Criterion 1.
2. `phase-actor.ts` + `blueprint.schema.yaml`: `route` in, `subroutines` out. Criterion 2.
3. `subroutine-registry.ts`: `resolveRouteEntries`; delete `getCanonicalSubroutines`, `loadSubroutineHandoffOutputMode`. Criterion 3.
4. `validate-handoff-schema.ts`: full rewrite per criterion 4. Write a scratch test handoff pair (valid new-shape, and one per new error name) and run `bun -e` against `validateHandoffSchema` to see red→green.
5. Parity fixtures. Criterion 5.

Advisory size: ~7 files + fixtures, under 60 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=a0a87fb8f3b5ea84efe91636503cd30ae62b98de`. Parity may stay red if fixtures exercise deleted machinery — report which and why; contracts:verify must pass.

## 8. Done-when, evidence and report

Criteria 1–5 verified by direct `validateHandoffSchema` calls (paste outputs). Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
