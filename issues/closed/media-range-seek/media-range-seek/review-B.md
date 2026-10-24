# Review B: media-range-seek

Date: 2026-10-20. Phase: check.review. Verdict: **fix**.

Base: `a8c067be52198be91447528d6144e4a15580ed98`.
Reviewed head: `48a9f940b765a585527a60aec3077c66992f60a0`.
Worktree was clean. Initial review was blind. Debate is disabled, so no positions or rebuttal artifacts were expected.

## Findings

### F1 — Criterion 1 lacks red evidence for late open-ended and suffix requests

Location: `.claude/skills/dev-cf-workers-deploy/test/media-range.test.ts:149-153`, and the criterion 1 claim in `implementation/report.md`.

Criterion 1 explicitly requires the late bounded, open-ended and suffix requests to fail on the old kit for each of the review, upload and media boots. Each boot's test awaits the bounded request first. Its rejection at line 151 exits the test before the open-ended request at line 152 or suffix request at line 153 runs. Both retained red runs show exactly that stack location for all three boots, followed by the separate socket test failure: 18 pass, 4 fail. Thus six required red scenarios were never executed. The current green run covers all nine requests, but does not establish their red-first outcomes. The report's claim that criterion 1 is fully proven exceeds the logs.

This is a criterion-specific verification gap, not a claimed product defect. Repair: independently execute all three range cases per boot against the broken kit, retain their red results, then run the same cases against the repaired kit and correct the report. The existing Miniflare harness and planned `media-range` command suffice. Missing case/capture evidence belongs to A under the check.repair handoff rule.

Evidence read with `akrogon log`:

- `implementation/check-media-range-1792447261445-1327094.log`: each boot fails at line 151 with ECONNRESET; 18 pass / 4 fail.
- `implementation/check-media-range-1792447359768-1406609.log`: same first-request-only failure after the base refresh; 18 pass / 4 fail.
- `implementation/check-media-range-1792448012105-1870808.log`: repaired head, 22 pass / 0 fail.
- `check review-b-line-refs: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/media-range-seek/media-range-seek/implementation/check-review-b-line-refs-1792448164397-1963622.log`, read back with `akrogon log`, records the sequential awaits.

## Product and criterion review

The pull loop matches plan D1: only discarded pre-window chunks iterate, emitted slices return, and completion cancels the source. No chunks accumulate. The surrounding parser, HEAD, If-Range, 416, fallback-to-200 behavior and Content-Length machinery are unchanged. The socket proof now starts in chunk 33 and checks cancellation before all 64 chunks leave the source. Its hold changes timing without weakening either assertion.

`checkMediaRange` compares the complete served body with committed bytes before requesting the specified middle and suffix windows. Both responses require exact status, Content-Range, length and bytes, and produce the unchanged evidence shape. All four production callers consume that shape without depending on row count. The zero-length limitation is a settled design decision, not a new finding.

Criteria 2–5 have current green boundary evidence. `media-range` has 22 pass / 0 fail, including cancellation and existing behavior. `media-checker` has 8 pass / 0 fail, including suffix rejection and full-file divergence outside both windows. Its red log has 3 failures for the new row shape, missed suffix and missed full-file divergence. Green proof follows the latest test/helper edits and final rebase. No runner/config changes appear in the diff.

Reviewed logs with `akrogon log`:

- `check media-range: 0 implementation/check-media-range-1792448012105-1870808.log`.
- `check media-checker: 0 implementation/check-media-checker-1792448014339-1871548.log`.
- `implementation/check-media-checker-1792447256058-1318301.log`: 5 pass / 3 fail on old implementation.
- Required receipt: report records `verify cheap: 0 implementation/check-cheap-1792448045261-1872199.log` and `verify leaf 48a9f940b: green`; the kept cheap log was read. No code changed afterward, so no full-check rerun was needed.

The report used `-t media` for the supporting deploy-core test file although the plan names the unfiltered file. B closed that evidence gap with `akrogon run-check --name review-b-deploy-core -- bun test --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`: **382 pass / 0 fail**. Kept receipt: `check review-b-deploy-core: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/media-range-seek/media-range-seek/implementation/check-review-b-deploy-core-1792448211350-1918712.log`, read back with `akrogon log`. The prior setup command ran the configured install under the repository install lock and made no dependency changes.

## Documentation and scope

Opened `docs/reference-index.md`, the skills area index, the deploy skill entry and `kit/quickref.md`. The quickref now describes full-file equality plus middle and suffix windows. No AREA.md changed. Contract types and schema are unchanged. The six changed files match the plan. No lessons were removed. No live operations, secrets or grants were required.

## Test-Change trailers

Listed from `a8c067be52198be91447528d6144e4a15580ed98..HEAD`, judged using akrogon's `src/test-files.ts` path rule:

