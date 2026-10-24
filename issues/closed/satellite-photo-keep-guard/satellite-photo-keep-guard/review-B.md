# Review B: satellite-photo-keep-guard

Date: 2026-10-23. Phase: check.review. Verdict: ready.
Base: `bce7309df1aff2ff5d0820e3bb148f1d16939a59`.
Reviewed head: `43bf9628937792983224d30849c24b8cb5f9a3d8`.

## Findings

No Fixes, Nits, or operator actions.

The keep pre-pass collects every affected site's changed or unrecorded inline-placed pages before the existing document construction/write loops. It uses the same body reader and hash function as document creation, identifies inline targets through the shared regex, and reports site/page pairs and `--reply done --placements`. Done and skip remain outside this guard. Unchanged inline and changed non-inline placements retain the existing validation and document construction.

Read brief, design, plan, implementation report, ponytail and standing-design rules, reference index, skills area, owning SKILL.md, both changed documentation pages, and the renderer's stale-placement consumer. The header, phase instructions and runbook describe the new rule consistently. No AREA.md, index, frozen renderer, runner configuration, or lesson files changed. Debate artifacts are absent as expected for `debate: no`.

## Verification evidence

- `check review-B-inspect: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-photo-keep-guard/satellite-photo-keep-guard/implementation/check-review-B-inspect-1792742082888-2272356.log` records the clean worktree, reviewed head, complete diff and commit trailers. Read back through `akrogon log`.
- Planned criterion proof: `check keep-guard: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-photo-keep-guard/satellite-photo-keep-guard/implementation/check-keep-guard-1792742003950-2232127.log`, read through `akrogon log`: 8 pass, 0 fail. The command is exactly the plan's `bun test --timeout=300000 ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts -t "keep|done --placements"`. It proves changed-inline refusal and unchanged photos bytes (C1), missing-hash refusal (C2), unchanged-inline and changed-non-inline success (C3), and done recovery with current hashes and successful real rendering (C4).
- Red-first proof: `check keep-guard-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-photo-keep-guard/satellite-photo-keep-guard/implementation/check-keep-guard-red-1792741756966-1998258.log`, read through `akrogon log`: the three guard cases fail with `expected halt`, while five preserved-behavior cases pass. The unchanged test blob was committed in `e032cd4bd803cf3e0a45d387e519a0367744339b`, before product changes, and the green run follows the final product/docs commits. No later test/helper/fixture changes invalidate the proof.
- Required checks: implementation's `akrogon verify` receipt is green on reviewed head. `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-photo-keep-guard/satellite-photo-keep-guard/implementation/check-cheap-1792742038911-2236143.log`, read through `akrogon log`, covers the configured install, own-modules guard and `framework:verify:cheap`. No check or planned test was skipped or disabled by this diff. Existing complete evidence required no rerun.

## Test-Change trailers

Only `e032cd4bd803cf3e0a45d387e519a0367744339b` changes an existing test path matched by `src/test-files.ts`. Its trailer is:

> Test-Change: .claude/skills/dev-render-satellite/test/photo-gate.test.ts plan.synthesis satellite-photo-keep-guard #369: keep describe rewritten — new PHOTO_BODY_CHANGED cases red on base, re-record case narrowed to non-inline placements, render-case recovery moved from keep to done --placements, deleted-file case drops its body edit

Accepted against brief C1–C4 and issue #369 as described in the brief. The old inline keep-success expectation contradicts the requested refusal. Non-inline hash refresh remains tested. The build still demonstrates stale-placement refusal and successful recovery, now through done. Removing the body edit from the deleted-file case allows the existing missing-file validation to remain independently exercised. New tests call the real gate and renderer and do not mock the unit under test.

## Merge attempt 2026-10-23

Attempt: `31d772ab-afc2-42c8-a37a-9d1d0a54c0e3`.
Rebase target: `3bd424ed8a7662eb01732b36fde6cd5648835e9c`.
Prior reviewed head: `43bf9628937792983224d30849c24b8cb5f9a3d8`.
Applied and tested top: `4358f45b0df0c0c06a5b8273f5cbcd6f566e8610`.

`check merge-B-inspect: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-photo-keep-guard/satellite-photo-keep-guard/implementation/check-merge-B-inspect-1792743433725-3264772.log`, read back with `akrogon log`, shows a clean worktree and a range-diff with all three commits equivalent after the automatic rebase.

