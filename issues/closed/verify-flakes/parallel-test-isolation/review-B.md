# Review B: parallel-test-isolation

Pass: check.review, slot B, 2026-11-17.

Base: `f215ed5e3c145fa6cd594dda9adf1984365fa99d`.
Reviewed head: `442a622a19a4b5b56b66c7017b1a21a5df6eb760`.
Verdict: **ready**. No Fixes, Nits, unresolved questions or operator actions.

## Scope and contracts

Reviewed the brief, design, plan, implementation report, intake F1–F4, reference index, testing guide and the full three-file diff. Code matches plan D1–D3 and the design's exclusions. The worktree is clean.

The dilutor fixture writes `/challenge`, records request pathnames and uses its existing `hitsFor` helper. Criterion 5 now ignores other paths while still detecting requests to its configured dilutor. Other assertions on that receiver already use path filters. The WebSocket fixture opens `/probe`, its receiver now counts that pathname, and its exact aborted-URL assertion remains intact. The network-plan script sets `--timeout=30000`; no case, assertion, runner isolation or explicit longer timeout was removed.

Opened the unchanged behavior documentation in `dev-render-satellite/SKILL.md` (dev_source skips liveness) and `test-verify/subroutines/verify/remediation-coverage.md` (form-delivery verification). No documented product behavior changed. No AREA.md or lesson files changed.

## Verification evidence

Read the following kept logs through `akrogon log`, and matched their exits and completion order against the registered checkout's `issues/timings.jsonl`. Paths below are relative to this leaf.

| Proof | Planned command | Evidence |
| --- | --- | --- |
| P1, criterion 1 | `bun test --timeout=30000 --parallel=4 ./.claude/skills/dev-render-satellite/test/` | `check c1-proof: 0 implementation/check-c1-proof-1794880561301-2815843.log`. 332 pass, 0 fail, 40 files, including criterion 5. |
| P2, criterion 2 | `bun test --isolate --timeout=120000 ./.claude/skills/_shared/libraries/form-delivery/` | `check c2-proof: 0 implementation/check-c2-proof-1794880652936-2844537.log`. 20 pass, 0 fail, including the WebSocket case. |
| P3, criterion 3 | `bun run test:satellite-network-plan` | `check c3-proof: 0 implementation/check-c3-proof-1794880766703-2857311.log`. 286 pass, 0 fail, 13 files, including about identity titles criterion 1. |

The temporary demonstrations also match the brief:

- P4: `check c1-stray-green: 0 implementation/check-c1-stray-green-1794880513452-2806227.log`; `check c1-path-red: 1 implementation/check-c1-path-red-1794880520598-2815161.log`. The `/challenge` injection reaches the actual receiver and fails the new assertion with expected 0, received 1.
- P5: `check c2-stray-green: 0 implementation/check-c2-stray-green-1794880569267-2843870.log`; `check c2-path-red: 1 implementation/check-c2-path-red-1794880574854-2844233.log`. The `/probe` injection changes requests to 1 while the aborted URL still matches.
- P6: `check c3-default-red: 1 implementation/check-c3-default-red-1794880663678-2853422.log`; `check c3-flag-green: 0 implementation/check-c3-flag-green-1794880673721-2855840.log`. The same temporary 7-second case times out at 5000 ms without the flag and passes at 7001 ms with it.

The negative demonstrations are deliberate failures, not unresolved checks. The injections and temporary timeout test are absent from the reviewed tree. Each full proof follows its demonstration and removal. The report records that the pre-commit proof tree equals the reviewed commit, and no later implementation commit or changed helper/fixture invalidates those runs. The full proofs contain no filtered cases. No proof-command correction occurred.

Required checks: `akrogon verify` receipt `b4394881-c091-461c-934d-d4683b828848` records this exact head and tree `d072e81111fd803a3febc168f608a8e3a5310378`; its status is 0. Read back `check cheap: 0 implementation/check-cheap-1794880876664-2920837.log`, with the timing record confirming exit 0. No missing evidence or specific concern required another run. Full merge verification remains the merge seat's responsibility.

`readiness.yaml` has empty grants, retained resources and environment inputs. The local test runs and all kept check logs are explained by the plan/report and timing records. No paid or live operation was launched in this review.

## Test-Change trailers

Listed from `f215ed5e3c145fa6cd594dda9adf1984365fa99d..HEAD`, commit `442a622a19a4b5b56b66c7017b1a21a5df6eb760`:

```text
Test-Change: .claude/skills/dev-render-satellite/test/dilutor-liveness-prepass.test.ts criterion 5 counts only requests to the dilutor path /challenge (parallel-test-isolation brief criterion 1)
Test-Change: .claude/skills/_shared/libraries/form-delivery/verify-form-delivery.test.ts c3 WebSocket case counts only requests whose pathname is /probe (parallel-test-isolation brief criterion 2)
```

Both cite explicit brief outcomes authorizing the changed expectations, with intake F1/F2 supplying the recorded failures. They are single-line trailers in the final trailer block and are emitted by Git's trailer parser. The installed akrogon `src/test-files.ts` rule matches both modified test files and does not match `package.json`. No test deletion, uncited expectation change or skipped planned test was found.

## Merge, 2026-11-17: rejected run and retry

Attempt: `a737a144-f7d0-4ac1-8663-63178177c2a2`. Applied rebase target: `56d2a89186f800c01114336fdd1d7b22d8d667f8`. Tested top: `2c4eb98406fdfa98a820b2efa8805ea49ea76d38`. Worktree clean. `git range-diff f215ed5e3c145fa6cd594dda9adf1984365fa99d..442a622a19a4b5b56b66c7017b1a21a5df6eb760 56d2a89186f800c01114336fdd1d7b22d8d667f8..2c4eb98406fdfa98a820b2efa8805ea49ea76d38` shows the single implementation commit unchanged (`=`).

