# Review B: go-live-preflight

Date: 2026-10-21. Phase: initial check.review. Verdict: **fix**.

Base: `fe67110eca45caaba9eda40035c46c2fa7b7d4bd`.
Reviewed head: `81632898a2142b27de9725e3a0d78e1e8911cf28`.

## Fixes

### F1: The missing-policy recovery command cannot run

Location: `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:3700`.

Real source: an operator runs EmDash go-live on a project whose committed `src/emdash/csp-policy.json` is absent, malformed, or has no usable header, then follows the emitted `GO_LIVE_CSP_IDENTITY_MISSING` remedy. That actual remedy invokes `write-policy.ts --project <project> --out-policy src/emdash/csp-policy.json` without `--out-headers`. The script requires all three flags at `write-policy.ts:346` and exits 2 before reading the project or regenerating anything. Replacing the project placeholder cannot change this result.

Consequence today: the advertised conversion remedy fails with usage instead of unblocking the operator. This breaks brief criterion 3's conversion-remedy requirement and plan D2. The new test only checks that the remedy contains `write-policy.ts`, so it misses the invalid command.

Repair: emit a complete invocation consistent with the existing CSP security guide, including the required headers output and the EmDash policy output. Verify the actual command interface rather than exact prose.

Evidence, read back with `akrogon log`:

- `check review-B-remedy: 2 /home/ivan/Work/infra/tamdoma/framework/issues/open/workers-go-live/go-live-preflight/implementation/check-review-B-remedy-1792604220004-3905435.log`
- Command: `bun .claude/skills/_shared/libraries/csp/scripts/write-policy.ts --project '<project>' --out-policy src/emdash/csp-policy.json`.
- Output: `write-policy: usage: write-policy.ts --project <root> ... --out-headers <path> --out-policy <path>`.

### F2: A settings API halt after the verified build loses its build UUID

Location: `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:3645-3649`, with the request at `:3559`.

Real source traced end to end: confirmed EmDash config-declared go-live verifies its successful Workers Build with `assertBuildCommit`, then calls `readBackEmdashSiteUrl`. That helper makes the real `GET /accounts/<account>/workers/scripts/<worker>/settings` request through `cf-rest.ts:438-445`. A failed API response, including a permission failure or exhausted rate-limit retry, becomes a `DeployHalt` through `cf-rest.ts:170-174`. Unlike the helper's explicit `EMDASH_SITE_URL_MISMATCH`, this halt has no `build_uuid`.

The attach catch fills only `commit_sha`. The outer `deployedContext` receives the attach build UUID only after the helper returns (`deploy-core.ts:3958-3959`), which this failure prevents. `writeFailure` therefore writes the deployed commit but no build UUID even though the build was verified and the domain config deployed.

Consequence today: this real post-build failure record cannot identify the deployed Workers Build. It violates the brief's explicit requirement that every halt after attach, including those raised during `readBackEmdashSiteUrl`, carries the deployed commit and build. Plan D6's context enrichment covers only the explicit mismatch branch. The existing mismatch test passes but does not catch the API-failure path.

Repair: enrich failures across the post-build read-back boundary with both known identities, including errors thrown by `workerSettings`. Add a boundary regression for the real connector failure shape, red before and green after.

Source-trace evidence, read back with `akrogon log`:

- `check review-B-context-trace: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/workers-go-live/go-live-preflight/implementation/check-review-B-context-trace-1792604268538-3914372.log`

## Verification and criteria

- Read the brief, design, full plan, implementation report, ponytail reference, reference index, skills area entry, affected go-live documentation, CSP security guide and writer interface. No debate artifacts exist on this `debate: no` leaf. No peer review was read.
- Inspected the complete five-file diff and commits. No AREA.md changes, lesson removals, runner changes, skipped planned tests, or proof-command corrections occur in this diff. Changed documentation describes the new preflight and runtime-specific CSP behavior.
- C1: all modes exercise missing/mismatched smoke and assert no client construction. C2: clean/dirty committed-policy variants verify expected policy and persisted attach identity. C3: runtime/mode missing-policy cases verify preflight and no client construction, but the recovery command is broken (F1). C4: all modes exercise missing declared IDs and Wrangler mismatch. C5: first/prior late-CSP-failure cases verify live identity and completed_at behavior. C6: explicit in-attach site-URL mismatch and static late failure have identity assertions. The broader post-build API-halt contract remains broken (F2).
- Current-head targeted proof was read back: 24 pass, 0 fail, 155 assertions. Receipt: `check preflight-gates-head: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/workers-go-live/go-live-preflight/implementation/check-preflight-gates-head-1792604111756-3886384.log`.
- Read back the recorded baseline red proof: 23 fail, 1 pass across 24 cases, before product changes. Receipt: `check preflight-gates-red2: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/workers-go-live/go-live-preflight/implementation/check-preflight-gates-red2-1792603204103-3654378.log`.
- Read back current-head configured cheap verification, recorded green by `akrogon verify`: `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/workers-go-live/go-live-preflight/implementation/check-cheap-1792604140926-3887328.log`. The earlier typecheck red was repaired before this run.
- Fresh whole-file proof on the reviewed head: 409 pass, 0 fail, 2504 assertions, 81.03s. Ran the configured locked setup first. This closes the current-head whole-file evidence gap without changing code. Read-back receipt: `check review-B-full: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/workers-go-live/go-live-preflight/implementation/check-review-B-full-1792604301212-3905502.log`.

