# Review B: provider-site-citations

Date: 2026-12-02. Phase: check.review, initial blind review.

Base: `d26110e93704474a205e8c2e7d4213433b8c2ebc`.
Reviewed head: `b54aead2e59acd9e0da7f08d51333a52b608c43b`.
Verdict: **fix**.

Read the brief, design, complete plan and implementation report, installed check-issue references and standing-design, reference index, affected skill and runbook pages, and all 13 changed files. No peer review was read and no peer was contacted. The worktree remained unchanged during review. No covered operation or paid session ran.

## Fixes

### F1. Remove the new keyword gate on research-instruction prose

Location: `.claude/skills/arch-discover-providers/test/build-pools.test.ts:1177`.

The new assertion requires `/not collect[\s\S]{0,120}provider/` in `search-pools-citations.md`. Its realistic source is the research instruction this leaf writes. The choice it replaces is whether that sentence tells the researcher to exclude ranked-provider and client-site pages. Neither the brief nor an external literal contract requires these words, their order, or the 120-character distance. For example, “Exclude pages hosted by ranked providers or the client from citation candidates” states the required rule but fails this assertion. Conversely, the pattern does not establish that the client is excluded.

Consequence today: the configured cheap check uses a wording proxy as its acceptance condition for this leaf's model-written instruction. This is a Fix under standing-design's model-choice line and the check-issue exception for matches on model-written text, without requiring a failed run. The new assertion must be removed and the instruction judged by reading it. Keep the existing assertions on literal field names and command codes. The actual sentence currently states the required rule correctly. This finding does not ask to change the pool filtering behavior or the brief's rule.

### F2. Correct the remaining no-write promises in the changed runbook

Location: `.claude/skills/arch-discover-providers/subroutines/finalize/build-pools-file.md:53` and `:54`.

The planned-network paragraph still says a build without `--ownership` “writes nothing”. The next paragraph still promises that every halt occurs before any write. Both contradict the new citations write at `build-pools.ts:1452`, before the ownership early return, ownership binding and prospective draw gate.

Realistic source and trace: the documented planned-network repair/research invocation, with `--pages plan`, existing observations and a citation change, calls `runProspectiveBuild`. A plain invocation writes `citations.json` before returning its binding. An owned invocation also writes it before a stale ownership refusal or `POOL_DRAWS_FAILED`. The implementation's C2 plan-route proof already exercises the successful unowned write. Design/plan D7 intentionally accepts these writes, so the code should keep that behavior.

Consequence today: the live researcher runbook gives conflicting instructions about whether frozen citation state changed after the command. A caller relying on its unconditional no-write promise can treat the old fit/facts bindings as current despite the changed citations hash. This violates plan D14's requirement to update every affected citation-behavior claim. Scope the no-write promises to the stock and ownership artifacts and state the citations exception consistently. No new test is needed for this documentation correction.

### F3. Prove the required rebuild when no fresh citation survives

Location: `.claude/skills/arch-discover-providers/test/pool-parity.test.ts:1628`.

Both C2 route tests always call `extendRepairObservations`, which adds an unrelated accepted citation. Thus `fresh.length` is positive on both rebuilds. They do not prove cleaning the frozen file when every observation is already frozen or every fresh addition is dropped.

This is the ordinary repair in brief criterion 2: rebuild the poisoned frozen file using its existing observations. Design's append rule and plan D5 explicitly require writing a result that only removes frozen provider-site entries before the unchanged return. The plan's C2 condition tracing claims this is covered by the same test, but deleting the poison while also appending a new accepted citation does not exercise that return condition.

Concrete evidence: in a temporary copy only, changed the product condition

```ts
if (frozenKept.length === frozenEntries.length && fresh.length === 0) return null;
```

to

```ts
if (fresh.length === 0) return null;
```

This reintroduces the broken no-additions repair while retaining the other behavior. Both existing C2 route tests and the C3 append test still passed: 3 pass, 0 fail. The temporary test copy kept their cases and assertions unchanged, only resolving imports and the fixture directory to the original files and directing `buildPoolsMain` to the temporary product copy. No tracked file was edited. This was a targeted diagnostic, not replacement proof or a full check run.

