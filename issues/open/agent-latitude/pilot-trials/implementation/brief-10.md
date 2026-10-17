# Brief 10: repair, a repair handoff keeps the gate run it was made from

## 1. Goal
`batch-lane.ts repair` points a repair handoff's `inputs.manifest_path` at the shared gate `repairs.json`. `linksOf` (`lib/satellite-trial-ledger.ts`) reads `gate_handoff_id` from that live file at collect time.

In live probe `.temp/pilot-trials/285d7aa34cba-probe-C7-20261016T184622250Z-ddb7de`:
- `content-verify-1` failed `site-1/rita-ranch`.
- The repair handoff `repair-round-1/...-repair-r1-b1.json` was made from it.
- `content-verify-2` then rewrote `repairs.json` with `gate_handoff_id: content-verify-2`.

So the repair answers nothing and the receipt shows `rounds: 0`.

## 2. Numbered acceptance criteria
1. The first time `linksOf` reads a repair handoff's envelope, it copies those exact bytes once to `<captureDir>/gate-receipts/<repair handoff id>.envelope.json`. Later reads use only that copy and never overwrite it.
2. Use one archive helper for both this envelope copy and the existing gate receipt copy (`archivedReceiptOf`), with no duplicated read, parse, mkdir or write logic. The gate receipt keeps its rule: archive only a copy whose `gate_handoff_id` equals the gate handoff id. The envelope copy has no id condition.
3. A half-written envelope (SyntaxError) is not archived on that call and gives `gate_handoff_id: null` for that call. Other errors propagate. The YAML envelope form that `readOptionalJsonOrYaml` accepts today keeps working.
4. The signature of `collectAttempts` stays the same.
5. The reproduction case "a repair dispatched from the first gate run answers it after a gate rerun overwrites the shared repairs.json" in `.claude/hooks/tests/satellite-trial-cases.test.ts` turns green. Every other case in `satellite-trial-cases.test.ts`, `satellite-trial-ledger.test.ts` and `satellite-trial.test.ts` stays green.

## 3. Read-first list
- `.claude/workflow/scripts/lib/satellite-trial-ledger.ts` (`linksOf`, `archivedReceiptOf`, `readOptionalJsonOrYaml`, `collectAttempts`)
- `.claude/hooks/tests/satellite-trial-cases.test.ts` (the last two cases)
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces
This brief owns only `lib/satellite-trial-ledger.ts`. There is no prerequisite and no shared test resource. Do not start any live trial.

## 5. Do-not, reasons and exceptions
- Do not edit any test file. A planned test that stays red is a mismatch you return to A. Exception: none.
- Add no broad try/catch and no fallback to the live file once a copy exists.
- Do not run `akrogon verify` or full suites.

Reasons: tests are locked, a later gate run must not erase which gate run a repair answers, and A owns the whole-suite proof.

## 6. Ordered steps
1. Install deps with `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. Make criteria 1 to 4.
3. Run the commands and commit.

Advisory size: 1 file, under 10 turns.

## 7. Commands
- `akrogon run-check --name u10fix-tests -- bun test ./.claude/hooks/tests/satellite-trial.test.ts ./.claude/hooks/tests/satellite-trial-ledger.test.ts ./.claude/hooks/tests/satellite-trial-cases.test.ts`
- `akrogon run-check --name u10fix-typecheck -- bun run hooks:typecheck`

## 8. Done-when, evidence and report
Done when both commands are green. Make one commit with the message `fix(pilot-trials): a repair handoff keeps the gate run it was made from` and no co-author line. Return the sha and cite each `check` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
