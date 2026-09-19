# Brief 3: skill-registry parses and validates `batch.reads`

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/batch-read-inputs

## 1. Goal

`skill-registry.ts` parses `batch.reads` into `SkillInfo.batchReads` and rejects a skill whose `batch.reads` is a non-object or has a non-list-of-strings mode value. Plan decision D7. Briefs 1–2 already landed the three real `batch.reads` blocks.

## 2. Acceptance criteria

1. `SkillInfo` gains `batchReads: { create: string[]; review: string[]; repair: string[] } | null`; populated from `fm.batch.reads` when `fm.batch` is an object.
2. A `batch.reads` that is not an object, or whose `create`/`review`/`repair` value is not a list of strings, rejects the skill: `parseSkillFile` returns null and a WARN `registry-batch-reads-invalid` is emitted with `path` and `value` fields. Absent `reads` → `batchReads: null`, no rejection. Unknown extra keys inside `reads` are ignored.
3. `skill-registry.test.ts` gains: a negative test for a non-object `reads` and for a non-list mode value (skill absent from registry / `getSkillByName` null), and a test that parses the three real SKILL.md files (`write-batch`, `arch-template-build-batch`, `design-compose-batch`) and asserts their `batchReads` mode lists are non-empty string arrays.
4. `bun test ./.claude/hooks/tests/skill-registry.test.ts` passes; `bun run hooks:parity && bun run contracts:verify` passes.

## 3. Read-first

- `.claude/hooks/infrastructure/skill-registry.ts` — `SkillInfo`, `skillInfoFromFrontmatter`, `parseSkillContent`, existing `parse*` helpers (copy their style)
- `.claude/hooks/tests/skill-registry.test.ts` — `writeSkill` fixture helper, `runProbe`/`skillRegistryProbe` pattern, `SkillRegistryProbeReport` shape
- `.claude/skills/write-batch/SKILL.md` frontmatter — the real `batch.reads` block
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `skill-registry.ts`:
  - `export interface BatchReads { create: string[]; review: string[]; repair: string[] }` (or inline type on `SkillInfo`).
  - `parseBatchReads(value: unknown): BatchReads | null | 'invalid'` — distinguish absent (null) from malformed ('invalid') so the caller can reject only malformed. A mode key absent inside `reads` defaults to `[]`; a mode key present must be a list of strings.
  - `skillInfoFromFrontmatter` returns `SkillInfo | null`; on `'invalid'` emit `emit('WARN', 'registry-batch-reads-invalid', 'Skill has invalid batch.reads frontmatter.', { path: registryPath, value: fm.batch?.reads ?? null })` and return null. `parseSkillContent` propagates the null.
  - `SkillInfo.batchReads` field; the frontmatter-error fallback object sets `batchReads: null` (or omits — match how `unitExecution` is handled).
- `skill-registry.test.ts`:
  - Extend `writeSkill` fixture usage: add fixture skills `test-reads-bad-object` (`batch: {parent: x, reads: 5}`) and `test-reads-bad-mode` (`batch: {parent: x, reads: {create: spec_path}}`) to `createFixtureRoot`, extend `SkillRegistryProbeReport` and the probe source with `badReadsObject`/`badReadsMode` (`getSkillByName` results, expected null).
  - New test: parse the three real SKILL.md files directly — `extractFrontmatter` from `../infrastructure/frontmatter-utils` on `path.join(worktreeRoot, '.claude/skills/<name>/SKILL.md')`, assert `fm.batch.reads` exists and each mode is a non-empty list of strings. (Direct file parse, not the fixture probe — the probe runs against the fixture root.)

## 5. Do-not, reasons and exceptions

- Do not change `extractFrontmatter` or any other parser — reuse it.
- Do not validate `batch.reads` for skills without a `batch:` block — `reads` only lives under `batch`.
- Do not add mode-name enforcement beyond the three known modes — unknown keys ignored keeps the contract extensible.
- Do not touch the generators or their tests — brief 4 owns them.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing it.

## 6. Ordered steps

1. Write the new test cases in `skill-registry.test.ts` (fixture skills + probe fields + real-file parse test). Run it — the negative cases fail red (skills still parse). → criteria 3, 4
2. `skill-registry.ts`: `BatchReads`, `parseBatchReads`, `batchReads` field, rejection path. → criteria 1, 2
3. Re-run tests — green. Then the full commands. → criterion 4

Advisory: 2 files, under 15 turns.

## 7. Commands

```
bun test ./.claude/hooks/tests/skill-registry.test.ts
AKROGON_BASE=47d573dcaac224b4b25253973df43212c836afae bash -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

## 8. Done-when, evidence and report

`batchReads` populated and malformed values rejected with WARN; new tests red-then-green; both commands pass. Paste command output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
