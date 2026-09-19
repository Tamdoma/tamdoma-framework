# Report 1: docs: frontmatter parsing in skill-registry + template doc

All criteria verified; red-then-green output pasted.

Changed files and reasons:
- `.claude/hooks/infrastructure/skill-registry.ts` — added `DocsEntry` export, `SkillInfo.docs`, `parseDocs` helper, `registry-docs-invalid` WARN emit in `skillInfoFromFrontmatter`, `docs: null` in YAML-error fallback.
- `.claude/hooks/tests/skill-registry.test.ts` — added `test-docs-valid` (2 entries: `installed:astro`, `file:data/wrangler-version.txt` + `source_url`) and `test-docs-malformed` fixtures, `validDocs`/`malformedDocs` probe fields, one test asserting length 2 with declared fields and null.
- `.claude/skills/_template/SKILL.md` — commented `docs:` block near `libraries:`/`context_loading:` with entry shape, three `version_source` forms, five-entry cap, preload line.

Tests run:
- `bun test ./.claude/hooks/tests/skill-registry.test.ts` red before source change: 2 pass, 1 fail (`valid docs length` Expected 2 Received undefined). Green after: 3 pass, 0 fail, 31 expects.
- `AKROGON_BASE=a948138732f0c8d081eed63481e58aac7e474b2c bun run hooks:parity` — 17 pass, 0 fail.
- `AKROGON_BASE=a948138732f0c8d081eed63481e58aac7e474b2c bun run contracts:verify` — `contracts: ok` (only pre-existing `test-audit-backlink-portfolio` warns).
- `bun run hooks:typecheck` — clean.

Known limitations: none known.

Unverified criteria: none.

## Red output

```
bun test v1.4.2 (744846f84)

.claude/hooks/tests/skill-registry.test.ts:
Skill Registry Tests
==================================================
(pass) duplicate names return first registered, aliases return copies, and invalidation rebuilds nameMap [14.27ms]
(pass) argument-kind parses valid values and nulls missing or invalid values [13.06ms]
158 |   expect(report.missingKind, 'missing kind null').toBeNull();
159 |   expect(report.invalidKind, 'invalid kind null').toBeNull();
160 | });
161 | test('docs parses valid entries and nulls malformed entries', function () {
162 |   const report = skillRegistryProbe(fixtureRoot);
163 |   expect(report.validDocs?.length, 'valid docs length').toBe(2);
                                                              ^
error: valid docs length

Expected: 2
Received: undefined

      at <anonymous> (/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/docs-lookup-points/.claude/hooks/tests/skill-registry.test.ts:163:57)
(fail) docs parses valid entries and nulls malformed entries [12.62ms]

 2 pass
 1 fail
 28 expect() calls
Ran 3 tests across 1 file. [49.00ms]
```

## Green output

```
bun test v1.4.2 (744846f84)

.claude/hooks/tests/skill-registry.test.ts:
Skill Registry Tests
==================================================
(pass) duplicate names return first registered, aliases return copies, and invalidation rebuilds nameMap [14.88ms]
(pass) argument-kind parses valid values and nulls missing or invalid values [16.54ms]
(pass) docs parses valid entries and nulls malformed entries [17.19ms]

 3 pass
 0 fail
 31 expect() calls
Ran 3 tests across 1 file. [56.00ms]
```
