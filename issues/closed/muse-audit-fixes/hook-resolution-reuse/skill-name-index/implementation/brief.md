# Implementation brief: skill-name-index

## 1. Goal

Add a `nameMap` index to the skill registry so `getSkillByName`'s direct lookup is O(1), and remove the unreachable FAIL branch in `runSelfTest`'s manifest check. Plan decisions D1-D5 in `../plan.md`.

## 2. Acceptance criteria

1. A test registers two skills sharing a name and asserts `getSkillByName` returns the first, matching pre-change `find` behavior; alias lookup still returns a copy with `resolvedFromAlias`.
2. Cache invalidation rebuilds `nameMap` (asserted after invalidation).
3. `runSelfTest` output for the manifest check is unchanged on the live registry (CLI run before and after, lines diffed).
4. `hook-syntax.test.ts`, `registry-path-normalization.test.ts`, `write-lane-reachability.test.ts` and `validate-handoff-schema.test.ts` pass.
5. `bun run hooks:parity` and `bun run contracts:verify` pass.
6. `bun .claude/hooks/scripts/generate-checksums.ts` is the last write before commit; `.claude/hooks/checksums.json` matches the committed bytes of every touched file.

## 3. Read-first list

- `.claude/hooks/infrastructure/skill-registry.ts` — `SkillRegistryData` :35, `buildSkillRegistry` :216, `getSkillByName` :257, `runSelfTest` manifest check :368-381
- `.claude/hooks/tests/registry-path-normalization.test.ts` — copy its `runProbe`/`pathToFileURL`/`mkdtempSync` fixture pattern (:40-60)
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `detectRepoRoot` honors `CLAUDE_PROJECT_DIR` (:35-44)
- `.claude/hooks/scripts/generate-checksums.ts` — hashes every `.ts` under `.claude/hooks/` except `scripts/`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `.claude/hooks/infrastructure/skill-registry.ts`:
  - `SkillRegistryData` gains `nameMap: Record<string, SkillInfo>`.
  - `buildSkillRegistry` builds `nameMap` in the existing loop with first-write-wins: `if (!nameMap[skill.name]) nameMap[skill.name] = skill;`
  - `getSkillByName`: `const direct = registry.nameMap[name];` replaces the `skills.find` direct lookup. Alias path unchanged (`aliasMap` → `skills.find` → `{ ...aliased, resolvedFromAlias: name }` copy). `nameMap` is checked before `aliasMap`, preserving direct-name precedence.
  - `runSelfTest` `manifest_loading` check: the condition `!skillWithManifest || skillWithManifest.inputs` is always true. Collapse the if/else to the unconditional pass body; keep the catch path and totals.
- `.claude/hooks/tests/skill-registry.test.ts` (new): `bun:test`, subprocess probes via `spawnSync(process.execPath, ['-e', source])` with `env.CLAUDE_PROJECT_DIR` set to a `fs.mkdtempSync` fixture root; import the module under test by `pathToFileURL` absolute URL. Fixture skills go under `<fixture>/.claude/skills/<dir>/SKILL.md` with `name:` frontmatter.
- `.claude/hooks/checksums.json`: regenerated last by the script, never hand-edited.

## 5. Do-not, reasons and exceptions

- Do not add duplicate-name rejection or change alias semantics — design exclusion; the map must keep first-registered wins.
- Do not change `getSkillByExactName` — out of scope per plan's open limitation.
- Do not touch files outside the change list — leaf owns only `skill-registry.ts` and its test file.
- Do not hand-edit `checksums.json` — it is generated from committed bytes.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

These exclusions exist to keep the diff to the audited behavior only; the only exception is a revised brief from B.

## 6. Ordered steps

1. Baseline: run `bun .claude/hooks/infrastructure/skill-registry.ts selftest` from the worktree root and save stdout (criterion 3).
2. Write `.claude/hooks/tests/skill-registry.test.ts` first (criteria 1-2). Fixture root contains:
   a. `test-dup-alpha/SKILL.md` and `test-dup-beta/SKILL.md`, both `name: test-dup-skill` — assert `getSkillByName('test-dup-skill').path` ends with `test-dup-alpha/SKILL.md` (alphabetical `readdirSync` registers alpha first);
   b. `test-alias-target/SKILL.md` with `aliases: [test-alias-entry, test-dup-skill]` — assert `getSkillByName('test-alias-entry')` returns a copy with `resolvedFromAlias: 'test-alias-entry'`, the registry's own `test-alias-target` entry has no `resolvedFromAlias`, and `getSkillByName('test-dup-skill')` still returns the direct skill (direct-name precedence over alias);
   c. same probe: `invalidateCache()`, write `test-late-skill/SKILL.md` into the fixture, `invalidateCache()` again, assert `getSkillByName('test-late-skill')` resolves and the duplicate still returns alpha — proving `nameMap` rebuilds on invalidation.
   Include an assertion that `buildSkillRegistry().nameMap['test-dup-skill'].path` is the alpha entry so the test is red before the code change.
3. Run `bun test ./.claude/hooks/tests/skill-registry.test.ts` — expect red (no `nameMap` yet). The `./` prefix is required; a bare path is a name filter that runs zero tests green.
4. Edit `skill-registry.ts` per section 4.
5. Re-run the test file — expect green.
6. Re-run the selftest CLI and diff the `manifest_loading` line and totals against step 1 — must be identical (criterion 3).
7. Run `bun test` on `./.claude/hooks/tests/hook-syntax.test.ts`, `./.claude/hooks/tests/registry-path-normalization.test.ts`, `./.claude/hooks/tests/write-lane-reachability.test.ts`, `./.claude/hooks/tests/validate-handoff-schema.test.ts` (criterion 4).
8. Run `bun .claude/hooks/scripts/generate-checksums.ts` as the last write (criterion 6). Do not commit; B commits.

Advisory size: 2 files, under 25 turns.

## 7. Commands

Changed-test command (run as work lands):

```
AKROGON_BASE=e29d584ffbb395ad83ed6921bfbd87a60024363c bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

All acceptance criteria verified with pasted command output: red then green on the new test file, identical selftest `manifest_loading` output before/after, the four named test files passing, the changed-test command passing, and checksums regenerated last.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