## Test-Change trailers

Exactly one trailer appears in `fe67110eca45caaba9eda40035c46c2fa7b7d4bd..HEAD`, on `547d6ee866fb6dfe0cbfec7246cbb0a582a2bd9d`:

> Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts brief criteria 1-6 require the new go-live preflight gates cases plus seeded smoke/published-identity/committed-policy fixture inputs, shown red at base (23 of 24 cases fail).

Accepted against brief criteria 1-6 and the design's explicit reversal of the old dry-run/unconfirmed smoke expectations. The existing preview/no-fetch assertions remain, with valid smoke and identity inputs. The EmDash fixture now commits the policy and omits the local published identity as required by criterion 2. The Wrangler shim prints the installed pin for the moved version gate. This path matches the installed akrogon `src/test-files.ts` rule. No existing regression assertion is deleted without the cited behavioral change.

## Nits and operator actions

None. The design's already-recorded live-proof limitation is not an additional acceptance criterion or a new finding. No credentials, live operations, grants, or cleanup resources were needed. No code changes or commits were made during review.

## 2026-10-21 check.repair (B)

Prior reviewed head: `81632898a2142b27de9725e3a0d78e1e8911cf28`.
Repaired head: `a8275db3b31f7c499720f6e85abddedd23ee96a6`.
Base remains `fe67110eca45caaba9eda40035c46c2fa7b7d4bd`; no refresh or rebase.
Read both initial reviews. A has no Fixes. B's F1 and F2 are repaired in separate commits. No handed-to-A items, operator actions, new live operations or changed test expectations.

- F1: `c10db5bb858d9096585c14984b365515b69df0a6` adds the writer's required `--out-headers public/_headers` to the emitted recovery command. Before: the emitted flags exit 2 with usage, as recorded by `check review-B-remedy: 2 /home/ivan/Work/infra/tamdoma/framework/issues/open/workers-go-live/go-live-preflight/implementation/check-review-B-remedy-1792604220004-3905435.log`. After: the corrected invocation exits 0 and creates nonempty `public/_headers` and `src/emdash/csp-policy.json` under a temporary project. Receipt: `check repair-B-remedy-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/workers-go-live/go-live-preflight/implementation/check-repair-B-remedy-green-1792604389752-3927821.log`. Both logs were read back. The temporary project was removed by an EXIT trap.
- F2 reproduction: `c5614f4ef7880bfce421e16d88e0f1e843141653` adds one test at `runGoLive`, using the actual `createCfRestClient(...).workerSettings` connector and an HTTP 403 response after the successful build's commit is read. Before repair, the persisted error has `commit_sha` but lacks `build_uuid`. Receipt: `check repair-B-F2-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/workers-go-live/go-live-preflight/implementation/check-repair-B-F2-red-1792604415471-3929247.log` (expected `build-9`, received undefined). The commit's final `Test-Change` trailer cites F2's real settings-GET failure source. No existing expectation changed.
- F2 fix: `a8275db3b31f7c499720f6e85abddedd23ee96a6` enriches every `DeployHalt` leaving `readBackEmdashSiteUrl` with its already-known deployed context, preserving the original error and API status. The explicit mismatch and connector failures share the same enrichment boundary. After: the same command passes with 1 test and 7 assertions. Receipt: `check repair-B-F2-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/workers-go-live/go-live-preflight/implementation/check-repair-B-F2-green-1792604440821-3941965.log`. Both reproduction logs were read back with `akrogon log`.

All code and test edits are committed. Diff inspection and whitespace check: `check repair-B-final-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/workers-go-live/go-live-preflight/implementation/check-repair-B-final-diff-1792604466674-3947145.log`. Only the two owned deploy files changed. The earlier A nit remains deferred and was not expanded into repair scope. B holds no reusable Nits.

Final verification on committed head `a8275db3b31f7c499720f6e85abddedd23ee96a6`:

- Planned whole-file proof (authored before B's repair), `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`: 410 pass, 0 fail, 2511 assertions, 82.05s. All six criteria and the new regression pass after the latest code/test edits. Receipt: `check repair-B-full: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/workers-go-live/go-live-preflight/implementation/check-repair-B-full-1792604530893-3942945.log`.
- `akrogon verify`: green for that committed head. Receipt: `verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/workers-go-live/go-live-preflight/implementation/check-cheap-1792604479395-3943132.log`.
- Both logs read back with `akrogon log`. Locked setup ran before dependency-using proofs. No `merge_checks` were run during repair. No incomplete runs remain. F1 and F2 are resolved, with no handoff or operator blocker. Ready for merge verification.