- `9bc4fadad`: combined `Test-Change: media-range.test.ts ...; media-checker.test.ts ...; deploy-core.test.ts ...; no expectation weakened`. It cites the late-window regression and checker changes, but uses basenames and a combined trailer. The following citation-only commit supplies the exact paths.
- `cecf15ca6`: `Test-Change: .claude/skills/dev-cf-workers-deploy/test/media-range.test.ts adds the multi-chunk per-boot late-window case and re-points the socket-backed case at bytes=2097152-2098175 per plan D3-D4; no expectation weakened`.
- `cecf15ca6`: `Test-Change: .claude/skills/dev-cf-workers-deploy/test/media-checker.test.ts generalizes the fixture server to parse ranges and strengthens rows/failure/divergence assertions per plan D2/D5; no expectation weakened`.
- `cecf15ca6`: `Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts updates the stubCheckedMedia fixture to the two-row range shape per plan D6; no expectation weakened`.
- `6c2e89b54`: `Test-Change: .claude/skills/dev-cf-workers-deploy/test/media-checker.test.ts fixes the suffix branch of parseRequestRange per worker U2 mismatch F1 (real output: bytes 3072-1024/4096 served for bytes=-1024); no expectation weakened`.
- `6c2e89b54`: `Test-Change: .claude/skills/dev-cf-workers-deploy/test/media-range.test.ts adds the chunk-48 hold to the socket-backed case per worker U1 mismatch (real output: sent=64 cancelled=false at 4MiB); no expectation weakened`.

The expectation changes follow brief criteria 1, 2, 4 and 5 and plan D3–D6. The replaced full-divergence scenario follows the newly required full-file equality outcome. Fixture corrections cite observed inverted suffix headers and socket buffering measurements. Existing status/byte/cancellation assertions remain. No unsupported expectation deletion found.

## Nits and operator actions

None. No reusable Nit held. No product edit or commit made during review.

## 2026-10-20 check.repair

Read both initial reviews, the current brief, design, plan and implementation report. A has no Fixes. B's F1 is the sole open Fix. Head remains `48a9f940b765a585527a60aec3077c66992f60a0`, and the worktree is clean. No product repair, test edit or commit is needed from B. Existing green proof remains current because no proof inputs changed. No operator actions are open.

Evidence: `check repair-b-handoff-scope: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/media-range-seek/media-range-seek/implementation/check-repair-b-handoff-scope-1792448240198-2080356.log`, read back with `akrogon log`, confirms the unchanged head, clean tree, A's ready review and the sequential requests.

### Handed to A

- **F1, criterion 1:** Missing red captures for `bytes=2000000-` and `bytes=-1000` on each of the review wrapper, upload worker and media entry boots. The existing Miniflare boot helpers and planned `akrogon run-check --name media-range -- bun test --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/media-range.test.ts` can exercise all cases independently. Record their failures against the broken kit and their success against the repaired kit, then correct the implementation report. Exception: check-issue's check.repair rule assigns a criterion's missing case, capture or recording using existing machinery to A.

## 2026-10-20 check.review after check.fix

Verdict: **ready**. F1 resolved. No new Fixes, Nits or operator actions.

Prior reviewed base/head: `a8c067be52198be91447528d6144e4a15580ed98` / `48a9f940b765a585527a60aec3077c66992f60a0`.
Current base/head: `a8c067be52198be91447528d6144e4a15580ed98` / `d0ece4844f8b956aebd96d566871917ff208687f`.

Reviewed only the repair diff. B computed `git range-diff a8c067be5..48a9f940b a8c067be5..d0ece4844`: all five original commits are identical, with only test commit `d0ece4844` added. The worktree is clean and `git diff --check` passes. Evidence: `check recheck-b-repair-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/media-range-seek/media-range-seek/implementation/check-recheck-b-repair-diff-1792448424501-2222685.log`, read back with `akrogon log`.

The repair registers nine separate tests using nested boot/range loops. Each preserves the original request, expected status, Content-Range and bytes. `LONG_LENGTH` shares the unchanged 3MiB size between generated content and expected bounds. No product, fixture, runner or assertion semantics changed. No documented behavior changed in this repair; the quickref remains accurate. The implementation note and report explain the earlier missing captures and the replacement evidence.

Read the following retained logs through `akrogon log` (paths relative to this leaf):

- `check media-range-broken: 1 implementation/check-media-range-broken-1792448347459-2156352.log`: 18 pass / 10 fail. Every bounded, open-ended and suffix case fails independently for each of the three boots with the original hang/ECONNRESET mechanism; the tenth failure is the socket case. The report records the old kit source as `ae9f4067f^` restored into a scratch checkout with the repaired test. This closes the six missing red captures.
- `check media-range: 0 implementation/check-media-range-1792448357584-2157891.log`: 28 pass / 0 fail, including all nine independently registered range cases, cancellation and existing behavior, after the final test edits.
- `check media-checker: 0 implementation/check-media-checker-1792448365321-2159979.log`: 8 pass / 0 fail.
- `verify cheap: 0 implementation/check-cheap-1792448398203-2160206.log`, with the report's `verify leaf d0ece4844: green` receipt on the repaired committed head. No changes followed this run. Existing unfiltered deploy-core evidence (382 pass / 0 fail) remains current because its inputs are unchanged.

Additional trailer in the reviewed repair: `Test-Change: .claude/skills/dev-cf-workers-deploy/test/media-range.test.ts splits the combined late-range test into one case per (boot, range) per review-B F1 (real output: bounded-request ECONNRESET exited before open-ended/suffix ran); no expectation weakened`. Its exact path matches the test-file rule, and F1 plus criterion 1 justify the restructure. No proof command was replaced or narrowed. No further rerun was needed because current saved proof covers the final repair. No review commits made.