`check review-b-drop-only-mutant: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/provider-site-links/provider-site-citations/implementation/check-review-b-drop-only-mutant-1796218583347-3772779.log`

The current product condition is correct. The missing criterion case is the Fix. Use the existing staging, poison, printed-command parser and rebuild helpers to cover both routes with no surviving new citation. Require removal from citations, sources and item_sources. Show that this same deliberate break makes the added case red and the unchanged product makes it green. No new runner or product behavior is needed.

## Verification evidence

Read the kept evidence with `akrogon log`; no full suite was rerun because the head and its proof inputs were unchanged.

| Outcome | Kept evidence | Assessment |
| --- | --- | --- |
| C1 build/drop behavior | `check-proof-c1-build-pools-1796218015750-3675902.log`, `check-proof-c1-post-revert-1796218062126-3678618.log` | 53 pass. Sources/item_sources removal, subdomain, bare host, client, final_url and unrelated retention covered. |
| C1 deliberate break | `check-proof-c1-deliberate-break-1796218056345-3678222.log` | Predicate forced false makes exactly the two drop tests fail. |
| C2 routes and C3 append | `check-proof-c2-pool-parity-full-1796218040828-3677230.log` | 28 pass. Recorded and prospective routes reached. Missing C2 no-additions case is F3. |
| C2 red before implementation | `check-c2-pool-parity-red-1796211365652-384601.log` | Both poisoned checks wrongly print OK at base; missing-provider append also wrongly succeeds. |
| C3 title exemption | `check-proof-c3-about-titles-1796218028291-3677004.log` | 9 pass, including the absent-providers exemption. EMPTY remains covered in the full parity file. |
| C4 unit and finding records | `check-proof-c4-unit-1796218023526-3676218.log` | 98 + 13 pass. Empty-geography subdomain refusal, surviving target refusal, client exception and host credit retained. |
| C4 assembly integration | `check-proof-c4-e2e-1796218026895-3676802.log` | 11 pass. |
| C5 exclusion invariant | `check-proof-c5-exclusion-1796218019485-3676134.log` | 11 pass. Test file unchanged. |
| Corrected negative suite | `check-proof-negative-suite-1796218208609-3705230.log` | Green after the last changed test input. Same corrupt-provider case and failure step retained. |
| Required checks | `check-cheap-1796218240573-3715057.log`, implementation report's committed-head verify receipt | `akrogon verify` green on reviewed head. Earlier cheap red is leaf-caused and corrected, not known-red. No checks skipped or disabled. |

All log basenames above are under this leaf's `implementation/`. The report's named proof commands match the planned isolated full-file runs. The last commit changes only the negative-suite expectation, which has its own subsequent green proof and subsequent verify. Earlier criterion proofs remain current for their inputs. No proof-command correction was needed.

Review diagnostic setup ran the configured install under its lock first:

`check review-b-setup: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/provider-site-links/provider-site-citations/implementation/check-review-b-setup-1796218563169-3772174.log`

Direct search found no `PROVIDER_WEBSITE_LINKED`, `provider_website_linked` or `providerByWebsiteHost` anywhere under `.claude/`. `git diff --check` passes. No AREA.md is changed, so the changed-AREA path-listing rule has no input. The skill/index descriptions remain accurate. Changed documented behavior was reviewed in `build-pools-file.md` and `search-pools-citations.md`; F2 records the remaining incorrect claims.

## Test-Change trailers

Checked the path rule in installed `src/test-files.ts`. These are all trailers in `d26110e93704474a205e8c2e7d4213433b8c2ebc..b54aead2e59acd9e0da7f08d51333a52b608c43b`:

