# verdicts-workflow.md — W1U2 fragment (test-cleanup-shared)

HEAD: 23fe386316be7f45e4d79e3eb171c936653a109c
Scope: every tracked test/verify file under `.claude/workflow/` plus owned no-path / multi-group `framework:verify:core` steps per brief-2 §4 and plan D2/D3.
Locked-guarantee question (D1): if a real guarantee broke, would this check catch it?

## Verdict rows — files under .claude/workflow/

| File (entry point) | Verdict | Guarantee | Evidence (command -> observed) |
|---|---|---|---|
| scripts/contracts-verify.ts (`contracts:verify`) | keep | skill-dependencies.yaml freshness, blueprint phase-contract coverage, skill frontmatter policy | `bun run contracts:verify` -> exit 0, "contracts: ok"; prints every finding per category (collect-all confirmed, D4) |
| scripts/test-satellite-network-blueprint.ts (`test:satellite-network-blueprint`) | keep | satellite-network-v2 blueprint contract end-to-end on a temp project | `bun run test:satellite-network-blueprint` -> exit 0, 16/16 PASS lines |
| scripts/run-satellite-update-replay.ts (`replay:satellite-update`) | keep | produces the AC1-AC11 update-replay receipt; receipt is the checked artifact | pure helpers covered by co-located test (26 pass); full run spawns real sessions, not standalone-feasible (30s timeout SIGTERM mid-run) |
| scripts/run-satellite-update-replay.test.ts | open | compareCheckpoints cadence/operation + live-step helpers + final-receipt rows | `bun test ./.claude/workflow/scripts/run-satellite-update-replay.test.ts` -> 26 pass 0 fail; no package.json step, not under hooks:selftest, no bare bun-test sweep exists (grep: zero refs) |
| scripts/fixtures/satellite-update-replay/fixtures-verify.test.ts | open | canned-llm naming contract (sha256 of template), AC4 idea mix, wrangler-kill-shim behavior | `bun test ./.claude/workflow/scripts/fixtures/satellite-update-replay/fixtures-verify.test.ts` -> 17 pass 0 fail; unwired same as above (zero refs in package.json / hooks tests / scripts) |
| scripts/fixtures/satellite-update-replay/canned-llm-output/*.json + wrangler-kill-shim | keep | fixture data consumed by update-replay cadence stages and the offline-seam PATH shim | verified by fixtures-verify.test.ts (open row above); consumed by run-satellite-update-replay.ts |
| scripts/fixtures/satellite-live-replay/*.json (23) | keep | one negative fixture per check-satellite-live-replay failure name | consumed by `.claude/hooks/tests/check-satellite-live-replay.test.ts` via `hooks:selftest` (2076 pass, 0 fail observed inside hooks:verify:core run) |
| scripts/check-batch-lane-trace.ts (`trace:check-batch-lane`) | keep | batch-lane receipt invariants (D7 condition set) | covered by `.claude/hooks/tests/check-batch-lane-trace.test.ts`; `bun run trace:check-batch-lane` -> exit 2 "missing --receipt <path>" (arg gate works) |
| scripts/run-batch-lane-trace.ts | keep | produces the batch-lane receipt the checker verifies | driver; correctness surface is the paired covered checker |
| scripts/check-satellite-live-replay.ts | keep | live-replay receipt C1 invariant set | covered by `.claude/hooks/tests/check-satellite-live-replay.test.ts` (fixtures above) |
| scripts/run-satellite-live-replay.ts | keep | produces live-replay evidence + receipt (label 'live' bound to clean HEAD) | driver; also the writer side of the browser-core e2e env contract (SATELLITE_REPLAY_EVIDENCE_DIR) |
| scripts/check-effort-guard-live.ts | open | correlates live-run receipts against per-run scratch consumer evidence | `bun .claude/workflow/scripts/check-effort-guard-live.ts` -> exit 2 "receipts missing" (CLI gate works), but grep finds no covering test (no `check-effort-guard-live.test.ts`); core correlation unchecked by any proof |
| scripts/run-effort-guard-live.ts | open | drives four live guard dispatches into scratch consumers, writes runs.json | no test references it; pair checked only by the open checker above; keeps running unchanged |
| scripts/check-slot-scratch-run.ts | keep | scratch slot dispatch ran at pinned tier in contrasting session | covered by `.claude/hooks/tests/check-slot-scratch-run.test.ts` |
| scripts/run-slot-scratch.ts | keep | produces the slot-scratch receipt the checker verifies | driver; `--consumer` arg gate prints usage on missing arg |
| scripts/lib/session-trace.ts | keep | shared launch/receipt/checkChildTier lib | imported by covered checkers; exercised via hooks tests (check-batch-lane-trace, check-satellite-live-replay, satellite-live-replay-batch-phase) |
| scripts/lib/satellite-replay-consumer.ts | keep | disposable consumer builder | covered by `.claude/hooks/tests/satellite-replay-consumer.test.ts` |
| scripts/lib/satellite-live-wrangler.ts, lib/satellite-replay-fetch-trap.ts | keep | replay seam/trap machinery | exercised only inside live/update replays; receipt invariants (trap-hit, api-key-in-env) verified by paired covered checkers |
| scripts/shared-utils.ts | keep | `defaultRoot()` helper | imported by 5 covered scripts |

Non-test files under `.claude/workflow/` (advance-phase.ts, enter-blueprint.ts, release-session-lease.ts, state-machine.json, skill-dependencies.yaml, orchestrator/**, templates/, docs, .spec-template/) carry no verdict rows: not test/verify files; they are judged by their own surfaces (skill-dependencies freshness by contracts:verify; state-machine.json by validate-state-transition.ts; lifecycle scripts by hooks tests). `spec.md` is documentation per brief-2.

## Verdict rows — owned framework:verify:core steps

| Step | Verdict | Evidence (command -> observed) | Note |
|---|---|---|---|
| `bun run hooks:verify:core` | keep | ran full step: all 7 `&&` stages logged to completion, exit 0 | delegation correct |
| `skills:typecheck` | keep (lock) | `bun run skills:typecheck` -> exit 0 | locked policy |
| `fingerprint:typecheck` | keep (lock) | `bun run fingerprint:typecheck` -> exit 0 | locked policy |
| `lint` | keep (lock) | `bun run lint` -> exit 0 (1480 warnings, 8209 infos, 0 errors) | locked policy |
| `hooks:typecheck` | keep (lock) | exit 0 | inside hooks:verify:core; locked |
| `hooks:typecheck:state-fixtures` | keep (lock) | exit 0 | inside hooks:verify:core; locked |
| `contracts:verify` | keep | exit 0 "contracts: ok" (3 non-blocking warns on foreign subroutine frontmatter) | script row above |
| `skills:scan` | keep | exit 0 "compliant=92 failures=0" | step verdict only (D2); internals hooks leaf |
| `sections:scan` | keep | exit 0 "fixtures=6 violations=0" | step verdict only (D2) |
| `hooks:verify-libraries` | keep | exit 0 "PASS: 96 skills classified" | step verdict only (D2) |
| `hooks:verify-mojibake` | keep | exit 0 "no suspicious mojibake" | step verdict only (D2) |
| `test:satellite-network-blueprint` | keep | exit 0, 16/16 PASS | file row above |
| `skills:generate-schemas` | keep (lock) | `bun run skills:generate-schemas` -> exit 0; git status clean after | not in chain; locked |
| `ahrefs:typecheck` | keep (lock) | exit 0 | not in chain; locked |
| `test:migrate-deploy-workers:typecheck` | keep (lock) | `bun run test:migrate-deploy-workers:typecheck` -> EXIT 2: 3 errors in `.claude/skills/dev-cf-pages-deploy/scripts/shutdown-core.ts` (74,75,115) at clean HEAD | step works correctly (red on a real foreign break); fix belongs to dev-cf-pages-deploy owner, not here (D7). Plan assigns this verdict to U1; brief-2 lists it in my owned steps, row recorded per brief-2 |
| `clean:state` | keep | exit 0 "Already clean" | janitorial script |
| `clean:scratch` | keep | exit 0 "Removed .temp" | janitorial script |
| `clean:all` | keep | exit 0 | composes the two above |
| `integration` | keep | `bun run integration` -> exit 1 usage line (delegates correctly to integrations/_runner.ts) | no-arg is a contract violation, exit non-zero is correct; internals U3 |
| `trace:check-batch-lane` | keep | exit 2 arg gate | file row above |
| `replay:satellite-update` | keep | live-session driver; 30s run timed out mid-stages | file row above |

## Old-to-new proof mapping

None. No verdict was merge-replace, delete or advisory, so criterion-2 seeded-break transcripts are not owed. The two `open` verdicts keep running unchanged (evidence: unwired — zero references in package.json, hooks tests, scripts, docs; wiring is a chain-composition decision owned by verify-aliases).

## Fail-fast runners (stops at own first failure)

| Runner | Stop location | Cases |
|---|---|---|
| scripts/check-batch-lane-trace.ts | `checkBatchLaneTrace`: early-return chain of sequential invariant guards | ~10 check groups, ~15 kebab failure names |
| scripts/check-satellite-live-replay.ts | `checkSatelliteLiveReplay`: syncChecks array early return, then checkBuild then checkReview | 15 invariant checks |
| scripts/check-slot-scratch-run.ts | `checkSlotScratchRun`: tier check then contrasting-session check | 2 conditions |
| scripts/run-satellite-update-replay.ts | `fail()` throws ReplayFailure on first violated criterion; main catch records single failure | AC1-AC11 (11 criteria) across sequential stages |
| scripts/run-satellite-live-replay.ts | first throw during a phase/gate/e2e exits 1, no receipt | 12 phases + 3 gates + e2e |
| scripts/run-batch-lane-trace.ts | sequential stage pipeline; first throw exits | ~10 stages |
| scripts/run-slot-scratch.ts | sequential single-case probe | 1 case |

Wave-2 note for U5: the four `check-*`/`run-*` receipt verifiers deliberately document "First failure wins; the failure name is stable kebab-case" as their output contract, and hooks fixture tests (check-batch-lane-trace.test.ts, check-satellite-live-replay.test.ts, check-slot-scratch-run.test.ts) assert the single `{"pass","failure"}` field per fixture. Converting them to collect-all changes a contract consumed by foreign (hooks-leaf) tests; weigh keep-as-is before converting. The stage-pipeline drivers (run-*) are sequential by design (later stages depend on earlier artifacts), not case runners; conversion is arguably inapplicable.

## Already collect-all

| Runner | How |
|---|---|
| scripts/contracts-verify.ts | each finding category prints every finding; single exit via toExitCode |
| scripts/test-satellite-network-blueprint.ts | run() gathers 16 Results, prints all, throws once naming all failures (lines ~638-653) |
| scripts/check-effort-guard-live.ts | checkReceipt collects failures[] per run; main reports every run's failures |
| scripts/run-effort-guard-live.ts | iterates RUNS (4), records receipt per run |
| scripts/run-satellite-update-replay.test.ts | bun:test reports all 26 assertions |
| scripts/fixtures/satellite-update-replay/fixtures-verify.test.ts | bun:test reports all 17 assertions |

## Seed-break proofs

Not owed (no merge-replace/delete/advisory verdicts).
