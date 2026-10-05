# Brief 1 — route-required U1: runtime semantics and refusals

## 1. Goal

Kill the silent `default` route fallback in the runtime and add the refusal rules. Plan decisions D3, D4, D5, D6, D7 (see plan.md in the leaf folder; this brief is self-contained for your scope).

Done-criteria served: 2 (blueprint phase without `route:` refused before fork even when `handoff.route` set), 3 (no-blueprint handoff to non-batch routes-mapped skill without `route` refused at validation AND injector, listing each route with subroutine names; explicit `route: default` accepted; unknown route errors; mini-blueprint note is doc-side, another worker owns it), 4 (fallback gone from the three named files).

## 2. Acceptance criteria

AC1: `subroutine-registry.ts` `resolveRouteEntries` returns `{ route: string | null; entries: string[] }` where `route = routeOverride ?? phase?.route ?? null` — no `'default'` anywhere.
AC2: `validate-handoff-schema.ts` `validateRouteContracts` (around :1362): blueprint-mode handoff whose resolved phase lacks `route:` while `h.skill`'s skill is non-batch with a non-empty `routes:` map pushes an error (`phase-route-required` or your clearer name) — fires EVEN WHEN `h.route` is set. No-`blueprint` handoff to such a skill without `h.route` pushes an error listing every declared route with its subroutine names (join `Object.entries(skill.routes)`).
AC3: `inject-context.ts` `resolveRouteName` (~:97-110): blueprint phase resolving with no `route:` → `fail` naming the phase, even when `handoff.route` is set; `!handoff.blueprint` + non-batch skill with `routes` map + no argv/handoff route → `fail` listing each route with subroutine names. Unknown route check becomes `fm.routes && !(routeName in fm.routes)` (drop the `hasSubroutinesDir` condition).
AC4: `skill-registry.ts` `SkillInfo` gains `batch: boolean` set from `fm.batch !== undefined` in `skillInfoFromFrontmatter` AND the two literal SkillInfo constructions (:282-291 YAML-error fallback and any other literal) set `batch: false`.
AC5: `validate-log-route.ts` ~:176: `whole-skill` resolves only `skill.routes?.['whole-skill'] ?? []` — remove `?? skill.routes?.['default']`.
AC6: `handoff-route.ts` header comment (:5-9) updated to describe refusals, not fallback.
AC7: `.entries`-only callers need no edit (null route → `entries: []`, same as unresolvable today). Verify by grep: `context-embed.ts:82`, `integration-write-non-canonical.ts:224`, `parallel-execution.ts:98`, `shared-promotion.ts:99`, `validate-parallel-execution.ts:328`.
AC8: Tests: existing tests relying on silent default are converted (set `route`, or assert the refusal) — especially `inject-context.test.ts:87-108` direct-mode handoffs (they assert old fallback behavior; rewrite them to carry an explicit route, and add cases asserting the new refusals). New cases: validator blueprint-phase-refusal-with-override, validator direct refusal listing route names + subroutine names, injector equivalents, `whole-skill` no longer borrowing `default`, `route: default` accepted where declared, unknown route errors at validator and injector.
AC9: `bun run hooks:typecheck` clean.

## 3. Read-first list