```text
ac536632cacd860172c41037ed22b9fdd131e47f
Test-Change: .claude/skills/arch-discover-providers/test/build-pools.test.ts add criterion-1 citation-drop tests, criterion-3 missing-providers tests and the research-rule doc assertion; stage providers.json in runBuild and adjust the two zero-write assertions to expect the staged input file, brief lines 2-3
Test-Change: .claude/skills/arch-discover-providers/test/pool-parity.test.ts add criterion-2 recorded/planned refusal-and-repair tests and the criterion-3 recorded-append test; existing expectations unchanged
Test-Change: .claude/skills/arch-discover-providers/test/about-titles.test.ts add the criterion-3 title-freeze exemption test; existing expectations unchanged
Test-Change: .claude/skills/write-satellite-content/test/content-weaver-contract.test.ts re-point the veto cases at PROVIDER_LINK_WRONG_TARGET and OUTBOUND_LINK_UNPLANNED plus the empty-geography subdomain case, brief lines 3-4
Test-Change: .claude/skills/write-satellite-content/test/finding-records.test.ts add the remedy-sentence test and retire provider_website_linked (concatenated literal), brief line 4
Test-Change: .claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts re-anchor the provider-website injection and expect outbound_link_unplanned, brief line 3

b54aead2e59acd9e0da7f08d51333a52b608c43b
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/phases/negative-suite.ts real output: the leaf's build-pools providers.json loader halts FROZEN_POOLS_INVALID naming the schema detail before any PROVIDERS_SCHEMA_INVALID step can run (verify cheap log check-cheap-1796218086946-3678862.log)
```

Trailer judgments: build-pools fixture staging and zero-write expectation changes preserve the requested new providers input contract. Its new prose assertion is rejected as F1. Pool-parity and about-titles additions are within the cited criteria, with F3's missing case noted. Contract/e2e changes keep the refusals under the surviving codes required by the brief. The removed duplicate client exception remains tested in the rank-item client cases. The finding-record remedy assertion checks the sentence explicitly required by criterion 4, and retired-code checks are function checks. The negative-suite correction is supported by the real cheap red at line 1831: missing `_schema_version` now fails first at the new loader with `FROZEN_POOLS_INVALID: providers.json: providers schema`. The changed expectation still requires that file and that failure step. No test-path edit lacks its trailer.

## Nits and operator actions

None. No reusable Nit or lesson is held. No lesson line was removed in the diff. Accepted design limits remain accepted.

## Phase result

`akrogon phase provider-site-citations check.repair --slot B --verdict fix` returned `moved check.repair`. Temporary diagnostic files were deleted. Reviewed head and clean worktree confirmed after the diagnostic.

## check.repair 2026-12-02

Starting head: `b54aead2e59acd9e0da7f08d51333a52b608c43b`. Read both initial reviews and the refreshed leaf artifacts and installed references. A reports no Fixes. Its N1 overlaps F2 and will disappear through that repair. No operator actions are open.

Routing before edits: B repairs F2 as a factual documentation correction and F3 as a missing criterion-2 case using the existing CLI runner and staging/rebuild helpers. Product code stays unchanged, satisfying the proof-only repair rule. F3 is already required by brief criterion 2 and design/plan D5, so no new plan step is introduced.

### Handed to A

- F1: the plan's prose acceptance must become a recorded model-choice reading and its proxy assertion must be removed under A's proxy-removal exception. This has no literal one-right-answer source or valid mechanical deliberate-break correction, so it meets check.repair's “A correction with no such source goes under Handed to A” exception. Keep the existing function assertions and the correct research instruction. Record the semantic reading in the plan/report, without a new prose test or model call.

### Repair results

F2 repaired in `ec4c7828a83bf75dc61fe49ed36ceb2ab6bd9cec`. Before: “Without `--ownership` it writes nothing” and “A halt runs before any write, so nothing is written.” After: the plain build “leaves the stock and ownership files unchanged”, and the halt paragraph states “On the planned-network route, `citations.json` may already have been rewritten before an ownership or draw refusal.” Checked these against the actual pre-ownership write at `build-pools.ts:1452` and plan D7. Only the two false promises changed. A's overlapping N1 is resolved by this Fix.

