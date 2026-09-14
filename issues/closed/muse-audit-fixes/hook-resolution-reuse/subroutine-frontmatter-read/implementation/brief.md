# Implementation brief: subroutine-frontmatter-read

## 1. Goal

Extract one `readSubroutineFrontmatter` in `.claude/hooks/infrastructure/subroutine-registry.ts` and make the inputs/outputs loaders thin field extractors over it, per plan decisions D1-D6. Behavior is preserved exactly: same warn strings, same returned statuses.

## 2. Acceptance criteria

1. `readSubroutineFrontmatter(skillName, subroutineId)` returns a discriminated union: `file-missing` | `no-frontmatter` | `frontmatter-unparseable` (error) | `read-failed` (error) | `ok` (frontmatter). It is the only place existsSync/readFileSync/extractFrontmatter/isFrontmatterError/try-catch appear for subroutine frontmatter reads.
2. `loadSubroutineOutputsWrittenResult` keeps its public statuses: `file-missing`->`file-missing`; `no-frontmatter`->`absent`; `frontmatter-unparseable`->`frontmatter-unparseable` (same error); `read-failed`->`frontmatter-unparseable` with the thrown message; `ok` without `outputs_written`->`absent`; `ok` with non-array `outputs_written`->`frontmatter-unparseable` `'outputs_written must be an array'`; `ok` with array->`present` with entries.
3. `loadSubroutineInputs` warns byte-for-byte `[validate-handoff-schema] Could not parse subroutine frontmatter for ${skillName}/${subroutineId}: ${fm._error}` on parse error and `[validate-handoff-schema] Could not load subroutine inputs for ${skillName}/${subroutineId}: ${(e as Error).message}` on read failure; returns null for file-missing, no-frontmatter, and absent/non-object `inputs` with no warn.
4. New `.claude/hooks/tests/subroutine-registry.test.ts` asserts five cases per loader (missing file, no frontmatter, malformed YAML, missing field, read throw) plus present-case pass-through; warn strings and statuses equal pre-change values.
5. `bun test ./.claude/hooks/tests/subroutine-registry.test.ts` green; handoff-resolver, validate-handoff-schema, parallel-execution-mandate, extension-verify-gates test files pass unedited.
6. `.claude/hooks/checksums.json` regenerated as the last write, covering both touched files.

## 3. Read-first

- `.claude/hooks/infrastructure/subroutine-registry.ts` (target; both loaders at the bottom)
- `.claude/hooks/infrastructure/frontmatter-utils.ts` (`extractFrontmatter`, `isFrontmatterError`, `Frontmatter` type via `../types`)
- `.claude/hooks/tests/harness/temp-project-root.ts` (`createTempProjectRoot` sets `CLAUDE_PROJECT_DIR`)
- `.claude/hooks/tests/handoff-resolver.test.ts` lines 1-30 (pattern: create temp root, then `require` the module under test)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `subroutine-registry.ts`: add exported type `SubroutineFrontmatterRead` and `readSubroutineFrontmatter`; rewrite `loadSubroutineOutputsWrittenResult` and `loadSubroutineInputs` as extractors. No signature changes anywhere; `SubroutineOutputsWrittenResult` unchanged.

```ts
export type SubroutineFrontmatterRead =
  | { status: 'file-missing'; path: string }
  | { status: 'no-frontmatter'; path: string }
  | { status: 'frontmatter-unparseable'; path: string; error: string }
  | { status: 'read-failed'; path: string; error: string }
  | { status: 'ok'; path: string; frontmatter: Frontmatter };
```

- `tests/subroutine-registry.test.ts` (new): `createTempProjectRoot('subroutine-registry-')` at module top before requiring `../infrastructure/subroutine-registry`; write fixtures under `<root>/.claude/skills/test-skill/subroutines/`:
  - `no-fm.md`: body only, no `---` fence
  - `bad-yaml.md`: `---\nfoo: [unclosed\n---\n` (yaml.load throws)
  - `no-inputs.md` / `no-outputs.md`: valid frontmatter lacking the field
  - `with-inputs.md`: `inputs:` object; `with-outputs.md`: `outputs_written:` array with one entry
  - `bad-outputs.md`: `outputs_written: notanarray`
  - read-throw: `fs.mkdirSync` a directory named `dir-as-file.md` (existsSync true, readFileSync throws EISDIR)
  - missing file: never created
- Warn capture: replace `console.warn` with a collector, restore in `finally`. For byte-exact assertions compute the expected error dynamically: call `extractFrontmatter` on the same fixture content for the parse case, and attempt `fs.readFileSync` on the directory for the read case, then assert the full warn string equals the template with that message.
- `loadSubroutineOutputsWritten` (the `[]` wrapper) gets one present and one non-present assertion.

## 5. Do-not, reasons and exceptions

- Do not touch any path under `issues/` in this worktree: `akrogon phase` refuses `issues/` on the leaf branch. No exception.
- Do not change warn strings, status literals, error messages, or any exported signature: the brief requires byte-for-byte preservation. No exception.
- Do not edit `shared-promotion.ts`, `validate-handoff-schema.ts`, `validate-parallel-execution.ts`, `handoff-route.ts`, or any existing test file: callers and tests must pass unedited. No exception.
- Do not add a `resolutionRoot` parameter or change `resolveSubroutinePath`: out of scope per design. No exception.
- Do not run `bun run hooks:selftest` or the full test directory: B runs the full suite after this unit. No exception.
- Do not commit: B commits after the full suite. No exception.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

Reasons restated: byte-for-byte behavior preservation is the acceptance contract; `issues/` writes and commits belong to B; scope is exactly two files.

## 6. Ordered steps

1. Write the new test file first with all cases (criterion 4); run it against the current code to capture pre-change warn strings/statuses as the expected values (red/green: the refactor must keep them identical).
2. Edit `subroutine-registry.ts` (criteria 1-3).
3. Run `bun test ./.claude/hooks/tests/subroutine-registry.test.ts` green (criterion 5). Note: `./` prefix required, bare path is a name filter.
4. Run `bun test ./.claude/hooks/tests/handoff-resolver.test.ts ./.claude/hooks/tests/validate-handoff-schema.test.ts ./.claude/hooks/tests/parallel-execution-mandate.test.ts ./.claude/hooks/tests/extension-verify-gates.test.ts` (criterion 5).
5. Run the section 7 changed-test command.
6. Run `bun .claude/hooks/scripts/generate-checksums.ts` as the last write (criterion 6).

Advisory size: 2 files, under 15 turns.

## 7. Commands

Changed-test command:

```text
AKROGON_BASE=e29d584ffbb395ad83ed6921bfbd87a60024363c bun run hooks:parity && bun run contracts:verify
```

Per-file verification:

```text
bun test ./.claude/hooks/tests/subroutine-registry.test.ts
bun test ./.claude/hooks/tests/handoff-resolver.test.ts ./.claude/hooks/tests/validate-handoff-schema.test.ts ./.claude/hooks/tests/parallel-execution-mandate.test.ts ./.claude/hooks/tests/extension-verify-gates.test.ts
```

## 8. Done-when, evidence and report

All six criteria hold; new test green; four named files pass unedited; changed-test command exits 0; checksums.json regenerated last with entries for both touched files; worktree left uncommitted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