- `.claude/skills/_shared/scripts/inject-context.ts` — whole file, `resolveRouteName` ~:97-110, usage comment :1-6
- `.claude/hooks/infrastructure/subroutine-registry.ts` — `resolveRouteEntries` ~:155-165
- `.claude/hooks/infrastructure/handoff-route.ts` — whole file (112 lines)
- `.claude/hooks/infrastructure/skill-registry.ts` — SkillInfo :32-50, parseRoutes ~:180, skillInfoFromFrontmatter ~:240-268, error-fallback literal ~:282
- `.claude/hooks/validation/validate-handoff-schema.ts` — `validateRouteContracts` ~:1355-1380, `resolveBlueprintPhase` ~:182, imports :39
- `.claude/hooks/validation/validate-log-route.ts` — `whole-skill` branch ~:170-184
- Tests: `.claude/hooks/tests/{inject-context,validate-handoff-schema,validate-log-route,subroutine-registry,handoff-route}.test.ts` — copy each file's existing fixture/writing pattern
- `ponytail.md` in the skill folder at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Leaf plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/fork-context-size/route-required/plan.md` sections D3–D9

Pattern to copy: existing test in each file you touch — do not invent new harnesses.

## 4. Change list and interfaces

Owned paths (yours alone):
- `.claude/skills/_shared/scripts/inject-context.ts`
- `.claude/hooks/infrastructure/subroutine-registry.ts`
- `.claude/hooks/infrastructure/handoff-route.ts`
- `.claude/hooks/infrastructure/skill-registry.ts`
- `.claude/hooks/validation/validate-handoff-schema.ts`
- `.claude/hooks/validation/validate-log-route.ts`
- `.claude/hooks/tests/inject-context.test.ts`
- `.claude/hooks/tests/validate-handoff-schema.test.ts`
- `.claude/hooks/tests/validate-log-route.test.ts`
- `.claude/hooks/tests/subroutine-registry.test.ts`
- `.claude/hooks/tests/handoff-route.test.ts`

Land-first: none (wave 1). Shared test resource: none — your bun tests are hermetic.
Interfaces you produce: `resolveRouteEntries` nullable-route signature; `SkillInfo.batch`; error strings `phase-route-required` / `direct-route-required` style (name them consistently with sibling codes like `phase-route-unknown`, `handoff-route-invalid`).

Known live state: batch skills carry `batch:` frontmatter and no `routes:`; `manual`/`internal` skills have no SKILL.md (exempt naturally). `resolveHandoffPhaseDetailed` (handoff-route.ts:41) resolves phases from effective state.

## 5. Do-not

- Do NOT edit blueprints, extension.yaml, docs, schemas, package.json, or contracts-verify.ts — other units own them.
- Do NOT add `route` fields to `run-effort-guard-live.ts` — brief 2 owns it.
- Do NOT change refusal scope: Direct detected by NO `blueprint` field, never `mode`. Batch exempt means skill has `batch:` frontmatter — check `SkillInfo.batch`, not `work.items` presence.
- Do NOT delete fallback-reliant tests — convert them to explicit `route:` or refusal assertions (the fallback behavior is the bug being fixed; the old expectations contradict the new contract — cite: done-criteria 3 and 4 of brief.md).
- Do NOT migrate old on-disk handoffs.
- Return a mismatch (not a scope change) if a file you must edit is owned by another unit or a rule needs a locked decision changed.

## 6. Ordered steps

Advisory: ~11 files, ~50 turns.

1. `subroutine-registry.ts`: change `resolveRouteEntries` signature per AC1 (AC1).
2. `skill-registry.ts`: add `batch: boolean` to interface + both constructions (AC4).
3. `handoff-route.ts`: fix header comment; `resolveHandoffRouteEntries` passes through unchanged shape (AC6, AC7 verified by grep).
4. `validate-log-route.ts`: AC5.
5. `validate-handoff-schema.ts`: AC2 rules inside `validateRouteContracts`.
6. `inject-context.ts`: AC3.
7. Convert + add tests (AC8): run each touched test file red→green.
8. `bun run hooks:typecheck` (AC9).

## 7. Commands

Changed-tests command (run after each file lands, final run before commit):
`export AKROGON_BASE=11b0b9270bc47c82587ebdf49b9751a5c4e276e7 && : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`

Plus targeted: `bun test ./.claude/hooks/tests/inject-context.test.ts ./.claude/hooks/tests/validate-handoff-schema.test.ts ./.claude/hooks/tests/validate-log-route.test.ts ./.claude/hooks/tests/subroutine-registry.test.ts ./.claude/hooks/tests/handoff-route.test.ts` and `bun run hooks:typecheck`.

Run `bun install` first — the worktree has no node_modules.

## 8. Done-when, evidence and report

Done when AC1–AC9 hold with pasted outputs; commit your chunk on this worktree's HEAD with message `feat(routes): require explicit route, remove silent default fallback` (or similar). Commits changing existing files under `tests/` need `Test-Change: <exact path> <source and reason>` trailers (src/test-files.ts rule: files under `tests/` segments or `*.test.*` match) — e.g. `Test-Change: .claude/hooks/tests/inject-context.test.ts converted fallback-reliant direct-mode cases to explicit route/refusal assertions per brief criteria 3-4`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
