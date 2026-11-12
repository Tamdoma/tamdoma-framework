# Review B: shared-dns-query

Date: 2026-11-12. Phase: check.review, initial review.

Base: `49522eb576e7aedfced58b544b271d7a11df258e`.
Reviewed head: `dda007a09e558e3c01675a06e260c7e3d204998c`.
Verdict: **ready**. No Fixes, Nits or operator actions.

## Scope and behavior

Reviewed the brief, design, plan, implementation report, standing design, reference index, affected consumer documentation, shared transport and offline seam, and the complete seven-file diff. The worktree was clean. No peer review was read or peer contacted.

Workers retains Cloudflare, Google and Quad9, types 1 and 28, and the 30-second per-request cap. Each query has one resolver, so the shared query cannot discard another resolver's observation. Its per-type completion loop waits for both outcomes. The caller maps addresses, empty answers and failures into the prior observation shape, preserves A-then-AAAA error ordering, and still awaits all three resolvers. System diagnostics, classification, quorum, TLS and route probes are unchanged. The report's settle-order error limitation does not describe the final code: errors are explicitly collected from `[a, aaaa]`.

EmDash resolves both hosts through the shared query and pins its type-1 address. Failure and absent-address outcomes raise `GO_LIVE_DNS_FAILED`. The existing curl pinning remains unchanged. The fixture is unchanged relative to base and byte-identical to the chart capture at `issues/chart/deploy-lane/fixtures/cloudflare-www.github.com-A.json` in the registered checkout.

No documented behavior changed in the Workers SKILL.md/custom-domain-liveness procedure or EmDash go-live-checks procedure. No AREA.md changed. The source inspection and criterion-3 proof leave resolver URL declarations outside cf-transport, but no production DoH send or answer parser. The removed punctuation-based selection was the remaining reachable lesson mechanism. The history's Applied reference resolves to the shared type filter at `transport.ts:78`.

## Verification evidence

Read the kept evidence through `akrogon log`. Paths below are relative to this leaf's `implementation/` directory.

| Criterion | Evidence | Judgment |
| --- | --- | --- |
| C1 | `check c1-readiness-suite: 0` `check-c1-readiness-suite-1794511988974-4074501.log` | Full planned readiness file: 422 pass, 0 fail. Existing resolver/address/error and classification coverage plus the NXDOMAIN case exercise the retained behavior. |
| C2 | `check c2-golive-suite: 0` `check-c2-golive-suite-1794511949969-4074503.log` | Both planned files: 53 pass, 0 fail, including CNAME-first pinning, no-type-A rejection and HTTP failure. |
| C3 | `check c3-no-doh-outside-transport: 0` `check-c3-no-doh-outside-transport-1794511991771-4138769.log` | No matches. Both old request/parser implementations are deleted. |
| C4 | `check c4-lesson-retired: 0` `check-c4-lesson-retired-1794511991686-4138771.log` | Lesson removal and final Applied line verified against the diff and current shared filter. |

Fail-before evidence: `check-golive-t1-cname-pin-1794511576400-3956212.log` shows the recorded CNAME `github.com.` reaching the curl argument instead of `140.82.121.3`; `check-golive-t2-no-type-a-1794511576400-3956214.log` shows success where the error was required. Both cases pass in the final C2 run. T3 and T4 preserve existing behavior and were already green before the implementation.

Required checks: verify run `a44f88f2-65ff-4188-a535-0dc3b356cad1` records this exact base, head and tree `5143e4de0a5f331acaa783a4e3bf6dcae9efe413`, exit status 0, and `verify leaf dda007a09e558e3c01675a06e260c7e3d204998c: green`. Its kept check is `check cheap: 0` at `implementation/check-cheap-1794512026437-4141902.log`, running `bun run framework:verify:cheap` after setup. No merge_checks run is claimed.

The final C1 and C2 runs started at 19:32:15 UTC, after the final test edits committed at 19:32:11 UTC. No subsequent test, helper, fixture, runner, config or lockfile change invalidates them. The diff does not skip, filter or disable any planned test. Reported proof commands match the plan, with only equivalent `./` path spelling omitted. No proof-command correction occurred. The numeric URL assertion correction is assessed below as a test change. Existing evidence is sufficient, so review reruns no checks.

## Test-Change trailers

Listed from `49522eb576e7aedfced58b544b271d7a11df258e..HEAD`, using the installed `src/test-files.ts` path rule:

- `e5065e0b01`: `Test-Change: .claude/skills/dev-build-emdash/test/route-cli.test.ts the DoH stub returned untyped answers ({data} only); the shared query selects by type, so the stub gains Status 0 and type 1 to keep asserting the same go-live resolution.` Accepted: the real shared parser and recorded response use these fields. Existing route behavior and assertions remain intact.
- `be5ecaaa97`: `Test-Change: .claude/skills/dev-build-emdash/test/go-live-checks.test.ts plan T1-T3: CNAME-first recorded body must pin the type-A address; no-type-A and DoH-failure answers must raise GO_LIVE_DNS_FAILED.` Accepted: additions directly prove C2, using the unchanged capture and real query implementation.
- `be5ecaaa97`: `Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts plan T4: NXDOMAIN answers must leave a/aaaa empty with no resolver error.` Accepted: additive C1 parity coverage, consistent with the previous parser and shared outcome contract.
- `0aeeb7cf12`: `Test-Change: .claude/skills/dev-build-emdash/test/go-live-checks.test.ts brief criterion 2 routes DoH through cf-transport queryDns, which emits the numeric type=1 (DohQueryInput.types: number[]); the old dohIp emitted type=A. No other expectation changed.` Accepted: the unchanged shared query's literal URL construction emits `type=1`; the test continues to require the same A query, host and pinned curl requests. No regression expectation is removed.

## Activity audit

`readiness.yaml` has no grants or retained resources. The implementation logs and this leaf's check_start/check_end timing rows describe local offline tests, source checks and setup. No paid or live launch is claimed or required, no covered activity needs a count line, and no abandoned capture pair or cleanup obligation appears in the leaf artifacts. Review launched no covered operation.

## Merge recovery, 2026-11-12

Attempt: `ed73b62d-12d7-46e6-a12d-2421915f74d7`. Command-applied rebase target: `94d8065ab3f9aa31fa654de67feabb5ded8bfb3f`. Reviewed head before rebase: `dda007a09e558e3c01675a06e260c7e3d204998c`. Rebased and tested head: `90c634004ca5a566df3af2cce4735128f874cff7`. Worktree clean. `git range-diff 49522eb576..dda007a09e 94d8065ab3f9aa31fa654de67feabb5ded8bfb3f..90c634004ca5a566df3af2cce4735128f874cff7` shows all five commits equal, with no conflict resolutions or new changes.

Initial merge verify run `8b8d4ce6-c0df-4207-a807-8b1b04ac3618` ran `bun run framework:verify` and returned red. Kept evidence: `check verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/public-liveness/shared-dns-query/implementation/check-verify-1794513005456-191298.log`, read through `akrogon log`.

The only failed test is `check-site-design pinned renderer prepare > resolution order: upgrade file over build record over RENDERER_VERSION`, at `.claude/skills/_shared/scripts/check-site-design.test.ts:863`. It exceeded the runner's 5000 ms test limit (5041.80 ms), then the assertion received empty output instead of `RENDERER_VERSION_UNAVAILABLE`. The suite reached its own summary: 230 pass, 1 fail. The outer command ended with its own exit 1, not a killed verification process.

Cause judgment: no plausible cause in this leaf's seven-file diff. The failing test invokes the site-design CLI over local renderer fixtures and does not consume the changed DNS callers or lesson history. This is an unrelated test timeout. Per lifecycle rules, retrying once with identical head, command and scope using `akrogon verify --attempt ed73b62d-12d7-46e6-a12d-2421915f74d7`. Retry run: `e252da42-f538-4b10-80fb-91a8390c8034`; outcome pending.

### Retry and known-red disposition

Retry `e252da42-f538-4b10-80fb-91a8390c8034` completed with exit 1 on the same base and head. Command: `bun run framework:verify`. Evidence: `check verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/public-liveness/shared-dns-query/implementation/check-verify-1794513572017-480995.log`, read through `akrogon log`.

The original renderer case passed on retry (1585.32 ms), and its suite finished 231 pass, 0 fail. That initial timeout is inconsistent. The retry instead failed `test:motion-probe`, whose configured command is:

```sh
bun .claude/skills/test-audit-design-impeccable/test/motion-probe/run.js && bun test --isolate --timeout=150000 ./.claude/skills/test-audit-design-impeccable/kit/scripts/lib/motion-probe-visibility.test.ts
```

