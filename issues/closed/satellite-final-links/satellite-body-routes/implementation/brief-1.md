# Sub-brief 1 (unit U1): route membership in the content contract + assembly call site + brief routes field

Worktree: `/home/ivan/.akrogon/worktrees/framework/satellite-body-routes-u1` (detached at `ea130341d9`). Edit only this worktree.

## 1. Goal

Plan decisions D1, D2, D3, D5 in `plan.md`. One membership function plus its assembly call site, the new finding code, and the `routes` field every page brief carries. Leaf criteria 1, 2, 3 and the first-write leg of 5.

## 2. Numbered acceptance criteria

1. `bun test --isolate ./.claude/skills/write-satellite-content/test/assemble-page.test.ts` — the `internal links must be sitemap routes exactly` describe (7 tests) passes: `/contact/` refuses with detail `link_target_not_route: /contact/ -> /contact` under `ASSEMBLY_FINDING links frozen-pipes`; `/contact`, query+fragment, `#section`, `mailto:`, `tel:`, own route, and `#section` on a `url_path: '/frozen-pipes/'` page pass; `/pricing`, `/404` refuse with no `->` suggestion; `//other.example/contact` refuses with `-> /contact`; `/Contact`, `/contact.html`, `/contact/index.html` refuse with `-> /contact`; a routes-less brief validates and a bad link still refuses.
2. `bun test --isolate ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` — `every prepared page brief lists the sitemap routes` passes: each brief's `routes` deep-equals the sitemap's `{slug, title, url_path}` rows in sitemap order.
3. The whole `prepare-briefs.test.ts` file passes except `page-brief byte baseline` and `content run baseline`, which go red only because briefs now carry `routes` — A re-records those fixtures after you land, so report them red, do not touch them.
4. A brief built before this change (no `routes` key) still passes `page-brief.schema.json` — the field is optional, never required.

## 3. Read-first list

- `/.pi/agent/skills/implement-issue/ponytail.md`
- `plan.md` in the leaf folder (D1, D2, D3, D5, Implementation notes).
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` — `bodyLinks` (line ~1509), the outbound-link section with the "relative targets are internal links" comment.
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` — `addFinding` (~331), the `hashMatches` check block (~530-590), `urlParagraph`, `siteRoot` derivation, `EMPTY_GEOGRAPHY`.
- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/sitemap-contract.ts` — `loadSitemap` (schema + invariant validation, throws `ArtifactLoadStop`).
- `.claude/skills/write-satellite-content/scripts/finding-records.ts` — `FINDING_RECORDS`, `RepairableCode`, `EmittedCode`.
- `.claude/skills/write-satellite-content/scripts/page-brief.ts` — `pageBrief()`, the one construction prep and repair share.
- `.claude/skills/write-satellite-content/data/page-brief.schema.json` — `additionalProperties: false`.

## 4. Change list and needed interfaces

- `content-weaver-contract.ts`: export `linkRouteFindings(ownRoute: string, routes: string[], body: string): { target: string; suggested_route: string | null }[]`.
  - Scan `bodyLinks(body)` (already excludes images). For each link whose `target_url` has no URL scheme (`!/^[a-zA-Z][a-zA-Z0-9+.-]*:/` — so `mailto:`, `tel:`, `javascript:` and `https:` are out of scope; absolute URLs keep `OUTBOUND_LINK_UNPLANNED`), resolve it: `URL.canParse(target, 'https://x.invalid' + ownRoute)` → parsed `.pathname`. A protocol-relative `//host/x` resolves to a different host → refuse. A target `URL.canParse` rejects → refuse, `suggested_route: null`.
  - Members: `routes ∪ {ownRoute}` (ownRoute already normalized by the caller). `target.pathname` must equal one byte-for-byte; query and fragment never compare.
  - Suggestion: fold the target pathname and every route identically — lowercase, strip one non-root trailing `/`, strip a `/index.html` suffix then a `.html` suffix. If exactly one route folds to the target's folded form, `suggested_route` is that route (its canonical spelling); two or zero → `null`.
  - Update the stale comment in `assertPageLinks` saying relative targets keep existing behavior — internal links are now route-checked.
