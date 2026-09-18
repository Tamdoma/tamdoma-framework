# Brief 3: hook code, schema, templates, docs

## 1. Goal

Implement the parsed-kind contract in the four code surfaces and update the template/schema/docs (plan D1, D5-D11). Lands after briefs 1-2 so the new selftest check passes.

## 2. Numbered acceptance criteria

1. `SkillInfo` carries `argumentKind: 'positional' | 'handoff' | null`; `skillInfoFromFrontmatter` parses `fm['argument-kind']`, emitting `emit('WARN', 'registry-argument-kind-invalid', ...)` naming the skill on missing/invalid and storing `null`; the YAML-fallback object sets `argumentKind: null`.
2. `runSelfTest` gains an `argument_kind_coverage` check that fails when any registered skill has `argumentKind === null`; `bun .claude/hooks/infrastructure/skill-registry.ts selftest` passes on the live tree.
3. `inject-context.ts` prints `## Handoff` + raw handoff text as the first section (before `## Principles`); a malformed JSON handoff exits non-zero via `fail('handoff file malformed: <resolved-path>')`; missing file behavior unchanged.
4. `normalize.ts` parses the handoff only when `getSkillByName(invocation.skillName)?.argumentKind === 'handoff'`; `handoffPath`/`handoff` stay null for positional skills.
5. `handoff-schema.ts` returns allowed for `argumentKind === 'positional'`, blocks with `argument-kind-invalid` for any other non-`handoff` kind, and keeps the existing missing/invalid/schema checks for `handoff`.
6. `posttool-skill.ts` gates `parseHandoff(argsPath)` and `closeSkillDeclaredOutputWindow(argsPath)` on `skill.argumentKind === 'handoff'` and passes `handoffPath: isHandoffSkill ? argsPath : null` to `processVerifiedSkillCompletion`.
7. `skill.schema.yaml` lists `argument-kind` in `required_fields` and declares it `type: enum, values: [positional, handoff]`.
8. `_template/SKILL.md` has `argument-kind: [positional|handoff]` in frontmatter, exactly one `!` line (the inject-context call with `[skill-name]`), and a template-instruction comment that positional skills delete the `!` block and reference `$ARGUMENTS` in the body.
9. `meta-create-skill` `kit/skill-template.md`, `kit/partitioned-skill-template.md`, and `subroutines/phases/whole-skill-default.md` emit `argument-kind: handoff` in generated frontmatter.
10. `invoke-contract.md`, `skill-shape-contract.md`, `orchestrator.md`, `handoff-schema.md`, `.claude/skills/AREA.md` describe the single inject line (which also prints the handoff) and `argument-kind`; no doc still teaches the `cat` line or `${ARGUMENTS#/}`.
11. `inject-context.test.ts` updated: first-section assertions expect `## Handoff`; new test asserts malformed-JSON handoff exits non-zero naming the path.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/argument-kind/argument-kind-frontmatter/plan.md` (D1, D5-D11, N2-N4)
- `.claude/hooks/infrastructure/skill-registry.ts` — `SkillInfo` :17, `parseSkillOutputType` pattern :140, `skillInfoFromFrontmatter` :177, fallback :207, `runSelfTest` :373.
- `.claude/skills/_shared/scripts/inject-context.ts` — handoff read :67-68, `section()` :141, `sections.join` :186.
- `.claude/hooks/infrastructure/enforcement/normalize.ts` — Skill case :64-74.
- `.claude/hooks/infrastructure/enforcement/rules/handoff-schema.ts` — :33-46; copy `getSkillByName` import style from `rules/context-embed.ts:25`.
- `.claude/hooks/posttool/posttool-skill.ts` — :480-489, :513.
- `.claude/schemas/skill.schema.yaml` — `required_fields` :5, `lane` enum :175.
- `.claude/skills/_template/SKILL.md` — `!` lines :137,140.
- `.claude/hooks/tests/inject-context.test.ts` — `titles[0]` assertions.
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `skill-registry.ts`: add `export type SkillArgumentKind = 'positional' | 'handoff'`; `argumentKind: SkillArgumentKind | null` on `SkillInfo`; `parseArgumentKind(value: unknown): SkillArgumentKind | null` mirroring `parseSkillOutputType`; in `skillInfoFromFrontmatter`, `const argumentKind = parseArgumentKind(fm['argument-kind']); if (argumentKind === null) emit('WARN', 'registry-argument-kind-invalid', 'Skill has missing or invalid argument-kind frontmatter.', { path: registryPath, value: fm['argument-kind'] ?? null });`; fallback object gets `argumentKind: null`; new selftest block after `manifest_loading` asserting `registry.skills.every(s => s.argumentKind !== null)`.
- `inject-context.ts`: capture `const handoffText = readFileSync(handoffPath, 'utf8');` then `const handoff = (() => { try { return JSON.parse(handoffText) } catch { fail(`handoff file malformed: ${handoffPath}`) } })()`; after all sections are built, `sections.unshift(`## Handoff\n\n${handoffText.trim()}\n`)`.
- `normalize.ts`: in the Skill case, wrap the handoff-parse block in `if (getSkillByName(invocation.skillName)?.argumentKind === 'handoff' && invocation.handoffPath) { ... }` — wait, keep it simple: `const skill = getSkillByName(invocation.skillName); if (skill?.argumentKind === 'handoff' && invocation.handoffPath) { existing parse }`. `getSkillByName` is already imported.
- `handoff-schema.ts`: import `getSkillByName` from `'../../skill-registry'`; after the `isTamdomaSkill` gate and inside `invocation.tool === 'Skill'`: `const kind = getSkillByName(invocation.skillName)?.argumentKind; if (kind === 'positional') return result; if (kind !== 'handoff') { pushBlock(result, 'argument-kind-invalid', `Skill ${invocation.skillName} has missing or invalid argument-kind frontmatter.`, { skill: invocation.skillName || '' }); return result; }` then the existing checks.
- `posttool-skill.ts`: `const isHandoffSkill = skill.argumentKind === 'handoff';` then `const handoff = isHandoffSkill ? parseHandoff(argsPath) : null;` and `if (isHandoffSkill) closeSkillDeclaredOutputWindow(argsPath);` and `handoffPath: isHandoffSkill ? argsPath : null` at the completion call.
- `skill.schema.yaml`: `argument-kind` in `required_fields`; field entry `type: enum, values: [positional, handoff]` with a one-line description.
- `_template/SKILL.md`: frontmatter `argument-kind: [positional|handoff]` with a comment `positional = name/flag/no args, handoff = handoff JSON path`; replace the two `!` lines with the single inject line; add a `<!-- positional skills: delete the ! line above and reference $ARGUMENTS in the body -->` comment.
- `meta-create-skill` templates: add `argument-kind: handoff` to emitted frontmatter in the three files.
- Docs: `invoke-contract.md` (:10, :124, :128), `skill-shape-contract.md` (:79), `orchestrator.md` (:9), `handoff-schema.md` (:100), `.claude/skills/AREA.md` (:17) — describe: handoff skills carry one `!` line running inject-context on bare `$ARGUMENTS`, which prints the handoff then the context sections; positional skills carry no `!` lines and read `$ARGUMENTS` in the body; `argument-kind` frontmatter declares which.
- `inject-context.test.ts`: change the two `titles[0] === '## Principles'` assertions to `## Handoff`; add a test writing a malformed JSON handoff file asserting non-zero exit and stderr naming the file.

