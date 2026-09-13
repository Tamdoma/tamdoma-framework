# Report 1: schema, parser, validator, skill routes

## Changed files and reasons

- `.claude/schemas/blueprint.schema.yaml` — added optional `repairs_with` string field to phase items (criterion 1).
- `.claude/hooks/infrastructure/phase-actor.ts` — added `repairs_with?: string` to `ParsedPhase`; `normalizePhase` populates it via `optionalString` (criterion 2).
- `.claude/hooks/validation/validate-handoff-schema.ts` — widened `skillMatches` in `resolveBlueprintPhase` to accept `candidate.repairs_with === h.skill`; `skill-not-allowed-in-phase` retained for true mismatches (criterion 3).
- `.claude/skills/write-content/SKILL.md` — added `prep: [prep/init-manifest, prep/extract-unit-specs]` and `finalize: [finalize/sync-manifest]` routes (criterion 4).
- `.claude/skills/write-content/subroutines/finalize/sync-manifest.md` — new subroutine; frontmatter copied from `design-create-compositions/subroutines/finalize/composition-validator.md` shape, `inputs.required` carries `manifest_path`; body runs `_shared/scripts/sync-manifest.sh <manifest_path>` and reports per-unit status counts (criterion 7).
- `.claude/skills/design-create-compositions/SKILL.md` — added `finalize: [finalize/composition-validator]` route (criterion 5).
- `.claude/skills/dev-build-astro/SKILL.md` — added `data-extraction-prep`, `data-extraction-finalize`, `page-assembly-prep`, `page-assembly-finalize`, `apply-change` routes; all five referenced subroutine files verified present on disk (criterion 6).

## Tests run

- `AKROGON_BASE=8e08c59d1c047aedc339a54f18e282d54d8af3cf bun run hooks:parity` — 35 pass, 0 fail, exit 0.
- `bun run contracts:verify` — `contracts: ok`, exit 0 (pre-existing warnings on `test-audit-backlink-portfolio` outputs_written shape, untouched files).
- `bun test --isolate ./.claude/hooks/tests/phase-actor.test.ts ./.claude/hooks/tests/handoff-schema-delta.test.ts` — 66 pass, 0 fail.
- `bun run hooks:typecheck` — could not run: `tsc: command not found` (no node_modules in this worktree).

## Known limitations

- `bun test` without `--isolate` on the two targeted test files fails with ENOENT on `/tmp/phase-actor-*/.claude/schemas/operator-invariant.schema.yaml` — a cross-test temp-dir leak in the harness, unrelated to this diff; the project's own scripts use `--isolate`, under which all tests pass.
- `hooks:typecheck` unavailable in this worktree (no installed dependencies); type safety of the parser change relies on the existing `optionalString` helper signature.

## Unverified criteria

- None. Criterion 2's typecheck verification was advisory ("if quick"); the field is populated through the same helper as `route`, and the targeted tests exercise `normalizePhase`.