The command-run merge verification `14f0f28d-d5b3-4c43-9b31-3cab04abd2f5` failed. Its `verify` command was:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Read `implementation/check-verify-1792743405850-3050855.log` through `akrogon log`. Failure output:

```text
test:meta-content-coverage | (fail) (unnamed) [5183.85ms]
test:meta-content-coverage | ^ a beforeEach/afterEach hook timed out for this test.
test:meta-content-coverage | 69 pass, 1 fail
error: script "framework:verify" exited with code 1
```

Judgment: this timeout has no plausible cause in the leaf diff. The failing suite is `.claude/skills/test-verify/test/`, while the leaf changes only the photo gate, its shared target regex export, its tests and two documentation pages. No runner, dependency or content-coverage file changed. One unchanged-head retry launched using `akrogon verify --attempt 31d772ab-afc2-42c8-a37a-9d1d0a54c0e3` (run `bdcd9ca8-c91c-4e71-82b7-19043ed2786d`).

The unchanged-head retry also failed: `verify merge 4358f45b0df0c0c06a5b8273f5cbcd6f566e8610: red`. Read `implementation/check-verify-1792743735558-3265616.log` with `akrogon log`. The same configured command and arguments failed with `(fail) (unnamed) [5396.57ms]`, `a beforeEach/afterEach hook timed out`, 69 pass / 1 fail in `test:meta-content-coverage`. No code was changed between runs. Started the required `akrogon verify --attempt 31d772ab-afc2-42c8-a37a-9d1d0a54c0e3 --known-red` comparison (run `7e49c81b-28d3-4e0e-a562-b71adcfb36bf`). An unnamed hook timeout is not yet evidence of a named test failing on both head and base.

Known-red result: exit 1, `verify known-red 4358f45b0df0c0c06a5b8273f5cbcd6f566e8610: fail`. Base is the merge-base with tracked origin/main, `3bd424ed8a7662eb01732b36fde6cd5648835e9c`. Read the base command log `implementation/check-verify-1792744068318-3475125.log` using `akrogon log`: `test:meta-content-coverage` reports 69 pass / 0 fail and completes successfully. The base ran the same configured verification command quoted above. The head log `implementation/check-verify-1792743735558-3265616.log` instead reports 69 pass / 1 fail due to its unnamed hook timeout.

Judgment: known-red cannot be accepted. The failure is a runner hook timeout rather than a named product assertion, and it does not reproduce on the fresh base run. There is no demonstrated photo-gate defect, but there is also no green merge receipt. No mechanical repair was justified, no test expectation was changed, and nothing was committed or pushed. Handing the repeated merge-check failure to A via check.fix, with the exact verification command and head/base evidence above. A must resolve the failure through the required command without weakening or filtering the planned checks, and record current green evidence.

## Re-check after check.fix — 2026-10-23

Verdict: ready. Base: `3bd424ed8a7662eb01732b36fde6cd5648835e9c`. Prior rejected merge head and current reviewed head: `4358f45b0df0c0c06a5b8273f5cbcd6f566e8610`.

Scope: only the check.fix handoff since the rebased head recorded above. No repair commits or worktree changes exist. `check review-B-recheck-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-photo-keep-guard/satellite-photo-keep-guard/implementation/check-review-B-recheck-diff-1792744711092-114385.log`, read through `akrogon log`, records HEAD, clean status, empty repair diff, and an independently computed range-diff with all three commits unchanged. No documented behavior changed during check.fix. Reopened the photo-gate phase documentation. Prior product review and criterion evidence remain applicable.

The implementation report now records the rejected command and timeout output, rejected base/head, identical rerun command and arguments, rerun head, and green result. No branch refresh or product repair occurred. Therefore no additional fail-before repair proof or proof-command correction is required.

Read back these kept logs through `akrogon log`:

- `check verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-photo-keep-guard/satellite-photo-keep-guard/implementation/check-verify-1792744620861-3884034.log`: exact configured command previously rejected, now green on the unchanged rejected head. The previously failing content-coverage suite completes with 69 pass / 0 fail. The full parallel core stage completes in 296.53 seconds, with no failing test or script exit. Together with the earlier red logs `implementation/check-verify-1792743405850-3050855.log` and `implementation/check-verify-1792743735558-3265616.log`, this establishes an inconsistent timeout, not a repaired product defect. The report's contention explanation is a diagnosis, not a proven root cause. Acceptance rests on the exact full command passing without filtering, disabling or changing tests.
- `check repro-meta-coverage: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-photo-keep-guard/satellite-photo-keep-guard/implementation/check-repro-meta-coverage-1792744285361-3715716.log`: isolated coverage suite, 69 pass / 0 fail. Supplemental diagnosis only, not a substitute for the full command.
- `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-photo-keep-guard/satellite-photo-keep-guard/implementation/check-cheap-1792744665134-12799.log`: current `akrogon verify` leaf check is green on the same head. The report records its green receipt.

Test-Change audit over base..HEAD: the sole trailer remains on `56a7cd4bc3e6d66e28d828a267d0058fd5beb608`, citing `.claude/skills/dev-render-satellite/test/photo-gate.test.ts`, plan.synthesis and #369 for the guard cases and changed recovery route, with its full text preserved in the earlier review. It is unchanged from the accepted initial trailer. No new or modified test paths, expectations, fixtures or runner configuration were introduced in check.fix.

The earlier merge-verification evidence gap is resolved by the current green exact-command run. No new Fixes, Nits or operator actions. No additional test rerun is needed for this unchanged head. A new merge attempt still requires its own merge receipt.

## Solo merge attempt 2026-10-23

Attempt `251ad2b0-9c6d-4b53-ae0c-b151eddaaa36`. Prior reviewed base/head: `3bd424ed8a7662eb01732b36fde6cd5648835e9c` / `4358f45b0df0c0c06a5b8273f5cbcd6f566e8610`. Fetched origin and rebased onto `965b2b47c83e86f444c3ef902083b0dd7b7a3670`. Resolved head: `200f6b96c631dfeabecf87a004775751d4a7f6b1`.

The only conflict joined main's favicon imports with this leaf's PhotoEntry type import in photo-gate.test.ts. Kept both. No assertions, fixtures, or test cases changed in resolving it. Main's pinned-favicon tests remain present. Product and docs commits replayed unchanged.

`check merge-solo-range: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-photo-keep-guard/satellite-photo-keep-guard/implementation/check-merge-solo-range-1792745964622-860799.log`, read with `akrogon log`, records the required range-diff and clean status. It shows only surrounding import and appended main-test context differences for the test commit, with product/docs commits equivalent.

`check merge-solo-lessons: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-photo-keep-guard/satellite-photo-keep-guard/implementation/check-merge-solo-lessons-1792745964751-860883.log`, read with `akrogon log`, reports `none` for resurrected retired lesson lines.

Merge verification on `200f6b96c631dfeabecf87a004775751d4a7f6b1` returned red. Read `implementation/check-verify-1792746366848-861708.log` with `akrogon log`. The exact configured command remains:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Failures: hooks:selftest has two unnamed hook timeouts, `recorded skill source replays in a fresh shallow checkout without the source commit` exceeds 30000ms, `a failing second prepareRun still removes the first scratch root` exceeds 120000ms, and `capture-verify.ts --case record keeps failure evidence at caller and default holders` encounters an ffmpeg-static download `unexpected end of file` / `Z_BUF_ERROR`. The network-plan case `criterion 3: a missing artifact or a stale config, citations or pages hash fails naming the stale axis` exceeds 5000ms. These hook, dependency-download and network-plan paths have no plausible causal change in this leaf's photo-gate diff. Retrying verify once on the unchanged head. Rebase target is `965b2b47c83e86f444c3ef902083b0dd7b7a3670`.

Unchanged-head retry passed: `verify merge 200f6b96c631dfeabecf87a004775751d4a7f6b1: green`, exit 0. Read `implementation/check-verify-1792746736650-1306919.log` through `akrogon log`; full configured verification completes successfully (rest-d 299.29s). Mark the preceding red run `implementation/check-verify-1792746366848-861708.log` inconsistent. No repair or expectation change was made. `akrogon phase satellite-photo-keep-guard merged --slot B --check --attempt 251ad2b0-9c6d-4b53-ae0c-b151eddaaa36` returned `ok`, accepting the merge receipt and trailers. Completion owner's brief is the standalone issue brief already read for this pass.