F3 repaired in `eabd0d98074af2624165a8fde5918e44de65dd59`. Added one no-new-citations rebuild case per C2 route inside the existing route loop. The existing stage, poison, check, printed-command parser and rebuild helpers run unchanged. Each case rebuilds from the existing observations, checks that citations, sources and item_sources return to their clean pre-poison values, and checks that the removed URL is no longer named by the recheck. Existing cases and expectations remain unchanged.

Deliberate break: temporarily replaced `if (frozenKept.length === frozenEntries.length && fresh.length === 0) return null;` with `if (fresh.length === 0) return null;` in the product. Ran the full planned command `bun test --isolate ./.claude/skills/arch-discover-providers/test/pool-parity.test.ts` through a Python subprocess wrapper whose `finally` restores the original product bytes. Result: 28 pass, exactly the two new cases fail because the provider-site URL remains frozen. Restored product, ran the same full command without the wrapper: 30 pass, 0 fail. Neither run filtered or skipped a case.

`check repair-b-f3-deliberate-break: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/provider-site-links/provider-site-citations/implementation/check-repair-b-f3-deliberate-break-1796218890409-3810187.log`

`check repair-b-f3-pool-parity: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/provider-site-links/provider-site-citations/implementation/check-repair-b-f3-pool-parity-1796218906774-3810791.log`

The configured locked setup ran before these dependency-using proofs:

`check repair-b-setup: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/provider-site-links/provider-site-citations/implementation/check-repair-b-setup-1796218812672-3806864.log`

Read all three logs back with `akrogon log`. Product code is byte-identical to the reviewed head, no temporary helper files remain, and `git diff --check` passes. The green run includes the latest version of the test committed as `eabd0d9807`. No test or helper changed afterward. C2 and its shared C3/EMPTY cases were rerun because their test file changed. Earlier C1, title-freeze, C4 and C5 proofs remain valid because their product, tests, helpers, fixtures, configuration and lockfiles did not change. No live or paid call ran. No reusable Nit remains held by B.

Handoff head: `eabd0d98074af2624165a8fde5918e44de65dd59`, base unchanged at `d26110e93704474a205e8c2e7d4213433b8c2ebc`. The repair Test-Change trailer cites brief criterion 2 and the design append rule and states the unchanged existing cases and product code. F1 remains under Handed to A. This is a check.fix handoff, so this pass runs no akrogon verify and requests no merge receipt.

`akrogon phase provider-site-citations check.fix --slot B` returned `moved check.fix`. Worktree clean at handoff.

## check.review recheck 2026-12-02

Prior reviewed base/head: `d26110e93704474a205e8c2e7d4213433b8c2ebc` / `b54aead2e59acd9e0da7f08d51333a52b608c43b`.
Current base/head: `d26110e93704474a205e8c2e7d4213433b8c2ebc` / `0836e59bc456123d26c4b26f51c7d4ed628f7cbd`.
Verdict: **ready**.

Re-read the skill and references, brief, design, complete current plan, report and previous repair record. Reviewed only the repair diff. A records a refresh with unchanged origin/main and no rebase. Independently computed `git range-diff d26110e93704474a205e8c2e7d4213433b8c2ebc..b54aead2e59acd9e0da7f08d51333a52b608c43b d26110e93704474a205e8c2e7d4213433b8c2ebc..0836e59bc456123d26c4b26f51c7d4ed628f7cbd`: all four original commits are identical, and the only additions are the F2, F3 and F1 repair commits. No main commits or conflict resolutions enter the repair.

`check review-b-round1-range-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/provider-site-links/provider-site-citations/implementation/check-review-b-round1-range-diff-1796219846093-162970.log`

### Findings closed

- F1 closed by `0836e59bc456123d26c4b26f51c7d4ed628f7cbd`. Only the new prose regex and its comment are removed. Existing literal-field and command-code assertions remain. The plan now records the model-choice reading and the report names the removal, its source and reason. Read the actual research sentence at `search-pools-citations.md:36`: it explicitly excludes both ranked-provider and client-site pages, consistent with the brief. Its wording needs no scripted acceptance test or new model call. No functional check was removed.
- F2 closed by `ec4c7828a83bf75dc61fe49ed36ceb2ab6bd9cec`. Re-read the runbook paragraphs: unowned builds preserve stock and ownership, and an ownership/draw refusal may follow an already-written citations file. Both claims match the intentionally retained product behavior. A's overlapping N1 is also resolved.
- F3 closed by `eabd0d98074af2624165a8fde5918e44de65dd59`. The added cases use the existing observations with no new citations on each route, run the printed rebuild command, compare all three cleaned collections with their original values, and recheck the removed URL. The full-file deliberate-break red and restored-product green evidence remains current because A changed no input of this proof.

