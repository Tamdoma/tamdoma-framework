# Brief U1: body-h1 render halt + fixture body repair

## 1. Goal

Implement plan D1, D2, D3, D5(site-dist half) and D6 of leaf `renderer-page-structure`: a render at the new source halts once when any collected page body contains an h1, and every rendered fixture body the new renderer consumes is repaired to be h1-free.

## 2. Numbered acceptance criteria

1. `renderSiteDist` and `prepareSiteDist` (one shared call site in `runPipeline`) throw `SiteRenderHalt` with `code === "BODY_H1_PRESENT"` when any `collectSources` page's `bodyMarkdown` has an h1 per `findBodyH1s`. The message names the site id, lists every offending page as `<urlPath> body line <n>: <text>` (line/text verbatim from `findBodyH1s` output), and ends with the repair route naming `write-satellite-content` and `assemble-page.ts`. The halt fires after `collectSources` and before the `if (input.prepare)` branch — before `06-images/preview` or `07-build/dist` writes.
2. `fixture-ctx.ts` `reconcileSiteContent` strips h1s from each kept page's post-frontmatter body: ATX and setext h1s removed; `findBodyH1s` returns `[]` on the result; no byte outside the h1 lines changes; `bodies/*.body.md` and `body_sha256` stamps follow automatically from `synthesizeBodyBindings` running after reconcile.
3. Planned test `.claude/skills/dev-render-satellite/test/page-structure-render.test.ts` "body h1 halt" suite goes green, and `.claude/skills/dev-render-satellite/test/body-h1.test.ts` plus `site-dist-client-link.test.ts` stay green.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` — `runPipeline` (the `collectSources` call sits at ~line 800 after `ctx` is built), `halt(siteId, code, message)`, `SiteRenderHalt`.
- `.claude/shared/satellite-markdown/body-h1.ts` — `findBodyH1s(markdown)` returns `{line: number, text: string}` with 1-based line within the body argument; `SATELLITE_MARKDOWN_OPTIONS = { html: false, linkify: false }`.
- `.claude/skills/dev-render-satellite/test/fixture-ctx.ts` — `reconcileSiteContent` (~line 330) calls `stripAuthoredMarkup(raw, clientHost)` per kept page file; `stripBodyH1s` lands beside it.
- `.claude/skills/dev-render-satellite/test/page-structure-render.test.ts` — the planned tests (already committed, do not edit).
- Precedent for the strip trick: `stripAuthoredMarkup` regex pipeline operating on whole-file text.

## 4. Change list and needed interfaces

Owned paths (edit only these):
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts`
- `.claude/skills/dev-render-satellite/test/fixture-ctx.ts`

Changes:

1. `site-dist.ts`: add `import { findBodyH1s } from "../../../shared/satellite-markdown/body-h1";` — sibling imports already use `../../../shared/...` (see `favicon-marks` import in `render-page.ts`). In `runPipeline`, immediately after `const sources = collectSources(loaded, siteId);` (before `if (input.prepare)`), collect findings across all sources and halt once:

```ts
const bodyH1s = sources.flatMap((source) =>
  findBodyH1s(source.bodyMarkdown).map(
    (h1) => `${source.urlPath} body line ${h1.line}: ${h1.text}`,
  ),
);
if (bodyH1s.length > 0)
  halt(
    siteId,
    "BODY_H1_PRESENT",
    `site ${siteId}: page bodies contain an h1, but the hero prints the only h1 from the planned title.\n${bodyH1s.join("\n")}\nRepair those bodies through write-satellite-content: assemble-page.ts refuses a body h1.`,
  );
```

Wording may be adjusted for style but must contain: the site id, every `<urlPath> body line <n>: <text>` line, `write-satellite-content`, `assemble-page.ts`.

