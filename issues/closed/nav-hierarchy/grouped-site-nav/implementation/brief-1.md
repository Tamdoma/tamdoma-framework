# W1-U1 — Renderer nav tree + emitters + group script

Worktree: `/home/ivan/.akrogon/worktrees/framework/grouped-site-nav-u1`
Lane: leaf `grouped-site-nav` of repo `framework`; sibling workers u2/u3 run in parallel on disjoint paths.

## 1. Goal

Implement plan decisions D1–D3: one nav tree, two emitters, conditional group script — so `{{{nav_links}}}` emits selected `chrome.nav_routes` grouped under the sitemap parent (plan section "Locked Design Decisions" items 1-2 verbatim).

## 2. Acceptance criteria

- `NavEntry` gains `children: NavEntry[]` in `.claude/skills/dev-render-satellite/templates/context.ts`.
- `packageNav(loaded)` builds the tree: every selected route whose farthest selected non-home ancestor exists becomes a child of that anchor; `/` is skipped when collecting ancestors (never a group, never an anchor); children attach at depth 1 only; children and top-level items keep `nav_routes` order. Exported.
- `packageMenuHtml` emits nested `<ul>`s (plain lists, never `<details>`); `packageNavLinksHtml` emits `<details class="site-nav-group"><summary>` parent label `</summary><ul>` parent link then child links `</ul></details>` per group, links keep `class="text-role-link"`; appends the group script inside `<nav class="site-nav">` iff ≥1 group exists. Exported alongside `packageNav`.
- Group script (self-locating via `document.currentScript.parentElement`): (a) `toggle` listener on the nav closes other open groups when one opens; (b) document `keydown` Escape closes all open groups and focuses that group's summary; (c) `focusout` on the nav closes open groups when `relatedTarget` leaves the nav. No script for flat selections (criterion 4 byte-identity).
- `expandPackageBindings` untouched.

## 3. Read-first list

- `.claude/skills/dev-render-satellite/scripts/site-package-render.ts` — `packageNav` :466-480, `packageNavItemsHtml` :147-158, `packageNavLinksHtml` :161-164, `packageMenuHtml` :167-188, `esc`/`escAttr` helpers.
- `.claude/skills/dev-render-satellite/templates/context.ts` — `NavEntry` :6-10.
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` — `SiteInputs` :114, `SitemapPage` :101.
- `.claude/skills/_shared/libraries/chrome-copy.ts` — `ChromeJson` nav contract.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and interfaces

Owns: `scripts/site-package-render.ts`, `templates/context.ts` only. No test edits (all tests are committed and frozen).

`packageNav` must return top-level `NavEntry[]` with `children` populated; `packageNavLinksHtml(nav: NavEntry[])` and `packageMenuHtml(nav, menuLabel)` keep signatures. Committed tests import `{ packageNav, packageNavLinksHtml }` and call `packageNavLinksHtml(packageNav(inputs))`, `packageNav(inputs)` returning entries with `.urlPath`, `.title`, `.depth`, `.children`.

Synthetic expected for `/a` with children `/a/b`,`/a/b/c`,`/a/b/d` (all selected): `/a` gets all three as children (one level, farthest anchor wins).

## 5. Do-not, reasons, exceptions

- No test edits: planned tests are locked; a red or wrong planned test is a mismatch return, never a test fix.
- No changes outside the two owned files; the menu script and binding code are not in scope.
- Do not emit `<details>` inside `details.site-menu` or any script into the package: the menu contract forbids nested disclosures; exceptions: none.
- Keep `esc`/`escAttr` escaping and the existing `<script>`-inside-`<nav>` placement per plan D3.

## 6. Ordered steps (~2 files, under 10 turns)

1. `context.ts`: add `children: NavEntry[]` to `NavEntry`.
2. `site-package-render.ts`: rewrite `packageNav` as the exported tree builder (skip `/` in ancestor collection; farthest selected non-home ancestor anchors; attach by `nav_routes` order; depth = parent.depth+1). Split `packageNavItemsHtml` into `navLinkHtml(entry)` (the one `<li><a>` string) + `packageMenuItemsHtml` (nested `<ul>` per entry with children) + `packageNavLinksItemsHtml` (group markup per entry). Update `packageMenuHtml` to the nested-list emitter. Export `packageNavLinksHtml` with the conditional script.
3. `bun install --frozen-lockfile --backend=copyfile` in the worktree (flock it as in section 7), then run the section-7 commands.

## 7. Commands

Install first (serialized):
```
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'
```
Targeted tests (cite `check <label>` lines via `akrogon run-check --name <label> -- <cmd>`):
```
bun test --isolate ./.claude/skills/dev-render-satellite/test/package-menu.test.ts
bun test --isolate -t 'criterion 2|criterion 3' ./.claude/skills/dev-render-satellite/test/package-nav-groups.test.ts
```
Unit-level criterion 2/3 cases must pass; criterion 1/4/5/9 stay red until wave 2 (frozen bundle) — that is expected, not your repair.

## 8. Done-when, evidence and report

Commit only your chunk in the worktree (`git add` the two files; message style `feat(nav-groups): grouped nav tree and emitters`); return the commit ID plus:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
