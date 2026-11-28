# Slot B review — script-outcome-sidecar

Phase `check.review`, 2026-11-26. Verdict `fix`.

Base `be02b87fabe7afbe4cce0c09f4f2a0563fbb11b0`. Reviewed head `8dc640786d06f517ae62083bf08768dd751d2311`.

## Fixes

### F1. The generated Workers smoke bring-up handoff cannot record its outcome

`dev-cf-workers-setup/SKILL.md:79-81` directs callers to generate a `bring_up` handoff with `smoke_handoff` and run it through `guarded_smoke`. The generator at `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts:572` omits an ID. The runner at line 618 sends that file to `run-bring-up.ts`. Both terminal paths in `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:3416-3419` now pass the missing ID to the writer. Success exits with a log-facts error after the deploy work, and failure loses the original halt and its outcome log.

I ran the actual generator and brought its dry-run output to the actual deploy CLI. With an invalid project config to stop before any external call, the generated handoff reported `handoff_id is missing`. Adding only the ID to a temporary copy restored `INVALID_CONFIG` and wrote a readable FAILED outcome. The existing generation test at `.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts:524` checks a schema scoped to `inputs` and covers neither the emitted ID nor its use. Stamp the bring-up handoff at generation and cover the generated handoff through the outcome writer. This blocks brief criterion 5 and plan D11. [Diagnostic log](implementation/check-review-b-smoke-generated-stamp-1795655496080-2531775.log)

### F2. The criterion 1 proof ends before completion reads the script's output

`.claude/skills/write-satellite-content/test/verify-network.test.ts:9790` runs the real verify script and repair lane over the edited log. The test then deletes the sidecar to check the repair refusal. It never completes the dispatch. The completion test at `.claude/hooks/tests/completion-result-notice.test.ts:499` runs the real hook against handwritten facts for `test-result-worker`. Neither test can catch a failure binding the actual verify log and sidecar to the content-verify dispatch at completion. Brief criterion 1 and its plan name completion of that fixture dispatch. Exercise `completeDispatch` using the same verify handoff and edited log before deleting the sidecar, and show a broken completion read fails the proof. [Current chain run](implementation/check-review-b-verify-network-sidecar-1795655605970-2541540.log)

### F3. A context mismatch can hide the two handoff IDs required by criterion 2

`.claude/hooks/infrastructure/log-facts.ts:436` checks the sidecar against the dispatch context before comparing the IDs. A sidecar emitted by the writer for one gate and read under a different gate's skill and ID is refused with only the two skill names. The existing ID-mismatch test uses matching skills and misses this condition. Brief criterion 2 and plan D4 require the refusal to identify both IDs when they differ. Compare the stamped ID before dispatch-context validation and prove the diagnostic when both differ. [Writer-to-reader diagnostic](implementation/check-review-b-mismatch-diagnostic-1795655569596-2536282.log)

### F4. The invoke runbook still directs readers to frontmatter for every log

`.claude/workflow/orchestrator.md:89` routes the orchestrator to the invoke runbook before invocation. Step 7 at `.claude/workflow/orchestrator/invoke-contract.md:159-163` says to read the execution log and says every log carries frontmatter facts. The real verify fixture now produces a frontmatter-free log, so an orchestrator following the runbook cannot find its result where instructed. The generated log facts contract also opens with the unqualified frontmatter rule before giving the script-log rule at the bottom. State which logs the frontmatter rule covers in the entry points that describe log reading. This conflicts with the brief's outcome ownership and plan D12/D14's doc coverage. The verify procedure's new ownership sentence meets criterion 6.

## Verification

