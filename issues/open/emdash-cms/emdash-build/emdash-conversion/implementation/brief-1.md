# Brief U1: skill scaffold and registration (emdash-conversion)

## 1. Goal

Create the `dev-build-emdash` skill shell and register it everywhere plan D7 names, plus the one-line `loadAnalyticsHeaders` export overlap (D11). Plan decisions: D1, D7, D10, D11. No scripts yet; later units fill `scripts/` and `test/fixture/`.

## 2. Numbered acceptance criteria

1. `.claude/skills/dev-build-emdash/SKILL.md` exists with frontmatter `name: dev-build-emdash`, `_schema_version: "3.0.1"`, `lane: script`, `argument-kind: handoff`, inputs `project_path`, `workspace`, `project`, `deploy_config_path`, `composition_maps_path`, `analytics_config_path`, optional `redirect_map_path` and `offer_slug`, routes `convert`, `import`, `targeted/apply-change`, and `produces` keys `conversion-receipt`, `import-receipt`, `page-entry-map.json` under `/.spec/workspaces/[workspace]/deliverables/development/emdash/[project]/`.
2. `subroutines/convert.md` calls `write-profile`, `build-seed`, `fill-local`, `crawl-compare`, `run-gates`, `export` in order and halts on the first non-zero exit. `subroutines/import.md` calls `import.ts` and halts on non-zero. The `targeted/apply-change` route doc reruns `convert` from changed `src/data` before import and halts `IMPORTED_USE_UPDATE_MODE` after an import receipt exists.
3. `kit/quickref.md` lists all scripts and every failure code: `ENV_MISSING`, `BRAND_FILE_MISSING`, `DATA_IMPORT_REMAINS`, `MIDDLEWARE_EXISTS`, `SEED_OPTION_NOT_STRING`, `IMAGE_TOO_LARGE`, `REDIRECT_LOOP`, `REDIRECT_CHAIN`, `REDIRECT_DUPLICATE_SOURCE`, `LOSSY_MARKDOWN`, `METADATA_IN_CONTENT`, `BLOCK_RENDERER_MISSING`, `ROLE_UNMAPPED`, `MANIFEST_COLLECTION_MISSING`, `COMPARE_MISMATCH`, `TEXT_NOT_ON_STATIC`, `SITEMAP_COLLECTION_COUNT_MISMATCH`, `SITEMAP_COLLECTION_ROUTE_SERVED`, `LOGO_CONTRAST_LOW`, `TARGET_NOT_EMPTY`, `PRINCIPAL_UNMAPPED`, `IMPORT_BLOCKED`, `IMPORT_NOT_VERIFIED`, `ENTRY_ID_MISSING`, `IMPORTED_USE_UPDATE_MODE`.
4. `verification-gates.json` lists `default-404`, `markdown-leak-dist`, `h1-meta-content`, `page-map`, `archetype-intent`, `nav-closure`, `schema-conformance`, `consent-lifecycle`, `analytics-id-presence`, `data-granularity` pointing at `../dev-build-astro/scripts/<gate>.js` with `--dist-dir dist-emdash`, plus `sitemap-shape` with `--runtime emdash`, `motion-coverage` on `src/`, `script-execution` through `scripts/gate-script-execution.ts`, `emdash-seed`, `emdash-queries`, and `emdash-compare` through `scripts/verify-emdash-compare.ts`. No `architecture-compliance`, `composition-coverage`, `mockup-prefix`. Gate script paths resolve relative to the skill dir; record this convention in the report for the run-gates unit.
5. `package.json` gains `test:emdash-conversion` (`bun test ./.claude/skills/dev-build-emdash/test/`), `test:e2e:emdash-conversion` (playwright headless, `--trace=on`, no video, output under the skill test dir), `spine:emdash` (`bun .claude/skills/dev-build-emdash/scripts/spine.ts`).
6. `workflow/skill-dependencies.yaml` regenerated via `bun run generate:deps` (never hand-edited); `hooks/tests/skill-effort-pins.test.ts` unpinned list gains the skill; `.claude/docs/llm-context.md` gains one `dev/` catalog row; `contracts-verify.ts` `SCRIPT_LANE_SKILLS` gains `dev-build-emdash`.
7. `deploy-core.ts` differs only by the `export` keyword on the `loadAnalyticsHeaders` declaration line. `test/overlap-deploy-core.test.ts` strips that one `export` token, hashes the rest, and compares to a committed constant.
8. `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run contracts:verify` pass.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Plan read-first paths, especially `.claude/skills/dev-build-redirects/SKILL.md` (copy this frontmatter shape), `.claude/skills/dev-build-astro/verification-gates.json` (copy gate entry shape), `.claude/hooks/tests/skill-effort-pins.test.ts` (how pins scan), `.claude/workflow/scripts/contracts-verify.ts` (lane + contract rules), `.claude/hooks/scripts/scan-skill-shape.ts` (shape rules)
- One existing `targeted/` route doc in the repo to copy (find via grep for `targeted/` under `.claude/skills/*/subroutines/` or `routes:`)

## 4. Change list and needed interfaces

Owned paths (no other unit touches these): `.claude/skills/dev-build-emdash/SKILL.md`, `subroutines/`, `kit/quickref.md`, `verification-gates.json`, `test/overlap-deploy-core.test.ts`, `package.json`, `.claude/workflow/skill-dependencies.yaml`, `.claude/hooks/tests/skill-effort-pins.test.ts`, `.claude/docs/llm-context.md`, `.claude/workflow/scripts/contracts-verify.ts`, `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (one line only).
Landed prerequisites: none. Consumed output: none. Shared resources: none (later units read your `verification-gates.json` and package scripts).

## 5. Do-not, reasons and exceptions

- Do not write any `scripts/*.ts` or fixture files; later units own them, and stubs would collide on cherry-pick. Exception: none.
- Do not hand-edit `skill-dependencies.yaml`; it is generated and a hand edit breaks regeneration. Exception: none, run `generate:deps`.
- Do not change any other line of `deploy-core.ts`; L4 owns that file and the overlap test must pin exactly one line. Exception: none.
- Do not add a root `emdash` dependency; the build-seed unit owns IN3. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: no scripts, no fixtures, generated files via generators, one-line overlap only, no new deps; mismatches come back to A.

## 6. Ordered steps

1. `bun install` in the worktree; read the shape scanner and pins test to learn exact frontmatter/pin rules (C8).
2. Write `SKILL.md` + `subroutines/` + `targeted/apply-change` route + `kit/quickref.md` (C2, C3).
3. Write `verification-gates.json` (C4).
4. Registration edits + `bun run generate:deps` (C5, C6).
5. One-line `deploy-core.ts` edit + overlap test with committed hash (C7). Derive the test first: write it to fail on a second planted diff, then remove the plant.
6. Run section 7 command plus `bun run skills:scan --json` and the overlap test; grep for other skill enumerations that must include the new skill (e.g. skill-name lists, counts) and update them (C8).
Advisory size: about 12 files, under 30 turns.

## 7. Commands

```sh
export AKROGON_BASE=3ba38d7d8c563f033026a14cf6dba91110c9dcc7
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-8 hold with pasted results for the section 7 command, `skills:scan --json`, `hooks:typecheck`, and the overlap test. Commit only owned paths; return the commit ID. Record the gate-path resolution convention for the run-gates unit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
