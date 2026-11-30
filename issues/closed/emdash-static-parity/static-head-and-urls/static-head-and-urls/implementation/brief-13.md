# Brief W4U13 — repair F10 remainder: robots from the final HTML answer

## 1. Goal

Repair the F10 always-slash remainder: under always-slash the bare inventory route answers 307 to the slash form, so robots extraction off the direct response sees nothing. The reproduction is committed and red — a real always-slash conversion with an editor-noindexed offer; your code turns it green. Plan decisions in leaf plan.md `## Implementation notes — check.fix round 4`.

## 2. Numbered acceptance criteria

1. `.claude/skills/dev-build-emdash/test/crawl-compare.test.ts` — "an always-slash conversion passes both gates for an editor-noindexed offer and rejects its listing" passes whole. Currently red: the manifest row carries `status: 307` with no `robots`. The test asserts the row keeps the 307 identity AND carries robots noindex, correct omission passes both gates, incorrect listing fails SITEMAP_NOINDEX_LISTED.
2. The round-3 test "a conversion-added route's inventory row carries the runtime robots answer" (bare 200 shape) still passes.
3. All other tests unchanged. You write and edit no test file.

## 3. Read-first list

- `.claude/skills/dev-build-emdash/scripts/crawl-compare.ts` — the inventory loop, `fetchManual`, `readTrailingSlashPolicy`.
- The reproduction test — read only.
- Leaf plan.md `## Implementation notes — check.fix round 4` at `/home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-static-parity/static-head-and-urls/static-head-and-urls/plan.md`.
- `ponytail.md` in the implement-issue skill folder.

## 4. Change list and needed interfaces

Paths you own:

- `.claude/skills/dev-build-emdash/scripts/crawl-compare.ts`

Chunks that must land first: none. Creation commit: 18e70a7f23080aafb5dfee2e66ec01b68ff98df6

Required change — one precise edit:

In the inventory loop only: the manifest row keeps the FIRST manual response exactly as today (route identity, status, location). The robots extraction changes: when the first response is not a 2xx html answer but carries a `location`, follow the redirect chain manually — same-origin absolute URL resolution against the fetched URL, a bounded hop count (5 is plenty; a chain that never reaches a 2xx html yields no robots key), stopping at the first 2xx response — and parse the robots meta from THAT html. A direct 2xx keeps today's behavior exactly (no extra fetches). Encode in the comment: the row's identity is the runtime's answer to the bare route; the robots evidence belongs to the final HTML page the carried slash policy selects, which is what a crawler indexes.

Do NOT change: `fetchManual` itself (other callers keep their direct-response contracts), redirect-source/asset/probe fetching, the no-html-write inventory contract, verify-sitemap.js, any test file.

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file — planned tests are locked; a red or wrong test is a mismatch returned to A with evidence. Exception: a revised brief from A authorizing the change.
- Do NOT use `redirect: "follow"` on the identity fetch — the manifest row must keep the manual first response; the follow is a separate bounded chain for extraction only. Exception: none.
- Do NOT record robots from a non-2xx or non-html final answer — absent evidence keeps the indexable default. Exception: none.
- Do NOT follow cross-origin redirects — the evidence is the site's own page; a cross-origin location ends the chain with no robots key. Exception: none.
- Standing: never run any `git stash` subcommand — every worktree of a repo shares one stash and a pop can lift a sibling worker's edit; to check behavior on the base use a second worktree of the base instead. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once. Exception: none.
- Standing: run commands unattended — no command that waits on a human; no poll or sleep loops; run a slow command once in the foreground with the tool timeout set above its expected run time; re-express a harness denial inside the same grant and identity (a simpler single command, the configured runner, your own read or edit tool), never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch to A with the denial text verbatim; name no env file path on a command line; a value you need that is not declared is a mismatch, not a formulation to work around. No human answers your commands and you read only this brief, so the rule reaches you only here; there is no exception.
- Never stop a process by command-line pattern (`pkill -f`, `killall`, `pgrep ... | xargs kill`): the pattern matches A's, sibling workers' and other leaves' runs. Stop a run with `akrogon stop-run <run-id>` and return a run you cannot stop that way as stuck in your report.

Reasons restated: tests are locked because A owns the proof surface; the identity/evidence split keeps the redirect contract honest while reading what a crawler reads; the stash ban protects sibling work; the unattended rule exists because no human is present.

## 6. Ordered steps

Advisory size: 1 file, under 10 turns.

1. Read the plan notes and the reproduction.
2. Make the edit. Run the reproduction by pattern (`always-slash conversion passes both gates`; minutes-sized — 600s tool timeout): expect green whole.
3. Run the full crawl lane in section 7. Commit exactly one commit.

## 7. Commands

Run through `akrogon run-check --name <label> -- <cmd>`, citing the printed `check <label>:` lines:

```
akrogon run-check --name u13-crawl-lane -- bash -c 'cd <worktree> && timeout 900 bun test ./.claude/skills/dev-build-emdash/test/crawl-compare.test.ts'
```

## 8. Done-when, evidence and report

The lane green, the reproduction passing whole, pre-existing tests unchanged. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
