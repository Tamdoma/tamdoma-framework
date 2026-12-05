# Review B

Date: 2026-12-02
Phase: check.review, initial blind review
Base: `d26110e93704474a205e8c2e7d4213433b8c2ebc`
Reviewed head: `be66fdc36da56b75c176e47691fe6999970665e5`
Verdict: **ready**

No Fixes, Nits or operator actions. Reviewed the brief, design, complete plan,
implementation report and whole base-to-head diff. Did not read the peer review.
Worktree clean. No covered operation or paid proof launched during this review.

## Contract review

- C1: The preload writes synchronously before installing the wrapper, only with
  a nonempty log environment variable. The real parent/child spawn proof checks
  first-read evidence, immediate-crash survival, unchanged hit shape, unset log
  configuration and absence without the preload.
- C2: The shared parser accepts armed records and hits, ignores blank lines and
  rejects other records with the offending line. The checker refuses missing and
  empty logs, maps malformed records to shape-invalid and checks hits before the
  armed count. The passing fixture supplies armed evidence.
- C3: `readTrapHitsArmed` preserves the empty-path exception and refuses zero
  armed records only with a preload flag. Read all four call sites:
  live-replay:2143, update-replay:2399, homepage-chain:1152 and cadence:1114.
  Cadence uses the plain read at :1115 only with a recorded stage error.
  Reviewed spawn environment wiring and the plan's documented resume behavior.
- C4: The three fake-flag capture suites do not call these runners or their trap
  readers. Their armed-line clause is vacuous and their expectations stay unchanged.
- C5: The checker passing case still exits zero with an armed-only log.
- C6: The lesson removal and Applied entry land together. The checker now refuses
  the missing-evidence mechanism the history names. Runner exceptions are those
  explicitly allowed by the design. Read the history, not the active lesson list.

Opened `docs/reference-index.md`, `.claude/workflow/AREA.md`, the satellite
fixture README and `.claude/workspaces/seo/satellite-network/runbook.md` describing
the affected replay commands and evidence. No documented behavior changed.
No AREA.md changed in this diff.

## Verification evidence

Read these kept outputs with `akrogon log`; paths below are relative to this
leaf's `implementation/` directory.

| Proof | Kept result | Assessment |
| --- | --- | --- |
| C1 and C3 | `check fix-cadence-retest: 0 check-fix-cadence-retest-1796220745728-717781.log` | 39 pass, 0 fail across preload, consumer and cadence tests |
| C2 and C5 | `check c2-final-head: 0 check-c2-final-head-1796220789737-735681.log` | 32 pass, 0 fail including every trap matrix fixture |
| C4 | `check c4-final-head: 0 check-c4-final-head-1796220790396-736682.log` | 16 pass, 0 fail across all three unchanged stub suites |
| Required checks | `verify setup: 0 check-setup-1796220752805-719688.log`; `verify cheap: 0 check-cheap-1796220776229-719688.log` | Green receipt on reviewed head |

Confirmed receipt `e6e24e53-2e2c-41a7-a978-33d507179ce0` records the reviewed
SHA and base, `bun run framework:verify:cheap`, setup and whole-green completion.
No planned test or runner configuration was skipped, filtered or disabled by the
implementation. Targeted green runs cover the latest source and test edits:
the retest follows the parser and stderr corrections and precedes their commit;
the checker and stub runs follow that commit. No later edit changes their inputs.
No proof-command correction was needed. No rerun was needed for this review.

Read the red proofs as well: `red-c1-preload` shows missing armed evidence;
`red-c2-checker2` shows missing/empty logs incorrectly passing and armed-only
evidence incorrectly failing on base; `red-c3-cadence` shows the missing refusal
and armed-log rejection. `red-c3-consumer` fails on the absent parser export.
The deliberate-break outputs `red-c1-T1-unset-throw`,
`red-c2-T2-armed-first`, `red-c2-T3-armed-pass` and
`red-c3-T4T5-refusal-mask` demonstrate the unset-variable, precedence,
armed-plus-hit, positive and earlier-error assertions catching violations.
These are deliberate filtered diagnostics, not substitutes for the full green
planned suites above. `git diff --check` passes.

The first cheap run's TS2454/TS18048 failures are leaf-caused and repaired by
`be66fdc36d`; the later receipt clears them. No known-red judgment is required.
The pre-existing cadence materialize spawn and session-spawn limitations are
explicitly retained by the plan/design and are not introduced by this diff.

## Test-Change trailers

Listed all trailers in `d26110e93704474a205e8c2e7d4213433b8c2ebc..HEAD` and
judged them against `src/test-files.ts` and their cited sources.

1. T1, `03c5b4d833`: `.claude/hooks/tests/satellite-replay-consumer.test.ts`
   cites brief criterion 1 for the armed-plus-hit expectation and names the new
   parser/armed-reader cases. Accepted: the producer now emits the extra record;
   the original hit and localhost assertions remain.
