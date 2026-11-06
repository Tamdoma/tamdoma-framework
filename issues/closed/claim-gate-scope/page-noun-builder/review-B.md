# Review B: page-noun-builder

Date: 2026-11-05. Phase: `check.review`. Verdict: **fix**.

- Base: `155e9a11379874e23fd349ef66f6aa9d77cb751b`.
- Reviewed head: `8728ea4c5934cb46735d325ebfedee521b189c0b`.
- Worktree was clean. Reviewed the whole 20-file diff against brief, design, plan and implementation report. No code changed or commits made during review. Initial review was blind.

## Fixes

### F1. Multi-line heading text still reaches the noun scan

Location: `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts:1266-1269`.

The shared scan removes only `heading.line`, the first line of each heading. Markdown-it supports multi-line setext headings. For this body:

```markdown
local notes
Cleveland Clinic
----------------

plain upkeep notes.
```

The renderer produces `<h2>local notes\nCleveland Clinic</h2>`, but `unknownProperNoun(body, [])` returns `Cleveland Clinic`. Assembly and verification call this scan on the paragraph, so a name entirely inside that heading still produces `unknown_proper_noun`.

Required outcome: brief criterion 4 says the shared scan does not judge heading lines. This is a direct failing scenario of that criterion, with renderer output establishing which lines are heading text. Remove the complete heading span while preserving the stated non-heading behavior and display's prose mode. Add a reproduction test before repairing it.

Evidence, read back with `akrogon log`:

`check review-b-heading-proof: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/page-noun-builder/implementation/check-review-b-heading-proof-1793871963173-2616483.log`

The retained command imports the real shared scan and markdown-it, prints the body, rendered HTML and returned noun, then asserts the criterion's expected `null`. This red is in the changed noun-scan mechanism, not an unrelated base-red check.

### F2. No proof covers the new display allowlist inputs

Location: `.claude/skills/write-satellite-content/test/home-display.test.ts:192` and the `home-display` group in `test/verify-network.test.ts:5258`.

Brief criterion 3 requires the home display check to produce the same allowlist as the other readers. Plan criterion 2 also explicitly promises a display field using the effective region/service-area input. The display tests use existing provider/city names. The gate fixture has no config geography, dilutors file or publisher-bearing citations. The new test exercises only heading-shaped prose against a manually built context. Verification's display cases likewise never print a newly admitted dilutor publisher or region name.

Consequently, losing any of `dilutors`, `citations` or `regions` from `loadDisplayCheckCtx` would leave these proofs green. The report's green c2/c4 runs do not establish this required reader behavior. This is a missing done-criterion case, not a request for extra coverage outside the brief.

Use the existing `check-home-display` gate fixture and verification display fixture to exercise the home page's title-derived publisher, matching citation publisher and effective region/service-area name, with a sibling-only publisher rejected. Compare the resulting home allowlist with the other readers on the same records, including the display repair brief. Rerun the planned commands after adding the cases and demonstrate a deliberate break turning the new behavior test red. No new runner or live operation is needed. Under `check.repair`'s missing-case exception, hand this proof case to A.

Evidence, read back with `akrogon log`:

`check review-b-boundaries: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/page-noun-builder/implementation/check-review-b-boundaries-1793871941609-2588777.log`

## Verification audit

The final tests and helpers were committed by 09:41:38 UTC. The criterion runs below started after that commit. Each retained log was read through `akrogon log`; its file headings show the planned suites ran. No planned suite was skipped, filtered or disabled by this diff. C2 also ran `pool-paths.test.ts`, a superset of its printed command, covering the region helper promised in the plan.

| Proof | Result | Retained evidence |
| --- | --- | --- |
| C1 | 239 pass, 0 fail | `check c1: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/page-noun-builder/implementation/check-c1-1793871706891-2406385.log` |
| C2 | 262 pass, 0 fail | `check c2: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/page-noun-builder/implementation/check-c2-1793871713043-2408290.log` |
| C3 | 287 pass, 0 fail | `check c3: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/page-noun-builder/implementation/check-c3-1793871717490-2410758.log` |
| C3 live-plan fixture | 2 pass, 0 fail | `check c3-liveplan: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/page-noun-builder/implementation/check-c3-liveplan-1793871724797-2413900.log` |
| C4 | 323 pass, 0 fail | `check c4: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/page-noun-builder/implementation/check-c4-1793871721305-2412106.log` |
| Configured checks | cheap exit 0 | `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/page-noun-builder/implementation/check-cheap-1793871749809-2417449.log` |

The `akrogon verify` receipt is `8e0670e0-1d10-47d9-8c32-7d814383c56a`, scope `leaf`, exact reviewed head, tree `d474d9cc90300ac8f3e07fa52587fcd41ee73f26`, setup 0, cheap 0, completed 09:42:29 UTC. The existing receipt supplies the required configured check result, so the full checks were not repeated. It does not cover F1 or the missing F2 cases.

Audited the plan's saved deliberate-break logs for URL scoping, domain guessing, effective region and display prose handling. Their relevant cases fail as stated. The new F1 proof required dependencies, so the configured frozen install ran under the repository install lock first. No covered live or paid operation ran. `readiness.yaml` grants and retained resources are empty, and there are no launch counts or fixture cleanup obligations for this review.

