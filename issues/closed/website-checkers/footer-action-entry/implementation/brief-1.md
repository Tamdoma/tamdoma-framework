# Worker brief 1 — U1: nav-lib union + projection skip

Worktree: `/home/ivan/.akrogon/worktrees/framework/footer-action-entry-u1` (detached at the leaf head; edit and commit there only).

## 1. Goal

Implement plan decisions D1, D2, D3, D4, D6 of `footer-action-entry`: navigation-spec-v1 footer links accept a second entry kind `{label, href: null, action}` with `action` in a closed list; every desktop surface refuses any `action` key; the related-page-routes reference projection skips action entries instead of throwing on `href: null`.

## 2. Acceptance criteria

1. A spec whose footer link is `{label: string, href: null, action: "consent-open"}` loads through `loadNavigationSpec` (`invalidNavigationSpec` returns null).
2. Each of these is refused by `invalidNavigationSpec` with an error naming the entry's path (`footer.columns[0].links[0]` or `desktop.items[0]` prefix): footer link with unknown action; blank action; string `href` plus action; `href: null` and no action; a desktop dropdown-group link carrying `action` with a string `href`.
3. `projectRelatedPageRoutes` on the committed `pass-related-page-routes-footer` fixture returns `[{terms}, {contact}]` (never throws, never emits the action entry); a footer column holding only an action entry plus the consuming page still resolves as that page's container.
4. `projectCountyGroupedCities`' footer fallback branch never places a non-string-`href` link into `cities`.
5. All pre-existing nav-closure and canonical fixtures keep passing.

## 3. Read-first list

- `.claude/skills/dev-build-astro/scripts/lib/navigation/index.js` — the only code file you change for D1–D4.
- `.claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js` — `projectCountyGroupedCities` helper (D6).
- `.claude/skills/dev-build-astro/test/canonical-data-source-fixtures/pass-related-page-routes-footer/fixture.json` — the green target for criterion 3.
- `.claude/skills/dev-build-astro/scripts/fixtures/nav-closure/` — six new fixtures (`consent-open`, `footer-action-{unknown,blank,both,neither}`, `desktop-action`); read `_navigation-spec.json` in each.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

- `lib/navigation/index.js`: add `const NAVIGATION_ACTIONS = ['consent-open'];` and export it in `module.exports`.
- `invalidLink(link, label)`: before the `href` string check add `if (link.action !== undefined) return \`${label}.action is not allowed\`;` so every route-only surface refuses the key.
- New private `invalidFooterLink(link, label)`: object check, `label` string check, then when `link.action !== undefined` require `link.href === null` (`\`${label}.href must be null when action is set\``), `link.action` a non-empty string (`\`${label}.action must be a non-empty string\``) and a member of `NAVIGATION_ACTIONS` (`\`${label}.action must be one of: consent-open\``); otherwise return `invalidLink(link, label)`.
- `invalidNavigationSpec`: footer `links[]` loop calls `invalidFooterLink` instead of `invalidLink`.
- `projectRelatedPageRoutes`: filter each footer column's `links` to `typeof link.href === 'string'` when building containers, and filter the resolved `container`'s links to string `href` before the `some`/`filter`/`map` `normalizeRouteHref` calls. `collectNavigationClosureHrefs`, `classifyNavigationHref`, `normalizeRouteHref` unchanged.
- `verify-canonical-data-source-fixtures.js`: in `projectCountyGroupedCities` footer fallback, map `column.links.filter((link) => typeof link.href === 'string')` into `cities`.
- Owned paths: the two files above. Shared test resource: `nav-closure-selftest`, `canonical-fixtures` commands below. Chunks that must land first: none (wave 1).

## 5. Do-not, reasons and exceptions

- Do not edit any test, fixture or spec file: planned tests are locked; a red planned test or wrong expectation is a mismatch returned to A, never fixed here.
- Do not change `verify-nav-closure.js`, fixtures, or `canonical-data-source-fixtures` fixtures: the committed cases define the contract; changing them weakens the proof.
- Do not touch `collectNavigationClosureHrefs` or desktop/dropdown/mega-menu validators beyond the `invalidLink` guard: extra keys like `isFeatured` must stay unjudged.
- Do not widen the action list or accept `href: "#"` fragments: the closed list is locked by the design.
- Do not add a footer template or button rendering: the design states no framework footer template exists.
- Do not run `akrogon verify` or the full `checks` suite: A owns those.
- Restating: return a mismatch with evidence to A instead of changing scope, tests, or interfaces; the only exception is a revised brief from A authorizing it.

## 6. Ordered steps

1. Run `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Edit `lib/navigation/index.js` per section 4 (criteria 1–3).
3. Edit `verify-canonical-data-source-fixtures.js` `projectCountyGroupedCities` (criterion 4).
4. Run the two commands in section 7; both must pass all cases including the six new ones (criteria 1, 2, 3, 5).
5. Commit only these two files on the detached HEAD with a message `feat(footer-action-entry): footer action union in navigation spec`; report the commit ID.

Advisory size: 2 files, under 20 turns.

## 7. Commands

```sh
node .claude/skills/dev-build-astro/scripts/verify-nav-closure.js --self-test
node .claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js
```

Both must exit 0, run via `akrogon run-check` as below.

## 8. Done-when, evidence and report

Done when both commands pass on the committed head of your worktree and the commit ID is returned. Keep command output through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line; read cited logs with `akrogon log <path>`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