2. T2, `03c5b4d833`: `.claude/hooks/tests/check-satellite-live-replay.test.ts`
   cites brief criterion 5 for armed passing evidence and names trap-log-rewrite.
   Accepted: fixture results remain independently asserted. The rm-file force
   option lets the missing-log case run on base, which has no passing trap log,
   without replacing a checker outcome with a fixture setup error.
3. T3, `03c5b4d833`: `.claude/workflow/scripts/run-satellite-cadence-capture.test.ts`
   cites brief criterion 3 and names the added harness, refusal, positive and
   no-mask cases. Accepted: existing expectations are unchanged.
4. T4, `be66fdc36d`: `.claude/workflow/scripts/run-satellite-cadence-capture.test.ts`
   records the type-level `String(run.stderr ?? '')` correction. Accepted:
   TS18048 is present in the first cheap log, and the same stdout/stderr-pipe
   invocation and assertions still run in the current green proof.

Other matched paths are newly added tests/fixtures in the planning commit.
No existing test or fixture was deleted or changed without a cited source.

## check.repair, 2026-12-02: red merge exit

Merge fields: `merge-exit=red`, `run=5d1adad5-72b5-40e6-95e1-24919070cba0`,
`top=e757c9db5dbe6e5aac562433537029f949d71e31`. The prompt and
`state.merge_exit` supply no refusal, base or base_verdict. The kept merge-run
record names base `21dea5891b2028e30947190091b64d052b462669` and command
`bun run framework:verify`; no base receipt is supplied.

Both initial reviews are ready with no Fixes or Nits. Current HEAD equals the
rejected top and the worktree is clean. Read the brief, design, plan, report,
both reviews and merge run metadata again before diagnosis.

Rebase comparison: `check merge-red-range-diff: 0
implementation/check-merge-red-range-diff-1796223903303-2776297.log`.
Read the log with `akrogon log`: all six reviewed commits are unchanged by the
land rebase from `d26110e937..be66fdc36d` to `21dea5891b..e757c9db5d`.

### Recorded failure

`verify verify: 1 implementation/check-verify-1796223816472-2286237.log`,
read through `akrogon log`, shows four failing test titles:

- F1: `recorded-id first publication reconciles; unrecorded resets and redeploys; foreign recorded id halts UNRESOLVED`.
- F2: `pending with no deployment resets and publishes normally`.
- F3: `post-step crashes rerun the remaining finishing steps with no second deploy`.
- F4: `spine runs four stages with real and recorded modes and leaves the committed fixture identical`.

F1-F3 are in `dev-cf-pages-deploy/test/redeploy-reconcile.test.ts` and each
exceeded Bun's 5000ms test deadline. Subsequent 143 exits and missing offline
calls files follow the timed-out tests and fixture cleanup. F4 is in
`dev-build-emdash/test/spine.test.ts` and failed in gated-launch with
`LAUNCH_CLAIM_REFUSED: passkey-verify: status 401` after conversion completed.
The parent runners completed with their own summaries and exit 1.

No plausible cause in this leaf: no edits to either skill, their fixtures,
shared browser owner, package scripts or lockfile. Their test helpers and
production entry points do not use the changed replay trap reader, preload or
runners. The offline deploy test invokes run-network with its own local seam;
the spine uses a scratch project and recorded launch dependencies. Neither
inherits the replay preload from any leaf change.

### Narrow reruns on rejected top

Both reruns run in the background through `akrogon run-check`, first using the
configured locked setup:
`flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile"`.
No paid model or live provider action is launched.

- F1-F3: `bun test --isolate ./.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts`.
  `check merge-red-deploy-retry: 0 implementation/check-merge-red-deploy-retry-1796223914614-2774307.log`.
  Read back with `akrogon log`: 39 pass, 0 fail in 22.45s, all three previously
  failing titles pass at the unchanged default deadline. Classification:
  inconsistent, with no demonstrated main defect.
- F4: `bun test --isolate --parallel=4 ./.claude/skills/dev-build-emdash/test/spine.test.ts`.
  `check merge-red-spine-retry: 0 implementation/check-merge-red-spine-retry-1796224002156-2774336.log`.
  Read back with `akrogon log`: 2 pass, 0 fail in 109.22s, including the full
  spine at 94.99s. Classification: inconsistent. The 401 did not recur and no
  main-code trace establishes a persistent defect.

### Disposition

All four failing titles pass their narrow reruns on the rejected head without
edits, changed assertions, deadline changes or omitted cases. No uncovered main
red is demonstrated. No Fix, operator action, reusable Nit or handoff remains.
No branch commits were made. Keep the prior criterion proofs and return the
unchanged rejected top to merge under the red-merge inconsistent rule. No new
leaf verify is required for this unedited return; the command owns the next
full merge run. Requested move: `akrogon phase trap-armed-evidence merge --slot B`.
