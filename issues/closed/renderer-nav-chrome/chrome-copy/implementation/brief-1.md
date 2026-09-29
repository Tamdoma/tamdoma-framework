# Brief U1: shared chrome-copy library + chrome schema

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/chrome-copy-u1

## 1. Goal

Create the single shared chrome module all later units consume (plan D1,
D2, D3; brief criteria 1, 2, 6). Foundation unit: U3, U4, U7 build on it.

## 2. Numbered acceptance criteria

1. `_shared/libraries/chrome-copy.ts` exports the §4 interface with no
   runtime import outside stdlib (bundle-safe for the frozen renderer).
2. `sectionRoots` returns section pages (kind in site-type set, parent
   `/`, not noindex) in sitemap order plus the about page last; home,
   contact, blog posts, child kinds and noindex routes never appear.
3. `normalizeChromeString` folds case, strips punctuation, collapses
   spacing (e.g. `"  Return   to the FRONT page! "` equals
   `"return to the front page"`).
4. `parseChromeJson` accepts a valid file and throws `ChromeCopyHalt`
   naming site, route and field for: wrong shape, blank required field,
   label over 22 chars, blank strapline when present, missing label for
   a passed root, label for a non-root.
5. `chrome.schema.json` validates the same valid fixture and rejects a
   blank `footer_line`.
6. New unit test file is green and covers criteria 2-5.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/_shared/libraries/tree-hash.ts` (pure-module pattern to
  copy) and `build-record.ts` (halt-class pattern)
- `.claude/skills/arch-differentiate-satellite-anatomy/data/parent-child-rules.json`
  (ground truth for D2: which kinds parent to `/`)
- `.claude/skills/write-satellite-content/data/weave-manifest.schema.json`
  (schema-file style to copy)
- `.claude/workspaces/seo/satellite-network/lib/satellite-vocabulary.ts`
  (`SiteType`, `PageKind`; import type-only so the bundle stays closed)

## 4. Change list and needed interfaces

Must land first: none. Owned paths: the three files below. Shared
resource: none. Consumed output: none.

New `.claude/skills/_shared/libraries/chrome-copy.ts`:

```ts
export interface ChromeNotFound { heading: string; body: string; return_link: string }
export interface ChromeJson {
  _schema_version: "1.0.0"; site_id: string;
  nav_labels: Record<string, string>; menu_label: string;
  not_found: ChromeNotFound; footer_line: string; strapline?: string;
}
export class ChromeCopyHalt extends Error {
  constructor(code: string, siteId: string, route: string, field: string, message: string)
}
export const MAX_LABEL_LENGTH = 22;
export const SECTION_KINDS: Record<SiteType, readonly PageKind[]> =
  { partner_business: ["service"], review_or_comparison: ["topn_list"],
    info_or_blog: ["topic_hub"], local_qa: ["topic_cluster", "geo_cluster"] };
export function sectionRoots(
  pages: { url_path: string; page_kind: string; parent_url_path: string | null; noindex?: boolean }[],
  siteType: SiteType): { route: string; kind: string }[]
export function normalizeChromeString(s: string): string
export function parseChromeJson(value: unknown, siteId: string, rootRoutes?: string[]): ChromeJson
export function chromeStrings(c: ChromeJson): { field: string; value: string }[]
```

`chromeStrings` field paths: `nav_labels:<route>`, `menu_label`,
`not_found.heading`, `not_found.body`, `not_found.return_link`,
`footer_line`, `strapline` (only when present). Label length is
`string.length` on the trimmed value.

New `.claude/skills/_shared/libraries/chrome-copy.test.ts` (`bun:test`).

New `.claude/skills/write-satellite-content/data/chrome.schema.json`
(draft 2020-12, matches `ChromeJson`; `strapline` optional).

## 5. Do-not, reasons and exceptions

- Do not add runtime imports beyond stdlib and type-only vocabulary
  imports; the frozen renderer inlines this file and must stay closed.
  Exception: none.
- Do not touch callers (verify, renderer, audit); U3/U4/U7 own them.
  Exception: none.
- Do not invent extra exports or options beyond §4; smallest surface
  wins. Exception: return a mismatch with evidence instead of widening
  scope or an interface; only a revised brief from B authorizes change.
- Reasons restated: bundle closure, unit ownership, minimal surface.

## 6. Ordered steps

1. Write `chrome-copy.ts` (§4, criteria 1-4). About 1 file, under
   8 turns for the whole brief.
2. Write `chrome-copy.test.ts` (criterion 6): run red first with one
   failing case, then green.
3. Write `chrome.schema.json` (criterion 5); assert it in the same test
   via Ajv like `content-batch-schemas.test.ts` does.
4. Run `bun test ./_shared-libraries-path` per §7 plus the §7 gate.

## 7. Commands

Setup once from the worktree root: `bun install` (only if
`node_modules/` is absent). Targeted evidence:
`bun test ./.claude/skills/_shared/libraries/chrome-copy.test.ts`.
Changed-test gate, run last from the worktree root:

```bash
export AKROGON_BASE=ccf6365578f73af526dbc905b5276e1b6a78663b
bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-6 hold with pasted green output. Commit only the
three owned files with message `chrome-copy u1: shared chrome-copy
library and schema`, return the commit id with the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
