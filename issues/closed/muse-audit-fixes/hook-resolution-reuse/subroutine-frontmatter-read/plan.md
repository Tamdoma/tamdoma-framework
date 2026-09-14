# Plan: subroutine-frontmatter-read

## Decisions

- D1: Add one `readSubroutineFrontmatter(skillName, subroutineId)` to `.claude/hooks/infrastructure/subroutine-registry.ts` returning a discriminated union: `file-missing` | `no-frontmatter` | `frontmatter-unparseable` (error) | `read-failed` (error) | `ok` (frontmatter). It owns existsSync, readFileSync, extractFrontmatter, isFrontmatterError and the try/catch. Both loaders become field extractors over it.
- D2: `loadSubroutineOutputsWrittenResult` keeps its exact public statuses. Mapping: `file-missing` -> `file-missing`; `no-frontmatter` -> `absent`; `frontmatter-unparseable` -> `frontmatter-unparseable` (same error); `read-failed` -> `frontmatter-unparseable` with the thrown message (today's catch behavior); `ok` without `outputs_written` -> `absent`; `ok` with non-array `outputs_written` -> `frontmatter-unparseable` with `'outputs_written must be an array'`; `ok` with array -> `present` with entries.
- D3: `loadSubroutineInputs` keeps both warn strings byte for byte: `Could not parse subroutine frontmatter` on `frontmatter-unparseable`, `Could not load subroutine inputs` on `read-failed`. `file-missing`, `no-frontmatter`, and `ok` with absent/non-object `inputs` return null with no warn.
- D4: No signature changes, no new parameters, no changes to `resolveSubroutinePath`, `subroutineFileExists`, `canonicalSubroutineMarkdownFiles`, `shared-promotion.ts`, or `validate-handoff-schema.ts`. Field selection and route resolution stay identical (design exclusion).
- D5: New owner test `.claude/hooks/tests/subroutine-registry.test.ts` uses `createTempProjectRoot` and writes fixture subroutine files under `<temp>/.claude/skills/<skill>/subroutines/`, matching the handoff-resolver.test.ts pattern. Read-throw is simulated by a directory at the subroutine path (existsSync true, readFileSync throws EISDIR). Warn capture via temporary `console.warn` replacement restored in finally.
- D6: `bun .claude/hooks/scripts/generate-checksums.ts` is the last write before the final commit and reruns after any rebase; checksums.json covers the new test file (tests/ is checksummed).

## Read-first

- `.claude/hooks/infrastructure/subroutine-registry.ts` (target file)
- `.claude/hooks/infrastructure/frontmatter-utils.ts` (`extractFrontmatter`, `isFrontmatterError`)
- `.claude/hooks/tests/harness/temp-project-root.ts` (fixture root helper)
- `.claude/hooks/tests/handoff-resolver.test.ts` (temp-root + require pattern)
- `.claude/hooks/validation/validate-handoff-schema.ts` lines 246-330 (status consumers)
- `learnings/LESSONS.md` entries 2026-09-13 (bun test `./` prefix; checksums last write; leaf artifacts in authoritative checkout)

## Interfaces

```ts
export type SubroutineFrontmatterRead =
  | { status: 'file-missing'; path: string }
  | { status: 'no-frontmatter'; path: string }
  | { status: 'frontmatter-unparseable'; path: string; error: string }
  | { status: 'read-failed'; path: string; error: string }
  | { status: 'ok'; path: string; frontmatter: Frontmatter };

export function readSubroutineFrontmatter(skillName: string, subroutineId: string): SubroutineFrontmatterRead;
```

`SubroutineOutputsWrittenResult` and both loader signatures unchanged.

## Ordered checklist

1. Edit `subroutine-registry.ts`: add `SubroutineFrontmatterRead` type and `readSubroutineFrontmatter`; rewrite `loadSubroutineOutputsWrittenResult` and `loadSubroutineInputs` as extractors over it. Criterion: brief done-criteria 1 (behavior preserved).
2. Create `.claude/hooks/tests/subroutine-registry.test.ts`: five cases per loader (missing file, no frontmatter, malformed YAML, missing field, read throw) asserting warn strings and returned statuses equal pre-change values; plus a `present` case asserting entries pass through. Criterion: done-criteria 1.
3. Run `bun test ./.claude/hooks/tests/subroutine-registry.test.ts` (note `./` prefix lesson). Criterion: new test green.
4. Run `bun test ./.claude/hooks/tests/handoff-resolver.test.ts ./.claude/hooks/tests/validate-handoff-schema.test.ts ./.claude/hooks/tests/parallel-execution-mandate.test.ts ./.claude/hooks/tests/extension-verify-gates.test.ts` unedited. Criterion: done-criteria 2.
5. Run `bun run hooks:parity` and `bun run contracts:verify`. Criterion: done-criteria 3.
6. Run `bun .claude/hooks/scripts/generate-checksums.ts` as the last write; verify `tests/subroutine-registry.test.ts` and `infrastructure/subroutine-registry.ts` entries match committed bytes. Criterion: done-criteria 4.

## Verification

- `bun test ./.claude/hooks/tests/subroutine-registry.test.ts`
- `bun test ./.claude/hooks/tests/handoff-resolver.test.ts ./.claude/hooks/tests/validate-handoff-schema.test.ts ./.claude/hooks/tests/parallel-execution-mandate.test.ts ./.claude/hooks/tests/extension-verify-gates.test.ts`
- `bun run hooks:parity && bun run contracts:verify`
- `git diff` on checksums.json shows only entries for touched files changed.

## Open limitation

`loadSubroutineOutputsWrittenResult` still reports a read failure as `frontmatter-unparseable`; the brief requires preserving that status, so the new `read-failed` distinction is visible only to direct callers of `readSubroutineFrontmatter`.
