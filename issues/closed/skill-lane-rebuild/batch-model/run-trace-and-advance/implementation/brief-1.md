# Sub-brief 1: Route-line log contract and validator

## 1. Goal

Plan D1 + D7: every skill execution log carries a `Route:` line enforced at write time, and the log contract documents it.

## 2. Acceptance criteria

1. New `.claude/hooks/validation/validate-log-route.ts` exports `validateLogRoute(filePath, content)` returning `{ allowed, message?, warnings? }` in the same shape as `validateLogSize`. It no-ops when `isLogPath(filePath)` is false.
2. Accepted forms, exactly one `Route:` line in the log body before `## Summary`:
   - `Route: <route-name>` — must be a key in the skill's `routes:` frontmatter map; every subroutine id in that route must resolve to a file.
   - `Route: local-plan: <partition>/<name>[, <partition>/<name>...]` — every listed id must resolve to a file.
   - `Route: whole-skill` — literal, valid only when the skill has no `subroutines/` directory or the route resolves empty.
3. Named errors, never truncated: `log-route-missing` (no Route line), `log-route-unknown` (route name absent from `routes:`, message lists declared route names), `log-route-file-missing` (names every missing subroutine id), `log-route-skill-unknown` (skill name cannot be extracted from the `logs/<skill>/` path segment or skill not in registry).
4. Subroutine file resolution mirrors `inject-context.ts`: flat `.claude/skills/<skill>/subroutines/<id>.md`, then nested `.claude/skills/<skill>/subroutines/<id>/SKILL.md`. Skill name comes from the `logs/<skill-name>/` segment of the log path.
5. Validator registered in `validation-profile.ts` as `log-route`, category `safety`, `BLOCK` in all three profiles, and wired in `index.ts` `validateWarnings` immediately after the `log-size` block, same `isEnabled`/`shouldBlock` pattern.
6. Docs updated: `.claude/workflow/skill-shape-contract.md` gains a short `Execution Log Route Line` section (with a citation anchor `#execution-log-route-line`); `.claude/workflow/templates/skill-log-template.md`, `.claude/skills/_shared/subroutines/logging/execution-log.md`, `.claude/skills/_shared/common-boilerplate.md#log-requirements` each show the required `Route:` line.
7. New `.claude/hooks/tests/test-log-route.ts` covers: valid route name, valid local-plan, whole-skill, missing line → `log-route-missing`, unknown route → `log-route-unknown`, missing subroutine file → `log-route-file-missing`. Uses the temp-project-root harness pattern; exits non-zero on failure.

## 3. Read-first list

- `issues/open/skill-lane-rebuild/batch-model/run-trace-and-advance/plan.md` (D1, D7)
- `.claude/hooks/validation/validate-log-size.ts` — copy this file's shape and `isLogPath`
- `.claude/hooks/index.ts` lines ~90–120 — wiring point
- `.claude/hooks/infrastructure/validation-profile.ts` — PROFILES + VALIDATOR_CATEGORIES
- `.claude/hooks/infrastructure/skill-registry.ts` — `getSkillByName`, `routes` map
- `.claude/hooks/infrastructure/subroutine-registry.ts` — `resolveSubroutinePath`
- `.claude/skills/_shared/scripts/inject-context.ts` lines ~138–148 — canonical file resolution to mirror
- `.claude/hooks/tests/test-parallel-with-phase-flow.ts` — temp-project-root + require-cache test pattern
- `.claude/hooks/tests/harness/temp-project-root.ts`, `harness/asserts.ts`
- `ponytail.md` in the implement-issue skill folder

## 4. Change list and needed interfaces

- New: `.claude/hooks/validation/validate-log-route.ts`, `.claude/hooks/tests/test-log-route.ts`
- Edit: `.claude/hooks/index.ts`, `.claude/hooks/infrastructure/validation-profile.ts`, `.claude/workflow/skill-shape-contract.md`, `.claude/workflow/templates/skill-log-template.md`, `.claude/skills/_shared/subroutines/logging/execution-log.md`, `.claude/skills/_shared/common-boilerplate.md`
- Interfaces: `isLogPath` from `../validation/validate-log-size`; `getSkillByName` from `../infrastructure/skill-registry`; `resolveInClaude`/`resolveInRepo` from `../infrastructure/paths`; `emit` from `../infrastructure/hook-logger`; `isEnabled`, `shouldBlock`, `getProfile` from `../infrastructure/validation-profile`.

## 5. Do-not

- No `_shared` subroutine fallback — route entries are skill-local; mirror inject-context exactly.
- Do not validate `Turns:` or any other line — only `Route:`.
- Do not add the validator to the enforcement engine rules — it is a Write/Edit content validator in `index.ts`, not a spawn rule.
- Do not edit `package.json` or `checksums.json` — B owns those.
- Do not commit anything under `issues/`.
- Return a mismatch with evidence instead of changing scope or an interface; exception is a revised brief from B. Restated: scope and interfaces are fixed unless B revises this brief.

## 6. Ordered steps

1. Write `test-log-route.ts` first (red): fixture skills dir with a `routes:` map and subroutine files, call `validateLogRoute` on each case.
2. Implement `validate-log-route.ts` (green).
3. Register in `validation-profile.ts`, wire in `index.ts`.
4. Update the four doc surfaces.
5. Run the new test and the changed-test command.

Advisory: ~8 files, under 25 turns.

## 7. Commands

`bun .claude/hooks/tests/test-log-route.ts`
`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=89113b053b92e7cd62b27e17f4d340370c56c9bc`

## 8. Done-when, evidence and report

All criteria verified with pasted command output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