## Test-Change trailers

Listed from `155e9a11379874e23fd349ef66f6aa9d77cb751b..HEAD`, using the installed `src/test-files.ts` path rule. All seven changed existing test paths match that rule and have trailers. Source and reason judgments follow each entry.

Commit `473dabba8ed14e2279439899d0f935b1696b3a49`:

1. `Test-Change: .claude/skills/write-satellite-content/test/content-weaver-contract.test.ts plan D1/D3: shared scan heading-skip and display-prose cases plus builder dilutor/citation/region input cases` — additions implement brief criteria 1, 2 and 4. Valid.
2. `Test-Change: .claude/workspaces/seo/satellite-network/test/pool-paths.test.ts plan D5: siteRegionNames effective-region and service_area cases` — additions implement design 7a's recorded geography inputs. Valid.
3. `Test-Change: .claude/skills/write-satellite-content/test/prepare-briefs.test.ts plan D6/D8: unknownProperNoun import retargeted to the contract plus per-page dilutor/citation/region allowlist case` — import follows the shared scan's move, additions cover brief criteria 1–3. Valid.
4. `Test-Change: .claude/skills/write-satellite-content/test/assemble-page.test.ts plan D6/D7: dilutor publisher and service-area assembly cases plus heading-skip case` — additions cover brief criteria 1, 2 and 4 and stale-brief rerun. Valid.
5. `Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts plan D6/D8: dilutor publisher admission, service-area admission, heading-skip and repairBrief overwrite cases` — additions cover the corresponding brief outcomes and design 8a overwrite. Valid.
6. `Test-Change: .claude/skills/write-satellite-content/test/home-display.test.ts plan D2: heading-shaped display field judged as prose case` — addition covers criterion 4's display prose rule. Valid, with F2 still missing.
7. `Test-Change: .claude/skills/write-satellite-content/test/prepare-briefs-live-plan.test.ts plan D3/D6: D6c recomputation gains dilutor, citation and region inputs` — updates an existing equality expectation for the inputs explicitly added by brief criteria 1–3. Valid.

Commit `5b5ed919c35a67b1537035bc93f66c52633a7620`:

8. `Test-Change: .claude/skills/write-satellite-content/test/assemble-page.test.ts worker mismatch u3: the assemble() helper left TAMDOMA_TEST_SPEC_ROOT bound to the bunfig preload sandbox so networkConfigPath never reached the fixture spec root; bind specRoot to <root>/.spec like sibling fixtures` — changes the harness root to reach the actual fixture config required by the new assembly record lookup. Existing assertions remain. Valid.
9. `Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts worker mismatch u4: the synthesized repair brief now rebuilds its allowlist with region and service_area names per design 8a; update the stale literal expectation` — design 8a and brief criteria 2–3 require the added recorded names. Valid expectation correction.

Trailer/diff evidence, read back with `akrogon log`:

`check review-b-inventory: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/page-noun-builder/implementation/check-review-b-inventory-1793871808061-2463388.log`

`check review-b-tests-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/page-noun-builder/implementation/check-review-b-tests-diff-1793871838912-2469861.log`

## Documentation and scope

Opened the skill's allowlist contract, quick reference, display-copy and repair-display pages, plus the reference index and skills area entry point. Their input descriptions match the new recorded publisher/region lanes. F1 remains the documented heading-policy gap. No AREA.md changed or was deleted, so no changed-area path listing applies. No lesson file changed or was used as review input.

The additive `publisher` field is preserved by `readPlanCitations`, and allocation still explicitly projects URL/title into dilutors. The builder scopes citation publishers to exact assigned dilutor URLs and derives no names from domains. Prep, assembly and verification consume the planned records, and copied repair briefs overwrite their allowlist. The shared-file diff leaves claim and number functions untouched.

## Nits and operator actions

None. No reusable Nit to record. No operator action is needed.

## Disposition

Request `check.repair` with verdict `fix`. B can repair F1. F2 needs the existing proof machinery's missing cases and follows the handoff-to-A rule after B's doable repair.

## 2026-11-05 check.repair

Start head: `8728ea4c5934cb46735d325ebfedee521b189c0b`. Repair head: `9bcf5ba0be52c99992c53488060898f7ce729630`. Read both initial reviews. A has no Fixes. B's F1 is repaired and F2 is handed to A below. No operator actions are open.

### F1 repaired

- Reproduction commit: `64658e9e8fa4a0441c84d635a6b79cd69ba825fe`. Added one test for the failing multi-line setext heading. It also checks that subsequent prose and display prose mode still reject unknown nouns. The `Test-Change` trailer cites F1 and brief criterion 4.
- Fix commit: `9bcf5ba0be52c99992c53488060898f7ce729630`. The shared scan expands each existing heading's text into its line numbers before excluding them. No new parser, helper or exported signature was needed. Existing `findBodyHeadings` already supplies the start line and complete raw heading content. Assembly, verification and the document wrapper share the repair. Display keeps `skipHeadings: false`.
- Red before product repair: `check repair-b-f1-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/page-noun-builder/implementation/check-repair-b-f1-red-1793872305479-2690246.log` — 68 pass, one failure, the new reproduction returning `Cleveland Clinic` instead of `null`.
- Green after product repair, same command (`bun test --isolate ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts`): `check repair-b-f1-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/page-noun-builder/implementation/check-repair-b-f1-green-1793872328497-2692313.log` — 69 pass, zero failures.

