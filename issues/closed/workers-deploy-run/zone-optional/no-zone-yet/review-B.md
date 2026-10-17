# Review B: no-zone-yet

Date: 2026-10-16
Base: `6badb4648009d28db14060a8f86d898fa77c3bfe`
Reviewed head: `03a2ccb6f10b7181b1cad7c77161da80b0b3dcec`
Verdict: `fix`

## Fixes

### F1: Explain the go-live prerequisites beside both seed examples

Source: a deployment operator following `.claude/skills/dev-cf-workers-deploy/kit/quickref.md` or the local-business-website blueprint's deployment-intake seed now receives `zone_id: null`. Neither page explains that null means no zone yet or that go-live, including dry-run and unconfirmed preview, needs a real zone and at least one custom domain. The quickref still unconditionally describes unconfirmed go-live as emitting the occupied-zone cutover plan.

Consequence today: following the newly supplied seed into the documented preview instead halts `INVALID_CONFIG`. The missing prerequisite explanation leaves the operator without the planned instruction for moving from workers.dev preparation to go-live.

Gap: plan D8 and the design's Docs requirement explicitly require this note on both examples. Add a short explanation beside each example. The existing input descriptions already explain null correctly.

Evidence: `check review-B-evidence: 0 implementation/check-review-B-evidence-1792133493843-1688250.log` contains both live examples and the surrounding quickref go-live claim, read back through `akrogon log`.

### F2: Record the planned deliberate-break proof for the go-live guard

Source: design Standing design and plan C3 require removing the new guard to turn its case red, with a DNS read observed on the fake client. The report and retained implementation logs provide green runs and the old-base red run, but no deliberate-break run against the nullable-schema implementation.

Consequence today: the old-base red fails at schema rejection (`context.member` is undefined), before the new DNS boundary is reached. It does not establish the planned proof that the new check prevents otherwise reachable DNS access. This is a material verification gap for brief criterion 3, rather than an observed product-code defect.

Repair: use the existing runner and fixture to record the deliberate break and restored green result, including direct observation of the fake client's DNS call. Keep this with A as the existing-tool proof capture exception in check.repair. The present `requests` array records global fetch, while the injected rollback client's `dnsRecords` returns its fixture records directly, so that array cannot show this fake client's DNS call. The existing `clientCreated` assertion does correctly prove the intact guard stops before client creation.

Evidence, read back through `akrogon log`:

- `check zone-tests-golive: 1 implementation/check-zone-tests-golive-1792132504350-770312.log`: old-base failure is `zone-null/dry`, expected `worker.zone_id`, received undefined.
- `check leaf-deploy-zone: 0 implementation/check-leaf-deploy-zone-1792133302680-1542461.log`: current criterion case passes.
- `check review-B-proof-boundary: 2 implementation/check-review-B-proof-boundary-1792133555648-1813559.log`: read-only trace shows the fake `dnsRecords` implementation and guard ordering. Exit 2 came solely from requesting a nonexistent skill-local package.json in the final search, not from a test or product operation.

### F3: The deploy-directory run remains red on retry

Source: `bun test ./.claude/skills/dev-cf-workers-deploy/test` fails the existing `upload deploy config > join bring_up of a plain offer leaves the hub's committed upload wrangler.jsonc fields` case at its 5000 ms timeout. The implementation's whole-directory run already recorded the same timeout. The review retried that command with the configured locked setup first, preserving the test process exit status.

Consequence today: the deploy-directory invocation is still red on the reviewed head, with 429 pass, 1 fail and 1 error. After timeout cleanup, its unfinished async work also reports a git worktree error. The later green deploy-core-only run does not establish a green retry at the failing command's original scope.

Gap: check-issue's retry rule requires a red retry to block. The diff changes neither this case nor its unchanged-output machinery, and the new gate is in go-live rather than join bring-up. That lack of a plausible diff cause is grounds for the one retry, not a base-defect exemption. Resolve the failure and retain the same-scope evidence. Do not simply remove or skip the case.

Evidence, both read through `akrogon log`:

- `check u1-skill-test-dir: 1 implementation/check-u1-skill-test-dir-1792133196385-1329070.log`: original 5003 ms timeout, 429 pass / 1 fail / 1 error.
- `check review-B-retry-skill-tests: 1 implementation/check-review-B-retry-skill-tests-1792133626555-1778797.log`: retry 5004 ms timeout, 429 pass / 1 fail / 1 error. Run ID `1cc7201f-82ba-4a6b-b89f-edd17a36204f` completed normally with exit 1. No review command killed processes.

## Scope and verification

Read brief, design, plan, implementation report, reference index and affected area entry points. Debate is off, so positions-B/rebuttal-B are absent as expected. No AREA.md changed, no lesson line was removed, and no live credentials or mutations were needed. Did not read the peer's review. No code changes or commits were made.

Traced prep admission, required schema keys, placeholder normalization, evidence serialization, all downstream zone consumers, and the changed REST method callers. The EmDash schema inherits the nullable base property. The go-live guard precedes smoke validation, registry loading, client construction and DNS preview, with join behavior excluded as designed. No product-code defect found in that flow.

Current evidence reused after inspecting the final diff:

- `check leaf-zone-tests: 0 implementation/check-leaf-zone-tests-1792133301979-1542269.log`: both admission/manifest cases pass.
- `check leaf-deploy-zone: 0 implementation/check-leaf-deploy-zone-1792133302680-1542461.log`: 8 cases pass, including all new prep/go-live cases.
- `check leaf-schema-full: 0 implementation/check-leaf-schema-full-1792133310756-1547290.log`: 324 pass.
- `check leaf-deploy-full: 0 implementation/check-leaf-deploy-full-1792133389557-1548944.log`: 321 pass.
- `check cheap: 0 implementation/check-cheap-1792133422261-1625605.log`: existing `akrogon verify` receipt on the reviewed head. No checks, runner settings or planned tests were skipped or disabled by the diff. All listed logs were read through `akrogon log`.

Criteria 1 and 2 have retained base-red evidence in `check zone-tests-deploy: 1 implementation/check-zone-tests-deploy-1792132492976-764907.log`, read back through `akrogon log`, followed by the current green runs. Tests and their helpers in the final diff precede the reused green runs. Criterion 4's manifest changes and literal null examples are present, subject to F1's missing planned explanation.

## Test-Change trailers

The path rule in akrogon's `src/test-files.ts` matches both changed test files. Trailers in `6badb4648..HEAD`:

- `fa0c568b4`: `Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts added three criterion cases for no-zone-yet (brief done-criteria 1-3); no existing expectation changed`. Accepted: the cited brief supplies these outcomes.
- `fa0c568b4`: `Test-Change: .claude/hooks/tests/validate-handoff-schema.test.ts added admission and manifest-declaration cases for no-zone-yet (brief done-criteria 1 and 4); no existing expectation changed`. Accepted: those criteria require live admission and the declarations/examples.
- `f3cec6ec7`: `Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts signature call-site updates for zoneId parameter; no existing expectation changed`. Accepted: plan D6 requires the extra checked-zone argument. Its commit body separately cites plan D2 for changing the old invalid fixture from empty custom_domains to an invalid liveness route. The pre-write schema rejection assertions remain, while empty domains are now explicitly valid under the brief.

## Nits and operator actions

None.

## check.repair — 2026-10-16

Started from reviewed head `03a2ccb6f10b7181b1cad7c77161da80b0b3dcec`. Read both initial reviews. A has no Fixes. No operator actions are open.

### F1 repaired

Commit `04525ef13a8aa6f4a8029702413a5ee3f913ae56` adds the prerequisite explanation beside both seed examples. Before, each example went straight from the YAML fence into unrelated seed/output-directory prose. After, both say: “`zone_id: null` means no zone yet” and explain that go-live needs a real zone and at least one domain, including dry-run and unconfirmed preview.

Evidence, read back through `akrogon log`:

- `check repair-B-docs-diff: 0 implementation/check-repair-B-docs-diff-1792133709504-1969891.log`: before/after diff for both pages.
- `check repair-B-C4: 0 implementation/check-repair-B-C4-1792133709771-1970015.log`: exact planned C4 command, `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts -t "zone_id"`, passes both tests after the documentation change. The planned test was written by A before this repair.

The repair changes only the two documentation inputs. C4 was rerun because it reads those pages. C1–C3 runtime/schema/manifests and tests did not change, so their earlier green runs remain applicable. F2's missing deliberate-break capture remains open separately.

