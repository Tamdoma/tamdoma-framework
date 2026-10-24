# Design: body-h1-detector

## Binding decisions, verbatim

From [page-structure-rules](../../../chart/satellite-page-structure/forks/page-structure-rules.md) Taken, A's pick under autopilot, 2026-10-21:

- Q1 (a): the renderer owns the one h1 from the planned title. The five templates stop asking for an H1. One pure body-h1 detector module (markdown-it `heading_open` tag `h1`, so setext and nested h1s count and code fences do not; no file reads at import, so the frozen bundle stays self-contained) is used by `assemble-page.ts` as a repair finding under an existing finding kind and by the renderer at render start, which halts once listing every page whose body has an h1. Pinned sites keep their frozen renderer; an approved upgrade over old bodies halts until those bodies are repaired through the existing assembly, anchor-hash and photo-gate chain. The consumer's local 1.8.7 patch is superseded on upgrade, with no compatibility path. No network-audit h1 count. Reason: deleting the second title channel at both gates makes two h1s impossible for new writes and loud for old bodies. Rejected: (b) body owns it, a second title source that breaks the satellite-page-titles locks; (c) strip or demote, a silent fallback that shifts photo targets and section ids; (d) audit h1 count, which runs as current source and would fail pinned sites, or duplicates the halt. Dissent: none.

This leaf owns only the detector module. Exclusions: the renderer halt belongs to renderer-page-structure; the assembly finding and the template edits belong to writer-page-headings. Q2 (ranked list), Q3 (section ids) and Q4 (404 lede) do not apply here.

Split, A's pick at the handoff review 2026-10-21: the detector is its own prerequisite leaf because both consumers merge on it and it carries its own proof.

## Standing design

Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.

Interpretation for this leaf: the proof is the module's own unit tests, the cheapest test that catches a wrong token rule; no end-to-end run, no model or outside call, no machinery. Tests keep independent expected results (hand-written markdown inputs with their expected lines), never a copy of another file's list.

## Leaf architecture

- Owned surface: one new module under `.claude/shared/` (the renderer already imports `../../../shared/favicon-marks/catalog` from there, so the frozen bundle resolves it), suggested `.claude/shared/satellite-markdown/body-h1.ts`, plus its test. Open for the plan: the final file name and whether its test runs under `test:render-satellite` or another existing `bun test` script already in `framework:verify:core`; it must run in an existing script, with no new script added to `checks`.
- Literal interface: `export const SATELLITE_MARKDOWN_OPTIONS = { html: false, linkify: false } as const`, `export type BodyH1 = { line: number; text: string }` and `export function findBodyH1s(markdown: string): BodyH1[]`. `line` comes from the `heading_open` token's `map[0] + 1`, so it is relative to the markdown passed in; callers pass a body without frontmatter and report the line as a body line (A,C). `text` is the following inline token's `content`.
- Parse options: `new MarkdownIt(SATELLITE_MARKDOWN_OPTIONS)`, matching `createMarkdown` in `.claude/skills/dev-render-satellite/scripts/render-page.ts`. Renderer rules (`heading_open` ids, paragraph classes) affect output, not tokenization, so the detector needs no renderer rules. This leaf exports the constant unconditionally; renderer-page-structure switches `createMarkdown` to it, so the options cannot drift (A,C).
- Consumers that rely on it: `renderSiteDist` in `site-dist.ts` (renderer-page-structure) and `assemble-page.ts` (writer-page-headings). Neither consumer changes in this leaf.
- Dependencies: `markdown-it`, already a framework dependency used by `render-page.ts`.
