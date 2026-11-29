# Repair brief F1 — inline CSS preview must not abort collection

## 1. Goal

Repair review finding F1 of leaf `pagespeed-cause` in `integrations/pagespeed/commands/collect.ts`: item entries whose `url` is not a parseable http(s) URL are skipped, so a Lighthouse stylesheet text preview (or any non-URL string) never aborts the PSI parse and never consumes a cap slot. Leaf plan with the corrected decision note: `/home/ivan/Work/infra/tamdoma/framework/issues/open/technical-seo-loop/pagespeed-cause/pagespeed-cause/plan.md` — read the `Implementation notes` lines dated `2026-11-28 (check.fix A, review-B F1)` before editing.

## 2. Numbered acceptance criteria

1. In `parsePsiMeasured`'s opportunity URLs derivation, an item whose `url` string does not parse with `new URL` is skipped silently (one local `try`/`catch` or equivalent validation — follow the file's own guard style).
2. An item whose URL parses but is not `http:`/`https:` protocol is also skipped (it would strip to a `"null"` origin or carry no meaningful path for triage).
3. Valid http(s) item URLs behave exactly as before: stripped to origin plus path, deduped after stripping in first-seen order, capped at 3, key omitted when empty.
4. A skipped entry never counts toward the cap of 3 (only collected valid URLs count).
5. The committed reproduction test `a Lighthouse inline CSS preview in item urls never aborts collection` in `integrations/tests/pagespeed.test.ts` passes, with the file's other tests unchanged and passing.
6. No other file is edited — in particular not the test file and not `integrations/pagespeed/shared.ts`.

The test is already committed in this worktree and is red before your repair (reproduction of a proven bug). You write and edit no test: if the test is wrong or stays red once your code is correct, return a mismatch, never a test fix.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.
- `integrations/pagespeed/commands/collect.ts` lines ~236–258 — the URLs derivation you repair.
- The test case `a Lighthouse inline CSS preview in item urls never aborts collection` at the end of describe `opportunity item urls` in `integrations/tests/pagespeed.test.ts` — read it as the exact contract.
- The plan's Implementation notes lines named in section 1.

## 4. Change list and needed interfaces

- `integrations/pagespeed/commands/collect.ts` — the only file you edit. The repair is small: inside the items loop, guard the `new URL` construction and skip non-parseable or non-http(s) entries. Match the file's existing style (single quotes, `isRecord` guard style, no optional chaining where a guard reads better).
- Chunks that must land first: none — the reproduction tests are already committed.
- Paths this unit owns: `collect.ts` only.
- Shared test resource: none.
- Consumed output of other units: none.
- Commit A created this worktree at: `e89deb53ab` (look up the full sha with `git rev-parse HEAD`).

## 5. Do-not, reasons and exceptions

- Do not edit any test file: tests are locked; a red test on correct code is a mismatch return. Exception: a revised brief from A.
- Do not restructure the opportunities pipeline, change the cap, order or strip semantics beyond criteria 1–2, or touch anything outside `collect.ts`: minimal diff, root cause only. Exception: none.
- Do not swallow errors broadly: only the URL-parse step is guarded; a parse error of the PSI body itself must still fail as before (criteria 1–2 name the exact skip). Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft <base sha>` and make the unit's returned commit once, so A's cherry-pick carries all the work.
- Run commands unattended: write no command that waits on a human; write no poll or sleep loop; run a slow command once in the foreground with the tool timeout above its expected run time and wait on its exit inside your turn; re-express a harness denial inside the same grant and identity (a simpler single command, the configured runner, your own read or edit tool), never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch with the denial text verbatim. Name no env file path on a command line; a value you need that is not declared is a mismatch, not a formulation to work around. No human answers your commands and you read only this brief, so the rule reaches you only here; there is no exception.
- Do not start other agents or subagents; do not stop processes by command-line pattern (`pkill -f`, `killall`): the pattern matches other lanes' runs.

Reasons and exceptions restated: the tests are A's contract, the minimal diff is the repair's scope discipline, stashes cross-contaminate sibling workers, and unattended execution is required because no human is present — each exception is a revised brief from A, none for the process rules.

## 6. Ordered steps

1. Read `ponytail.md`, the plan note, and the test case (acceptance: you can state exactly which entries are skipped and why the cap counts only valid URLs).
2. Implement the guard in `collect.ts` (criteria 1–4).
3. Run the targeted command below; all tests must pass (criterion 5). If red: repair within your file; if the test itself is wrong, return a mismatch.
4. Commit your chunk as ONE commit with message starting `fix(pagespeed)`; include the commit ID in your report.

Advisory size: 1 file, under 8 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Targeted tests (run in this worktree, cwd at its root):

```
akrogon run-check --name f1-collect-repair -- bun test --timeout=30000 --isolate ./integrations/tests/pagespeed.test.ts
```

Cite the printed `check f1-collect-repair: <exit> <path>` line in your report. A runs criterion proof and `checks` separately; you run no other test command.

## 8. Done-when, evidence and report

Done when: criteria 1–6 hold, the targeted command exits 0, and your one commit contains exactly `integrations/pagespeed/commands/collect.ts`. Report back the commit ID, the `check f1-collect-repair:` citation, and pasted results. Your commit changes no test file, so no `Test-Change:` trailer applies.

End your report with these four fill-in lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
