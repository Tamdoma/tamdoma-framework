# Brief 1: `docs:` frontmatter parsing in skill-registry + template doc

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/docs-lookup-points`. All paths below are relative to it. Read `ponytail.md` in this skill folder before editing.

## 1. Goal

Implement plan D1–D3: the skill registry parses an optional `docs:` frontmatter list and rejects malformed entries (warn-and-null, matching the `argument-kind` pattern), and `_template/SKILL.md` documents the field.

## 2. Acceptance criteria

1. `.claude/hooks/infrastructure/skill-registry.ts` exports `interface DocsEntry { library: string; query: string; version_source: string; source_url?: string }` and `SkillInfo` gains `docs: DocsEntry[] | null`.
2. A `parseDocs(value: unknown): DocsEntry[] | null` helper sits beside the existing `parse*` functions. Rules: `value === undefined` → `null`; not an array → `null`; each entry must be a non-null object with non-empty-string `library`, `query`, and `version_source` matching `/^(installed|file|literal):.+$/`; `source_url` kept only when a string. Malformed entries are dropped. All entries dropped → `null`.
3. `skillInfoFromFrontmatter` sets `docs: parseDocs(fm.docs)`; when `fm.docs` is present and `parseDocs` returns `null` or drops any entry, emit `emit('WARN', 'registry-docs-invalid', 'Skill has malformed docs frontmatter entries.', { path: registryPath })` — same warn-and-continue shape as the `argument-kind` emit at :165. The YAML-parse-error fallback object also gains `docs: null`.
4. `.claude/hooks/tests/skill-registry.test.ts` gains: a fixture skill `test-docs-valid` with two well-formed `docs:` entries (one `installed:astro`, one `file:data/wrangler-version.txt` with `source_url`), a fixture `test-docs-malformed` whose `docs:` entries are all malformed (e.g. missing `query`, `version_source: bogus`), and probe report fields `validDocs` (parsed array) and `malformedDocs` (null). Assertions: `validDocs` has length 2 with the declared fields; `malformedDocs` is null.
5. `.claude/skills/_template/SKILL.md` gains a commented `docs:` block in the frontmatter section (near `libraries:`/`context_loading:`): entry shape `{library, query, version_source, source_url?}`, the three `version_source` forms (`installed:<package>`, `file:<repo-relative path>`, `literal:<value>`), the at-most-five-entries cap, and one line stating the skill's first phase preloads the list once per run.
6. `bun test ./.claude/hooks/tests/skill-registry.test.ts` green (note the `./` prefix — bare path is a name filter that runs zero tests green).

## 3. Read-first list

- `.claude/hooks/infrastructure/skill-registry.ts` — `SkillInfo` :17-34, `parse*` helpers :126-160, `skillInfoFromFrontmatter` :162-184, fallback object :196-209
- `.claude/hooks/tests/skill-registry.test.ts` — `writeSkill` fixture helper, probe report pattern; extend `SkillRegistryProbeReport`, `createFixtureRoot`, `skillRegistryProbe` and add one test
- `.claude/skills/_template/SKILL.md` — frontmatter comment block
- `ponytail.md` in this skill folder

## 4. Change list and needed interfaces

- `skill-registry.ts`: add `DocsEntry` export, `SkillInfo.docs`, `parseDocs`, the WARN emit, `docs: null` in the fallback literal.
- `skill-registry.test.ts`: `writeSkill` already takes `frontmatterLines`; pass `docs:` YAML lines (e.g. `'docs:'`, `'  - library: astro'`, `'    query: upgrade'`, `'    version_source: installed:astro'`). Extend the probe to read `skillRegistry.getSkillByName('test-docs-valid').docs` and `('test-docs-malformed').docs` into the report.
- `_template/SKILL.md`: commented block only — no live `docs:` key (the template's placeholders are comments).

## 5. Do-not, reasons and exceptions

- Do not add `docs` to `.claude/schemas/skill.schema.yaml` — the frontmatter validator ignores undeclared fields and the schema is not an owned surface; registry parsing is the enforcement point.
- Do not make malformed `docs:` drop the skill or throw — warn-and-null matches `argument-kind`; a hard fail would break registry builds on any bad skill.
- Do not touch `inject-context.ts` or any skill docs — briefs 2–4 own those.
- Do not regenerate `checksums.json` — B does that last after all workers.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. Restated: scope stays in the three owned files; warn-and-null is the rejection mechanism; any blocker returns a mismatch, not a workaround.

## 6. Ordered steps

1. Extend `skill-registry.test.ts` first (fixtures, report fields, assertions); run `bun test ./.claude/hooks/tests/skill-registry.test.ts` — expect red on the new assertions. Paste the red output.
2. Implement `skill-registry.ts` changes per criteria 1–3.
3. Add the `_template/SKILL.md` commented block.
4. Run the test until green; iterate on source, not assertions, unless an assertion contradicts a criterion (then mismatch).

Advisory size: ~3 files, under 20 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=a948138732f0c8d081eed63481e58aac7e474b2c`, plus targeted `bun test ./.claude/hooks/tests/skill-registry.test.ts` for red/green evidence.

## 8. Done-when, evidence and report

All criteria verified; red-then-green output pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