The first command failed. The narrow reproducing command for A is `bun .claude/skills/test-audit-design-impeccable/test/motion-probe/run.js`. Playwright case: `reveal: data-animate below the fold becomes visible after scroll`, `motion-probe.spec.ts:79`, assertion at line 90:

```text
expect(reduced).toBe(true)
Expected: true
Received: false
1 failed
11 did not run
```

The wrapper reported `motion-probe: playwright spec failed or wrote no states file` and exited 1. The chained visibility-unit command did not run. This is a completed failing browser assertion, not a killed verification command. The affected test serves local motion fixtures and has no dependency on this leaf's changed DNS callers. No code, test expectation or proof command was changed during merge.

Ran `akrogon verify --attempt ed73b62d-12d7-46e6-a12d-2421915f74d7 --known-red`: exit 1, `verify known-red 90c634004ca5a566df3af2cce4735128f874cff7: fail`. The runner reused the existing whole-green base evidence and launched no new base run. Base receipt `79ee1638-1d87-4af3-8a3b-de4dce9e6899` is for `94d8065ab3f9aa31fa654de67feabb5ded8bfb3f`, running the identical `bun run framework:verify`, exit 0. Its log `issues/open/supplied-url-inventory/supplied-url-inventory/implementation/check-verify-1794512459771-4066845.log` was read through `akrogon log`: motion reveal passes, all 12 motion cases pass, and the renderer resolution-order case passes. A green base does not cover a red head. No known-red acceptance or base-red filing is warranted.

Disposition: merge remains blocked by the completed red verification. Returning to A through `check.fix` to reproduce and resolve the motion-test failure at the narrow boundary. The rebase target and rejected head above apply to both runs. No push or merge gate was attempted.

## Re-check after check.fix, 2026-11-12

Base: `94d8065ab3f9aa31fa654de67feabb5ded8bfb3f`. Prior rejected/reviewed head and current reviewed head: `90c634004ca5a566df3af2cce4735128f874cff7`. Verdict: **ready**. No Fixes, Nits or operator actions.

The worktree is clean and the repair diff is empty. A's refresh required no rebase and added no commits. Independently computed the range-diff between the prior and handed-off base/head pairs through `akrogon run-check`: `check review-b-repair-range: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/public-liveness/shared-dns-query/implementation/check-review-b-repair-range-1794513793383-779473.log`. Read back through `akrogon log`; all five commits are identical. There are no changed assertions, fixtures, helpers, runner settings or proof commands to review, and no new Test-Change trailers. The four accepted trailer entries above remain unchanged after rebasing to commits `2b9753f98f`, `43445baaf6` and `b954c9b2d7`. No documented behavior changed and no AREA.md changed.

The report records the rejected command `bun run framework:verify`, failure output, base/head, exact narrow rerun and its successful result. Its reference to run `8b8d4ce6` beside the motion failure is a run-ID typo: the motion failure belongs to retry `e252da42`, as the two merge logs and this review's preceding entries establish. Both runs used the same base/head. This does not obscure the failure or invalidate the rerun.

Read `check motion-probe-repro: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/public-liveness/shared-dns-query/implementation/check-motion-probe-repro-1794513715767-758564.log` through `akrogon log`. The exact command `bun .claude/skills/test-audit-design-impeccable/test/motion-probe/run.js` ran on the rejected head with the same base, passed all 12 Playwright cases including the reduced-motion assertion, completed the real probe stage and matched observations across five pages. The failure is inconsistent on an unchanged head. No product repair or proof-command correction was made, so no additional fail-before proof is required. The renderer timeout already passed during B's prior retry.

Required leaf verification is green: receipt `0fee012c-2297-48e8-87dc-b458d8b31d65`, head `90c634004ca5a566df3af2cce4735128f874cff7`, tree `5dba2615431278dac462a746206385c85e3b1bb8`, base `94d8065ab3f9aa31fa654de67feabb5ded8bfb3f`, setup 0 and `bun run framework:verify:cheap` exit 0. Read its kept log: `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/public-liveness/shared-dns-query/implementation/check-cheap-1794513748326-763916.log`. This is a leaf receipt, not a green full merge receipt. Full merge verification remains the next merge turn's responsibility.

Earlier C1-C4 judgments stand. No done-criterion inputs changed during check.fix, so their earlier green evidence remains valid. Timing rows agree with the successful narrow reproduction and configured leaf check. No live or paid launch, new grant use or cleanup obligation was introduced. Review reran no product tests and committed nothing. Requesting merge.
