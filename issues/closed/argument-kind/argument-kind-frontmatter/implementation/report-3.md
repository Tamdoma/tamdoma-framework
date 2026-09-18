# Report 3: hook code, schema, templates, docs

## Status

All criteria green: registry parses and selftests the field, inject-context prints handoff first with strict failures, the three hook surfaces branch on kind, schema/template/docs updated, inject-context tests green, typecheck/parity/contracts green.

## Changed files and reasons

- `.claude/hooks/infrastructure/skill-registry.ts`: added `SkillArgumentKind`, `SkillInfo.argumentKind`, `parseArgumentKind`, WARN `registry-argument-kind-invalid` on missing/invalid, fallback `null`, selftest `argument_kind_coverage`.
- `.claude/skills/_shared/scripts/inject-context.ts`: capture `handoffText`, fail `handoff file malformed: <path>` on bad JSON, `sections.unshift` `## Handoff` first.
- `.claude/hooks/tests/inject-context.test.ts`: first-section assertions to `## Handoff`, new malformed-file test naming path.
- `.claude/hooks/infrastructure/enforcement/normalize.ts`: set/parse handoff only when `argumentKind === 'handoff'`; positional stays null.
- `.claude/hooks/infrastructure/enforcement/rules/handoff-schema.ts`: positional returns allowed, non-handoff blocks `argument-kind-invalid`, handoff keeps existing checks.
- `.claude/hooks/posttool/posttool-skill.ts`: gate `parseHandoff`/`closeSkillDeclaredOutputWindow` on `isHandoffSkill`, pass `handoffPath: isHandoffSkill ? argsPath : null`; widened `SkillCompletionInput.handoffPath` to `string | null`.
- `.claude/schemas/skill.schema.yaml`: `argument-kind` in `required_fields`, enum `[positional, handoff]`.
- `.claude/skills/_template/SKILL.md`: frontmatter placeholder + comment, single inject `!` line, positional-delete comment.
- `.claude/skills/meta-create-skill/kit/skill-template.md`: emit `argument-kind: handoff`.
- `.claude/skills/meta-create-skill/kit/partitioned-skill-template.md`: emit `argument-kind: handoff`.
- `.claude/skills/meta-create-skill/subroutines/phases/whole-skill-default.md`: emit `argument-kind: handoff`.
- `.claude/workflow/orchestrator/invoke-contract.md`: single inject line printing handoff, `argument-kind`, no cat/${ARGUMENTS#/}.
- `.claude/workflow/skill-shape-contract.md`: single inject line printing handoff, `argument-kind`, positional no `!` lines.
- `.claude/workflow/orchestrator.md`: single inject line printing handoff, `argument-kind`, positional no `!` lines.
- `.claude/workflow/orchestrator/handoff-schema.md`: single `!` line on bare `$ARGUMENTS`, handoff-first, malformed failure.
- `.claude/skills/AREA.md`: inject-context line updated for handoff-first and `argument-kind`.

## Tests run

- `bun test ./.claude/hooks/tests/inject-context.test.ts`: 13 pass, 0 fail (red before fix: 10 pass, 3 fail).
- `bun .claude/hooks/infrastructure/skill-registry.ts selftest`: 4 pass, 0 fail (80 skills declare argument-kind).
- `bun run hooks:typecheck`: pass.
- `bun run hooks:parity`: 13 pass, 0 fail.
- `bun run contracts:verify`: ok (pre-existing warns only).
- Grep gates: zero `ARGUMENTS#/` and zero backticked cat in the five docs; template has exactly one `^!` line.

## Known limitations

None known for this unit. Leaf open limitation unchanged: `admin-bootstrap-operator-ds` stays `handoff` so bare invocation remains blocked.

## Unverified criteria

None.
