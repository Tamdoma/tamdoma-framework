# Repair brief F2 — api_error slots keep the counted sample spread

## 1. Goal

Repair review finding F2 of leaf `pagespeed-cause` in `.claude/skills/test-audit-technical-seo/scripts/rank-pagespeed.ts`: the LCP sample spread and slowest-sample opportunities attach to every lab slot whose samples-file spread holds `largest-contentful-paint`, whatever the main slot's status, while the slot's own status and banding behavior stay untouched. Leaf plan with the corrected decision note: `/home/ivan/Work/infra/tamdoma/framework/issues/open/technical-seo-loop/pagespeed-cause/pagespeed-cause/plan.md` — read the `Implementation notes` lines dated `2026-11-28 (check.fix A, review-B F2)` before editing.

## 2. Numbered acceptance criteria

1. `attachLcpSpread` no longer returns early for non-`measured` slots. The attach happens whenever `sampleSlot.spread['largest-contentful-paint']` exists, for any slot status.
2. The pick for `slowest_sample_opportunities` keeps its exact current conditions: attempts with `counted` true and slot status `measured` only, max `largest-contentful-paint` value — unchanged.
3. `bandLabSlot` is untouched: non-measured slots still get no banding, error slots keep their content verbatim apart from the two added keys.
4. The committed reproduction test `an api_error slot keeps its status and carries the counted samples' spread and slowest opportunities` passes, with the file's other tests unchanged and passing.
5. No other file is edited — in particular not the test file and nothing under `integrations/`.

The test is already committed in this worktree and is red before your repair (reproduction of a proven bug). You write and edit no test: if the test is wrong or stays red once your code is correct, return a mismatch, never a test fix.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.
- `.claude/skills/test-audit-technical-seo/scripts/rank-pagespeed.ts` — `attachLcpSpread` (the function you repair) and `bandLabSlot` (untouched).
- The test case `an api_error slot keeps its status and carries the counted samples' spread and slowest opportunities` at the end of describe `rank-pagespeed lcp sample spread` in `.claude/skills/test-audit-technical-seo/test/rank-pagespeed.test.ts` — read it as the exact contract.
- The plan's Implementation notes lines named in section 1.

## 4. Change list and needed interfaces

- `.claude/skills/test-audit-technical-seo/scripts/rank-pagespeed.ts` — the only file you edit. The repair is minimal: drop the measured-status early return in `attachLcpSpread` (the `sampleSlot === undefined` and spread-key guards stay).
- Chunks that must land first: none — the reproduction tests are already committed.
- Paths this unit owns: `rank-pagespeed.ts` only.
- Shared test resource: none.
- Consumed output of other units: none.
- Commit A created this worktree at: `e89deb53ab` (look up the full sha with `git rev-parse HEAD`).

## 5. Do-not, reasons and exceptions

- Do not edit any test file: tests are locked; a red test on correct code is a mismatch return. Exception: a revised brief from A.
- Do not attach anything to field or origin slots, do not change the pick conditions, do not alter banding: the criteria fix the exact scope. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft <base sha>` and make the unit's returned commit once, so A's cherry-pick carries all the work.
- Run commands unattended: write no command that waits on a human; write no poll or sleep loop; run a slow command once in the foreground with the tool timeout above its expected run time and wait on its exit inside your turn; re-express a harness denial inside the same grant and identity (a simpler single command, the configured runner, your own read or edit tool), never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch with the denial text verbatim. Name no env file path on a command line; a value you need that is not declared is a mismatch, not a formulation to work around. No human answers your commands and you read only this brief, so the rule reaches you only here; there is no exception.
- Do not start other agents or subagents; do not stop processes by command-line pattern (`pkill -f`, `killall`): the pattern matches other lanes' runs.

Reasons and exceptions restated: the tests are A's contract, the minimal diff is the repair's scope discipline, stashes cross-contaminate sibling workers, and unattended execution is required because no human is present — each exception is a revised brief from A, none for the process rules.

## 6. Ordered steps

1. Read `ponytail.md`, the plan note, and the test case (acceptance: you can state why the pick keeps its measured-attempt condition while the attach drops the slot-status gate).
2. Implement the change in `rank-pagespeed.ts` (criteria 1–3).
3. Run the targeted command below; all tests must pass (criterion 4). If red: repair within your file; if the test itself is wrong, return a mismatch.
4. Commit your chunk as ONE commit with message starting `fix(test-audit-technical-seo)`; include the commit ID in your report.

Advisory size: 1 file, under 6 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Targeted tests (run in this worktree, cwd at its root):

```
akrogon run-check --name f2-rank-repair -- bun test --timeout=30000 --isolate ./.claude/skills/test-audit-technical-seo/test/rank-pagespeed.test.ts
```

Cite the printed `check f2-rank-repair: <exit> <path>` line in your report. A runs criterion proof and `checks` separately; you run no other test command.

## 8. Done-when, evidence and report

Done when: criteria 1–5 hold, the targeted command exits 0, and your one commit contains exactly `.claude/skills/test-audit-technical-seo/scripts/rank-pagespeed.ts`. Report back the commit ID, the `check f2-rank-repair:` citation, and pasted results. Your commit changes no test file, so no `Test-Change:` trailer applies.

End your report with these four fill-in lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