- `assemble-page.ts`: after `siteRoot` is derived, `const sitemap = existsSync(join(siteRoot, '03-ia', 'sitemap.json')) ? loadSitemap(<path>) : null`. Inside the findings loop, before the `emitFindings()` barrier that precedes the anchor-judgment pass (put it in the same block as the swap/ranked-list checks, before the barrier): for each row of `linkRouteFindings(ownRoute, routes, finalBody)` emit `addFinding('link_target_not_route', urlParagraph(finalParas, row.target), row.target + (row.suggested_route ? ' -> ' + row.suggested_route : ''))`. `ownRoute` = `brief.url_path` with one non-root trailing `/` stripped; absent/empty → `'/'`. A missing sitemap contributes no route set and skips the check; a present malformed sitemap halts via `loadSitemap`'s stop.
- `finding-records.ts`: add `link_target_not_route` — kind `links`, remedy: rewrite the link to copy the repair brief's `routes` `url_path` exactly — no added trailing slash — or remove the link when no route belongs in the page.
- `page-brief.ts`: every brief `pageBrief()` returns carries `routes: inputs.sitemap.pages.map(p => ({ slug: p.slug, title: p.display_title, url_path: p.url_path }))`. Repair and dilutor-choice briefs get it too — it is writer guidance, uniformly present.
- `data/page-brief.schema.json`: optional `routes` field — array, items `{slug, title, url_path}` (each a non-empty string, required within the item, `additionalProperties: false` on the item). Not in `required`.

Owns: the five files above. No test edits — the planned tests are A's, already committed at `ea130341d9`.

## 5. Do-not, reasons and exceptions

- Write or edit no test file, fixture or baseline snapshot. A red planned test after your code is correct is a mismatch returned to A. Reason: tests are locked by plan; exception: none.
- Do not touch `prepare-briefs.ts` — `routes` flows through `pageBrief` alone. Reason: one construction owns the field; exception: none.
- Do not fold for validity — folding only names the suggestion. Reason: design Q1 binds exact membership; exception: none.
- Do not special-case `/404`, `/sitemap.xml`, asset paths, or any extension. Reason: the record decides; exception: none.
- Do not weaken the schema (no `required`, no `anyType`). Reason: criterion 3 needs old briefs valid; exception: none.
- Mismatch rule: if the interface conflicts with real code, return a mismatch naming the conflict and the smallest correction — do not widen scope. Exception: a revised brief from A.
- Restated: no test edits, no scope widening, exact membership only, mismatch beats improvisation.

## 6. Ordered steps

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in the worktree (fresh worktree has no node_modules).
2. `content-weaver-contract.ts`: `linkRouteFindings` + comment fix.
3. `finding-records.ts`: the new record.
4. `assemble-page.ts`: sitemap load + call site.
5. `page-brief.ts` + `data/page-brief.schema.json`: the `routes` field.
6. Run the commands in §7 through `akrogon run-check --name u1-<label> -- <cmd>`; iterate until criteria hold.
7. `git add` your files and commit once on the detached HEAD. Message: `feat(satellite-body-routes): route-exact body-link membership and brief routes`.

Advisory size: 5 files, under 25 turns.

## 7. Commands

- `bun test --isolate ./.claude/skills/write-satellite-content/test/assemble-page.test.ts`
- `bun test --isolate ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts`
- `bun test --isolate ./.claude/skills/write-satellite-content/test/finding-records.test.ts`

Run each via `akrogon run-check --name u1-assembly / u1-prep / u1-records -- <cmd>` from the worktree root and cite the printed `check <name>: <exit> <path>` lines.

## 8. Done-when, evidence and report

Done when: the two acceptance criteria in §2 hold with pasted results, only the two named baseline tests remain red, and your commit exists. Report the commit id, the `check` lines, and these fill-ins:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
