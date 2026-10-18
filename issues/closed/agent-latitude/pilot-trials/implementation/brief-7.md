# Brief 7: repair, the ledger finds a live gate's repairs.json

## 1. Goal
In live probe `.temp/pilot-trials/67beacbd876d-probe-C7-20261016T150237949Z-781e8e`, the content-verify gate failed `site-1/rita-ranch` with `unknown_proper_noun`. It wrote `<deliverable_dir>/_variant-review/repairs.json`. Yet the ledger line was `outcome: ok, findings: []`, so the probe was judged `undecided`.

There are two causes in `lib/satellite-trial-ledger.ts`:
- `linksOf` looks only in `run_dir` and `report_dir`. The live gate handoff declares only `deliverable_dir` and `log_path`.
- Consumer paths in handoffs are repo-rooted (`/seo/...`, `/.spec/...`). `path.resolve(consumerRoot, '/seo/...')` returns `/seo/...` on the host filesystem, not a path inside the consumer. `admittedOutcome`'s `log_path` read has the same flaw.

## 2. Numbered acceptance criteria
1. `linksOf` reads `repairs.json` from the gate run directory, using the same order as `gateRunDir` (`.claude/skills/_shared/scripts/gate-repairs.ts:234-250`):
   1. `run_dir`
   2. else `report_dir`
   3. else `<deliverable_dir>/_variant-review`
   4. else `dirname(log_path)/<handoff id>`

   It reads that one directory only. Do not import `gateRunDir`. It resolves against the process repo root (`repoRoot()`), not the consumer, so mirror its order in the ledger and cite the source line in one comment.
2. Every consumer repo path the ledger reads from a handoff (`run_dir`, `report_dir`, `deliverable_dir`, `log_path`, `inputs.manifest_path`, and the Skill `args` handoff path) resolves inside the consumer whether it is written `/x/y` or `x/y`. Use one small helper for this, for example `path.join(consumerRoot, rel)`, and use it at every one of those sites.
3. The reproduction case "judgeProbe: a live gate handoff declaring only rooted deliverable_dir and log_path finds repairs.json under _variant-review" in `.claude/hooks/tests/satellite-trial-cases.test.ts` turns green. Every other case in `satellite-trial-cases.test.ts`, `satellite-trial-ledger.test.ts` and `satellite-trial.test.ts` stays green.

## 3. Read-first list
- `.claude/workflow/scripts/lib/satellite-trial-ledger.ts` (`linksOf`, `admittedOutcome`, `collectAttempts`)
- `.claude/skills/_shared/scripts/gate-repairs.ts` lines 174 to 250
- The three test files above
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces
This brief owns only `lib/satellite-trial-ledger.ts`. There is no prerequisite and no shared test resource. Do not start any live trial.

## 5. Do-not, reasons and exceptions
- Do not edit any test file. A planned test that stays red is a mismatch you return to A. Exception: none.
- Do not scan several candidate directories. The gate writes one run directory, and a stale `repairs.json` elsewhere must not count.
- Add no broad try/catch and no fallback.
- Do not run `akrogon verify` or full suites.

Reasons: tests are locked, a judge must not read stale receipts, and A owns the whole-suite proof.

## 6. Ordered steps
1. Install deps with `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. Make criteria 1 and 2.
3. Run the commands and commit.

Advisory size: 1 file, under 10 turns.

## 7. Commands
- `akrogon run-check --name u7fix-tests -- bun test ./.claude/hooks/tests/satellite-trial.test.ts ./.claude/hooks/tests/satellite-trial-ledger.test.ts ./.claude/hooks/tests/satellite-trial-cases.test.ts`
- `akrogon run-check --name u7fix-typecheck -- bun run hooks:typecheck`

## 8. Done-when, evidence and report
Done when both commands are green. Make one commit with the message `fix(pilot-trials): the ledger reads a live gate's run dir inside the consumer` and no co-author line. Return the sha and cite each `check` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
