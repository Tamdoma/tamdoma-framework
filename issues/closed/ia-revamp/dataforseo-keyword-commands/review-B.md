# Review B: dataforseo-keyword-commands

Date: 2026-11-15. Phase: initial `check.review`. Verdict: `ready`.

Base: `a6069248b019a5f95627b83e8aa8f7b494926c7a`.
Reviewed head: `9c12e042cd7493573f3732d12daa9b715d48342d`.
Worktree: `/home/ivan/.akrogon/worktrees/framework/dataforseo-keyword-commands`.

## Findings

No Fixes, Nits or operator actions. Reviewed the whole base-to-head diff against the brief, design, plan and implementation report, without reading the peer review. The worktree was clean at inspection.

Both commands make one `runPaidBatch` call with the planned endpoint and allowed fields. The optional validation hook runs in the existing all-task preflight loop before fingerprints, manifests or fetches. Keyword ideas enforces 1–20 seeds. Both commands require an integer location code or nonblank location name, and the existing allowed-field check rejects coordinates. Existing commands omit the hook and retain their behavior. The existing raw-body save and cost accounting are reused without alteration.

The brief's 20-seed limit applies to keyword ideas. Leaving search-volume without that limit follows plan D6 and design K-a. The design's broader interface shorthand does not change that specific decision. No grouping, result cap or head-term logic was added.

## Documentation and live contract

Opened `integrations/dataforseo/README.md`, `integrations/docs/README.md`, `integrations/docs/integration-contract.md` and `docs/reference-index.md`, then traced registry validation and `runIntegrationCli`. The README describes the added commands and their refusals accurately. Config and module register the same seven commands. Generic runner behavior is unchanged. No `AREA.md` was changed or deleted, and the affected index pointers remain valid.

Checked the current primary endpoint docs on 2026-11-15:

