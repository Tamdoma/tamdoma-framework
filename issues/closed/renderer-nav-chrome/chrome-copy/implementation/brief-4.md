# Brief U4: renderer reads chrome.json

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/chrome-copy-u4

## 1. Goal

Render nav labels, strapline, 404 copy and footer line only from
`chrome.json`, with noindex plumbing (plan D2, D7, D8, D9; brief
criteria 2, 5).

## 2. Numbered acceptance criteria

1. `site-dist.ts` loads `04-content/chrome.json`, halting
   `CHROME_COPY_MISSING` / `CHROME_COPY_INVALID` naming the site, and
   builds nav from `sectionRoots` with labels; noindex sitemap entries
   are excluded from nav and `sitemap.xml`.
2. `PageContext` gains `chrome = {menuLabel, footerLine,
   strapline|null, notFound:{heading,body,returnLink}}`; every
   existing `PageContext` constructor found by grep is updated.
3. Header renders the strapline as a brand tagline when present and
   no element when absent; footer renders `footer_line` after the
   copyright before links; nothing truncates.
4. The 404 renders `not_found` copy, emits
   `<meta name="robots" content="noindex">`, emits no canonical, and
   stays out of `sitemap.xml`.
5. Sitemap entries with `noindex:true` keep canonical, gain the robots
   meta, and are still rendered as pages.
6. Fixed strings stay hardcoded (`Skip to content`, breadcrumb
   `Home`); variants keep current structure; renderer tests green.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/_shared/libraries/chrome-copy.ts` (U1 output; reuse)
- `.claude/skills/dev-render-satellite/templates/context.ts`
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` (nav
  build, sitemap.xml write, `PageSource` collection)
- `.claude/skills/dev-render-satellite/scripts/render-page.ts`
  (header, footer, 404, head)
- `.claude/skills/dev-render-satellite/test/render-page.test.ts`
  (test pattern to copy)

## 4. Change list and needed interfaces

Must land first: U1 (shared lib). Owned paths: `templates/context.ts`,
`scripts/site-dist.ts`, `scripts/render-page.ts`,
`arch-differentiate-satellite-anatomy/data/sitemap.schema.json`,
renderer tests/fixtures constructing `PageContext`.
`PageSource` gains `noindex: boolean` (default false), set from the
sitemap entry in `site-dist.ts`. `renderPage` omits canonical and adds
the robots meta when `source.pageKind === 'not_found'`; adds the
robots meta (keeping canonical) when `source.noindex` is true.
`render404` uses `ctx.chrome.notFound`; return-link href is `/`.
`menu_label` is carried in context and validated, not rendered (menus
belong to site-nav). Sitemap schema: add optional `noindex` boolean
to page items FIRST checking by grep whether contact-page already
landed it; if present, skip that hunk and report it.

## 5. Do-not, reasons and exceptions

- Do not render a menu button or change header variants; site-nav
  owns menus. Exception: none.
- Do not bump `RENDERER_VERSION` or freeze; U8 owns that. Exception:
  none.
- Do not depend on the `thank_you` kind; it does not exist yet.
  Exception: return a mismatch with evidence instead of changing
  scope; only a revised brief from B authorizes change.
- Reasons restated: sibling-leaf ownership, unit ownership, minimal
  diff.

## 6. Ordered steps

1. Schema `noindex` hunk or skip with evidence (criterion 5 part).
2. `context.ts` + constructor updates (criterion 2).
3. `site-dist.ts` chrome load + nav + filters (criterion 1).
4. `render-page.ts` header/footer/404/head (criteria 3-5).
5. Tests red then green (criterion 6).
6. §7 gate. About 6 files, under 24 turns.

## 7. Commands

Setup once from the worktree root: `bun install` (only if
`node_modules/` is absent). Targeted evidence:
`bun test ./.claude/skills/dev-render-satellite/test/render-page.test.ts`.
Changed-test gate, run last from the worktree root:

```bash
export AKROGON_BASE=ccf6365578f73af526dbc905b5276e1b6a78663b
bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-6 hold with pasted green output. Commit only
owned files with message `chrome-copy u4: renderer reads chrome.json`,
return the commit id with the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