2. `fixture-ctx.ts`: new `stripBodyH1s(raw: string): string` called inside `reconcileSiteContent` for each kept page (alongside `stripAuthoredMarkup`, same `stripped !== raw` write pattern). Implementation: split the file on the existing `FM_RE`-style frontmatter regex into `{ head, body }` (keep the frontmatter bytes verbatim); tokenize `body` with `new MarkdownIt(SATELLITE_MARKDOWN_OPTIONS).parse(body, {})`; for each `heading_open` token with `tag === "h1"`, find the first non-blank line at `token.map[0]`, strip a leading `#{1,6}` marker (and for setext the trailing `=` line is inside the token's `map` range, so deleting the whole `map[0]`..`map[1]` line range removes setext too); delete the h1's mapped line range. Verify by checking `findBodyH1s(strippedBody)` is empty on every processed page — simplest correct route: build the deleted-line set from tokens' `map` ranges (h1 tokens cover their whole ATX/setext block), apply to the body lines, rejoin.

  Simpler equivalent: `findBodyH1s` gives `{line, text}`; for each hit, if `lines[line-1]` starts with `#` and equals the h1 (ATX) delete that line; else the hit is setext — `lines[line-1]` is the text line and `lines[line]` is `=+`; delete only the underline line (keeps the title as a paragraph). The token's `map` range for setext includes both lines, so prefer the tokenize approach above if clearer. Either is fine; the observable contract is `findBodyH1s` returns `[]` and non-h1 bytes survive unchanged. Note: `markdown-it` import inside fixture-ctx — check how the module is imported elsewhere (`import MarkdownIt from "markdown-it"`).

  Wire it into `reconcileSiteContent` where `stripAuthoredMarkup` runs (kept files only; synthesized pages have no h1).

## 5. Do-not, reasons and exceptions

- Do NOT edit `page-structure-render.test.ts` or any `*.test.ts`/fixture file — tests are locked; a wrong or red planned test is a mismatch returned to A, never fixed in your worktree. Exception: none.
- Do NOT touch `render-page.ts`, `render-sites.ts`, `modules.json`, `renderers/`, `record-expectations.ts`, or files under `fixture-network/` (recorded bytes are excluded by the design). Exception: none.
- Do NOT edit recorded expectation JSONs or run `freeze-renderer.ts`/`record-expectations.ts --record` — that is U3. Exception: none.
- Do NOT run `akrogon verify` or the full test suite — only the commands in section 7. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

Restated: tests are locked, recorded trees are read-only, scope is the two owned files; any conflict returns as a mismatch, only a revised brief authorizes deviation.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree, then run the c1 command below to see the red (renders without halt).
2. Edit `site-dist.ts` (halt block). Rerun c1 — the first test should pass; the second stays green if `makeSiteRoot` strip is real.
3. Edit `fixture-ctx.ts` (`stripBodyH1s` + call site). Run the fixture-strip check below (`site-dist-photos` beforeAll renders the fixture network through the repaired bodies).
4. Run `body-h1.test.ts` and `site-dist-client-link.test.ts` (regression: detector module and minimal sites).
5. Commit ONLY the two owned files. `fixture-ctx.ts` is a test-file (path rule: `test/` segment) — end the commit message with a `Test-Change: .claude/skills/dev-render-satellite/test/fixture-ctx.ts <reason>` trailer (reason: `stripBodyH1s` added so rendered fixture bodies satisfy the new render halt; no test expectation changed). `site-dist.ts` needs no trailer. One commit, non-empty.

Advisory size: 2 files, ~8-14 turns.

## 7. Commands

Run each through `akrogon run-check --name <label> -- <cmd>`:

- `akrogon run-check --name c1 -- bun test --timeout=30000 ./.claude/skills/dev-render-satellite/test/page-structure-render.test.ts -t "body h1"`
- `akrogon run-check --name strip -- bun test --timeout=120000 ./.claude/skills/dev-render-satellite/test/site-dist-photos.test.ts -t "design-input reuse"`
- `akrogon run-check --name det -- bun test --timeout=30000 ./.claude/skills/dev-render-satellite/test/body-h1.test.ts`
- `akrogon run-check --name link -- bun test --timeout=30000 ./.claude/skills/dev-render-satellite/test/site-dist-client-link.test.ts`

## 8. Done-when, evidence and report

- `page-structure-render.test.ts` "body h1 halt" suite green (both tests).
- `site-dist-photos.test.ts` "design-input reuse" green — proves fixture-network bodies are h1-free end to end (the site's renderSiteDist would halt otherwise).
- `body-h1.test.ts`, `site-dist-client-link.test.ts` green.
- One commit touching exactly `scripts/site-dist.ts` and `test/fixture-ctx.ts` with the `Test-Change:` trailer; report cites each `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
