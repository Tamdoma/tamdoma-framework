# Brief U2: 404 hero lede omission + shared markdown options

## 1. Goal

Implement plan D4 and the `createMarkdown` half of D5 of leaf `renderer-page-structure`: the 404 page's hero prints no lede on every hero variant (the not-found message appears once on the visible page), and `createMarkdown` constructs its markdown-it from the shared `SATELLITE_MARKDOWN_OPTIONS` constant.

## 2. Numbered acceptance criteria

1. In `heroModule`, the lede element is the empty string when `source.pageKind === 'not_found'`, so `render404` emits no `lede` paragraph on `hero-lede`, `hero-split` and `hero-band` (`hero-plain` already prints none). `render404` keeps `metaDescription: notFound.body` so the `description` and `og:description` meta tags still carry the message.
2. `createMarkdown()` in `render-page.ts` calls `new MarkdownIt(SATELLITE_MARKDOWN_OPTIONS)` with the constant imported from `../../../shared/satellite-markdown/body-h1` (same options shape `{ html: false, linkify: false }` it uses today — behavior unchanged).
3. Planned test `.claude/skills/dev-render-satellite/test/page-structure-render.test.ts` "404 lede" suite goes green on all four variants; `render-page.test.ts` stays green.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/dev-render-satellite/scripts/render-page.ts` — `heroModule` (~line 300, `const lede = '<p class="lede ..."'`), `render404` (~line 540), `createMarkdown` (~line 68, `new MarkdownIt({ html: false, linkify: false })`).
- `.claude/shared/satellite-markdown/body-h1.ts` — exports `SATELLITE_MARKDOWN_OPTIONS`.
- `.claude/skills/dev-render-satellite/test/page-structure-render.test.ts` — the planned tests (already committed, do not edit).
- `.claude/skills/dev-render-satellite/test/render-page.test.ts` — existing 404/copy expectations.

## 4. Change list and needed interfaces

Owned path (edit only this):
- `.claude/skills/dev-render-satellite/scripts/render-page.ts`

Changes:

1. In `heroModule`, replace the lede binding with a conditional so `not_found` pages emit none:

```ts
const lede =
  source.pageKind === 'not_found'
    ? ''
    : '<p class="lede text-role-muted">' + esc(source.metaDescription) + '</p>';
```

`source` is already a `PageSource` parameter of `heroModule`; `render404` sets `pageKind: 'not_found'`. No other hero changes; `hero-plain`/`hero-band`/`hero-split`/`hero-lede` branches stay as-is. `render404` is unchanged (`metaDescription: notFound.body` stays).

2. In `createMarkdown`, replace the inline options object with the shared constant and add the import:

```ts
import { SATELLITE_MARKDOWN_OPTIONS } from '../../../shared/satellite-markdown/body-h1';
// inside createMarkdown:
const md = new MarkdownIt(SATELLITE_MARKDOWN_OPTIONS);
```

## 5. Do-not, reasons and exceptions

- Do NOT edit `page-structure-render.test.ts`, `render-page.test.ts` or any `*.test.ts` — tests are locked; a wrong or red planned test is a mismatch returned to A. Exception: none.
- Do NOT touch `site-dist.ts`, `fixture-ctx.ts`, `render-sites.ts`, `modules.json`, `renderers/` — sibling unit U1 owns `site-dist.ts`/`fixture-ctx.ts`; U3 owns the freeze. Exception: none.
- Do NOT change the meta/og tag emission or `render404`'s `metaDescription` — the criterion keeps those tags populated. Exception: none.
- Do NOT run `akrogon verify` or the full test suite — only section 7. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

Restated: tests are locked, scope is `render-page.ts` only, meta tags stay; any conflict returns as a mismatch, only a revised brief authorizes deviation.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree, then run the c2 command below to see the current red (three variants print the message twice).
2. Make both `render-page.ts` edits. Rerun c2 — all four variants green.
3. Run `render-page.test.ts` (regression: markdown body rules, 404 copy tests).
4. Commit ONLY `scripts/render-page.ts`. It is not a test-file under the path rule — no `Test-Change:` trailer needed. One commit, non-empty.

Advisory size: 1 file, ~6-10 turns.

## 7. Commands

Run each through `akrogon run-check --name <label> -- <cmd>`:

- `akrogon run-check --name c2 -- bun test --timeout=30000 ./.claude/skills/dev-render-satellite/test/page-structure-render.test.ts -t "the not-found message appears once"`
- `akrogon run-check --name rp -- bun test --timeout=30000 ./.claude/skills/dev-render-satellite/test/render-page.test.ts`

## 8. Done-when, evidence and report

- `page-structure-render.test.ts` "404 lede" suite green on all four variants.
- `render-page.test.ts` green.
- One commit touching exactly `scripts/render-page.ts`; report cites each `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