The command's rejected verify run `9cdbd7d9-db11-418b-8a7f-de3ce9c6d1ba` executed `bun run framework:verify` through `akrogon verify --attempt a737a144-f7d0-4ac1-8663-63178177c2a2`. Evidence: `verify verify: 1 implementation/check-verify-1794884487483-228971.log`, read through `akrogon log`. The runner finished normally after 592.7 seconds and reported three failing real test titles:

- F1: `skills-typecheck-switch > the fixed-list lesson is retired and its history records Applied`, `.claude/hooks/tests/skills-typecheck-switch.test.ts:63`. Expected false, received true for the lesson's presence.
- F2: `autoplay rejection records the reason instead of passing the toggle proof`, playback-probe test. `browser_already_running`: a blepsis browser already running in unknown mode with one open page, port 46665.
- F3: `serveMediaRange streams a late window and cancels the source before it ends`, `.claude/skills/dev-cf-workers-deploy/test/media-range.test.ts:314`. Expected cancellation true after 250 ms, received false.

Judgment: the leaf only narrows two test-local counters and raises the network-plan test timeout. It changes none of these failing tests, their helpers, lesson data, browser ownership or media-range logic, and has no plausible causal path to these failures. The leaf's changed WebSocket case passed in this run. Retry the exact merge verification once on unchanged top, then apply the known-red head/base judgment if it remains red. No code repair or push performed.

Cost/flake audit: rejected verification took 592.7 s, with core 573.2 s. Its slowest leaf scripts were `test:factory-update` 389.43 s, `test:audit-satellite-network` 348.75 s and `test:satellite-network` 309.21 s. No before/after cost claim is made from this single run. Read `check merge-flaky: 0 implementation/check-merge-flaky-1794884586685-556676.log` through `akrogon log`: existing records include the WebSocket case (2026-11-13) and F2's autoplay-rejection case (2026-11-03). No retry flip is established yet.

Retry: `akrogon verify --attempt a737a144-f7d0-4ac1-8663-63178177c2a2`, run `d2982aff-721d-484b-aaad-e81a4c98a636`, same top and tree, completed red. Read `verify verify: 1 implementation/check-verify-1794885168554-549913.log` through `akrogon log`. Only F1 repeated, with the same expected false / received true lesson-presence failure. F2 and F3 passed and are inconsistent across the two unchanged-head runs. All three leaf-specific cases passed, including dilutor criterion 5, the WebSocket probe, and about identity titles criterion 1. The retry ended with its runner's own summary, not a process timeout or crash. Started `akrogon verify --attempt a737a144-f7d0-4ac1-8663-63178177c2a2 --known-red` to judge the persistent F1 against base before choosing the ending.

Known-red result: exit 0, `verify known-red 2c4eb98406fdfa98a820b2efa8805ea49ea76d38: pass`. Compared base run `2f807662-6768-4546-9675-2df439287732` on `56d2a89186f800c01114336fdd1d7b22d8d667f8` against retry `d2982aff-721d-484b-aaad-e81a4c98a636`. Read `verify verify: 1 implementation/check-verify-1794885781405-858556.log` through `akrogon log`. Base has exactly the same sole real failing title F1, same assertion and expected false / received true. Head and base hooks summaries each report 5309 pass, 9 skip, 1 fail across 348 files. Both complete the full command with its own verdict; neither was killed, timed out or crashed. No check was blocked. I agree with the known-red judgment: the unchanged lesson entry, already recorded Applied in its history and contradicted by the existing glob-based typecheck configuration, causes F1 on both SHAs. The three-file leaf diff has no causal change. F2 and F3 also pass on base. The leaf's own outcomes are independently green and are not covered by this exemption.

Retry/core cost: 569.14 s, versus base/core 577.75 s. Slowest scripts remain factory-update (386.85 s retry, 401.35 s base) and audit-satellite-network (344.37 s retry, 352.92 s base). These runs establish no added cost attributable to this patch. F2/F3 are the observed unchanged-head flips; F1 is persistent on the compared base.

Lifecycle intake: both required `gh issue list` lookups failed with 401 Unauthorized and failed again on their one retry. Kept outputs: `check-merge-intake-recent-1794885594651-1149547.log`, `check-merge-intake-keywords-1794885594668-1149548.log`, `check-merge-intake-recent-retry-1794885611927-1150947.log`, and `check-merge-intake-keywords-retry-1794885611927-1150945.log`, all under implementation. The authenticated connected GitHub tool completed the equivalent searches in Tamdoma/tamdoma-framework: `author:ivanjuras created:>=2026-11-15` (all states, limit 30), `skills-typecheck lesson` (all states, limit 10), and the same keyword query filtered open (limit 10). Its returned body for #640 describes this exact resurrected lesson line and assertion failure. No new report or comment was submitted.

Last operation: found covering report https://github.com/Tamdoma/tamdoma-framework/issues/640 through the connected GitHub tool after gh authentication failures.
Next: none existing report found; CLI searches failed with 401 Unauthorized, equivalent connected searches succeeded.

Merge gate: `akrogon phase parallel-test-isolation merged --slot B --check --attempt a737a144-f7d0-4ac1-8663-63178177c2a2` returned `ok` on tested top `2c4eb98406fdfa98a820b2efa8805ea49ea76d38`. Gathered completion owner `verify-flakes` from its ISSUE.md and its sole leaf brief. Proceeding to the command-owned fast-forward push with no code changes.
