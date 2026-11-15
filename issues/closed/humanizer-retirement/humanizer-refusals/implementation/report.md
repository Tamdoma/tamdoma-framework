# Implementation report: humanizer-refusals

## Grant count lines

- Grant 1 (readiness.yaml grants[0], capture-analysis-validation.ts, claude-sonnet-5-5, effort medium, --max-budget-usd 1.50). Bound: at most 1 invocation reaching a paid session. Prior use: 0 of 1. This use: 1 of 1, launched 2026-11-13 on head c1a42cec88 via `akrogon run-check --name c5-capture -- bun .claude/skills/test-audit-backlink-portfolio/scripts/capture-analysis-validation.ts`. Outcome: completed, subtype success, total_cost_usd 0.1832396, artifact_check pass, wall 23 s. Remaining: 0 of 1. No retry made.

## Base and head

- Planning base cafcde718c, test commit c7074ba13d.
- Refresh 1 (pass start): fetch and rebase, up to date. No move.
- Refresh 2 (implement end): base cafcde718c -> 8fcfb0dfcf (main added f17f6f3480 and 8fcfb0dfcf: pretool-bash-lease.ts message and two hook tests, none a proof or recording input). Head 067ead8373 -> 5cd9b3d659.
- Refresh 3 (resumed pass after operator recovery): base 8fcfb0dfcf -> 8798ff9aaa (main added f83eb14ec3, a5f36a1e7d, 8798ff9aaa: dev-build-astro remote-image test harness and one package.json line; clean rebase, U2's package.json edits intact). Head 5cd9b3d659 -> 0582299733. Final committed head: 0582299733.

## Commits (on 5cd9b3d659 after rebase)

1. test: planned criterion tests (planning).
2. test: humanizer-retirement.test.ts maxBuffer correction (A, Test-Change).
3. fix(cast-draft-changelog): U1, D1 D2.
4. refactor(humanizer-validator): U2, D3 D4 D5 (Test-Change for scratch-writer-isolation.test.ts).
5. fix(backlink-audit): U3, D6 to D11.
6. feat(session-trace): U4, D12 D13.
7. fix(capture): A repair of U4, success cost read through the shared session parser.
8. test(backlink-audit): recaptured recording (U5, D16), Test-Change per file.
9. test: trailer-only commit naming the 103 deleted or reworded test and fixture files from U2 and U3.

## Changed files and reasons

- `.claude/skills/cast-draft-changelog/`: run-dry-run.ts no longer calls the humanizer. humanizer-wrapper.ts is deleted. halt-codes.ts drops HUMANIZER_BLOCKED and HUMANIZER_CONFIG_HALT. SKILL.md, post-render.md and quickref.md drop the step, renumbered (D1, D2).
- `.claude/skills/_shared/libraries/humanizer-validator/`: keeps only the four `scripts/lib` text-reading files, unchanged. The runner, rule loader, core, emitter, verify scripts, collect-all test and kit (nine rules and fixtures) are deleted. SKILL.md and INDEX.md describe only the kept parts (D3, D4).
- `package.json`: drops validators:verify-fixtures and validators:rule-consistency and their rest-b and rest-d entries. `scratch-writer-isolation.test.ts` drops the two cases for deleted scripts. context-loading-coverage.md regenerated with no change (D5).
- `.claude/skills/test-audit-backlink-portfolio/`: anti-ai-smell.md is an advisory pass-2 note step. SKILL.md, whole-skill-analysis.md and the blueprint line 193 say the same. check-analysis-completion.ts uses RESULT_STEMS ["source-citation"]. verify-validation-fixtures.py loads no humanizer rule and uses SOURCE_STATEMENT_PHRASES. anti-ai-smell fixtures 02-09 are deleted and the fixture INDEX files reworded (D6 to D10).
- `.claude/skills/_shared/libraries/humanizer-contract/`: the nine rule files and INDEX.md are advisory, pass 2, blocks_phase false, with no fixture pointers. two-pass-audit.md, wikipedia-signs-of-ai-writing.md and heuristics/voice-and-rhythm.md lose their blocking wording. SKILL.md is byte-identical (D11).
- `.claude/workflow/scripts/lib/session-trace.ts`: maxBudgetUsd argv. SessionCost, SessionExitError, sessionExitError and sessionCost, sharing one parse helper with parseSessionId (D12).
- `capture-analysis-validation.ts`: budget 1.50, pass-1 files dropped, advisory INDEX wording and a receipt per run (D13).
- `kit/fixtures/recordings/pass-two-review-notes/`: new recording and README (D16).

## Proof results (all exit 0)

Final head 0582299733: every row below was rerun as check-g-* (for example check-g-retirement-1794604151794-346014.log, check-g-c3-completion-1794604143963-341911.log), and `akrogon verify` was green in 24 s. The table keeps the 5cd9b3d659 log names.

| Criterion | Command | Log |
|---|---|---|
| 1 | `bun run test:cast-draft-changelog` | check-f-c1-changelog-1794603628288-15426.log |
| 1, 2, 3 | `bun test --isolate ./.claude/hooks/tests/humanizer-retirement.test.ts` (7 pass) | check-f-retirement-1794603643377-30282.log |
| 2 | `bun run test:proper-noun-consistency` | check-f-c2-proper-1794603628437-16272.log |
| 2 | `bun test --isolate ./.claude/hooks/tests/check-writing-pages.test.ts ./.claude/hooks/tests/scratch-writer-isolation.test.ts` | check-f-c2-unit-1794603632826-16455.log |
| 2 | `bun run hooks:verify-libraries` | check-f-c2-libs-1794603633168-20270.log |
| 3 | `bun run test:backlink-validation-fixtures` | check-f-c3-fixtures-1794603633364-20442.log |
| 3, 5 | `bun run test:backlink-analysis-completion` (replays the new recording) | check-f-c3-completion-1794603633663-20514.log |
| 3 | `bun run test:backlink-audit-spine` | check-f-c3-spine-1794603639349-20675.log |
| 4 | `bun test --isolate ./.claude/workflow/scripts/session-trace-argv.test.ts` | check-f-c4-session-1794603641567-26140.log |
| 4 | capture `bunx tsc --noEmit --strict ...` | check-f-c4-tsc-1794603642499-28957.log |
| D11 | `git diff --exit-code cafcde718c -- .../humanizer-contract/SKILL.md` | check-f-contract-skill-1794603643550-31895.log |
| checks | `cheap` (on c1a42cec88, 21 s) | check-cheap-1794603454510-4140696.log |
| all checks | `akrogon verify` on 5cd9b3d659: green, 31 s | receipt by akrogon |

Before the refresh, the same proofs were green on c1a42cec88 (logs check-p-*).

## Criterion 5: paid capture

- D15 rehearsal (no model call): a fake `claude` was on PATH, and `PATH=<fake>:/usr/bin:/bin which -a claude` listed only the fake. Receipt `.temp/capture-analysis-validation/receipt-2026-11-13T20:58:19.293Z.json`: argv ends `--max-budget-usd 1.50 --allowedTools ...`, outcome cap-stop, subtype error_max_budget_usd, total_cost_usd 0.15, artifact_check not-run. The recording was unchanged. Log check-c5-rehearsal-1794603500243-4164173.log (exit 1, as expected). Wall 5 s.
- Paid run: check-c5-capture-1794603551901-4177974.log, exit 0. Receipt `/home/ivan/.akrogon/worktrees/framework/humanizer-refusals/.temp/capture-analysis-validation/receipt-2026-11-13T20:59:11.195Z.json`: outcome completed, subtype success, total_cost_usd 0.1832396, artifact_check pass, argv carries `--max-budget-usd 1.50`. Outcome A: the recording and README were committed and the replay test is green (check-c5-replay-1794603570882-4190205.log and the final-head run above). The source-citation result files came out byte-identical to the old recording.
- Scope of outcome A: this shows the agent finishes the anti-ai-smell step on the new text over a seed report with no tell. It does not show that a report holding a tell is no longer failed; criterion 3 shows that.
- D14: `transcript-parent.jsonl` shows no reads of verify-analysis-completion.ts, check-analysis-completion.ts or kit/fixtures/recordings/.

## Plan corrections and repairs

- The planned test `humanizer-retirement.test.ts` was red at planning for the wrong reason: `spawnSync git ENOBUFS`, because `git ls-files` prints about 3.67 MB against a 1 MB default buffer (check-c123-red-retirement-text-1794602632859-3623357.log). A raised maxBuffer to 64 MB in its own commit with a Test-Change trailer. After that, every case failed on its assertion before the product change (check-a-retirement-head-1794603153502-3940988.log) and passes after it. No expectation changed.
- U4 read the success cost with a bare JSON.parse of the whole stdout. On multi-line stdout that throws inside `finally`, which would lose the receipt and skip `consumer.dispose()`. A exported `sessionCost(stdout)` from session-trace.ts, used by both sessionExitError and the capture.

## Worker returns

- U1 a3807e39ab, U2 b2479060d1, U3 e4bb690ba7 and U4 8f8ee99281 were each cherry-picked cleanly. Every worker worktree is removed. U1 and U2 reported the ENOBUFS mismatch, which was resolved above.

## Known limitations

- The spine recordings still contain old pass-1 files. No checker reads them (open limitation in the plan).
- The humanizer rule frontmatter keeps its numeric `threshold` fields, now described as an advisory guide.
- One cross-cutting validation fixture still lists `validator: anti-ai-smell` in its expected.json. It now runs only the source-citation scan and passes.
- The receipt is written only once the acceptance consumer is built. A failure while building it writes no receipt, because the try/finally covers launch and verification per D13.

## Unverified criteria

None.

## Phase move blocked

- Attempted: `akrogon phase humanizer-refusals check.review --slot A` on clean head 5cd9b3d659 after `akrogon verify` was green.
- Error: "Leaf is failed. A seat cannot resume it. Operator recovery omits --slot after the blocker is resolved. Reason: seat A ended 3 turns without reporting".
- Cause: the dispatcher re-prompted seat A while A was waiting on the one paid capture, which ran in the background. A answered those turns without a phase call, and the dispatcher counted them as turns without a report.
- Resolved: the operator recovered the leaf to implement. Original next action: run `akrogon phase humanizer-refusals check.review` (no `--slot`) from the worktree to move the leaf to review. All implement work, proofs and the verify receipt are complete on 5cd9b3d659.
