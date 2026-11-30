# Brief W1U7 — repair F2+F3: crawl carries "ignore", gate input follows sitemap membership

## 1. Goal

Repair review-B findings F2 and F3 in the conversion crawl and the emdash sitemap gate. F2: a valid Astro build with the default `trailingSlash` policy records `trailing_slash: "ignore"` and must convert and crawl instead of hard-erroring. F3: the emdash sitemap gate's indexable input must follow the sitemap membership contract so the root-routes offer conversion passes. The reproduction tests are already committed and red; your code turns them green. Plan decisions D6/D1/D8 as refined by the check.fix note in the leaf plan.md.

## 2. Numbered acceptance criteria

1. `.claude/skills/dev-build-emdash/test/crawl-compare.test.ts` — test "a static build with trailing_slash ignore crawls instead of failing the policy read" passes. Currently red with exit 1 (`CRAWL_COMPARE_FAILED: malformed ... trailing_slash "ignore"`). All other tests in the file unchanged in outcome.
2. `.claude/skills/dev-build-emdash/test/gates/sitemap-emdash.test.ts` — test "offer-conversion shape passes: offer loc extra to the crawl, adapted page absent from the sitemap" passes. Currently red with `SITEMAP_MISSING_ROUTE:/contact` and `SITEMAP_EXTRA_ROUTE:/spring-sale`. All other tests in the file unchanged in outcome.
3. crawl-compare additionally writes the served HTML of `page-entry-map.json` routes that have no `.page-map.json` counterpart (the conversion-added offer) into `dist-emdash` as inventory — fetched, written to the layout the carried policy implies, recorded in the crawl manifest — but produces no compare rows for them because no approved static counterpart exists. There is no test for this specific behavior; it exists because without it the gate input for a member with crawled html cannot carry real robots, and the offer member would always be a phantom.
4. You write and edit no test file. A test red after your correct code is a mismatch returned to A.

## 3. Read-first list

- `.claude/skills/dev-build-emdash/scripts/crawl-compare.ts` — the crawl, `readTrailingSlashPolicy`, the route capture loop, the record write.
- `.claude/skills/dev-build-astro/scripts/verify-sitemap.js` — `verifyEmdashDist`, `expectedPages`, `emdashHtmlFiles`, `emdashPageRoute`, `emdashRobotsContent`, the page-entry-map/static-routes input validation.
- `.claude/skills/_shared/libraries/file-route/index.js` — `fileUrl`, `fileRoute`, `canonicalRouteKey`, `readUrlPolicy`: the shared policy machinery; `trailing_slash: "ignore"` is already a valid value here.
- `.claude/skills/dev-build-emdash/test/crawl-compare.test.ts` (the F2 repro test), `.claude/skills/dev-build-emdash/test/gates/sitemap-emdash.test.ts` (the F3 repro test) — read only, never edit.
- `ponytail.md` in the implement-issue skill folder.
- Leaf plan.md `## Implementation notes — check.fix round 1` for the binding refinement text (F2/F3 bullets). Path in the registered checkout: `/home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-static-parity/static-head-and-urls/static-head-and-urls/plan.md`.

## 4. Change list and needed interfaces

Paths you own:

- `.claude/skills/dev-build-emdash/scripts/crawl-compare.ts`
- `.claude/skills/dev-build-astro/scripts/verify-sitemap.js`

Chunks that must land first: none. Creation commit: 0d3fe3910a7896c104981a2b4712bc9688e00ad7

Required changes:

**crawl-compare.ts:**
1. `readTrailingSlashPolicy` accepts `"ignore"` as a valid value alongside `"always"`/`"never"`. Update the header comment that says it is malformed input.
2. Layout: `"always"` writes `<route>/index.html`; `"never"` and `"ignore"` both write `<route>.html` (file form). The `.build-origin.json` record writes `format: "directory"` only for `"always"`, `"file"` otherwise, and carries `trailing_slash` verbatim including `"ignore"`. Update the comments that describe the mapping.
3. After the `.page-map.json` route capture loop, read `page-entry-map.json` at the project root when it exists (a fill artifact; absent in some conversion shapes — treat absent as empty, never an error). For every `route` in it that is NOT already captured from `.page-map.json`: fetch it from the crawled origin with redirect manual, record it in `.crawl-manifest.json` with its status, and when the answer is 200 HTML write the body into `dist-emdash` at the layout path the carried policy implies. No compare row, no approved-side fetch: these routes have no static counterpart. Routes answering non-200 or non-HTML still get their manifest row but no html file.

