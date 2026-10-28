# Implementation report: pruned-child-terminal

Serial-solo run (every wave one unit): A implemented the plan itself. The plan's tests and product code landed during plan.synthesis and were rebased and re-verified here.

## check.fix repair (review F1)

- F1 handed to A: the `last-tool-use` case could not isolate the no-tool_use guard (it lacked `end_turn` and text, and was offered without a handback). Repaired in two test commits: `7cdf066da` gives the entry `end_turn` + text beside the `tool_use` block; `9be2910cb` drops the offer so bypassing only the guard lets the replay complete. Deliberate-break evidence corrected above; head `5b80655fe` → `9be2910cb`, same base `8d960a461`. No product code changed in this round.

## Changed files and reasons

- `.claude/hooks/tests/pruned-child-replay.test.ts` — planned criterion tests: `final-reply` and `early-handback` acceptance variants; `last-tool-use`, `pending-result`, `no-end-turn`, `offered-no-handback`, `launch-bash-final`, `bash-notice-noncomplete` refusal variants; `entry-after` moved to acceptance with `stop_reason: 'end_turn'`; `no-handback` row retargeted to the shape-refusal text; test5 gains `terminal`/`handback_timestamp` assertions; new tests 6 and 7. Commit `0aa1dc6a2` (Test-Change trailer).
- `.claude/hooks/infrastructure/effort-evidence.ts` — `inspectWorkerTranscript` returns `terminal: { shape, index, timestamp } | null` from the last attributed entry; background-Bash notices close before the terminal entry's index; `isHandbackResult` exported; `recovered_children` field comment updated. Commit `5b80655fe`.
- `.claude/hooks/infrastructure/hook-state-core.ts` — `RecoveredChildProof` gains `terminal: 'handback' | 'final-reply'`; comment documents `handback_timestamp` as the accepted terminal entry's stamp. Commit `5b80655fe`.
- `.claude/hooks/scripts/recheck-completion.ts` — `proveAbsentChildTerminal` accepts both terminal shapes, enforces the offered-obligation via a successful handback anywhere before a final-reply terminal, records `terminal` in the proof; header prose updated. Commit `5b80655fe`.

## Refresh

- Fetched `origin`; rebased `pruned-child-terminal` onto `origin/main` `8d960a461` (prior base `4d6c1ff7f`, prior head `6fb456885`, new head `5b80655fe`). No conflicts; main added `design-attempt-identity` commits, disjoint paths.

## Proofs per done-criterion

Proof command for all four criteria: `akrogon run-check --name 'criterion-tests' -- bun test --timeout=120000 ./.claude/hooks/tests/pruned-child-replay.test.ts`.

- Criterion 1 (not-offered child, end_turn reply, deferred progression closes, `terminal: 'final-reply'`): test "criterion 6" — pass at `5b80655fe`. Red at base recorded in plan.synthesis (`check plan-red: 1 implementation/check-plan-red-1793133939711-1408224.log`: `unresolved: child aChildPruned01 transcript does not end on a successful handback`).
- Criterion 2 (offered child, earlier successful handback then end_turn reply): test "criterion 7" — pass at `5b80655fe` (both children recover, reply stamp recorded). Red at base in the same log (both children refused on `does not end on a successful handback`).
- Criterion 3 (refusals name child and reason): extended criterion-2 matrix — pass at `9be2910cb`. New refusal rows were red at base on the reason assertions. Deliberate break verified (check.fix round 2, `7cdf066da`+`9be2910cb`): with only the `tool_use`-block guard removed, the `last-tool-use` entry — now `end_turn` + text, resolving not-offered — makes the replay complete and the test fails at its exit-1 expectation (`check break-tool-use: 1 implementation/check-break-tool-use-1793134454141-1606785.log`); reverted and re-verified green. The earlier break record (`check break: 1 implementation/check-break-1793134034490-1507937.log`) predated the isolated case and surfaced the offered-obligation refusal instead; the first break attempt after isolating the entry (`check break-tool-use: 1 implementation/check-break-tool-use-1793134446718-1605718.log`) still showed `was offered and has no successful handback` before the not-offered fix.
- Criterion 4 (handback-result terminal still recovers, `terminal: 'handback'`): criterion-1 and criterion-5 tests plus new `terminal` assertion — pass at `5b80655fe`; the `terminal` assertion was red at base (`Expected: "handback" / Received: undefined`).

Latest green run on the committed head: `check criterion-tests: 0 implementation/check-criterion-tests-1793134463217-1608243.log` — 7 pass / 0 fail at `9be2910cb` on base `8d960a461`.

## Other commands

- `bun run hooks:typecheck` (`tsc --noEmit -p tsconfig.hooks.json`) — clean.
- `akrogon verify` — green on `9be2910cb` (`verify leaf 9be2910cb1b5f8cf9b38d45a0a0f504fd200d007: green`). Wall time: minutes.

## Docs

- `.claude/hooks/scripts/recheck-completion.ts` header updated to name both terminal shapes.
- `.claude/hooks/AREA.md` checked: describes `resolveHandbackOffer`/`evaluateAgentStop` only, no stale handback-only claim; unchanged.

## Known limitations

- Pruned children with open background Agent launches are still not recovered (no notice closes an Agent launch) — preserved open limitation from the plan.
- No unverified criteria; no model or live stage used.
