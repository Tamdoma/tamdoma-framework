# Implementation report: argument-kind-frontmatter

Static `argument-kind: positional | handoff` frontmatter on all 80 registered skills, parsed once at the registry, replacing the `${ARGUMENTS#/}` `cat` + inject-context `!`-line machinery (GitHub #6/#10/#11).

Base: `3f7b9b6eab1661b2a842b57060cb9ba8c6fa2b65`
Head: `efa10b2bbb1e7a464a59e9f58d5aa4255b749a65`

## Changed files and reasons

### Hook code (plan D1, D5–D8)

- `.claude/hooks/infrastructure/skill-registry.ts` — `SkillArgumentKind` type, `SkillInfo.argumentKind` field, `parseArgumentKind`, `registry-argument-kind-invalid` WARN on missing/invalid, `argument_kind_coverage` selftest check (fails if any registered skill lacks the field).
- `.claude/skills/_shared/scripts/inject-context.ts` — prints `## Handoff` + raw handoff text as the first section; malformed JSON exits non-zero via `fail('handoff file malformed: <path>')`.
- `.claude/hooks/infrastructure/enforcement/normalize.ts` — handoff parse only when `getSkillByName(...)?.argumentKind === 'handoff'`; `handoffPath`/`handoff` stay null for positional.
- `.claude/hooks/infrastructure/enforcement/rules/handoff-schema.ts` — early-allow for positional, `argument-kind-invalid` block for missing/invalid kind (resolves via `skillName || skillNameFromText`), existing handoff checks unchanged for handoff kind.
- `.claude/hooks/posttool/posttool-skill.ts` — `parseHandoff`/`closeSkillDeclaredOutputWindow` gated on `argumentKind === 'handoff'`; `handoffPath` null for positional in `processVerifiedSkillCompletion` (signature widened to `string | null`).

### Skill files (plan D2–D4)

- 58 handoff SKILL.md: `argument-kind: handoff` + exactly one `!` line `bun .../inject-context.ts <name> "$ARGUMENTS"` (the `cat` line deleted).
- 22 positional SKILL.md (incl. `_shared/test-fork-probe`): `argument-kind: positional`, both `!` lines deleted, body references `$ARGUMENTS` (arg-consuming skills at the input step; no-arg skills with an explicit empty-args sentence).

### Schema, templates, docs (plan D9–D11)

- `.claude/schemas/skill.schema.yaml` — `argument-kind` in `required_fields`, enum `[positional, handoff]`.
- `.claude/skills/_template/SKILL.md` — `argument-kind: [positional|handoff]`, single inject `!` line, comment for positional skills.
- `meta-create-skill` kit templates + `whole-skill-default.md` — generated frontmatter emits `argument-kind: handoff`.
- `invoke-contract.md`, `skill-shape-contract.md`, `orchestrator.md`, `handoff-schema.md`, `.claude/skills/AREA.md` — single-inject contract + `argument-kind` documented.

### Tests (plan D12)

- `inject-context.test.ts` — first-section assertions → `## Handoff`; new malformed-JSON test.
- `skill-registry.test.ts` — `writeSkill` kind param, kind fixtures, parse coverage (handoff/positional/null/null).
- `skill-invocation-guard.test.ts` — positional-no-args allowed; invalid kind blocks `argument-kind-invalid`.
- `pretool-skill-baseline.json` — `allowed_positional_no_args` case.
- `verification-gates.test.ts` — pinned call string updated to the gated `handoffPath` expression.
- ~15 fixture files — SKILL.md writers gained `argument-kind` (malformed-YAML fixture untouched).

## Commands run

```bash
export AKROGON_BASE=3f7b9b6eab1661b2a842b57060cb9ba8c6fa2b65
bun test --isolate ./.claude/hooks/tests   # 1446 pass, 0 fail
bun run hooks:typecheck                  # clean
bun run hooks:parity                     # 14 pass, 0 fail
bun run contracts:verify                 # ok (pre-existing warnings only)
bun .claude/hooks/infrastructure/skill-registry.ts selftest  # 4/4 (80 skills declare argument-kind)
bun .claude/hooks/scripts/generate-checksums.ts            # 212 checksums
```

Grep gates: zero `ARGUMENTS#/` in any SKILL.md (only `_shared/scripts/replay-injection.sh`, real bash); 59 files with `!` lines all have exactly 1 (58 handoff + `_template`); all 22 positional have 0.

## Live acceptance matrix (criterion 5)

Scratch consumer `/tmp/argument-kind-acceptance/` with verbatim `.claude/` copy, `claude` 2.1.276, 8 runs — all PASS (detail in `implementation/report-5.md`, evidence under `/tmp/argument-kind-acceptance/evidence/`):

- `/command` empty positional (`/admin-satellite-help`): body runs, no `!`-line error.
- `/command` name positional (`/admin-activate-workspace website`): name reached body, ACTIVATED.
- Skill lane repo-relative + marker-rooted handoff (`test-verify`): `## Handoff` first, no `Is a directory`.
- Missing handoff: `/command` → `handoff file missing: <path>`; Skill lane → `handoff-invalid` block.
- Malformed handoff: `/command` → `handoff file malformed: <path>`; Skill lane → `handoff-invalid` block.

## Known limitations

- `admin-bootstrap-operator-ds` bare invocation stays blocked (`handoff-missing`) — static kind can't express "optional handoff" (recorded in plan).
- `/command` invalid-handoff errors surface only in stream-json verbose (`local-command-stderr`) — host behavior.
- S3/S4 Skill-lane runs captured startup evidence before model timeout; scratch has no build artifacts so the skill can't complete there — substitution and injection proven.

## Unverified criteria

None.
