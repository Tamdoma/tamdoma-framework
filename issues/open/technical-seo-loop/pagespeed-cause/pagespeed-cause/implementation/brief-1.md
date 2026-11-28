# Worker brief 1 — collect opportunity item URLs (U1)

## 1. Goal

Implement plan decisions D1, D2 and the README sentence of D9 of leaf `pagespeed-cause`: `collect` keeps up to 3 item URLs (origin plus path, no query, no fragment) on each kept opportunity, as an optional `urls` field typed on `LabOpportunity`, and the integration README documents it. Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/technical-seo-loop/pagespeed-cause/pagespeed-cause/plan.md` (read its D1/D2/D9 verbatim before editing).

## 2. Numbered acceptance criteria

1. In `integrations/pagespeed/shared.ts`, `LabOpportunity` gains `urls?: string[]` (optional). Nothing else in the file changes: the parsers in `parsePagespeedFile`/`parsePagespeedSamplesFile` are untouched.
2. In `integrations/pagespeed/commands/collect.ts` `parsePsiMeasured`, each kept opportunity (the existing filter of audits carrying `metricSavings.LCP`, sorted by savings descending, capped at 5 — unchanged) carries `urls` built from that audit's `details.items[].url` entries:
   - each URL stripped to origin plus path — `new URL(raw)` then `u.origin + u.pathname` — dropping query and fragment
   - deduplicated after stripping, first-seen order of `details.items` preserved
   - capped at 3
   - the `urls` key is omitted entirely when the resulting list is empty (no `details`, no items, or no item carrying a string `url`)
3. `integrations/pagespeed/README.md` gains one sentence documenting the item URLs where it already describes the opportunities/median-sample behavior.
4. The planned tests in `integrations/tests/pagespeed.test.ts` describe `opportunity item urls` pass, with the file's other 41 tests unchanged and passing.
5. No other file is edited.

The planned tests are already committed in this worktree and are red before your implementation. You write and edit no test: if a planned test is wrong or stays red once your code is correct, return a mismatch, never a test fix.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.
- `integrations/pagespeed/commands/collect.ts` — `parsePsiMeasured` opportunities construction (~line 213), the file's existing `isRecord` helper.
- `integrations/pagespeed/shared.ts` — `LabOpportunity` (~line 26).
- `integrations/tests/pagespeed.test.ts` — the two new tests in describe `opportunity item urls` near the end of the file; read them as the exact contract.
- `integrations/pagespeed/README.md` — the collect section you extend by one sentence.

## 4. Change list and needed interfaces

- `integrations/pagespeed/shared.ts` — add `urls?: string[]` to `LabOpportunity`.
- `integrations/pagespeed/commands/collect.ts` — the opportunities `.map` in `parsePsiMeasured` gains the URLs derivation described in criterion 2.
- `integrations/pagespeed/README.md` — one sentence, e.g. that each kept opportunity carries up to three item URLs (origin plus path, query and fragment dropped, empty means the key is absent).

Data shapes: PSI audit entries are `Record<string, unknown>`; `details` may be absent, non-record, or hold no `items` array; item entries may lack `url` or hold a non-string `url` — skip those. Existing file style: `isRecord` guard, single quotes, no optional chaining where a guard reads better — follow the file.

- Chunks that must land first: none.
- Paths this unit owns: the three files above, nothing else.
- Shared test resource: none.
- Consumed output of other units: none.
- Commit A created this worktree at: `25d26013e948ca44bd2e9a299d3ab0809794f930`.

## 5. Do-not, reasons and exceptions

- Do not edit `integrations/tests/pagespeed.test.ts` or any other test file: tests are locked after planning; a red planned test on correct code is a mismatch return. Exception: a revised brief from A.
- Do not touch the parsers in `shared.ts`, `representativeSample`, `spreadOfSamples` or anything outside the three owned files: one home per fact and minimal diff. Exception: a revised brief.
- Do not change the top-5 selection or the sampling/median behavior: locked scope. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit. To check behavior on the base use a second worktree of the base instead. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft 25d26013e948ca44bd2e9a299d3ab0809794f930` and make the unit's returned commit once, so A's cherry-pick of that one commit carries all the work.
- Run commands unattended: write no command that waits on a human; write no poll or sleep loop; run a slow command once in the foreground with the tool timeout above its expected run time and wait on its exit inside your turn; re-express a harness denial inside the same grant and identity (a simpler single command, the configured runner, your own read or edit tool), never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch with the denial text verbatim. Name no env file path on a command line; a value you need that is not declared is a mismatch, not a formulation to work around. No human answers your commands and you read only this brief, so the rule reaches you only here; there is no exception.
- Do not start other agents or subagents; do not stop processes by command-line pattern (`pkill -f`, `killall`): the pattern matches other lanes' runs. Stop a run with `akrogon stop-run <run-id>` only.

Reasons and exceptions restated: the tests are A's contract, the minimal diff is the leaf's scope discipline, stashes cross-contaminate sibling workers, and unattended execution is required because no human is present — each exception is a revised brief from A, none for the process rules.

## 6. Ordered steps

1. Read `ponytail.md`, the plan's D1/D2/D9, and the two new tests in `integrations/tests/pagespeed.test.ts` (acceptance: you can state the exact expected URL list).
2. Add `urls?: string[]` to `LabOpportunity` in `integrations/pagespeed/shared.ts` (criterion 1).
3. Implement the URLs derivation in `parsePsiMeasured` (criterion 2).
4. Run the targeted test command below; the two new tests must pass with the file's other tests green (criterion 4). If red: repair within your files; if a test itself is wrong, return a mismatch.
5. Add the README sentence (criterion 3) and re-run the command once more.
6. Commit your chunk as ONE commit with message starting `feat(pagespeed)` or `fix(pagespeed)`; include the commit ID in your report.

Advisory size: about 3 files and under 12 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Targeted tests (run in this worktree, cwd at its root):

```
akrogon run-check --name u1-collect-urls -- bun test --timeout=30000 --isolate ./integrations/tests/pagespeed.test.ts
```

Cite the printed `check u1-collect-urls: <exit> <path>` line in your report. A runs criterion proof and `checks` separately; you run no other test command.

## 8. Done-when, evidence and report

Done when: criteria 1–5 hold, the targeted command exits 0, and your one commit contains exactly the three files. Report back the commit ID, the `check u1-collect-urls:` citation, and pasted results. A worker commit that changes an existing file matched by `src/test-files.ts` needs a `Test-Change:` trailer — your commit changes no test file, so none applies; if you end up needing one, that is a mismatch instead.

End your report with these four fill-in lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