- The implement-end `cheap` receipt is green at the reviewed head. The kept proof logs show the adapter and log-facts full files green, the hook selections green, and the domain-purchase, Pages deploy, Workers deploy, Workers setup and rendered-review runs green. No test-runner config, skip or disable changed in the reviewed diff. [Cheap](implementation/check-cheap-1795655213452-2492848.log) · [Hooks](implementation/check-proof-c123-hooks-1795654672125-2282946.log) · [Adapter and log-facts](implementation/check-proof-c4-fullfiles-1795654680237-2284294.log) · [Deploy](implementation/check-proof-c5-callers-1795654761408-2289126.log) · [Domain purchase](implementation/check-proof-c5-domain-1795654783533-2325313.log) · [Setup and rendered review](implementation/check-proof-c5-rendered-1795654998826-2327507.log)
- The planned `-t stale` command passes its same-handoff retry case on the reviewed head. The verify-network test imports the fixture runner touched by the final commit, so I reran both its full file and its planned `-t sidecar` selection on the reviewed head. They passed 204 and 7 tests respectively. The consolidated red log shows missing-sidecar failures in the original tests. Deleting the sidecar still exercises the repair refusal. [Stale retry](implementation/check-review-b-completion-stale-1795655425875-2527371.log) · [Verify full](implementation/check-review-b-verify-network-current-1795655554179-2534443.log) · [Verify selection](implementation/check-review-b-verify-network-sidecar-1795655605970-2541540.log) · [Original red](implementation/check-sidecar-red-consolidated-1795645151190-3098164.log)
- The rendered-review proof uses the fixture package script already selected in the plan, which invokes `run-fixtures.ts` as a program. No planned cases were filtered. The D7 implementation note preserves the agent-log null-context parse using the shared sidecar parser for script logs. The adapter tests exercise both paths. Neither `AREA.md` files nor lesson records changed. No live or paid operation ran during the review.

## Test-Change trailers

Paths below use the repository test-file rule in `src/test-files.ts` of akrogon. The old criterion numbers in the test commit predate the six-criterion brief. The source of each behavior is identifiable in the current brief and plan.

| Commit | Trailer path or metadata | Source judgment |
|---|---|---|
| `3566ea4996` | `.claude/hooks/tests/completion-result-notice.test.ts` | Criteria 1 and 2 support the completion outcome and stale retry cases. F2 records the missing shared-artifact proof. |
| `3566ea4996` | `.claude/hooks/tests/gate-repairs-adapter.test.ts` | Criteria 1, 2 and 4 support the repair outcomes and the no-sidecar control. |
| `3566ea4996` | `.claude/hooks/tests/log-facts.test.ts` | Criteria 1, 2 and 5 support stamp, preference, mismatch and halt round-trip. |
| `3566ea4996` | `.claude/hooks/tests/pretool-skill.test.ts` | Criterion 3 supports the duplicate-dispatch case and its controls. |
| `3566ea4996` | `.claude/hooks/tests/validate-log-route.test.ts` | Criterion 3 supports Write and Edit of the log body. |
| `3566ea4996` | `.claude/skills/write-satellite-content/test/verify-network.test.ts` | Criteria 1 and 5 support the real writer and repair path, halt fact and no-frontmatter requirement. |
| `3566ea4996` | `coverage=signaling new-behavior`, `intent=criterion-locked`, `source-impacted=unknown` | Aggregate metadata. The six path trailers identify the test sources. |
| `6288e63735` | `.claude/hooks/tests/log-facts.test.ts` | D15 and criterion 5 support the fourth argument and moving the existing halt assertion to the sidecar. |
| `bb7043d8d0` | `.claude/skills/write-satellite-content/test/verify-network.test.ts` | D15 and criterion 5 support the reader and halt assertion changes. The added worker pool and skill pin let the same chain reach the real repair dispatcher and preserve all assertions. |
| `bb7043d8d0` | `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` | D15 and criterion 5 support the reader migration. The prior outcome, coverage, inventory and halt expectations remain. |
| `bb7043d8d0` | `.claude/skills/dev-cf-domain-purchase/test/purchase-domains.test.ts` | D11/D15 and criterion 5 support fixture IDs and the reader migration. |
| `bb7043d8d0` | `.claude/skills/dev-cf-domain-purchase/test/domain-ready.test.ts` | D11/D15 and criterion 5 support fixture IDs and the reader migration. |
| `bb7043d8d0` | `.claude/skills/dev-cf-domain-purchase/test/check-domains.test.ts` | D11 and criterion 5 support the fixture ID required by the CLI. |
| `bb7043d8d0` | `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` | D11 and criterion 5 support the handoff IDs in deploy fixtures. |
| `bb7043d8d0` | `.claude/skills/dev-cf-pages-deploy/test/_helpers/site-fixture.ts` | D11 and criterion 5 support IDs in the shared handoff fixture helpers. |
| `bb7043d8d0` | `.claude/skills/dev-cf-pages-deploy/test/_helpers/network-fixture.ts` | D11 and criterion 5 support the parent handoff ID for network deploy. |
| `bb7043d8d0` | `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` | D3/D11/D15 support IDs and reading the prose log directly in the existing body assertions. |
| `bb7043d8d0` | `.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts` | D3/D11/D15 support IDs and reading the prose log directly in the existing body assertions. |
| `bb7043d8d0` | `.claude/hooks/tests/csp-spine.test.ts` | D11 and criterion 5 support the ID in the real deploy-prep input. |
| `8dc640786d` | `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` | The red `per-site-deploy-preflight` step and D11 support the ID in the fixture producer. The final cheap receipt exercises the corrected producer. |