The reproduction test was committed before the product change. No existing test expectation changed. The only repair diff is that test and the heading-line expansion. No cleanup of A's nonblocking re-export Nit was included.

### Current criterion proofs

The shared contract changed, so all criterion commands and the existing live-plan fixture proof were rerun on committed repair head `9bcf5ba0be52c99992c53488060898f7ce729630`. These are the plan's existing commands, including the planned C4 proof B did not author. Every cited log was read back with `akrogon log`.

| Proof | Current result | Evidence |
| --- | --- | --- |
| C1 | 239 pass, 0 fail | `check c1: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/page-noun-builder/implementation/check-c1-1793872368346-2693678.log` |
| C2 | 255 pass, 0 fail | `check c2: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/page-noun-builder/implementation/check-c2-1793872371254-2693897.log` |
| C3 | 287 pass, 0 fail | `check c3: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/page-noun-builder/implementation/check-c3-1793872374657-2694115.log` |
| C4 | 324 pass, 0 fail | `check c4: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/page-noun-builder/implementation/check-c4-1793872377939-2694370.log` |
| C3 live-plan fixture | 2 pass, 0 fail | `check c3-liveplan: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/page-noun-builder/implementation/check-c3-liveplan-1793872379615-2695835.log` |

C2's 255 count is its exact printed three-file command. The initial implementation also included seven unchanged `pool-paths.test.ts` cases for 262. Those helper tests and their inputs were not changed by this repair, so their prior green evidence remains applicable. C4 gains the single reproduction test, from 323 to 324.

The configured frozen install ran under the repository install lock before the dependency-using proof. No covered live/paid operation ran, no fixtures were retained, and no temporary scripts were created. The suite's existing fixture cleanup remains in effect. No configured checks or merge checks ran in this handoff pass, as required for a move to `check.fix`. The prior cheap receipt belongs to the reviewed head and is not presented as current verification of the repair head.

### Handed to A

- **F2, brief criterion 3 and plan C2 display case:** existing `home-display.test.ts` `check-home-display` gate fixtures and `verify-network.test.ts` display/repair fixtures can run the missing publisher, effective-region/service-area, sibling-isolation and cross-reader allowlist cases. Add those cases, demonstrate a deliberate break, and rerun the planned proofs. Exception: the check-issue skill routes a criterion whose existing proof machinery lacks only cases under `Handed to A`.

Disposition: request `check.fix` for F2. F1 is repaired with red/green evidence and the planned proofs pass. No blocker requires operator access.

## 2026-11-05 check.review after check.fix

Verdict: **ready**. F1 and F2 are resolved. No new blocking findings, Nits or operator actions.

### Scope and rebase audit

- Prior reviewed base/head: `155e9a11379874e23fd349ef66f6aa9d77cb751b` / `8728ea4c5934cb46735d325ebfedee521b189c0b`.
- B's repair handoff head: `9bcf5ba0be52c99992c53488060898f7ce729630`.
- Refreshed base/current reviewed head: `78ee9bb65c8c1b6e15e9e958319a9c4dc78fa071` / `760a8560294c4b3945e2a346c56599626379f6b9`.

Computed `git range-diff` from the prior reviewed base/head to the refreshed base/head myself. All seven originally reviewed commits are patch-identical. The three added commits are B's F1 reproduction, B's F1 fix and A's F2 cases. A second range-diff including B's repair handoff confirms those two B commits also rebased patch-identically; A added only `760a8560294c4b3945e2a346c56599626379f6b9`. No conflict-resolution change needs review, and main's intervening commits were excluded from repair scope.

Range evidence, read with `akrogon log`: `check recheck-b-range: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/page-noun-builder/implementation/check-recheck-b-range-1793872712725-2748801.log`. Both range-diffs completed. This diagnostic command's final ignored-log file search returned 1, not a test failure; the log inventory was recovered with `--hidden --no-ignore` in the next diagnostic.

Repair diff evidence, read with `akrogon log`: `check recheck-b-f2-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/page-noun-builder/implementation/check-recheck-b-f2-diff-1793872723277-2749325.log`.

### Finding closure

- **F1 resolved:** the rebased fix is `5d325fca4b931a65a1b673a4d3464444db3dbdb4`, with reproduction `0211b857f4ec5924a8d8205d844cf74e0e4838b4`. They are identical to the previously recorded red/green repair. The final C4 run includes the multi-line-heading regression, subsequent-prose assertion and display prose assertion, all green.
- **F2 resolved:** A added two real `check-home-display` gate cases and one verification/display-repair case. Assigned dilutor title runs, matching citation publishers and service-area names now pass through the actual readers. The sibling-only publisher is rejected, and the written display repair brief includes the expected publisher, region and service-area entries while excluding the sibling publisher. The cases exercise actual record loading and gate/repair output, with no mock of the builder or scan. Existing assertions and fixtures were not weakened.

The recorded deliberate breaks establish that the new cases detect the missing behavior. Dropping display citation/region inputs fails the positive gate case with `UNKNOWN_PROPER_NOUN` for `KFF Health News`; widening the publisher URL join fails the sibling-rejection case. Both temporary breaks were reverted before the final committed runs. Evidence, read with `akrogon log`:

- `check f2-break: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/page-noun-builder/implementation/check-f2-break-1793872597803-2728831.log`
- `check f2-break2: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/page-noun-builder/implementation/check-f2-break2-1793872603179-2729525.log`

### Current verification

The final test commit is timestamped 09:56:51 UTC. C2r, C3r and C4r started after it and exercise the final files. They retain all planned suites, with C2r additionally including the region-helper suite. No skip, filter or runner configuration change was introduced. The report's older C1 retention explanation overlooks the changed verification test file. Its new case is already green in the current C2r/C3r/C4r runs, and B additionally refreshed exact C1 and the live-plan fixture proof on this head to remove the old-head evidence question after the rebase.

| Proof | Result | Current retained evidence |
| --- | --- | --- |
| C1, refreshed by B | 240 pass, 0 fail | `check c1: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/page-noun-builder/implementation/check-c1-1793872826705-2759487.log` |
| C2r | 265 pass, 0 fail | `check c2r: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/page-noun-builder/implementation/check-c2r-1793872616756-2731814.log` |
| C3r | 288 pass, 0 fail | `check c3r: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/page-noun-builder/implementation/check-c3r-1793872622265-2732130.log` |
| C4r | 327 pass, 0 fail | `check c4r: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/page-noun-builder/implementation/check-c4r-1793872625409-2732402.log` |
| C3 live-plan fixture, refreshed by B | 2 pass, 0 fail | `check c3-liveplan: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/page-noun-builder/implementation/check-c3-liveplan-1793872828614-2764574.log` |
| Configured cheap check | exit 0 | `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/page-noun-builder/implementation/check-cheap-1793872643646-2732745.log` |

Every cited proof log was read through `akrogon log`. The exact-head configured verification receipt is `ed1fa67c-6c18-4508-bcb9-e251375a3e43`, scope `leaf`, tree `0bc39f040aeff25a88eb777fc34e0f12e11857b3`, setup 0, cheap 0, completed 09:57:23 UTC. No configured check was blocked. No proof-command correction or unrelated base-red disposition was needed.

### Added Test-Change trailers

The earlier trailers retain their initial judgments because range-diff confirms unchanged patches. The three trailers added since the initial reviewed head, all matching `src/test-files.ts`, are:

1. `0211b857f4`: `Test-Change: .claude/skills/write-satellite-content/test/content-weaver-contract.test.ts review-B F1 and brief criterion 4: renderer-supported multi-line setext headings must exclude every content line while prose and display fields remain judged` — valid reproduction of the required heading outcome, with previously retained red/green evidence.
2. `760a856029`: `Test-Change: .claude/skills/write-satellite-content/test/home-display.test.ts review-B F2: gate cases prove the home page dilutor title runs, matching-URL citation publisher and region/service-area names pass and a non-home-dilutor publisher is rejected; deliberate breaks dropping citations/regions and widening the URL join turned each case red (check f2-break: 1, check f2-break2: 1); no existing expectation changed` — valid new cases for the missing display proof, with deliberate-break evidence checked above.
3. `760a856029`: `Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts review-B F2: display leg of criterion 3 — pass case plus rejection whose repair brief carries the rebuilt allowlist; no existing expectation changed` — valid new case at the verification/repair boundary for criterion 3.

Trailer/timestamp evidence, read with `akrogon log`: `check recheck-b-evidence-audit: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/page-noun-builder/implementation/check-recheck-b-evidence-audit-1793872792690-2753205.log`.

No documented behavior changed in A's test-only repair. Reopened the unchanged display-copy contract describing these inputs. No AREA.md or index changes occur in the repair. No reusable Nit is held, so no lesson write is needed. No covered live/paid operations were launched, and grants/retained resources remain empty. B used the configured frozen install under the repository install lock before refreshing the proofs. No code or tests changed during this review.

Disposition: request `merge` with verdict `ready` on `760a8560294c4b3945e2a346c56599626379f6b9`.

## 2026-11-05 merge: red wake and mechanical fixture repair

Attempt: `dd223352-5374-4ee9-ae47-c570b84fb311`. Recorded rebase target: `78ee9bb65c8c1b6e15e9e958319a9c4dc78fa071`. Applied/tested top on entry: `760a8560294c4b3945e2a346c56599626379f6b9`. The worktree matched the recorded top and was clean. No fetch or rebase was performed.

The command's merge verification `fa54fa1a-dcd2-4a02-87cf-b212ad98c1e9` ran `bun run framework:verify` through `akrogon verify --attempt dd223352-5374-4ee9-ae47-c570b84fb311` and exited 1. Read its retained log through `akrogon log`:

`check verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/page-noun-builder/implementation/check-verify-1793873189057-2771504.log`

The two failing tests were `recorded fixture replay removes temporary files after successful runs` and `recorded fixture contact pages reassemble byte-identically on the base and head revisions`. Both failed while starting the real HEAD assembler in the replay tree:

```text
HEAD site-2 assemble failed
ENOENT: no such file or directory, open '.../head/.claude/skills/arch-differentiate-satellite-anatomy/data/sitemap.schema.json'
```