### F3 command investigation

The review used an incorrect test budget: the repository's existing `package.json:49` command is `bun test --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/`. The failing ad-hoc invocation omitted that flag and therefore killed the join case at Bun's 5000 ms default. The earlier passing run already measured that case at 5253 ms. This leaf does not require it to finish within 5000 ms.

`check repair-B-inspect: 0 implementation/check-repair-B-inspect-1792133685614-1951558.log`, read through `akrogon log`, records the configured runner and unchanged test body. No timeout, assertion, runner configuration, fixture or product code was changed.

`check repair-B-deploy-suite: 0 implementation/check-repair-B-deploy-suite-1792133781991-1965895.log`, read through `akrogon log`, runs `bun run test:cf-workers-deploy` after locked setup: 430 pass, 0 fail, 2553 assertions. The join case passes in 5245.85 ms. F3 is withdrawn as a review-command error, not deferred as a base defect or marked inconsistent: the original ad-hoc runs still fail at their stricter default budget, while the existing configured command succeeds. No source commit is needed for this correction.

Recorded the judgment lesson about preserving configured test-command semantics under `/home/ivan/Work/infra/akrogon/learnings/`, left uncommitted for the operator. This is a command-equivalence judgment, not a fixed-pattern defect to seed.

### Handed to A

- F2: criterion 3 lacks the deliberate-break capture required by design/plan C3. Existing tool: `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "go_live halts INVALID_CONFIG"` with the existing runGoLive fixture and injected fake client. Missing capture: guard removed, test red with a directly observed fake-client DNS read, then guard restored and test green. This meets check.repair's existing-runner proof capture exception. No proof machinery is missing, and no locked decision or live action needs changing.

### Required verification

`akrogon verify` passed on committed repair head `04525ef13a8aa6f4a8029702413a5ee3f913ae56`: `verify cheap: 0 implementation/check-cheap-1792133744059-1973650.log`. No merge_checks were run.

## check.review re-check — 2026-10-16

Verdict: `ready`.

Prior reviewed base/head: `6badb4648009d28db14060a8f86d898fa77c3bfe` / `03a2ccb6f10b7181b1cad7c77161da80b0b3dcec`.
Handed-off refreshed base/head: `b9b32e8c91129b283676d69634dfacc09deeffc5` / `872bd0cc636c4b76651a546e29c1f7e2ed853ba8`.
Reviewed repair head: `0d1f6ee364c4f35719d9279f1c8ec2d057a22512`.

Computed `git range-diff 6badb4648..03a2ccb6f b9b32e8c9..872bd0cc6` myself as required by the refresh record. All three previously reviewed commits compare equal. The added fourth commit is B's F1 documentation repair. Also compared `6badb4648..04525ef13` with `b9b32e8c9..HEAD`: all four earlier commits compare equal, with only A's admission-route correction added. Reviewed those repairs and the retained proof, without reviewing main's commits as repair.

Evidence: `check recheck-B-range: 0 implementation/check-recheck-B-range-1792134087835-3072491.log` and `check recheck-B-final-trace: 0 implementation/check-recheck-B-final-trace-1792134101634-3085721.log`, read back through `akrogon log`.

### Earlier findings

- F1 closed: both current seed pages contain the no-zone explanation and the real-zone/domain prerequisites for every go-live mode. The rebased documentation commit is unchanged from B's checked repair.
- F2 closed: `check deliberate-break: 1 implementation/check-deliberate-break-1792133945630-2549245.log` records two `dnsRecords` boundary calls with `zoneId=null`, for `www.example.test` and `example.test`, before evidence validation fails. This is the planned deliberate removal of the guard against the nullable schema, rather than the earlier base-schema refusal. `check break-restored: 0 implementation/check-break-restored-1792133966625-2623574.log` then passes the same case with 63 assertions after restoration. Both logs were read through `akrogon log`. The current source and range-diff confirm both halts are restored and no transient cast or probe entered the repair commits.
- F3 remains withdrawn for the command-budget error already documented in check.repair. No new runner change or test-budget weakening was introduced.

### Admission test correction and trailers