## check.repair — 2026-11-26

Started at reviewed head `8dc640786d06f517ae62083bf08768dd751d2311`. Slot A's F1 and slot B's F1 are the same issue.

- **F2** fixed in `9662193fbf`. Brief criterion 1 and the plan require completion on the same fixture handoff and edited log used by verify and repair. The old proof stopped at repair. The new leg uses the existing `runMain` fixture runner and the real `completeDispatchResult` with a dispatch record bound to that handoff. It asserts the structured passed outcome and the same log path. The original repair expectations and deletion control still run. A deliberate one-call switch in completion to parse the body made only the chain fail with `LOG_FACTS_UNRESOLVED` (6 pass, 1 fail). After restoring the product file the identical command passed 7 of 7. [Deliberate break](implementation/check-repair-b-c1-deliberate-break-1795655821375-2597492.log) · [Restored run](implementation/check-repair-b-c1-chain-restored-1795655832732-2598641.log)
- **F4** fixed in `645634792a`. The invoke runbook's “Every log carries machine-readable frontmatter facts” now identifies agent frontmatter and the script sidecar. The generated facts contract and skill shape contract also scope frontmatter to agent-written logs. The facts contract renderer and committed document agree, and the contract verifier passed. [Docs checks](implementation/check-repair-b-contract-docs-1795655882372-2603454.log)

On handoff head `645634792abdeaef946cff59f6c8bbef0c610256`, the planned criterion 1–4 commands passed, including the stale retry and 56 adapter and 48 log-facts tests. Criterion 5's verify, domain purchase, Pages deploy, Workers deploy and setup runs passed in 69s total. Rendered review passed 347 unit tests and 288 fixture cases in 136s total. The verify procedure's ownership sentence still satisfies criterion 6. [Criteria 1–4](implementation/check-repair-b-c1-c2-c3-c4-1795655888028-2603452.log) · [Verify, domain and deploy](implementation/check-repair-b-c5-deploy-and-domain-1795655950048-2603453.log) · [Rendered review](implementation/check-repair-b-c5-rendered-review-1795656017465-2603455.log)

### Handed to A

- **F1** (both reviews) requires a product change in the Workers smoke bring-up handoff generator and a regression test driving its emitted handoff through the outcome writer. The existing fixtures supply IDs separately and do not prove this path. [Reproduction](implementation/check-review-b-smoke-generated-stamp-1795655496080-2531775.log)
- **F3** requires changing when the reader compares handoff IDs and adding a regression case where both ID and skill differ. The existing same-skill mismatch proof also passes with the broken ordering. [Reproduction](implementation/check-review-b-mismatch-diagnostic-1795655569596-2536282.log)

## Re-check after check.fix round 1 — 2026-11-26

Base `be02b87fabe7afbe4cce0c09f4f2a0563fbb11b0`. Prior reviewed head `8dc640786d06f517ae62083bf08768dd751d2311`. Reviewed repair head `bd7cae081db429aa1dcababa2c953d46afa7a7c8`. The base did not move. The repair diff contains the two B commits recorded above and A's three commits.