Cause belongs to this leaf: assembly's new `readPlanCitations` import loads `site-draws.ts`, which loads the sitemap generator and link allocator. Those modules read four schema assets at module initialization. `content-batch-replay.ts` discovers transitive TypeScript imports but explicitly stages only the older assembler schema assets, so its HEAD slice omitted the newly required schemas. This is a mechanical fixture-input repair, not an unrelated base-red run, test-expectation correction or proof-command correction.

The narrow unchanged command reproduced both failures before repair:

`bun test --isolate ./.claude/skills/write-satellite-content/test/content-batch-cleanup.test.ts ./.claude/skills/write-satellite-content/test/content-batch-schemas.test.ts`

- `check merge-b-replay-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/page-noun-builder/implementation/check-merge-b-replay-red-1793873335683-2990588.log` — 22 pass, 2 fail.
- `check merge-b-replay-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/page-noun-builder/implementation/check-merge-b-replay-green-1793873357209-2992962.log` — same command, 24 pass, 0 fail after staging the four required assets.

Both logs were read with `akrogon log`. The existing replay still runs base and head independently and compares the same recorded output bytes. Its existing success/failure cleanup cases now pass. No assertion, expectation, recorded output or production behavior changed.

Repair commit: `7fda591f948eaf4f27ac8c2376833b26c319559b`, adding the sitemap, providers, link-plan and dilutors schemas to the existing replay asset list. Its final trailer is:

`Test-Change: .claude/skills/write-satellite-content/test/content-batch-replay.ts merge verify fa54fa1a: the real assembler now imports site-draws, whose sitemap generator and link allocator read schemas at module load; stage those four schema inputs for the existing replay without changing expectations`

The configured frozen install ran under the repository install lock before the narrow proof. No covered live/paid operation ran and no fixture was retained. Full merge verification was restarted on the committed repair head with the same attempt ID. Its result and the subsequent merge gates follow below.

### Repaired-head merge verification and handoff

`akrogon verify --attempt dd223352-5374-4ee9-ae47-c570b84fb311` ran configured command `bun run framework:verify` on `7fda591f948eaf4f27ac8c2376833b26c319559b`, still based on `78ee9bb65c8c1b6e15e9e958319a9c4dc78fa071`. Receipt `5644f705-2167-44ca-9567-13afa34749c1`, tree `f440d113b36322bf6beb77d4dbb39de3e20ce5f2`, setup 0, verify 1, completed 10:14:23 UTC.

`check verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/page-noun-builder/implementation/check-verify-1793873663100-2996059.log`

Read this log through `akrogon log`. The original replay failures are cleared: `test:satellite-content` finished with **695 pass, 0 fail**. The overall merge check remains red on these two different tests:

#### F3. Recorded Summit brief comparison omits newly allowed inputs

Test: `.claude/hooks/tests/client-voice-spine.test.ts:1547`, `stage 4: write > satellite lane (recorded claude-sonnet-5-5/high run on the Summit seed) > (a) real prepare-briefs on the seed reproduces the recorded briefs`.

Actual source: the committed Summit seed runs real `prepare-briefs`, then compares its briefs with the older recorded output. Fresh `about.json` now adds `National Institute` and `NJ` to `proper_noun_allowlist`. The unchanged recorded expectation omits both. The new assigned-dilutor name and recorded region are required by this leaf's brief criteria 1–3. This is a stale test expectation exposed by the full merge suite, not a reason to remove the required product behavior.

The failing output is the same in the full suite and this narrow reproduction on the rejected head:

```text
error: about.json
proper_noun_allowlist:
  Hollow Brook Physical Therapy
+ National Institute
  Mara Ellison
  Summit
+ NJ
```

Exact reproducing command:

`bun test --isolate ./.claude/hooks/tests/client-voice-spine.test.ts --test-name-pattern 'real prepare-briefs on the seed reproduces the recorded briefs'`

`check merge-b-recorded-brief-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/page-noun-builder/implementation/check-merge-b-recorded-brief-red-1793873734766-3223174.log`

Read back with `akrogon log`: one selected test ran and failed, 185 unrelated tests were filtered out. This diagnostic is not presented as a planned proof or replacement for merge verification.

#### F4. Playback probe reports an existing browser

Test: `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts`, `autoplay rejection records the reason instead of passing the toggle proof`.

The same full verification log reports:

```text
blepsis eval failed: Error: A blepsis browser is already running (mode: unknown, open pages: 1).
BrowserCoreError code=browser_already_running, retryable=false, port=44517
```

The playback suite finished with 6 pass, 1 fail. No browser was closed or killed. This pass has no completed base comparison or green retry for that failure, so it is neither classified as known-red nor filed as a base-red issue. The full run has the direct leaf cause F3 and is not eligible for the unchanged-head unrelated-red rerun disposition as a whole.

Narrow diagnostic command for A: `bun test --isolate --timeout=150000 ./.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts --test-name-pattern 'autoplay rejection records the reason instead of passing the toggle proof'`.

### Handed to A after red merge

- **F3:** correct the recorded-brief expectation using brief criteria 1–3 and the Summit seed's actual records as the cited source. Preserve other recorded-output assertions. B corrects no test expectation at merge under the merge-issue repair exception. Reproduce on rejected head `7fda591f948eaf4f27ac8c2376833b26c319559b`, then keep the same narrow command's green result after the correction and record both base/head pairs and evidence in `implementation/report.md`.
- **F4:** investigate/retry the named playback test through its narrow command and retain the result. A must establish a green reproducing check or the applicable unrelated-red disposition before returning for review. No claim that it is caused by this leaf, and no permission request or shared-browser shutdown, is implied by this handoff.

