# Brief 1: unit-execution lane test (red)

## 1. Goal

Create `.claude/hooks/tests/unit-execution-lanes.test.ts` proving every skill's `unit_execution` path patterns are admitted by `decideSpecPath`. Plan D6, acceptance criterion 4.

## 2. Acceptance criteria

1. The test file exists, parses every `.claude/skills/*/SKILL.md`, and for each skill whose frontmatter has a `unit_execution` object with string pattern fields, asserts `decideSpecPath` allows the substituted path.
2. `spec_path_pattern` is treated as a directory root: a child file `unit-1.yaml` is appended before submission (a bare directory is rejected by `decideSpecPath`).
3. Placeholder substitution: `[workspace]`→`website`, `[project]`→`site`, `[output_path]`→the skill's deliverable directory, any other `[token]`→`sample`.
4. `[output_path]` resolution order: (a) explicit per-skill map constant `OUTPUT_PATH_BY_SKILL`, (b) the skill's `produces[].output_path_pattern` with placeholders substituted, taking `dirname` when the pattern names a file (no trailing slash), (c) `/.spec/workspaces/website/deliverables/<category>/<skill-name>/site/` where category comes from a local prefix map `admin→administration, arch→architecture, cast→broadcasting, design→design, dev→development, meta→meta, test→testing, write→writing` (the validator's `PREFIX_TO_CATEGORY` is not exported — do not modify the validator to export it).
5. `OUTPUT_PATH_BY_SKILL` seeds: `design-create-components` → `/.spec/workspaces/website/deliverables/design/components/site/`; `design-create-mockup` → `/.spec/workspaces/website/deliverables/design/mockups/site/`; `test-audit-deliverable` → `/.spec/workspaces/website/deliverables/testing/qa-reports/site/`; `test-audit-technical-seo` → `/.spec/workspaces/website/deliverables/testing/technical-seo/site/`; `write-content` → `/.spec/workspaces/website/deliverables/writing/pages/site/`; `arch-create-wireframe` → `/.spec/workspaces/website/deliverables/architecture/wireframes/site/`; `design-create-compositions` → `/.spec/workspaces/website/deliverables/design/compositions/site/`.
6. `_template/SKILL.md` is skipped: its `unit_execution` block is commented out, so `extractFrontmatter` yields no `unit_execution` — skip on absent or non-object `unit_execution`, not by name.
7. Workspace detection: if the substituted path starts with `/.spec/workspaces/` (or `.spec/workspaces/`), call `decideSpecPath(normalized, 'website')`; otherwise `decideSpecPath(normalized, null)`. Normalize with `normalizePath` from `../validation/validate-spec-path` first (it strips the leading slash and returns the `.spec/...` form); skip a pattern that normalizes to null.
8. No exclusion list. The test must FAIL on the current tree (three skills declare project-level manifest/batch paths) — capture that red output.

## 3. Read-first

- `.claude/hooks/tests/write-lane-reachability.test.ts` — import style, `decideSpecPath` usage (`:30`, `:263-267`)
- `.claude/hooks/tests/blueprint-phase-split.test.ts` — `extractFrontmatter` usage (`:16`, `:65`)
- `.claude/hooks/validation/validate-spec-path.ts` — `decideSpecPath` `:584`, `normalizePath` `:381`
- `.claude/hooks/infrastructure/frontmatter-utils.ts` — `extractFrontmatter` signature
- `.claude/skills/write-content/SKILL.md` `:171-190`, `.claude/skills/design-create-compositions/SKILL.md` `:34-42` — pattern shapes
- `ponytail.md` in the implement-issue skill folder

## 4. Change list and needed interfaces

One new file: `.claude/hooks/tests/unit-execution-lanes.test.ts`.

Interfaces: `extractFrontmatter(content: string)` returns frontmatter object or error (check `isFrontmatterError`). `normalizePath(filePath: string): string | null`. `decideSpecPath(normalized: string, workspace: string | null): { allowed: boolean; message: string }`. Skill dirs: `fs.readdirSync('.claude/skills')` filtered to directories containing `SKILL.md`. Use `bun:test` (`test`, `expect`), `path.resolve(__dirname, '../../..')` for repo root — same as `write-lane-reachability.test.ts:9`.

## 5. Do-not

- Do not edit `validate-spec-path.ts` or any file outside the new test — the red state is the deliverable; fixing the skills is brief-2.
- Do not create a temp project root or copy `.claude` — `decideSpecPath` is pure and `loadKnownAgents` reads the live `orchestrator.md`; the test runs against the real tree.
- Do not add exclusions or per-skill skips beyond the absent-`unit_execution` skip.
- Mismatch: return evidence to B instead of changing scope; exception is a revised brief from B.

## 6. Ordered steps

1. Write the test file per criteria 1-7. (~1 file, ~6 turns)
2. Run `bun test ./.claude/hooks/tests/unit-execution-lanes.test.ts` — expect FAIL naming the three project-level patterns. Paste output.
3. Run the changed-test command (section 7) — expect pass (parity/contracts unaffected by a new test file; if it fails, paste output and report).

## 7. Commands

```
bun test ./.claude/hooks/tests/unit-execution-lanes.test.ts
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```
with `AKROGON_BASE=1b033431059ad5a9fb4ff483c9bf68164ba5acec`.

## 8. Done-when, evidence and report

Test file exists; red output pasted showing exactly the three failing skills; changed-test command output pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
