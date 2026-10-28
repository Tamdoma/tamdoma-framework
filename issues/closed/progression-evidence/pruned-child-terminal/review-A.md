# Review A: pruned-child-terminal

- Base: `8d960a461` (origin/main). Reviewed head: `5b80655fe` (`0aa1dc6a2` tests + `5b80655fe` product).
- Scope: `git diff 8d960a461..HEAD` — 4 files: `effort-evidence.ts`, `hook-state-core.ts`, `recheck-completion.ts`, `tests/pruned-child-replay.test.ts`.

## Verification evidence

- `check criterion-tests: 0 implementation/check-criterion-tests-1793134112100-1539806.log` — 7 pass / 0 fail on the reviewed head.
- Red-at-base evidence in plan.md / `check plan-red: 1 implementation/check-plan-red-1793133939711-1408224.log`.
- Deliberate break (`final-reply` accepted without `end_turn`/text/`no-tool_use` checks): `check break: 1 implementation/check-break-1793134034490-1507937.log` — criterion-3 `last attributed entry is a tool_use` row went red; reverted.
- `akrogon verify` green on `5b80655fe`; `bun run hooks:typecheck` clean.

## Judgment

- D1–D6 match the diff; locked Q1 semantics implemented: terminal shape is the correlated handback result or an `end_turn` reply with non-empty text and no `tool_use`; offered requires a successful `isHandbackResult` before the terminal index; Bash notices close before `terminal.index`; stamp strictly before the worker stop; `handback_timestamp` keeps its key meaning the terminal stamp; `terminal` recorded per shape.
- `legacyTerminalEvidence` equivalence holds: when `terminal.shape === 'handback'`, `isHandbackResult` necessarily answers the last `SubagentHandback` call (`finalCallId`), so `handbackMessage` is identical to the old expression. Live `lastEntryClosesRun`, `evaluateAgentStopBefore`, retained-ledger path untouched.
- Criterion coverage: c1→test 6 (`final-reply`, deferred closes, `terminal: 'final-reply'`), c2→test 7 (`early-handback` + converted `entry-after`, reply stamp), c3→extended criterion-2 matrix (all eight refusal families), c4→criterion-1/5 + `terminal: 'handback'` assertion. Every planned test runs the real `recheck-completion.ts` spawn; real committed fixtures `transcript-p11/p12-child.jsonl` end on `end_turn`+text, matching the synthetic shape.
- No doc claim changed; `recheck-completion.ts` header updated; `AREA.md` names no stale rule.

## Findings

- Nit N1: `finalCallIndex` in `inspectWorkerTranscript` is now write-only (assigned, never read after the notice-close bound moved to `terminal.index`). Deferred: dead-state hygiene, no behavioral consequence today; evidence to promote: a future change misreading it as a live bound.
- Nit N2: `entries` is parsed a second time inside `inspectWorkerTranscript` (the function re-reads the file it was already given); pre-existing shape, now shared by both callers. No new duplication introduced.

## Verdict

nits — no Fix findings; the two Nits are deferred.