- **F1 resolved.** `36e679522e` derives the generated smoke bring-up ID from the setup handoff. I passed the generated file directly to the deploy CLI in a dry-run fixture. It preserved `INVALID_CONFIG` and wrote a FAILED outcome readable with the generated ID as the dispatch identity. The new setup regression also passes. [CLI evidence](implementation/check-rereview-b-generated-bring-up-1795657000015-2826322.log)
- **F2 resolved.** The chain still completes on the same script-written log after the agent-style edit, and still checks repair refusal after sidecar deletion. The planned selection and full verify-network file pass on the repair head. [Chain selection](implementation/check-rereview-b-hooks-1795656980242-2808443.log) · [Full verify-network](implementation/check-checkfix-chain-green-1795656855747-2784442.log)
- **F3 resolved.** `bd7cae081d` compares the stamped ID before validating the dispatch skill. The new cross-skill regression names both IDs, and the matching-ID, context-free, stale and agent-log controls pass. [Hook and adapter proofs](implementation/check-rereview-b-hooks-1795656980242-2808443.log)
- **F4 resolved.** The invoke runbook and generated contract distinguish agent frontmatter from script sidecars. The verify procedure still assigns the outcome to the script and notes to the log body. The generated contract matches the renderer in the current log-facts run.

`8ffbaaa8be` adds test cases in `.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts` and `.claude/hooks/tests/log-facts.test.ts`. Its `Test-Change` trailers cite the F1 and F3 findings respectively, and the retained test-runner output shows each failing on the reproduction commit and passing on the repaired head. The F1 and F3 product commits repeat the corresponding test path in a trailer and modify only the product file. The F2 trailer cites brief criterion 1. The runner configuration is unchanged, and all planned cases still run. [Red reproductions](implementation/check-checkfix-repro-red-1795656394770-2676310.log) · [Green reproductions](implementation/check-checkfix-proofs-green-1795656842203-2779464.log)

Current-head criterion proofs passed, including domain purchase (92 unit tests and the fixture suite), Pages deploy (237), Workers deploy (629), Workers setup (31), and rendered review (347 unit tests and 288 fixture cases). The committed-head `cheap` receipt is green. No new defect in the repair diff. [Deploy and domain](implementation/check-rereview-b-deploy-domain-1795657038557-2808434.log) · [Rendered review](implementation/check-rereview-b-rendered-review-1795657108823-2808440.log) · [Cheap](implementation/check-cheap-1795656819442-2762469.log)

Verdict `ready`.

## check.repair after red merge — 2026-11-26

Run `d3d7ad9d-d2df-4499-b362-903fc5fbba6d` on top `bd7cae081db429aa1dcababa2c953d46afa7a7c8`. The merge receipt records base `be02b87fabe7afbe4cce0c09f4f2a0563fbb11b0`, attempt `4ed556ae-5a4a-472f-b45b-7c8c71743595` and one failed test. The exit has no base verdict or refusal text. Both the full run and its named rerun fail `dev-render-satellite e2e > renderer deploy preflight passes and refuses each mutated input e2e`. [Full merge output](implementation/check-verify-1795657519560-2868551.log) · [Named rerun](implementation/check-verify-1795657522502-2868551.log)

### F5 repaired — renderer deploy fixture omitted its handoff ID

The test builds and renders the fixture, then `.claude/skills/dev-render-satellite/test/render-fixture-run.ts` writes the deploy handoff and invokes the real Pages dry-run deployer. Rendering succeeds. The deployer then reaches the success log write in `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts`, which now forwards `run.handoff.id` to the sidecar writer. The generated handoff omitted the ID, so the dry run failed with `handoff_id is missing` before exercising the intended stale-input mutations. This is leaf-caused and hits criterion 5. [Direct fixture output](implementation/check-merge-red-renderer-deploy-diagnostic-1795657602010-3276543.log)

`1b98bc38aa` stamps the fixture handoff as `render-fixture-deploy-<siteId>`. The earlier smoke bring-up repair covered the Workers setup producer and its test. The separate renderer producer lives in the renderer suite, which the leaf `cheap` check does not run. The existing renderer test and its assertions remain intact. This command failed on the rejected head and passed with all 29 assertions on the repaired commit:

```sh
bun run test:render-satellite -t '^dev-render-satellite e2e renderer deploy preflight passes and refuses each mutated input e2e$'
```

