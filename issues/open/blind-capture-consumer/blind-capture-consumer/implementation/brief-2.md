# Brief 2: backlink seedTechPack runs the driver-side script

## 1. Goal

Plan D5 (seedTechPack coupling): the capture-side `seedTechPack` in `capture-audit.ts` runs the framework's own `build-slice-technical-pack.ts` instead of the consumer's copy, since `.claude/hooks/tests/fixtures` is now excluded from every consumer. Criterion 3 (seedTechPack).

## 2. Acceptance criteria

1. `seedTechPack` is exported from `capture-audit.ts` and spawns `bun <driver-side build-slice-technical-pack.ts> <consumer.root>` where the script path resolves under the driver's checkout `ROOT` (`path.join(ROOT, '.claude', 'hooks', 'tests', 'fixtures', 'backlink-audit-spine', 'scripts', 'build-slice-technical-pack.ts')`), keeping `env: scriptEnv(consumer)` and the existing failure handling.
2. The file's trailing `await main()` runs only under `if (import.meta.main)`, so importing the module has no side effects.
3. The committed test passes: `bun test --isolate ./.claude/hooks/tests/backlink-capture-seeds.test.ts` exits 0 — a scratch consumer with no `.claude` tree gets a real pack (`findings_sha256` 64-hex, `findings.json` under `.spec/shared/deliverables/seo/technical-seo-audit/fixture-heating.test/` with a `page_inventory`).

## 3. Read-first list

- `.claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts` — `seedTechPack` at ~line 194, `SLICE`/`ROOT` constants, trailing `await main()` at the file end.
- `.claude/hooks/tests/fixtures/backlink-audit-spine/scripts/build-slice-technical-pack.ts` — resolves `ROOT`/`EXPORT_DIR`/`MAPPER` from `import.meta.dir`; takes `<workspaceRoot>` as argv.
- `.claude/hooks/tests/backlink-capture-seeds.test.ts` — the test to satisfy.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths (this unit only):

- `.claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts`

Wave/commit records: wave 2, no unmet prerequisites (the shared exclusion list landed in wave 1), no shared test resource, worker worktree created at the leaf's committed HEAD `c4e958db8c`.

Edits:

1. `function seedTechPack(` → `export function seedTechPack(`.
2. Inside it: the spawn's first argv entry changes from `path.join(consumer.root, '.claude', 'hooks', 'tests', 'fixtures', 'backlink-audit-spine', 'scripts', 'build-slice-technical-pack.ts')` to `path.join(ROOT, '.claude', 'hooks', 'tests', 'fixtures', 'backlink-audit-spine', 'scripts', 'build-slice-technical-pack.ts')`. Keep `{ cwd: consumer.root, env: scriptEnv(consumer), encoding: "utf8" }` and the failure `fail(...)`; keep the `TechPackSeed` return parse. Adjust the comment above it so it says the consumer's fixture tree is excluded and the driver-side script proves the same committed bytes (one comment block, no new files).
3. The last line `await main();` → `if (import.meta.main) await main();`.

## 5. Do-not, reasons and exceptions

- Do not touch `build-slice-technical-pack.ts`, `SLICE` seeding, `seedPriorRun`, `promotePriorRun` or the test file.
- Do not add new exports beyond `seedTechPack`; other internals stay private.
- Do not change `argv` parsing or `CASE` selection; only the `import.meta.main` guard wraps the `main()` invocation.
- Return a mismatch with evidence to A instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Never run any `git stash` subcommand; to set work aside commit it as WIP, then `git reset --soft c4e958db8c` and make the one returned commit.

## 6. Ordered steps

1. Edit `capture-audit.ts` per section 4 (criteria 1–2).
2. Run the targeted test; green (criterion 3).
3. Commit all changes as ONE commit.

Advisory size: 1 file, under 8 turns.

## 7. Commands

- `bun install --frozen-lockfile --backend=copyfile` (once, in the worktree)
- `akrogon run-check --name u2-backlink-seeds -- bun test --isolate ./.claude/hooks/tests/backlink-capture-seeds.test.ts`

Cite the printed `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

The test exits 0; one commit on the worktree HEAD. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
