# Brief 8 (R2): make the end-offer "other routes unchanged" check deterministic

## 1. Goal
Plan I10 (R2), D13. On the leaf branch `test/end-offer.test.ts` fails 4 tests, twice in a row, with 57 pass: "end offer on_site via functions > the hub's other routes match their earlier captureSite", "... > ended-checks.json is written and passes", the same two for `off_site`, and the `gone` CLI test (`ENDED_CHECKS_FAILED ... other routes changed: /locations/north-town undeclared`). U6 reported 61 pass in its own worktree. Find the root cause and fix it.

## 2. Numbered acceptance criteria
1. Root cause stated with evidence in your report. Known facts: `captureSite` (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts` lines 574-612) captures routes one after another in ONE browser context, so cached dev-server assets (`/@vite/client`, `/src/styles/app.css`, `/node_modules/@emdash-cms/admin/dist/styles.css?url`, ...) are recorded only on the first route that loads them. In the failing run the assets sit on `/locations/south-ville` in the earlier capture and on `/locations/north-town` in the later one, shown as `missing` and `undeclared` diffs. So the two captures have different route order or route sets, or cache state differs. Find which, and why it passed in U6's worktree.
2. The fix removes that cause. `endedChecks` compares the hub's other routes using the same route list in the same order for both captures, and the before-capture comes from the same function and settings as the after-capture. A cold-server difference must not be hidden by clearing more fields or dropping asset diffs. Do not edit `unchanged-output.ts` (another skill's code, D14).
3. Fail-first test: a test that fails on the current code for the named cause (for example different route order between the before and after captures) and passes after the fix, runnable without the 4-minute hub if the cause allows it.
4. `bun test ./.claude/skills/dev-build-emdash/test/end-offer.test.ts --timeout 900000` gives 0 fail, run twice in a row.
5. The criteria of brief-6 still hold: no DELETE, redirect before first unpublish, `ADS_NOT_CONFIRMED` before any request, resume, disclaimer and privacy 200, sitemap check.

## 3. Read-first list
`scripts/end-offer.ts` (`endedChecks`, `runEndOffer`), `test/end-offer.test.ts`, `test/helpers/offer-hub-end.ts` (`startEndHub` and its warm-up pass), `unchanged-output.ts` (`captureSite`, `compareSites`, read-only), `plan.md` D13, D14, I8, I10. All paths under `.claude/skills/dev-build-emdash/` unless given in full.

## 4. Change list and interfaces
Owned: `scripts/end-offer.ts`, `test/end-offer.test.ts`, `test/helpers/offer-hub-end.ts`. R1 runs beside you and owns `scripts/add-offer.ts`, `scripts/lib/*`, `test/add-offer*.test.ts`, `test/helpers/offer-hub-publish.ts`: do not touch them. Keep every exported signature of `end-offer.ts`.

## 5. Do-not, reasons and exceptions
- Do not weaken the check (no dropping asset or missing diffs, no skipping routes to pass). Reason: a real change on a running route must fail the run. Exception: none.
- Do not add retries or fallbacks other than the existing 60 s route polling. No DELETE.
- Never open, print, append to or write `.env` or `.env.*`. Use `$TMPDIR`. Stop every dev server and workerd process you start.
- Return a mismatch with evidence instead of changing scope. Exception: a revised brief from A.

## 6. Ordered steps
1. Reproduce with the smallest run (one target) and log the two route lists and orders.
2. Name the cause, write the fail-first test, fix.
3. Run the whole `end-offer.test.ts` twice.
Advisory size: 3 files, under 80 turns.

## 7. Commands
`bun install --frozen-lockfile` first. Then `bun test ./.claude/skills/dev-build-emdash/test/end-offer.test.ts --timeout 900000` (twice), `AKROGON_BASE=ac98d5c13991aa8455a7a42ba0e8a5a591e3b50f bun run hooks:parity && bun run contracts:verify`, and the strict typecheck of changed files with the `skills:typecheck` flags. Record wall times.

## 8. Done-when, evidence and report
All criteria proven, pasted output. Commit only your chunk, plain message, no co-author or attribution line, return the commit ID.
Changed files and reasons: <paths and why>
Tests run: <commands, results, wall time>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