### Evidence and trailers

Read back the range-diff log and A's current proof and verify output using `akrogon log`:

- `check-fix-f1-build-pools-1796219028139-3835939.log`: 53 pass, 0 fail, with the prose assertion gone and the remaining CLI cases still running. This is the planned full isolated file command, current for the repaired test.
- `check-cheap-1796219779597-3852317.log`: required cheap check completed green in A's `akrogon verify` on committed head `0836e59bc456123d26c4b26f51c7d4ed628f7cbd`, as the report records. No skipped or disabled planned tests or runner changes in the repair.
- B's `check-repair-b-f3-pool-parity-1796218906774-3810791.log` remains the current 30-pass C2/C3 proof. Its paired deliberate-break log proves both new cases fail when no-additions cleanup is disabled. Other criterion proof inputs remain unchanged, so their previously accepted evidence stands.

All evidence basenames above are under this leaf's `implementation/`. No proof-command correction, new live action, paid session or merge-exit evidence is involved. No check rerun was needed on unchanged proof inputs. The worktree is clean and `git diff --check b54aead2..HEAD` passes. No AREA.md or lesson file changed in the repair, and no new defect, Nit or operator action remains.

Additional Test-Change trailers since the prior review, accepted against their cited sources:

```text
eabd0d98074af2624165a8fde5918e44de65dd59
Test-Change: .claude/skills/arch-discover-providers/test/pool-parity.test.ts add the missing no-new-citations rebuild case for both routes, brief criterion 2 and design append rule; existing cases and expectations unchanged, product code unchanged

0836e59bc456123d26c4b26f51c7d4ed628f7cbd
Test-Change: .claude/skills/arch-discover-providers/test/build-pools.test.ts removal of a sourceless proxy for a model's choice, citing the refused output above and standing-design's model-choice line; no existing expectation weakened, function assertions unchanged
```

The first adds exactly the missing mechanical criterion case. The second cites the valid alternative wording rejected by the removed regex and the standing-design rule, satisfying F1's requested proxy removal. No test-path edit lacks its trailer.

`akrogon phase provider-site-citations merge --slot B --verdict ready` exited 0 and returned `moved merge`. The command owns the merge run.

## check.repair merge exit 2026-12-02

Exit: `red`, run `542baa18-8a72-4cda-8689-6220f141ad57`, top `0836e59bc456123d26c4b26f51c7d4ed628f7cbd`. State supplies no refusal, base or base_verdict fields. The merge receipt records attempt `16dc8ebb-1eec-411c-b45d-81ea5f5bf096`, patch_base `d26110e93704474a205e8c2e7d4213433b8c2ebc`, completed `bun run framework:verify` exit 1, seven named failures, and kept log `implementation/check-verify-1796220610410-168947.log`.

Read the receipt and failing log with akrogon log. All seven failures are missing `providers.json` in two previously valid test setups, now intercepted by this leaf's mandatory provider-set loader. This is leaf-caused, not a main red or an inconsistent result. The full merge command is not rerun here.

### F4. Stage the newly required providers input in existing downstream proofs

Real source: the land run invokes `recorded-fit-pages.test.ts` criterion 3d and the six `page-records-e2e.test.ts` pool-build negatives/evidence cases. The former manually stages citations without providers; the latter's main chain copies providers but its two separate negative/evidence helpers do not. New loadProviderSites reaches those real CLI calls and halts `FROZEN_POOLS_INVALID: providers.json: file missing` before the original assertions.

