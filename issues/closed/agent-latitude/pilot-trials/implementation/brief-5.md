# Brief 5: repair, gate findings reach the ledger and the probe judge

## 1. Goal
Plan D14, D16 and D18 of pilot-trials. A content-verify gate that sends the planted unit back through `repairs.json` must make `judgeProbe` return `caught` with the step and the finding code. Today an admitted failed attempt reaches the ledger with `file: null, code: null` and no unit list, so a mid-segment plant (C4, C5, C7) is always `undecided`.

## 2. Numbered acceptance criteria
1. `LedgerLine` gains `findings: { unit_id: string; path: string; codes: string[] }[]` (required; `[]` when none). For an admitted gate attempt, `collectAttempts` reads each matching `repairs.json` entry (`unit_id`, `path`, `items` of the form `"<code>: <detail>"`), and `buildLedger` copies them into the line. `codes` are the item prefixes before the first `": "`, in order, deduplicated. `Attempt` carries the same list (put it in `Attempt.links` or on `Attempt`, your choice, but keep `failed_units` as is).
2. `judgeProbe`: a line with a caught outcome (failed, refused, loader-stop) is a hit when its `file` equals the plant's `target_rel` or `unit_id`, or when one of its `findings` has `unit_id` equal to the plant's `unit_id` or `path` equal to `target_rel`. For a finding hit, `code` is that finding's first code. `step` stays the line's `phase`.
3. The reproduction case "judgeProbe: a content-verify gate whose repairs.json lists the planted unit is caught with the finding code" in `.claude/hooks/tests/satellite-trial-cases.test.ts` turns green. Every other case in `satellite-trial-cases.test.ts` and `satellite-trial-ledger.test.ts` stays green. Note the existing test helpers build `LedgerLine` objects without `findings`; judging must not read `findings` before the outcome and `file` checks fail, so those cases still run (short-circuit order).
4. `setupStopLine` and the trial-stop line carry `findings: []`.

## 3. Read-first list
- `.claude/workflow/scripts/lib/satellite-trial-ledger.ts` (`linksOf`, `admittedOutcome`, `collectAttempts`, `buildLedger`)
- `.claude/workflow/scripts/lib/satellite-trial-cases.ts` (`judgeProbe`)
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` lines 1205 to 1220 (finding shape) and `pageBucket` at line 402 (unit id `<site>/<slug>`, path `<site>/04-content/pages/<slug>.md`)
- The two test files above.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces
Owns only `lib/satellite-trial-ledger.ts` and `lib/satellite-trial-cases.ts`. Another worker is writing `lib/satellite-trial.ts` and `run-satellite-live-replay.ts` in parallel; touch neither. No prereq. No shared test resource.

## 5. Do-not, reasons and exceptions
- Do not edit any test file. A still-red planned test is a mismatch you return. Exception: none.
- Do not read finding codes from free text other than the `items` prefix. Outcomes are judged on codes, never wording.
- No broad try/catch, no fallback. Malformed `repairs.json` throws naming the file.
- Do not run `akrogon verify` or full suites.
Reasons restated: tests are locked, outcomes must not rest on wording, A owns whole-suite proof.

## 6. Ordered steps
1. Install deps: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. Ledger change (criteria 1, 4). 3. Judge change (criterion 2). 4. Commands. Commit.
Advisory size: 2 files, under 10 turns.

## 7. Commands
- `akrogon run-check --name u5fix-tests -- bun test ./.claude/hooks/tests/satellite-trial-cases.test.ts ./.claude/hooks/tests/satellite-trial-ledger.test.ts`
- `akrogon run-check --name u5fix-typecheck -- bun run hooks:typecheck`

## 8. Done-when, evidence and report
Both green. One commit, message `fix(pilot-trials): gate findings reach the ledger and the probe judge`, no co-author line. Return the sha and cite each `check` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
