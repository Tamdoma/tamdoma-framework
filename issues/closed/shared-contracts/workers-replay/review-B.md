# Review B: workers-replay

Date: 2026-10-16
Phase: check.review
Base: `eca46b05d1841b270a81d3ff41db8847a211aba6`
Reviewed head: `aa4de1c6ed1cd212477e6abda99817c2f3480314`
Verdict: **ready**

## Findings

No Fixes or Nits. Reviewed the whole six-file diff against the brief, design, plan and implementation report, without reading the peer review. Debate is off and there are no B debate artifacts.

## Contract review

- **F1:** The standard and EmDash spawn handlers use the shared replay helper with their respective pins. Scenario selectors still pass argv to `replayRecording`, which validates the selected case's positional pattern. Missing and ambiguous argv reject with `recording-missing`. The custom-domain attach keeps the explicitly permitted, labelled typed answer.
- **F2:** Recorded KV denial reaches the real allocation error translator and halts with `EMDASH_TOKEN_PERMISSION_MISSING`, naming `kv`, before later allocation/deploy/secret calls. Recorded lifecycle lists exercise add-once, already-configured and failed-read-back paths. The default multipart rule is excluded by the real parser.
- **F3:** The recorded dry-run output reaches the bundle parser through the real runner. The recorded deploy result with an injected exit 1 halts `WRANGLER_DEPLOY_FAILED` before secrets. Secret-redaction injection reads the live stdin Blob. Non-Wrangler handling remains as before.
- **F4:** The declaration correction removes only the phantom prefix position. The captured `p2-r2-lifecycle-add/case.json` argv and the production lifecycle call both have no prefix argument. Recorded streams, exit codes and files are unchanged.

Opened `docs/reference-index.md`, `.claude/skills/AREA.md`, the Workers `SKILL.md`, both recording README files, the shared replay implementation and the production runner. No documented production behavior changed. No `AREA.md` files or lesson removals occur in the diff. No live Cloudflare action, environment value or grant is needed.

## Verification evidence

Read these kept logs back with `akrogon log`. The final suite and required check ran after the last changes to the tests and helper. The reviewed worktree is clean and remains at the reported head.

- `check wave2-suite: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/shared-contracts/workers-replay/implementation/check-wave2-suite-1792153441412-572935.log` — planned command `bun test --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/`, 467 pass, 0 fail. Includes the criterion-specific KV denial, lifecycle, dry-run and changed-deploy cases, plus preflight and secret redaction.
- `check wave2-scan: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/shared-contracts/workers-replay/implementation/check-wave2-scan-1792153351864-568332.log` — replay and spawn-scan files, 9 pass, 0 fail. The full planned suite also reran both files.
- `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/shared-contracts/workers-replay/implementation/check-cheap-1792153479506-665094.log` — required check from the reported `akrogon verify` on the reviewed head, green.
- `check workers-replay-deploy-core-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/shared-contracts/workers-replay/implementation/check-workers-replay-deploy-core-red-1792152615842-447978.log` — before implementation, the KV denial, changed deploy exit and recorded lifecycle flow all fail. Their current green results are in the final suite.
- `check workers-replay-dryrun-assert-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/shared-contracts/workers-replay/implementation/check-workers-replay-dryrun-assert-red-1792152617958-448225.log` — before implementation, the dry-run assertion rejects the old invented output. Its current green result is in the final suite.
- `check review-b-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/shared-contracts/workers-replay/implementation/check-review-b-diff-1792153511483-687624.log` — complete diff and commit trailers.

No planned test or runner configuration was skipped, disabled or filtered by the diff. The full suite proves the specific outcomes also mapped to focused commands in the plan. No rerun was needed because current passing evidence covers the unchanged reviewed head.

## Test-Change trailers

Checked against `/home/ivan/Work/infra/akrogon/src/test-files.ts` and the cited design source, stub recordings 1a:

| Commit | Trailer | Judgment |
|---|---|---|
| `bf1b38941` | `Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts planned reds for workers-replay: kv-denial, deploy exit-1 deliberate break, recorded lifecycle and recorded dry-run assertions; real answers replace {} per stub recordings 1a` | Adds acceptance proofs, retains existing assertions. |
| `4dbdc78cc` | `Test-Change: .claude/skills/dev-cf-workers-deploy/test/wrangler-replay.ts new test helper for workers-replay dispatcher` | New helper, no old test expectation changed. |
| `4af29ce0f` | `Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts rewired spawn fakes to recordings per stub recordings 1a; no expectation changed` | Existing spawn answers and lifecycle inputs now use the captured cases. |
| `aa4de1c6e` | `Test-Change: .claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts rewired installSpawnStub to recordings per stub recordings 1a; runner-spawn moved to runner.text on recorded prose stdout` | Captured deploy stdout is prose, so replacing the invented JSON expectation follows design D8. Export-missing adds the production `--remote` argv and removes the replay-written file to retain the same missing-file assertion. |

## Operator actions

None.

## Merge pass: 2026-10-16

Attempt: `64a51521-9868-4187-8dd8-658278a4eb1d`. No stacked members.
Rebase target: `401117e4f28567d4546f526c3a549751033df990`.
Prior reviewed head: `aa4de1c6ed1cd212477e6abda99817c2f3480314`.
Tested top: `4eb9edec683936980a17d0847b046959c891e41b`.

The command had already applied the rebase. The worktree was clean. Range-diff reports all four leaf commits unchanged, with no conflict resolution or repair:
`check merge-b-owner: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/shared-contracts/workers-replay/implementation/check-merge-b-owner-1792153670025-709139.log` (read back with `akrogon log`).

Ran `akrogon verify --attempt 64a51521-9868-4187-8dd8-658278a4eb1d` on the tested top. Result: `verify merge 4eb9edec683936980a17d0847b046959c891e41b: green`.
`verify verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/shared-contracts/workers-replay/implementation/check-verify-1792153959128-708713.log` (read back with `akrogon log`). This runs the configured full `framework:verify` merge check and covers `cheap`. No advisory checks are configured.

`akrogon phase workers-replay merged --slot B --check --attempt 64a51521-9868-4187-8dd8-658278a4eb1d` returned `ok`.
Gathered the shared-contracts owner index and all three leaf briefs before the completion call. No live Cloudflare action or new grant was needed.