**verify-sitemap.js, function `verifyEmdashDist`:**
4. Replace the input construction so the indexable set follows the sitemap membership contract instead of "every crawled html file":
   - Members are the union of `page-entry-map.json` `route` values and `static-routes.json` `routes` values, compared slashless-normalized (strip trailing slash except root) so `/products/widget` matches either form.
   - A crawled html file whose slashless-normalized route is NOT a member contributes nothing (adapted pages like `/contact` are served but are neither entries nor static rows; the sitemap omits them by the existing contract — see `served-rest-routes.test.ts` "Adapted static pages are neither entries nor static-routes rows").
   - A member WITH a crawled html file contributes its record exactly as today: real `robots_content` from the file, pathname shaped by `fileRoute`/`fileUrl` over the carried policy. This keeps `SITEMAP_NOINDEX_LISTED` real.
   - A member WITHOUT a crawled html file contributes its membership pathname (slashless-normalized) as an expected indexable route — the offer is conversion-added content that the compare crawl never includes because it has no static counterpart. (Design limit, record in your report: a member neither crawled nor listed escapes both sides.)
   - `expectedPages` currently takes records of `{route, robots_content}` and derives paths itself. The simplest correct implementation: build the records array as today from crawled html but filtered to members only, then append phantom records `{route: <member route>, robots_content: ""}` for members with no crawled file. Verify `expectedPages`/`fileUrl` produces the right pathname for such phantom routes under `format file` (it does: `shapePathname` strips `.html` only when present, `/spring-sale` stays `/spring-sale`). Confirm with the test; if the phantom pathname comes out wrong under some policy, adjust inside `verifyEmdashDist` only — never edit the shared file-route library.
5. The input validation of page-entry-map/static-routes already present stays; you may reuse the parsed values instead of re-reading.

Do NOT change: `collectSitemapLocs`, the social-image check, the collection-sitemap-404 manifest check, anything in the static (non-emdash) branch, the shared file-route library, `pattern-emdash-*` kit files, `sitemap-builder.ts`, `build-seed.ts`. Those belong to other units or are out of scope.

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file — planned tests are locked; a red or wrong test is a mismatch returned to A with evidence. Exception: a revised brief from A authorizing the change.
- Do NOT edit the shared `_shared/libraries/file-route` code: other verifiers consume it; a needed change there is a mismatch. Exception: none in this brief.
- Do NOT add the offer route to the compare pass: there is no approved static counterpart to compare against; comparison is not inventory. Exception: none.
- Do NOT weaken `SITEMAP_NOINDEX_LISTED`, `SITEMAP_MISSING_ROUTE` or `SITEMAP_EXTRA_ROUTE` semantics for members — the whole point of the gate is the membership contract. Exception: none.
- Standing: never run any `git stash` subcommand — every worktree of a repo shares one stash and a pop can lift a sibling worker's edit; to check behavior on the base use a second worktree of the base instead. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once, so A's cherry-pick carries all the work. Exception: none.
- Standing: run commands unattended — no command that waits on a human; no poll or sleep loops; run a slow command once in the foreground with the tool timeout set above its expected run time; re-express a harness denial inside the same grant and identity (a simpler single command, the configured runner, your own read or edit tool), never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch to A with the denial text verbatim; name no env file path on a command line; a value you need that is not declared is a mismatch, not a formulation to work around. No human answers your commands and you read only this brief, so the rule reaches you only here; there is no exception.
- Never stop a process by command-line pattern (`pkill -f`, `killall`, `pgrep ... | xargs kill`): the pattern matches A's, sibling workers' and other leaves' runs. Stop a run with `akrogon stop-run <run-id>`, the id the `run` line printed at start carries, and return a run you cannot stop that way as stuck in your report.

Reasons restated: tests are locked because A owns the proof surface and your code must be accepted by a proof you did not write; the shared library is shared because divergent policy math breaks every verifier; compare-is-not-inventory because a phantom approved side would manufacture mismatches; the membership semantics are the contract the live sitemap implements. The stash ban protects sibling work; the unattended rule exists because no human is present.

## 6. Ordered steps

Advisory size: 2 files, under 24 turns.

1. Read the leaf plan notes (check.fix round 1, F2/F3 bullets) and both repro tests.
2. crawl-compare.ts: accept `"ignore"`, file layout for never+ignore, verbatim carry. Run the F2 repro test: expect it green.
3. crawl-compare.ts: member-inventory fetch/write for page-entry-map routes missing from `.page-map.json`.
4. verify-sitemap.js: membership-filtered input + phantom member records. Run the F3 repro test: expect it green.
5. Run both full targeted commands from section 7. Everything must pass.
6. Commit exactly one commit. Mirror-copy nothing.

## 7. Commands

Run through `akrogon run-check --name <label> -- <cmd>` (cite the printed `check <label>: <exit> <path>` lines in your report):

```
akrogon run-check --name u7-crawl-lane -- bash -c 'cd <worktree> && timeout 600 bun test ./.claude/skills/dev-build-emdash/test/crawl-compare.test.ts'
akrogon run-check --name u7-gate-lane -- bash -c 'cd <worktree> && timeout 300 bun test ./.claude/skills/dev-build-emdash/test/gates/sitemap-emdash.test.ts'
```

The crawl-compare lane is minutes-sized (production builds inside several tests); use a 900s tool timeout. The gate lane is seconds. You may also run the two repro tests by `--test-name-pattern` during iteration.

## 8. Done-when, evidence and report

Both lanes pass with the reproduction tests green and every pre-existing test still passing. Report the four fill-in lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
