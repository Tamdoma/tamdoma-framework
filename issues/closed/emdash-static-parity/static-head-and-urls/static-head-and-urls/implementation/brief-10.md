# Brief W2U10 — repair F9: drop the offer inventory html write, keep the manifest row

## 1. Goal

Repair review-B round-2 finding F9: the crawl's inventory write of conversion-added offer html into dist-emdash breaks the blocking page-map gate, whose contract is the parity snapshot (`.page-map.json` routes ↔ dist-emdash html). The offer html must not live in dist-emdash. The reproduction is committed and red: the root-routes offer conversion test now runs both gates and verify-page-map exits 1. Your code turns it green while keeping the F3 sitemap-gate repair intact.

## 2. Numbered acceptance criteria

1. `.claude/skills/dev-build-emdash/test/crawl-compare.test.ts` — "root-routes fixture crawls clean in production under offer conversion" passes whole, including its new tail: `verify-sitemap` exits 0 with "sitemap-shape: ok" AND `verify-page-map` exits 0, both over the same real crawl output. Currently red at the verify-page-map assertion.
2. `.claude/skills/dev-build-emdash/test/gates/sitemap-emdash.test.ts` — the round-1 F3 repro "offer-conversion shape passes" still passes unchanged (the membership gate input must keep working).
3. All other tests unchanged in outcome.
4. You write and edit no test file. A test red after your correct code is a mismatch returned to A.

## 3. Read-first list

- `.claude/skills/dev-build-emdash/scripts/crawl-compare.ts` — the inventory loop added in round 1 (the `entryRoutes` block).
- `.claude/skills/dev-build-astro/scripts/verify-page-map.js` — read only: the contract is `.page-map.json` routes ↔ dist html (`PAGE_MAP_MISSING_ROUTE`/`PAGE_MAP_EXTRA_ROUTE`); understand why the offer html cannot live in dist-emdash.
- `.claude/skills/dev-build-astro/scripts/verify-sitemap.js` — read only: confirm the phantom-member fallback already covers a member with no crawled html (round-1 U7's `crawledMembers` logic) so dropping the html write keeps the sitemap gate correct.
- The reproduction test in crawl-compare.test.ts ("root-routes fixture crawls clean") — read only.
- Leaf plan.md `## Implementation notes — check.fix round 2` at `/home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-static-parity/static-head-and-urls/static-head-and-urls/plan.md`.
- `ponytail.md` in the implement-issue skill folder.

## 4. Change list and needed interfaces

Paths you own:

- `.claude/skills/dev-build-emdash/scripts/crawl-compare.ts`

Chunks that must land first: none. Creation commit: 66fb4385a4c982b3e2d73644d1da84387d22299a

Required change — one precise edit:

In the inventory loop (the `for (const route of new Set(entryRoutes))` block): keep the fetch and the `.crawl-manifest.json` row exactly as they are (the served status of the offer is recorded), and DELETE the html file write into dist-emdash (the `fileForRoute`/`mkdir`/`writeFile` block) plus the `contentType` capture if it becomes unused. Update the block's comment and the file-header comment that describes inventory: the offer contributes a manifest row only; the sitemap gate's phantom-member fallback covers its sitemap expectation, and the page-map gate's parity snapshot contract means conversion-added html can never live in dist-emdash. If `contentType` in `fetchManual`'s return becomes unused anywhere else, remove the field you added in round 1 — check every consumer first.

Do NOT change: the route capture/compare logic, the file-form retry, `readTrailingSlashPolicy`, verify-sitemap.js, verify-page-map.js, any test file, any fixture.

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file — planned tests are locked; a red or wrong test is a mismatch returned to A with evidence. Exception: a revised brief from A authorizing the change.
- Do NOT write the offer html anywhere else inside dist-emdash under a different name — the gate walks every .html in the tree. Exception: none.
- Do NOT drop the inventory fetch or manifest row — the conversion-added route's served status is real evidence the manifest exists to record. Exception: none.
- Do NOT touch the gates — their contracts are both correct; the round-1 crawl violated one of them. Exception: evidence that verify-sitemap's phantom logic fails the root-routes run even without the html; then return a mismatch with the gate output verbatim.
- Standing: never run any `git stash` subcommand — every worktree of a repo shares one stash and a pop can lift a sibling worker's edit; to check behavior on the base use a second worktree of the base instead. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once. Exception: none.
- Standing: run commands unattended — no command that waits on a human; no poll or sleep loops; run a slow command once in the foreground with the tool timeout set above its expected run time; re-express a harness denial inside the same grant and identity (a simpler single command, the configured runner, your own read or edit tool), never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch to A with the denial text verbatim; name no env file path on a command line; a value you need that is not declared is a mismatch, not a formulation to work around. No human answers your commands and you read only this brief, so the rule reaches you only here; there is no exception.
- Never stop a process by command-line pattern (`pkill -f`, `killall`, `pgrep ... | xargs kill`): the pattern matches A's, sibling workers' and other leaves' runs. Stop a run with `akrogon stop-run <run-id>` and return a run you cannot stop that way as stuck in your report.

Reasons restated: tests are locked because A owns the proof surface; the dist-emdash tree belongs to two gates whose contracts jointly determine what may live in it; the manifest row stays because the crawl's evidence role is unchanged; the stash ban protects sibling work; the unattended rule exists because no human is present.

## 6. Ordered steps

Advisory size: 1 file, under 10 turns.

1. Read the plan notes round 2 and the repro test.
2. Make the edit. Run the root-routes test by pattern (minutes-sized — production build inside; 900s tool timeout): expect green whole.
3. Run the gate lane and the full crawl lane in section 7. Commit exactly one commit.

## 7. Commands

Run through `akrogon run-check --name <label> -- <cmd>`, citing the printed `check <label>:` lines:

```
akrogon run-check --name u10-root-routes-test -- bash -c 'cd <worktree> && timeout 700 bun test ./.claude/skills/dev-build-emdash/test/crawl-compare.test.ts --test-name-pattern "root-routes fixture crawls clean"'
akrogon run-check --name u10-gate-lane -- bash -c 'cd <worktree> && timeout 300 bun test ./.claude/skills/dev-build-emdash/test/gates/sitemap-emdash.test.ts'
akrogon run-check --name u10-crawl-lane -- bash -c 'cd <worktree> && timeout 900 bun test ./.claude/skills/dev-build-emdash/test/crawl-compare.test.ts'
```

## 8. Done-when, evidence and report

All commands green, the reproduction passing whole, pre-existing tests unchanged. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
