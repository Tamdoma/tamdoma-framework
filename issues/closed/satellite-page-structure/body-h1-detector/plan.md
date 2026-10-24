# Plan: body-h1-detector

Debate: off (`debate: "no"`). Synthesized directly from brief.md and design.md.

## Decisions

- D1: Module lives at `.claude/shared/satellite-markdown/body-h1.ts`. Precedent: `.claude/shared/favicon-marks/catalog.ts` is already a `.ts` module under `.claude/shared/` imported by the renderer (`render-page.ts` imports `../../../shared/favicon-marks/catalog`), so the frozen bundle resolves it. `tsconfig.skills.json` covers `.claude/shared/**/*.ts`; `biome lint .claude` covers it.
- D2: Test file `.claude/skills/dev-render-satellite/test/body-h1.test.ts`, run by the existing `test:render-satellite` script (`bun test --timeout=30000 --parallel=4 ./.claude/skills/dev-render-satellite/test/`), which `framework:verify:core` runs. No new script added. Answers the design's open question.
- D3: Implementation shape: construct `new MarkdownIt(SATELLITE_MARKDOWN_OPTIONS)` once at module scope, call `md.parse(markdown, {})` per invocation, flat-scan the returned top-level tokens (nested list/blockquote headings surface as top-level `heading_open` tokens — verified live), collect each `heading_open` whose `tag === "h1"` with `line = token.map[0] + 1` and `text` from the following inline token's `content` (verified: the token after `heading_open` is the `inline`).
- D4: `SATELLITE_MARKDOWN_OPTIONS` is exported unconditionally per the locked design; renderer-page-structure later switches `createMarkdown` to it so options cannot drift. No renderer or writer code changes in this leaf.
- D5: No agent or human doc is affected: no doc enumerates `.claude/shared/` members and no doc names the detector.

## Read-first paths

- `.claude/skills/dev-render-satellite/scripts/render-page.ts` — `createMarkdown` options and heading renderer rules (output-only, not tokenization).
- `.claude/shared/favicon-marks/catalog.ts` — shared `.ts` module precedent.
- `.claude/skills/dev-render-satellite/test/favicon-marks.test.ts` — test conventions (bun:test, `import.meta.url` path resolution, `../../../shared/` imports).
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` — future consumer call context (read-only here).
- `package.json` — `test:render-satellite`, `skills:typecheck`, `lint`, `framework:verify:core` membership.
- `docs/reference-index.md`, `learnings/LESSONS.md` — grounding; applied lessons: worktree needs `bun install` before dependency imports (2026-10-05, 2026-09-30); `bun test` needs `./` path prefix (2026-09-13); leaf artifacts go to the registered checkout's issues tree (2026-09-13).

## Interface (locked by design)

```ts
export const SATELLITE_MARKDOWN_OPTIONS = { html: false, linkify: false } as const;
export type BodyH1 = { line: number; text: string };
export function findBodyH1s(markdown: string): BodyH1[];
```

`line` = `heading_open` token `map[0] + 1`, body-relative. `text` = following inline token `content`.

## Checklist (waves)

Wave 1:

- Unit 1: implement `.claude/shared/satellite-markdown/body-h1.ts`. Owns that path only. No shared test resource (test file is already committed and owned by this leaf). No prerequisite units. One unit total → serial-solo run: A implements per implement-issue's serial-solo rule.

## Verification

| Criterion | Observation (boundary, before → after, failure caught) | Proof command | Size | Rerun trigger |
|---|---|---|---|---|
| 1. `findBodyH1s` returns exactly the h1s markdown-it renders (ATX, setext, list, blockquote) with body-relative 1-based line and text; nothing for fenced/indented code, h2+, or headless bodies | Boundary: `findBodyH1s` parsing hand-written markdown strings. Before: module absent, import fails. After: asserted `{line, text}[]` entries per case and `[]` per negative. Catches a wrong token rule — a regex misses setext/nested h1s and fires inside fences. | `bun test --timeout=30000 ./.claude/skills/dev-render-satellite/test/body-h1.test.ts` (also runs inside `test:render-satellite` / `framework:verify:core`) | seconds | Any change to the module or the markdown-it version |
| 2. No file read at import; only import is `markdown-it` | Boundary: the module source's import list and forbidden-API scan, read by the same test file. Before: module absent. After: specifiers exactly `["markdown-it"]` and no `readFile`/`Bun.file`/dynamic `import(`/`require(`/`spawn`. Catches a stray fs or dependency import that would break the frozen renderer bundle and `assemble-page.ts` reuse. | Same command as criterion 1 | seconds | Any change to the module's imports |

Red evidence (recorded this pass): `check body-h1-test-red: 1` at `implementation/check-body-h1-test-red-1792617780952-2912310.log` — `Cannot find module '../../../shared/satellite-markdown/body-h1'`, the intended red for both criteria. An earlier run (`check-body-h1-test-red-1792617772766-2912055.log`) failed on missing `node_modules` in the worktree and is disregarded per the missing-deps lesson; `bun install --frozen-lockfile --backend=copyfile` was run before the recorded red.

## Blockers

None. The design names no credentials; `akrogon status` shows no `Missing:` lines and `env_names: []`.