With the fixture ID in place, deliberately dropping the ID at the deploy success-log call made the same test fail. The product file was restored before committing. [Red on rejected head](implementation/check-merge-red-renderer-deploy-1795657570352-3265434.log) · [Deliberate break](implementation/check-merge-fix-renderer-deploy-deliberate-break-1795657701223-3297291.log) · [Green on repaired head](implementation/check-merge-fix-renderer-deploy-committed-1795657756296-3303436.log)

I traced the other Pages entry points to their direct callers. The Pages fixture helpers already stamp IDs. The decommission paths use the shutdown/restore entry in `run-per-site.ts`, which bypasses the changed outcome writer. The session-based satellite update replay supplies a handoff ID, and its direct reconciliation runner is the additional gap below.

### Handed to A

- **F6** is leaf-caused and hits criterion 5. In `.claude/workflow/scripts/run-satellite-update-replay.ts:1907`, `runNetworkDeployScript` writes a direct `handoff-v1` object with inputs and outputs and omits the parent ID. AC8 calls that function for `c3-complete` and requires exit 0. The real `.claude/skills/dev-cf-pages-deploy/scripts/run-network.ts:284-286` forwards the missing parent ID to `writeLogFacts`, so a successful reconciliation fails at the final outcome write. The corresponding failure log branch also stamps the parent ID. I used the existing Pages offline fixture to run the CLI with the same handoff shape. It exited 1 with `handoff_id is missing` and exited 0 when I added only `id`. The source path and CLI diagnostic establish the defect. The existing replay tests do not exercise the direct handoff producer, so A owns the producer change and its regression proof. An offline proof at the producer/CLI boundary can cover this without starting replay sessions. [Offline deploy diagnostic](implementation/check-merge-repair-replay-parent-proof-1795657754297-3303437.log)

## Re-check after check.fix round 2 — 2026-11-26

Base `be02b87fabe7afbe4cce0c09f4f2a0563fbb11b0` for both runs. Rejected merge top `bd7cae081db429aa1dcababa2c953d46afa7a7c8`. Reviewed repair head `93b904c2563bca70c9dcffd8cf8a7ae078cbb265`. No rebase occurred. I reviewed the three repair commits in that range.

- **F5 resolved.** The merge command `bun run framework:verify` on the rejected top failed on renderer deploy preflight. Its recorded reproduction command `bun run test:render-satellite -t '^dev-render-satellite e2e renderer deploy preflight passes and refuses each mutated input e2e$'` failed on that top and passed with all 29 assertions on the repaired head, both in A's report and in my rerun. Its existing cases are intact. [Rejected merge](implementation/check-verify-1795657519560-2868551.log) · [Red named rerun](implementation/check-verify-1795657522502-2868551.log) · [Green named rerun](implementation/check-rereview-b-round2-preflight-1795659171866-3863630.log)
- **F6 resolved.** `networkDeployHandoff` now derives the parent ID from the replay tag. The direct replay serializes that object with `$schema: handoff-v1`, so the deployer's success and failure writes receive the correct attempt ID. The new regression uses the real producer and the existing offline CLI fixture. Its red run failed with `handoff_id is missing` before the repair, and the same case passed on the repaired head. I verified 17 network deploy tests and 36 replay tests. [Red regression](implementation/check-checkfix-f6-repro-red2-1795658924223-3782738.log) · [Network deploy](implementation/check-rereview-b-round2-deploy-1795659174905-3863629.log) · [Replay tests](implementation/check-rereview-b-round2-replay-1795659169175-3863628.log)

The `Test-Change` trailer in `1b98bc38aa` cites the renderer fixture failure and criterion 5. The trailer in `8b4b1f4d44` cites F6 and the Pages test added for it. `93b904c256` repeats that trailer and changes only the replay producer. No existing case was skipped or removed. The full Pages suite passed 238 tests, the committed-head `cheap` receipt is green, and the remaining criterion proofs still apply to the unchanged paths. No new blocking defect in the repair diff. [Full Pages suite](implementation/check-checkfix-f6-pages-full-1795659095267-3821249.log) · [Cheap](implementation/check-cheap-1795659053958-3802297.log)

Verdict `ready`.