This is the second red configured merge command after the allowed mechanical repair. Request `check.fix` under attempt `dd223352-5374-4ee9-ae47-c570b84fb311`, as merge-issue requires. No merge gate or push was attempted without a green merge receipt. No completion line was printed, so no completion broadcast was sent.

## 2026-11-05 check.review after merge-red check.fix

Verdict: **ready**. F3 is corrected. F4's narrow retry is green and its prior failure is recorded as **inconsistent**. No new defects or operator actions.

Base: `78ee9bb65c8c1b6e15e9e958319a9c4dc78fa071`. Rejected merge head/repair starting point: `7fda591f948eaf4f27ac8c2376833b26c319559b`. Reviewed head: `3d1cd89428228b446f338b69914a2c45a671dd4b`. No branch refresh occurred this pass, so reviewed only the direct repair diff. It contains one commit changing four recorded brief allowlists, with no product-code or runner changes. The worktree was clean.

### F3 closure and source check

The four fixture changes add only `NJ` to each recorded allowlist and `National Institute` to `about.json`. The seed's `control/satellite-network-config.json` records region `NJ`, and `seed/artifact/site-1/04-content/dilutors.json` assigns the about page `National Institute on Aging: exercise and physical activity`. These are precisely the recorded inputs brief criteria 1–3 now admit. All other recorded fields and the existing whole-brief comparison remain unchanged.

`implementation/report.md` records the rejected command `bun run framework:verify`, rejected base/head, the narrow reproducing command and red evidence, the corrected head and green result. Its failing-output reference points to the preceding merge entry here, which contains the actual allowlist diff. No proof-command correction occurred. The rejected full merge log and B's rejected-head narrow log establish the failure before the expectation correction.

The exact narrow command is unchanged:

`bun test --isolate ./.claude/hooks/tests/client-voice-spine.test.ts --test-name-pattern 'real prepare-briefs on the seed reproduces the recorded briefs'`

- Rejected head `7fda591f948eaf4f27ac8c2376833b26c319559b`: `check merge-b-recorded-brief-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/page-noun-builder/implementation/check-merge-b-recorded-brief-red-1793873734766-3223174.log`.
- A's repaired-file run: `check f3-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/page-noun-builder/implementation/check-f3-green-1793873922906-3370233.log`.
- B's confirmation on committed head `3d1cd89428228b446f338b69914a2c45a671dd4b`, same base: `check recheck2-b-recorded-brief-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/page-noun-builder/implementation/check-recheck2-b-recorded-brief-green-1793874075031-3462683.log` — one selected test passes, 185 unrelated cases filtered out. This confirms the reproducing case, not a full-suite result.

### F4 retry disposition

The rejected merge log `check-verify-1793873663100-2996059.log` recorded `browser_already_running` for `autoplay rejection records the reason instead of passing the toggle proof`. The leaf and this repair change no playback/browser code. A ran the exact narrow command specified by the handoff:

`bun test --isolate --timeout=150000 ./.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts --test-name-pattern 'autoplay rejection records the reason instead of passing the toggle proof'`

`check f4-retry: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/page-noun-builder/implementation/check-f4-retry-1793873938566-3375022.log` — the named test ran and passed. Accept the **inconsistent** disposition. No known-red claim, base-red filing or browser shutdown is needed. This retry does not make the old full merge receipt green; the next merge turn still runs its configured verification.

### Test-Change trailers

All four changed paths match `src/test-files.ts` because they are under `tests/fixtures`. Commit `3d1cd89428228b446f338b69914a2c45a671dd4b` carries these final-block trailers:

1. `Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/briefs/about.json merge finding F3: the fresh prepare-briefs run on the Summit seed now adds the about page dilutor title run National Institute and the network region NJ; refresh the recorded allowlist, other assertions unchanged` — valid, confirmed against both seed records and the real prep output.
2. `Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/briefs/contact.json merge finding F3: region NJ joins the recorded allowlist under the new builder inputs; other assertions unchanged` — valid under criterion 2 and the recorded network region.
3. `Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/briefs/home.json merge finding F3: region NJ joins the recorded allowlist under the new builder inputs; other assertions unchanged` — valid for the same source and required outcome.
4. `Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/briefs/walking-back-after-a-knee-injury.json merge finding F3: region NJ joins the recorded allowlist under the new builder inputs; other assertions unchanged` — valid for the same source and required outcome.

Diff/trailer evidence: `check recheck2-b-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/page-noun-builder/implementation/check-recheck2-b-diff-1793874021036-3436728.log`. Source and receipt evidence: `check recheck2-b-source-proof: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/page-noun-builder/implementation/check-recheck2-b-source-proof-1793874063632-3456281.log`.

### Configured checks and scope

Current leaf verification receipt `a577df0f-cbbf-40d3-842d-bdf9dc7ff206` is for exact head `3d1cd89428228b446f338b69914a2c45a671dd4b`, tree `d76c1d8857a9b7ed521cab3a3bab265093426752`, setup 0, cheap 0, completed 10:19:36 UTC:

`check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/page-noun-builder/implementation/check-cheap-1793873976018-3397935.log`

Every cited log was read with `akrogon log`. The four recorded Summit briefs are not inputs to the existing criterion proof suites, and their code/helpers are unchanged this pass, so earlier green criterion proofs remain applicable. No planned test was skipped or disabled. B refreshed only the narrow recorded-brief case, after the configured install under the repository lock, to confirm the final committed fixture bytes.

No documented behavior changed in this fixture-only repair. Reopened the skill's recorded-input allowlist contract. No AREA.md/index changed, no covered live/paid operation ran, and no code changed during review. No reusable Nit is held. F1/F2 and the mechanical replay-schema repair remain intact.

Disposition: request `merge` with verdict `ready` on `3d1cd89428228b446f338b69914a2c45a671dd4b`.

## 2026-11-05 merge attempt 5049aed5: adaptation guard red

Attempt: `5049aed5-cb6e-4a52-81ff-73dbcbab09d3`. Prior reviewed base/head: `78ee9bb65c8c1b6e15e9e958319a9c4dc78fa071` / `3d1cd89428228b446f338b69914a2c45a671dd4b`. Command-applied rebase target: `e429308afb88cc067e2d299964a9519a8dd02725`. Recorded applied/tested top and current head: `ab27223171f2e1ff39666bb691b1c5bed0c621b3`. Worktree clean. B performed no fetch, rebase or code edit.

Computed range-diff between the prior reviewed range and the applied range. All commits are patch-identical except the shared-contract import hunk: main already imports `findBodyHeadings`, so the leaf's redundant import addition disappeared during replay. Checked both base and current imports directly; the required import exists in both. No new behavior change appears in that resolution.

Evidence, read with `akrogon log`:

- `check merge2-b-red-trace: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/page-noun-builder/implementation/check-merge2-b-red-trace-1793875153069-4188225.log`
- `check merge2-b-import-check: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/page-noun-builder/implementation/check-merge2-b-import-check-1793875189219-4190040.log`

The command ran `akrogon verify --attempt 5049aed5-cb6e-4a52-81ff-73dbcbab09d3`, invoking configured command `bun run framework:verify`. Merge receipt `ecf00859-c1a8-4b10-a73b-76a9e0cf847a` is for head `ab27223171f2e1ff39666bb691b1c5bed0c621b3`, tree `fbe987c8ee4c2661fed3124bf3670e912e305098`, setup 0, verify 1, completed 10:38:07 UTC.

`check verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/page-noun-builder/implementation/check-verify-1793875086835-3941663.log`

Read that log with `akrogon log`. Its only failing test is `post-capture adaptations are exactly the declared transforms > every declared transform reproduces the committed file byte-for-byte` in `.claude/hooks/tests/client-voice-spine-adaptations.test.ts:679`. The satellite-content suite passes all 704 tests. The red is directly tied to this leaf's four changed recorded briefs, so it does not take the unrelated-red rerun/known-red path.

### F5. Declare the allowlist changes in the capture-provenance guard

The adaptation guard, now present in the rebase target, declares the four recorded briefs as `json_add` transformations. It permits only the listed new top-level fields and requires every pre-existing field to equal the preserved original capture. The correct F3 refresh changed the pre-existing `proper_noun_allowlist` field, but those changes are absent from the guard's transformation declarations. The first mismatch is:

```text
satellite-write/recording/briefs/about.json key proper_noun_allowlist drifted
+ National Institute
+ NJ
```

Actual source and current consequence: the full hooks suite compares the committed refreshed Summit briefs with `recording/original/` using this guard, and deterministically rejects the allowlist additions required by brief criteria 1–3. The same missing declaration applies to `about.json`, `contact.json`, `home.json` and `walking-back-after-a-knee-injury.json`, not only the first file the assertion reaches. Do not revert the required allowlist behavior or overwrite the preserved original captures.

Narrow reproducing command on rejected head `ab27223171f2e1ff39666bb691b1c5bed0c621b3` and base `e429308afb88cc067e2d299964a9519a8dd02725`:

`bun test --isolate ./.claude/hooks/tests/client-voice-spine-adaptations.test.ts`

`check merge2-b-adaptations-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/page-noun-builder/implementation/check-merge2-b-adaptations-red-1793875188999-4189965.log` — 3 pass, 1 fail. Read back with `akrogon log`. The configured frozen install ran under the repository install lock before this proof.

### Handed to A

- **F5:** align the declared transformations with the four F3 allowlist updates, citing the recorded seed's dilutor title and region plus brief criteria 1–3. Preserve the guard's checks for unrelated drift and the original capture files. This changes a test expectation, which merge-issue explicitly excludes from B's repairs. Keep the narrow command's red result on the rejected head and green result after the correction, with both base/head pairs and the failed configured command/output in `implementation/report.md`. Also rerun the actual recorded-brief comparison so the provenance declaration and live producer remain in agreement.

Request `check.fix` with the current attempt ID. No broader merge retry was run because this is a direct, deterministic fixture-expectation conflict. No live/paid operation, browser shutdown, merge gate, push or completion broadcast occurred in this pass. No operator action is required.

## 2026-11-05 check.review after F5 repair

Verdict: **ready**. F5 is resolved. No new defects, reusable Nits or operator actions.