The seven names reproduced on the unchanged rejected head with the narrow full-file command `bun test --isolate ./.claude/skills/write-satellite-content/test/recorded-fit-pages.test.ts ./.claude/skills/arch-differentiate-satellite-anatomy/test/page-records-e2e.test.ts`: 9 pass, 7 fail.

`check merge-red-b-reproduce: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/provider-site-links/provider-site-citations/implementation/check-merge-red-b-reproduce-1796220745057-717185.log`

Routing before edits: B repairs the test input correction, retaining every original assertion, corruption and case. This is the existing proof adapting to brief criterion 3's new providers precondition and the design's explicitly owned downstream fixture adaptations. B changes no product code. Existing providers fixtures and buildProviders cover setup, so no new proof machinery or new case is needed. The original D12 audit missed the two internal negative/evidence paths and the manually staged recorded network, because it relied on each file's happy-path providers setup. Search of every buildPoolsMain call in both files identifies three setup paths to correct. Append the required adaptation to plan Implementation notes, then use fail-before/pass-after and product deliberate-break evidence for the correction. No item is handed to A at this routing step.

### F4 repair and proof

Repaired in `4d909f53dd81acd3de3a4cc0d33a8ea8243fc7d2`, a single commit for the shared missing-input cause. Old input: no providers file in the three setups. New input: the recorded network builds its client-only dossier through the existing buildProviders producer over its no-review-site config, and each anatomy helper copies the existing matching fixture's providers.json into its scratch output directory. The diff adds ten setup/import lines in two existing tests. No assertion, expected value, mutation, test case, runner setting or product code changes. Each changed test path has its own final-block Test-Change trailer citing the failed merge run and brief criterion 3.

The same isolated full-file command used for the rejected-head reproduction now passes all 16 cases. A deliberate product break then confirms the corrected tests still reject wrong behavior: disabling the dangling-parent check makes the dangling-group case incorrectly return 0, and changing runRecordedCheck's parity gate to prospective pages makes criterion 3d return 4 instead of 0. Both relevant original tests fail, with all 16 cases still running. The wrapper restores the original product bytes in finally. Rerunning the unmodified command after restoration passes 16/16 again. This is correction evidence, not acceptance of a changed product or a new proof command.

`check merge-red-b-fixtures-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/provider-site-links/provider-site-citations/implementation/check-merge-red-b-fixtures-green-1796220806236-738473.log`

`check merge-red-b-fixtures-break: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/provider-site-links/provider-site-citations/implementation/check-merge-red-b-fixtures-break-1796220833552-754045.log`

`check merge-red-b-fixtures-restored: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/provider-site-links/provider-site-citations/implementation/check-merge-red-b-fixtures-restored-1796220867732-774379.log`

Configured setup ran under its install lock before these proofs:

`check merge-red-b-setup: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/provider-site-links/provider-site-citations/implementation/check-merge-red-b-setup-1796220715193-702509.log`

Read back the rejected-head, break, restored and setup logs with akrogon log. The committed test contents match the last green run. git diff --check passes and the worktree is clean. The temporary product break is absent and no helper file was created. Original C1–C5 proof inputs are unchanged by this downstream fixture correction, so their accepted results remain current. The two corrected downstream suites were rerun in full. No live call, paid session, known-red claim or operator action applies. No open finding, handoff or reusable Nit remains.

akrogon verify completed exit 0 on committed head `4d909f53dd81acd3de3a4cc0d33a8ea8243fc7d2`: green, checks only. Receipt `b5453c58-0b0f-43d9-bbe9-b39ced2d52fc` records scope leaf, setup 0 and cheap 0. Read back both kept logs:

`verify setup: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/provider-site-links/provider-site-citations/implementation/check-setup-1796220893877-778405.log`

`verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/provider-site-links/provider-site-citations/implementation/check-cheap-1796220918181-778405.log`

F4 is resolved. No test expectations were weakened, no product code changed, no full merge command was rerun by B, and no work is handed to A. The final worktree is clean. `akrogon phase provider-site-citations merge --slot B` exited 0 and returned `moved merge`. The full merge suite remains owned by land.