- [Keywords for keywords](https://docs.dataforseo.com/v3/keywords_data/google_ads/keywords_for_keywords/live/): endpoint, 20-seed limit, task fields and coordinate behavior match the implementation.
- [Search volume](https://docs.dataforseo.com/v3/keywords_data/google_ads/search_volume/live/): endpoint and task fields match. Its 1,000-keyword limit supports the plan's distinction from the ideas seed limit.

## Verification evidence

Reused completed evidence on the unchanged reviewed head, reading the cited logs through `akrogon log`. No missing proof or concrete concern required another run. No covered operation was launched during this review.

| Criterion | Kept evidence | Judgment |
|---|---|---|
| 1 | `check c1: 0 implementation/check-c1-1794771389903-2037950.log` | 5 passing cases include replay, request binding, idea volumes and entry dispatch. |
| 2 | `check c2: 0 implementation/check-c2-1794771390115-2038064.log` | 4 passing cases include replay and preservation of the recorded null volumes. |
| 3 | `check c3: 0 implementation/check-c3-1794771390272-2038171.log` | All 4 refusal cases pass, including a refused later task preventing earlier valid tasks from being sent. |
| 4 | `check c4-suite: 0 implementation/check-c4-suite-1794771390587-2038254.log` | Whole integration test file: 60 pass, 0 fail, 3,720 assertions. Existing cases remain included. |
| 4 | `check c4-verify: 0 implementation/check-c4-verify-1794771390775-2038338.log` | `integrations: ok`. |
| Required checks | `check cheap: 0 implementation/check-cheap-1794771419080-2038992.log` | Configured `akrogon verify` completed green on the reviewed head. The log identifies this head and base. No known-red disposition is used. |

The full log paths above are relative to this leaf folder. All planned commands retain their arguments and scope. The test file was last changed in `dfc18712575e0bda407d4f7e813f319eaf00b11f`, and the recordings were committed in the reviewed head before the criterion runs. No later test/helper/fixture change invalidates them. No planned test or runner configuration was skipped, disabled or narrowed after planning, and no proof-command correction was made.

Deliberate-break evidence read: `check break-validate-hook-removed: 1 implementation/check-break-validate-hook-removed-1794771397457-2038663.log`. Removing the hook makes three refusal cases fail by reaching the no-network guard. The coordinate case remains green because the allowed-field check owns that refusal. This is an intentional temporary break, not a failed required check. The restored tracked files match the reviewed head.

## Recordings and grant audit

Read `readiness.yaml`, plan/report count lines, the two capture logs, saved inputs and manifests, and matching `issues/timings.jsonl` entries. Only two paid capture launches are recorded, both completed with exit 0 and a kept log. There is no abandoned capture pair or unexplained paid activity.

| Command | Kept capture evidence | Saved result |
|---|---|---|
| keyword-ideas | `check capture-keyword-ideas: 0 implementation/check-capture-keyword-ideas-1794771364466-2036868.log` | Three specified seeds, location 1022764, HTTP 200/task 20000, one attempt, $0.09. 1,636 ideas, 162 null volumes. |
| search-volume | `check capture-search-volume: 0 implementation/check-capture-search-volume-1794771375596-2037283.log` | Three specified region phrases, location 21167, HTTP 200/task 20000, one attempt, $0.09. All three volumes null. |

Each committed fixture is byte-equal to its corresponding saved capture answer. SHA-256: keyword-ideas `4e3e55d42f5696c27dc8886a3bdee595a41312017426345631363fe65abc1139`; search-volume `536aa0236c1c88839e10d3d191c6c20723962126e1b05c1897e63c0623d64df6`. Recorded request data binds both responses to the planned inputs. Tests exercise the actual command and runner code while replacing only fetch/time dependencies, and compare saved answers byte-for-byte with these recordings.

Grant `grants[0]`: 2 requests, $0.18 total against 10 requests/$0.50. Counts agree with manifests, logs and timing records. No overrun or stop-line violation. Fixtures and retained resource lists are empty because these calls have billing-only effects. Review B adds 0 paid launches, 0 requests and $0.

## Test-Change trailers

Applied the changed-test path rule from `/home/ivan/Work/infra/akrogon/src/test-files.ts`. The three matching paths are the test file and the two new fixtures. All have trailers:

1. `dfc18712575e0bda407d4f7e813f319eaf00b11f`: `Test-Change: integrations/tests/dataforseo.test.ts adds replay, refusal and runner-entry cases for keyword-ideas and search-volume (brief criteria 1-4); widens the pinned command list, test config command list, recording-name pattern and replay table to the two new commands per brief criterion 4 and design Leaf architecture ("it pins the command list ... and the recording-name pattern"); no other existing expectation changed`.
2. `9c12e042cd7493573f3732d12daa9b715d48342d`:

   ```text
   Test-Change: integrations/tests/fixtures/dataforseo/keyword-ideas-live.json added from the granted capture `bun --env-file=<framework .env> integrations/_runner.ts dataforseo keyword-ideas` (3 Buffalo seeds, location 1022764) on 71178dc01e, 2026-11-15, cost $0.09; real API output copied byte-for-byte; no expectation changed
   ```

3. `9c12e042cd7493573f3732d12daa9b715d48342d`:

   ```text
   Test-Change: integrations/tests/fixtures/dataforseo/search-volume-live.json added from the granted capture `bun --env-file=<framework .env> integrations/_runner.ts dataforseo search-volume` (3 region phrases, location 21167) on 71178dc01e, 2026-11-15, cost $0.09; real API output copied byte-for-byte; no expectation changed
   ```

The first trailer's source authorizes the exact existing expectations expanded in the diff, without weakening earlier cases. The fixture trailers agree with the actual captures and byte comparison. No pre-existing fixture or regression test was deleted or rewritten. No lesson was retired or transferred in this diff. No reusable Nit remains to record.

## Disposition

Request `merge` with verdict `ready`. The phase command owns aggregation and the actual next state.

## Merge attempt 2026-11-15

Attempt `3a45c49b-7e81-41d3-89f4-46ba16ef91c5`; wake `red`, run `e61b13c8-f80a-4162-bf4a-08f2f3bd5e80`. Applied top and tested head: `9c12e042cd7493573f3732d12daa9b715d48342d`. Rebase target / compared branch base: `a6069248b019a5f95627b83e8aa8f7b494926c7a`. HEAD equals the original reviewed head, and the worktree is clean. B did not fetch, rebase or change product code.

The merge receipt records `bun run framework:verify` exiting 1, log `implementation/check-verify-1794772195017-2058644.log`, read with `akrogon log`. Its single failing test is `skills-typecheck-switch > the fixed-list lesson is retired and its history records Applied` in `.claude/hooks/tests/skills-typecheck-switch.test.ts:63`. Excerpt:

```text
error: LESSONS.md must no longer name the fixed-list history file
Expected: false
Received: true
5188 pass / 9 skip / 1 fail
```

The check ended with its own runner summary. The leaf changes only the two DataForSEO commands, shared task validation, registration, README and integration tests/recordings. It changes neither the failing hook test nor its lesson/history inputs, and no plausible causal path connects the command changes to this file-content assertion. Required unchanged-head retry launched as `akrogon verify --attempt 3a45c49b-7e81-41d3-89f4-46ba16ef91c5`, terminal `t1x5`, verify run `9f882196-0612-4c66-94fd-0445c9df041d`. Result pending. No paid operation added.

Retry completed red at 20:01:58 UTC, unchanged head/tree, setup 0. `bun run framework:verify` exited 1 with the same single named failure. Evidence: `verify verify: 1 implementation/check-verify-1794772917460-2371326.log`, read with `akrogon log`. The runner completed normally. Next: `akrogon verify --attempt 3a45c49b-7e81-41d3-89f4-46ba16ef91c5 --known-red` to compare the base under the configured merge command.

### Known-red judgment

The known-red invocation exited 0: `verify known-red 9c12e042cd7493573f3732d12daa9b715d48342d: pass`. It reused the completed red head retry and ran the same `bun run framework:verify` command on base `a6069248b019a5f95627b83e8aa8f7b494926c7a`, comparison run `6e6a5925-ff32-4c98-9f3b-a026cb603a76`. Base evidence: `verify verify: 1 implementation/check-verify-1794773628789-2723308.log`, read with `akrogon log`, setup 0, completed 20:13:49 UTC.

B agrees with the known-red judgment. The head's complete failure list contains one real test title, and that exact test fails on the base with the same `LESSONS.md must no longer name the fixed-list history file` assertion. Both head and base commands ended normally with their runner summaries, not a kill or crash. The diff has no plausible cause. Inspection of the base's test and lesson/history inputs also confirms the active list still names an already-Applied history. No head failure is absent from the base.

The base additionally failed `c2: a dist with no _headers runs with no policy and the report says so` (`verify-form-delivery.test.ts:261`, expected exit 0, received 1). That test passed on the head retry. This additional base-only result is not a head failure being covered. No configured command was blocked; the leaf's own criterion proofs remain green on the unchanged reviewed head.

Lifecycle filing through seed-issue: routing is root `akrogon.yaml`, `issues_repo: Tamdoma/tamdoma-framework`. Read-only lookups succeeded: own reports since 2026-11-13, all states, limit 30; keyword query `skills-typecheck lesson`, all states, limit 15. Open #640 describes the same resurrected fixed-list lesson and retirement-test failure, so no duplicate was created.

Last operation: found https://github.com/Tamdoma/tamdoma-framework/issues/640
Next: none existing report found

All five ia-revamp leaf briefs were gathered before landing. No product change, new test, re-recording or paid launch was needed during merge handling.

`akrogon phase dataforseo-keyword-commands merged --slot B --check --attempt 3a45c49b-7e81-41d3-89f4-46ba16ef91c5` returned `ok`. The tested top is accepted for landing.