Base: `e429308afb88cc067e2d299964a9519a8dd02725`. Rejected merge head: `ab27223171f2e1ff39666bb691b1c5bed0c621b3`. Reviewed repair head: `00c937dcacbcb3214447bd0036fd373dc87daaa8`. No branch refresh occurred in this pass. Reviewed only `ab27223171f2e1ff39666bb691b1c5bed0c621b3..00c937dcacbcb3214447bd0036fd373dc87daaa8`, the single adaptation-test repair commit. Worktree clean; no code or test edits by B.

### Repair judgment

The four `satellite-write/recording/briefs/` entries now use exact declared text replacements. They replay both their prior direction/voice additions and the F3 allowlist additions (`National Institute` for about, `NJ` for all four) from preserved original captures. Original captures, recorded briefs, product code and test runners are unchanged in this repair. Exact reconstruction still detects undeclared changes to these files.

Checked the remaining semantic guards as well as the reconstructed bytes. The `added brief fields are the direction slice and the persona voice subset` test still exercises eight `json_add` entries under review/satellite before/after, covering the same four page kinds against the same seed persona/direction. The live `client-voice-spine.test.ts` recorded-brief comparison independently checks all four updated recording briefs against real prep output. Together with exact text reconstruction, these retain checks for source drift and arbitrary changes to the updated fields. No source-field assertion is left without an applicable check.

### Red-merge evidence and current results

The implementation report identifies rejected receipt `ecf00859`, head `ab272231`, base `e429308a`, the failed transformation test, its reproducing command and B's retained rejected-head red log. The preceding merge entry supplies the exact configured command `bun run framework:verify` and failing allowlist output. The report records the same narrow reproducing command's green result after the repair and the live producer comparison. This is an expectation repair supported by brief criteria 1–3 and the recorded seed, with no proof-command correction.

Exact reproducing command on both rejected and repaired heads:

`bun test --isolate ./.claude/hooks/tests/client-voice-spine-adaptations.test.ts`

- Rejected head/base above: `check merge2-b-adaptations-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/page-noun-builder/implementation/check-merge2-b-adaptations-red-1793875188999-4189965.log` — 3 pass, 1 fail.
- A's repaired-file result: `check f5-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/page-noun-builder/implementation/check-f5-green-1793875327426-104139.log` — 4 pass, 0 fail.
- B's confirmation on committed repair head, same base: `check recheck3-b-adaptations: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/page-noun-builder/implementation/check-recheck3-b-adaptations-1793875500787-220356.log` — 4 pass, 0 fail, all tests in the file ran.

The real recorded-brief comparison was also rerun with the same earlier reproducing arguments:

`bun test --isolate ./.claude/hooks/tests/client-voice-spine.test.ts --test-name-pattern 'real prepare-briefs on the seed reproduces the recorded briefs'`

`check f3-recheck: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/page-noun-builder/implementation/check-f3-recheck-1793875329899-104276.log` — one selected case passes. Its fixture/product inputs did not change after this run.

Current configured leaf receipt `0756acbc-fe7b-4f3d-ac0a-af65433c167c` is for exact reviewed head, tree `f6206e76451e2ca5dcaafa92d208925a12b5286e`, setup 0, cheap 0, completed 10:42:44 UTC:

`check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/page-noun-builder/implementation/check-cheap-1793875364638-117307.log`

Every cited log was read through `akrogon log`. No configured check is blocked. Existing criterion proofs retain unchanged inputs in this test-only repair. No tests were skipped or filtered in the changed adaptation suite, and no runner configuration changed. Full merge verification remains the next merge turn's responsibility.

### Test-Change and scope audit

The only new trailer, on `00c937dcacbcb3214447bd0036fd373dc87daaa8`, is:

`Test-Change: .claude/hooks/tests/client-voice-spine-adaptations.test.ts merge finding F5: the four recording/briefs transforms switch from json_add to text_replaces declaring the F3 allowlist additions (about gains National Institute from its seed dilutor title; all four gain the network region NJ) so the committed files replay byte-for-byte from the preserved captures; unrelated-drift checks preserved`

Valid: the path matches `src/test-files.ts`, F5 and the seed provide the source for the correction, and the unchanged guards plus live producer comparison support the trailer's claim. Prior trailers retain their earlier judgments.

Diff/trailer evidence: `check recheck3-b-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/page-noun-builder/implementation/check-recheck3-b-diff-1793875425267-184904.log`. Guard/receipt evidence: `check recheck3-b-guard-scope: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/page-noun-builder/implementation/check-recheck3-b-guard-scope-1793875435796-190608.log`. Equivalent field-check evidence: `check recheck3-b-equivalent-guards: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/claim-gate-scope/page-noun-builder/implementation/check-recheck3-b-equivalent-guards-1793875446312-196779.log`. These logs were read back.

No documented product behavior changed. Reopened the skill's allowlist contract, and the adaptation test's provenance contract now accounts for the required additions. No AREA.md/index changed. B ran the configured frozen install under the repository lock before its narrow confirmation. No live/paid operation ran and no fixture was retained. Earlier F1–F4 dispositions and the replay-schema repair remain intact.

Disposition: request `merge` with verdict `ready` on `00c937dcacbcb3214447bd0036fd373dc87daaa8`.