Commit `0d1f6ee36` changes only the added admission case's route from `default` to `prep`, preserving every input and assertion. The current skill declares `prep` and maps it to `prep/emit-deploy-config`; the current admission validator rejects undeclared routes. The cited source therefore justifies adapting the fixture to exercise the actual prep boundary after refresh.

Accepted trailer: `Test-Change: .claude/hooks/tests/validate-handoff-schema.test.ts route 'default' -> 'prep' in the new admission case; real source is the route declaration check landed by prep-registry-check`.

The original trailers and their earlier judgments remain applicable under rebased commits `5bbd6ce4b` (both added-test trailers) and `181dfda3e` (deploy test signature updates and cited invalid-fixture retarget). The two docs commits touch no test paths.

### Current verification

Read these retained logs through `akrogon log`:

- `check fix-zone-tests-2: 0 implementation/check-fix-zone-tests-2-1792134000870-2771409.log`: both hook zone tests pass after the route correction was committed, with 21 assertions.
- `check fix-deploy-zone: 0 implementation/check-fix-deploy-zone-1792133978038-2654155.log`: all eight selected deploy cases pass, including prep normalization and all-mode go-live refusal. The later route-only correction does not affect these tests or their dependencies.
- `verify cheap: 0 implementation/check-cheap-1792134045887-2844464.log`: required verification green on reviewed head `0d1f6ee36`, as recorded in implementation/report.md.

No runtime behavior or documentation changed beyond the previously checked repairs. No AREA.md or lesson removal appears in the repair diff. No tests or configured checks were disabled. Working tree is clean. No new defect, Nit, operator action or unresolved handoff remains. Existing current evidence is sufficient, so no redundant check run was added.

## merge — 2026-10-16

Solo attempt: `e6f5e72c-5ce4-455c-94ce-506530f5d52d`.
Prior reviewed base/head: `b9b32e8c91129b283676d69634dfacc09deeffc5` / `0d1f6ee364c4f35719d9279f1c8ec2d057a22512`.
Fetched rebase target: `origin/main` at `e806dfac354a4d9113c8653021dd499b64ee5311`.
Resolved head: `35ac65ec9c9892ffa8bfe6528367a754d8484a08`.

The sole conflict was adjacent prose in the blueprint. Kept main's statement that setup provision-handoff resolves repo.id before deployment-prep, and retained this leaf's null-zone/domain go-live prerequisite paragraph. No test expectation was changed.

Computed `git range-diff b9b32e8c91129b283676d69634dfacc09deeffc5..0d1f6ee364c4f35719d9279f1c8ec2d057a22512 e806dfac354a4d9113c8653021dd499b64ee5311..35ac65ec9c9892ffa8bfe6528367a754d8484a08`. Three commits compare equal. The implementation commit differs only in surrounding context from main's HEADERS_STALE change. The docs repair differs in the preserved main-side repo.id paragraph context. Recorded in `check merge-B-resolve: 0 implementation/check-merge-B-resolve-1792134631155-3958051.log`, read back through `akrogon log` before checks.

The installed retired-lesson re-removal helper returned `none`: `check merge-B-retired-lessons: 0 implementation/check-merge-B-retired-lessons-1792134638818-3961556.log`. No removal commit was needed.

`akrogon verify --attempt e6f5e72c-5ce4-455c-94ce-506530f5d52d` passed on resolved head `35ac65ec9c9892ffa8bfe6528367a754d8484a08`: `verify verify: 0 implementation/check-verify-1792134966771-3967982.log`, followed by `verify merge 35ac65ec9c9892ffa8bfe6528367a754d8484a08: green`. Read the retained log through `akrogon log`. Cheap is covered by the full merge command under the configured merge_covers. No advisory command or new Nit. The complete check set ran through akrogon verify, with no repair, filtering or retry.

Gathered the zone-optional issue context and every workers-deploy-run epic leaf brief before the completion call, so any completion owner the command closes has supplied broadcast context.

`akrogon phase no-zone-yet merged --slot B --check --attempt e6f5e72c-5ce4-455c-94ce-506530f5d52d` returned `ok`. The completion call with the same attempt exited 0 and printed `moved merged` and `deployed e806dfac354a..35ac65ec9c98`. Akrogon performed the push. It printed no `issue complete` or `epic complete` line, so no broadcast was due in this pass.
