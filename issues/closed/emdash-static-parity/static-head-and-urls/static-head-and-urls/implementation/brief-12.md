# Brief W3U12 — repair F10: inventory rows carry robots evidence, gate consumes it

## 1. Goal

Repair F10: a conversion-added offer the editor noindexes is correctly omitted from the production sitemap, but the sitemap gate fails it SITEMAP_MISSING_ROUTE because the phantom-member fallback assumes every member without crawled html is indexable. The crawl already fetches the offer over HTTP — the robots answer is in the response body and is being discarded. Reproductions are committed and red; your code turns them green. Plan decisions in leaf plan.md `## Implementation notes — check.fix round 3`.

## 2. Numbered acceptance criteria

1. `.claude/skills/dev-build-emdash/test/crawl-compare.test.ts` — "a conversion-added route's inventory row carries the runtime robots answer" passes. Currently red: the manifest inventory row has no `robots` field.
2. `.claude/skills/dev-build-emdash/test/gates/sitemap-emdash.test.ts` — both "a noindex inventory offer omitted from the sitemap passes" and "a noindex inventory offer listed in the sitemap fails SITEMAP_NOINDEX_LISTED" pass. Currently red: the gate ignores manifest robots evidence.
3. The round-1/round-2 tests keep passing: "offer-conversion shape passes" in the gate file (an INDEXABLE phantom member must still be expected in the sitemap), the root-routes both-gates test and the full crawl lane.
4. You write and edit no test file.

## 3. Read-first list

- `.claude/skills/dev-build-emdash/scripts/crawl-compare.ts` — the inventory loop (`for (const route of new Set(entryRoutes))`) and the `fetchManual` helper; the `ManifestEntry` type.
- `.claude/skills/dev-build-astro/scripts/verify-sitemap.js` — the membership/phantom block (around lines 534-572) and `emdashRobotsContent`.
- The three reproduction tests — read only.
- Leaf plan.md `## Implementation notes — check.fix round 3` at `/home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-static-parity/static-head-and-urls/static-head-and-urls/plan.md`.
- `ponytail.md` in the implement-issue skill folder.

## 4. Change list and needed interfaces

Paths you own:

- `.claude/skills/dev-build-emdash/scripts/crawl-compare.ts`
- `.claude/skills/dev-build-astro/scripts/verify-sitemap.js`

Chunks that must land first: none. Creation commit: 3547e602c6adba0f0539d86b74b6b95d8eedab99

Required changes:

1. **crawl-compare.ts — record the robots answer.** In the inventory loop, parse `<meta name="robots" content="...">` from the fetched html (`fetched.text` — only when status is 2xx and the body parses as html; keep it simple: a single regex or node-html-parser, matching how other meta parsing in this file works) and add `robots` to the manifest row when a robots meta is present. Absent meta → no `robots` key (not an empty string). Extend the `ManifestEntry` type with the optional field. Encode in the comment: this row is the only runtime indexability evidence the sitemap gate can use for a member whose html never enters the parity snapshot.
2. **verify-sitemap.js — consume the evidence.** In the emdash branch phantom-member fallback: read `.crawl-manifest.json` inside the dist tree when it exists (missing or malformed manifest → no robots evidence, same as today). For a member without crawled html, look up the slashless-matching inventory row's `robots` string; use it as the phantom record's robots_content, falling back to `''` when no row or no robots key. A member WITH crawled html keeps winning from the html itself — do not change that path. Careful: the manifest also carries rows for non-member routes (sitemap.xml, probes); match only exact slashless route equality.

Do NOT change: the inventory html write prohibition, the page-map gate, `emdashRobotsContent`, expectedPages, any test file, any fixture.

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file — planned tests are locked; a red or wrong test is a mismatch returned to A with evidence. Exception: a revised brief from A authorizing the change.
- Do NOT write inventory html into dist-emdash under any name — the page-map parity contract stands. Exception: none.
- Do NOT treat a missing robots meta as noindex or vice versa — absent evidence means the indexable default, exactly as a served page without the meta is indexable. Exception: none.
- Do NOT apply manifest robots to members with crawled html — the html is the stronger evidence and the compare pass already verified it. Exception: none.
- Standing: never run any `git stash` subcommand — every worktree of a repo shares one stash and a pop can lift a sibling worker's edit; to check behavior on the base use a second worktree of the base instead. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once. Exception: none.
- Standing: run commands unattended — no command that waits on a human; no poll or sleep loops; run a slow command once in the foreground with the tool timeout set above its expected run time; re-express a harness denial inside the same grant and identity (a simpler single command, the configured runner, your own read or edit tool), never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch to A with the denial text verbatim; name no env file path on a command line; a value you need that is not declared is a mismatch, not a formulation to work around. No human answers your commands and you read only this brief, so the rule reaches you only here; there is no exception.
- Never stop a process by command-line pattern (`pkill -f`, `killall`, `pgrep ... | xargs kill`): the pattern matches A's, sibling workers' and other leaves' runs. Stop a run with `akrogon stop-run <run-id>` and return a run you cannot stop that way as stuck in your report.

Reasons restated: tests are locked because A owns the proof surface; the evidence hierarchy (crawled html, then the runtime's own answer, then the indexable default) mirrors what a crawler sees; the stash ban protects sibling work; the unattended rule exists because no human is present.

## 6. Ordered steps

Advisory size: 2 files, under 14 turns.

1. Read the plan notes and the three reproductions.
2. crawl-compare.ts first, then verify-sitemap.js. Run the three repro tests by pattern (`inventory row carries`, `noindex inventory offer`): all green.
3. Run the lanes in section 7. Commit exactly one commit.

## 7. Commands

Run through `akrogon run-check --name <label> -- <cmd>`, citing the printed `check <label>:` lines:

```
akrogon run-check --name u12-gate-lane -- bash -c 'cd <worktree> && timeout 300 bun test ./.claude/skills/dev-build-emdash/test/gates/sitemap-emdash.test.ts'
akrogon run-check --name u12-crawl-lane -- bash -c 'cd <worktree> && timeout 900 bun test ./.claude/skills/dev-build-emdash/test/crawl-compare.test.ts'
```

## 8. Done-when, evidence and report

Both lanes green, all reproductions passing, pre-existing tests unchanged. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
