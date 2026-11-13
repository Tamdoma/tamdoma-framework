# Sub-brief 2 (unit U2): verify-network call site

Worktree: `/home/ivan/.akrogon/worktrees/framework/satellite-body-routes-u4` (detached at `3a7053e540`). Edit only this worktree.

## 1. Goal

Plan decision D4 in `plan.md`. Leaf criterion 4 and the repair leg of criterion 5: the network verify pass runs the same route-membership check assembly runs, so a built network whose page body holds `/contact/` gets a `links` repair naming `/contact` — this is the path carrying the fix to already-built networks. U1's `linkRouteFindings` and the brief `routes` field are already landed on the base commit.

## 2. Numbered acceptance criteria

1. `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts` — the `internal body links resolve against the sitemap routes` test passes:
   - verify exits 0, repairs envelope holds one entry `site-1/page-01` kind `links`;
   - its items contain exactly `link_target_not_route: /contact/ -> /contact`;
   - the repair brief at `spec_path` carries `routes` deep-equal to the sitemap's `{slug,title,url_path}` rows and validates against the brief schema.
2. The whole `verify-network.test.ts` file passes — no other finding changes shape.

## 3. Read-first list

- `/.pi/agent/skills/implement-issue/ponytail.md`
- `plan.md` in the leaf folder (D4, Implementation notes).
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — `checkPage` (~602): the hub-child check (~713) sits outside the `staleGen` gate; `add(buckets, site, slug, code, detail)` is the emit form; `site.sitemap.pages` is already loaded by `loadSite`.
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` — the landed `linkRouteFindings(ownRoute, routes, body)` export and `bodyLinks`.
- `.claude/skills/write-satellite-content/test/verify-network.test.ts` — the new test at file end.

## 4. Change list and needed interfaces

In `checkPage`, beside the hub-child check and outside the `staleGen` gate (the hub block already sits there — same body-vs-sitemap comparison class): run `linkRouteFindings(ownRoute, routes, doc.body)` and for each row emit `add(buckets, site, slug, 'link_target_not_route', row.target + (row.suggested_route ? ' -> ' + row.suggested_route : ''))`.

- `routes` = `site.sitemap.pages.map((p) => p.url_path)`.
- `ownRoute` = `(sitemapPage?.url_path ?? doc.frontmatter.url_path)` with one non-root trailing `/` stripped; absent → `'/'`. (`sitemapPage` is already bound above for the hub check; `doc.frontmatter.url_path` may be `unknown` — read its string value defensively the way neighboring code reads frontmatter fields, falling back to `'/'`.)
- `doc.body` is the committed body; verify runs this whether or not `staleGen` fired — bodies assembled before the fix must be caught here.

`linkRouteFindings` signature (landed): `(ownRoute: string, routes: string[], body: string) => { target: string; suggested_route: string | null }[]`.

Owns: `.claude/skills/write-satellite-content/scripts/verify-network.ts` only. No test edits.

## 5. Do-not, reasons and exceptions

- Write or edit no test or fixture. Reason: tests are locked by plan; exception: none.
- Do not gate the check on `staleGen` — criterion 4 exists for pre-fix bodies whose hashes match. Reason: the check compares body to sitemap, not to evidence; exception: none.
- Do not read routes from the brief — the sitemap is the record; the brief's `routes` is writer guidance. Reason: design correction C F3; exception: none.
- Do not reuse `targetPath` folding or any fold for validity — `linkRouteFindings` owns membership and suggestion. Reason: design binds exact membership; exception: none.
- Mismatch rule: if `checkPage`'s real shape differs (e.g. `site.sitemap` absent), return a mismatch naming the difference. Exception: a revised brief from A.
- Restated: one call site, sitemap record, outside the stale gate, mismatch beats improvisation.

## 6. Ordered steps

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in the worktree.
2. Read `checkPage` around line 713; add the call site.
3. Run the §7 command via `akrogon run-check`; iterate.
4. Commit once on the detached HEAD: `feat(satellite-body-routes): verify checks body links against sitemap routes`.

Advisory size: 1 file, under 12 turns.

## 7. Commands

- `akrogon run-check --name u2-verify --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-final-links/satellite-body-routes -- bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts`

Run from the worktree root; cite the printed `check <name>: <exit> <path>` line.

## 8. Done-when, evidence and report

Done when §7 passes with the pasted `check` line and your commit exists. Report the commit id and these fill-ins:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
