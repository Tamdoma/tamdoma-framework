# Brief 2: inject-context.ts + test

## 1. Goal

Port the consumer injector to `.claude/skills/_shared/scripts/inject-context.ts` per plan D1–D9, plus `.claude/hooks/tests/test-inject-context.ts` wired into `hooks:selftest`. Criteria 1, 5, 7 of `brief.md`.

## 2. Acceptance criteria

1. `bun .claude/skills/_shared/scripts/inject-context.ts <skill> <handoff> [route]` prints sections separated by `---` in order: Principles, Quick reference, Contracts, `Library: <path>` (deduped), `Subroutine: <partition>/<name>` per route entry.
2. Repo root = `import.meta.dir` up 4. No cwd, no `CLAUDE_PROJECT_DIR`, no `detectRepoRoot`/`repoRoot()`/`paths.ts`/`blueprint-resolution.ts` imports.
3. Handoff arg resolved via `resolveRepoPathWithOps` from `.claude/skills/_shared/libraries/repo-paths/index.ts` with explicit context: `repositoryRoot` = script-derived root, `specRoot` = `process.env.TAMDOMA_TEST_SPEC_ROOT` resolved, else `<root>/.spec`.
4. Route resolution (D1): `argv[3]` → handoff `blueprint`+`phase`(+`scope`) → phase record `route:` key → `default`. `blueprint: null` or absent `route:` → `default`.
5. Blueprint lookup (D2): scan `<root>/.claude/workspaces/*/blueprints/<name>.md` and `<root>/.claude/extensions/*/blueprints/<name>.md`; `pkg/name` resolves directly; >1 unqualified match → non-zero ambiguity error.
6. Phase matching (D8): match on `name`, plus `scope` when the handoff carries it; name-only multi-match → non-zero.
7. Principles (D5): `_principles/principles-<prefix>.md` from skill-name prefix; no file → no Principles section.
8. Libraries: `context_loading` `always` + route-targeted `targets` entries; flat `libraries.required[].path` fallback when `context_loading` absent (D9).
9. Strict errors (D7): non-zero naming the item on unknown route, missing blueprint, phase not found, ambiguous phase/blueprint, missing listed file (path in message).
10. Skill with `subroutines/` but no `routes:` → non-zero naming the skill. Skill without `subroutines/` and without `routes:` → no Subroutine sections, libraries per criterion 8.
11. Test asserts: fixture skill+handoff under temp root → section order/content; missing listed file → non-zero with path; live `dev-build-astro` route `default` → only `always` + route-mapped libraries, not `targets.full`. Wired into `hooks:selftest`.
12. D13 note: confirm batch conditional per-unit lines (unit type present, repair field present) are expressible via script output or plain `jq` `!` lines; write the conclusion in the report, no code.

## 3. Read-first

`../plan.md`; consumer original `~/Work/personal/Net Reach Consulting/D & R Maintenance & Office Cleaning/.claude/skills/_shared/scripts/inject-context.ts` (port base — read it fully); `.claude/skills/_shared/libraries/repo-paths/index.ts` (`resolveRepoPathWithOps`, `RepoPathContext`); `.claude/hooks/validation/validate-handoff-schema.ts` (phase name+scope matching); `.claude/hooks/infrastructure/frontmatter-utils.ts` (`extractFrontmatter`, `parseYamlObject` — importable, pure); `.claude/skills/dev-build-astro/SKILL.md`; `.claude/hooks/tests/test-blueprint-call-refs.ts` + `.claude/hooks/tests/harness/test-harness.ts` (temp-root pattern); `package.json` scripts for how selftest chains tests; `ponytail.md`.

## 4. Change list

- New `.claude/skills/_shared/scripts/inject-context.ts`.
- New `.claude/hooks/tests/test-inject-context.ts`; wire into `hooks:selftest` (check `package.json` / selftest runner for the registration pattern).
- Depends on brief-1 output: `routes:` maps on skills, `dev-build-astro` `default` route.

## 5. Do-not

- No `resolveBlueprint`, `paths.ts`, `detectRepoRoot`, `repoRoot()` imports — D2/D3 reasons: cwd-preferring root detection and null-on-no-workspace bare-name resolution.
- No `handoff.subroutines` fallback — design foreclosed it.
- No batch-skill code; D13 is a written confirmation only.
- No edits under `issues/`.
- Mismatch → return evidence to B. Restating: these exclusions keep the injector free of the F11 cwd hazard and sibling-leaf scope; the exception is a revised brief from B.

## 6. Ordered steps

1. Read the consumer script fully; port with D1–D9 adaptations. (criteria 1–10)
2. Write the test first where practical: fixture temp-root skill + handoff, then run against real `dev-build-astro`. Demonstrate red (script absent) then green. (criterion 11)
3. Wire into `hooks:selftest`; run it. (criterion 11)
4. D13 confirmation; write conclusion in report. (criterion 12)
5. Run test_changed.

Advisory: ~3 files, under 50 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=d9116efc8f2dc75cb71a3548e7c003942f24685f`. Also `bun run hooks:selftest` for criterion 11.

## 8. Done-when

Criteria 1–12 verified; selftest and test_changed output pasted; D13 conclusion written.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