## 5. Do-not, reasons and exceptions

- No `|| true`, no file-existence inference, no extra shell lines — foreclosed by the taken design.
- Do not change `resolveSkillPath`, `isTamdomaSkill`, or the handoff-schema block codes `handoff-missing`/`handoff-invalid`/`handoff-schema-invalid` — existing tests pin them.
- Do not touch SKILL.md skill files, test fixtures, or checksums — other units own them; checksums regenerate last.
- Do not add `argument-kind` to `NormalizedInvocation` — rules re-look it up via `getSkillByName` (TTL-cached); widening the type ripples into fixtures.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

Restated: only the listed files, no foreclosed machinery, no interface widening; conflicts come back as a mismatch.

## 6. Ordered steps

1. `inject-context.test.ts` first (red): update first-section assertions and add the malformed-file test; run `bun test ./.claude/hooks/tests/inject-context.test.ts` — expect red.
2. `inject-context.ts` (green): handoff text capture, malformed fail, unshift; rerun — expect green.
3. `skill-registry.ts`: type, field, parse, WARN, fallback, selftest check. Run `bun .claude/hooks/infrastructure/skill-registry.ts selftest` — green (all skills carry the field after briefs 1-2).
4. `normalize.ts`, `handoff-schema.ts`, `posttool-skill.ts`.
5. `skill.schema.yaml`, `_template/SKILL.md`, `meta-create-skill` templates.
6. Docs.
7. `bun run hooks:typecheck`.
8. Run the commands in section 7.

Advisory size: ~15 files, under 60 turns.

## 7. Commands

```bash
cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/argument-kind-frontmatter
export AKROGON_BASE=3f7b9b6eab1661b2a842b57060cb9ba8c6fa2b65
bun run hooks:parity && bun run contracts:verify
bun test ./.claude/hooks/tests/inject-context.test.ts
bun run hooks:typecheck
bun .claude/hooks/infrastructure/skill-registry.ts selftest
```

## 8. Done-when, evidence and report

All criteria green: registry parses and selftests the field, inject-context prints handoff first with strict failures, the three hook surfaces branch on kind, schema/template/docs updated, inject-context tests green, typecheck/parity/contracts green.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
