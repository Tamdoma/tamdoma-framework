# Independent opening map B

Observed 2026-11-13 at framework HEAD `bd0c54cfd7322495f9a1120a475627b9fbccfec8`. During final verification HEAD advanced to `a39da5a759a39c4ed182fa89e2e91ae989cf55b5`: only write-review-copy SKILL/quickref/satellite-lane wording changed, and the inspected diff leaves this map's sibling-comparison and website-selection findings unchanged. No other opening map was read. Only this requested map is written in the repo. All probes, copies and logs are under `/tmp/claude-1000/map-B-nbnIjx/`. No secret file, token value, provider API or paid session was read or called. Bun 1.4.4, with `--no-env-file`; local HTTP fixtures only where noted. Temporary probe scripts and copied source were removed after observing results; the named logs remain.

## Findings

1. **F1, #617: reproduced at the function boundary.** The real `rewriteBatchItems` throws `SIBLING_HERO_MISSING:product` for two synthetic product siblings when the existing page has `product-detail`. `.claude/skills/_shared/scripts/batch-size-fit.ts`, `siblingHeroes`, requires `parseSections(...).get('hero')` and includes every unselected route-parent sibling separately on each selected unit. The live ecommerce section library explicitly names `product-detail`. `write-batch/SKILL.md` also requires every sibling text copied verbatim into the log. Thus substituting the full first section does not solve payload multiplication. **Important limit:** `write-review-copy/SKILL.md` already checks sibling passage repetition, but `subroutines/lanes/website.md` restricts selected-unit reviews to the selected pages. That does not establish coverage against untouched siblings. Evidence: `probe.log`, real function import and synthetic page, no worker session.

2. **F2, #618: missing-workflow failure reproduced using the unchanged function in a scratch consumer-shaped copy.** `release-strip.fixtures.ts::workflowStep` reads `WORKTREE_ROOT/.github/workflows/release-branch.yml`, while `scripts/release-build.ts::RELEASE_DROPS` removes that file. Scratch copy omitted the workflow, retained HEAD scripts/test dependencies, and invoked only `workflowStep`: ENOENT, exit 1 (`618.log`). Separately, `transition-single.fixtures.ts` and `transition-five.fixtures.ts` still clone the live tree and remove `tmpRoot` only at successful completion, with no `finally`. The leak-on-exception mechanism remains. No multi-GB clone, process kill or full updater suite was run. A `finally` alone cannot promise cleanup after SIGKILL.

3. **F3, #619: reproduced with the reported test at HEAD.** `bun --no-env-file test ./.claude/skills/arch-plan-satellite-network/test/artifact-contracts.test.ts -t 'no file references'`: 0 pass, 1 fail. Its `one link-plan schema` test still runs unrestricted `git grep`; output contains issue history/chart records rather than a surviving producer dependency. Evidence `619.log`. The schema existence assertions pass before the grep assertion fails.

4. **F4, #620: old rules still present; model generation not run.** `arch-create-ia/kit/contracts.md::URL Depth Rules` still allows local 3, national 4, ecommerce 5 segments. `subroutines/structure/url-design.md` repeats those rules and `/services/<service>/<town>`. `kit/process-local.md` puts services and optional category hubs under `/services`; `kit/process-ecommerce.md::Product Catalog Hierarchy` nests categories and products. `test-audit-deliverable/libraries/rules/architecture.md::URL Depth` accepts the combo exception. `_shared/libraries/r1-r7-execution-method.md::Information architecture` and both national/ecommerce website blueprints retain the deeper rules. This reproduces the contradictory instructions, not an observed new model output. Satellite `arch-differentiate-satellite-anatomy/url-rules.md` independently caps generated depth at 3 and is outside the report's website-buildout scope.

5. **F5, #621: coverage hole confirmed using the compiler's actual import closure.** Ran the current `skills:typecheck` argv plus `--listFilesOnly`, exit 0. Neither `arch-create-ia/scripts/check-keyword-duplicates.ts` nor `write-content/scripts/map-unit-types.ts` appears. There are 483 skill files under `**/scripts/**/*.ts` on disk; the configured command reaches 186 skill files total, including imports. These are different populations, not a precise unchecked-file count. `package.json` supplies a fixed root-file list. `tsconfig.hooks.json` does not independently include skill scripts. Existing `tsconfig.skills.json` has a broad include but no configured invocation. Direct `tsc --noEmit -p tsconfig.skills.json` currently fails TS2688, missing implicit type library `@types`, so switching the command is not yet a proven drop-in fix. Logs `621-files.log`, `621-full-config.log`.

6. **F6, #622: fixed already.** `edbc3b57f5` refreshes all four rendered-review recordings' rubric bindings after rebase, following `c7eed6702e` and `a904c2db53`. The reported pin test now passes: 1 pass, 0 fail (`622.log`). `stub`, `distinct-15`, `photo-carry` bind through `re_derived.revision = 97d9a9ebb51d...`, which is an ancestor of HEAD. Original `source_revision` remains historical provenance, correctly distinct from the current artifact binding in `check-unit-outcome-proof.test.ts`. No new recording or leaf is needed for this reported failure. This test passing locally does not prove every old source revision is fetchable on a fresh clone, nor does it establish configured test coverage.

7. **F7, #623: constant executable output reproduced.** Imported the real `site-package-render.ts::packageMenuHtml` with two different menu labels. Extracted script strings are identical, 476 bytes each excluding any following newline (`probe.log`). Frozen `renderers/1.17.2/render.js` also contains the fixed script lead. `test/package-menu.test.ts` makes Escape-close/refocus and focus-leave-close explicit behavior, beyond native opening. The reported 172-site count was not independently repeated. Search-engine clustering from these bytes remains the reporter's unmeasured hypothesis, not a demonstrated effect. Editing only source would miss the frozen production renderer.

8. **F8, #624: both blocking mechanisms confirmed at HEAD; actual client rebuild not run.** `predeploy-dilutor-swap.ts::main` records withdrawal before loading context and creates new ideas only for `ctx.neverDeployed`; `dilutor-opener.ts::loadSwapContext` splits out deployed sites. Existing `criterion 7` passes while explicitly asserting a deployed citing site is `not_covered` and receives no idea (`624-opener.log`). Local-HTTP `dilutor-liveness.test.ts -t challenge` passes 2 cases proving `cf-mitigated` produces `DILUTOR_LIVENESS_UNVERIFIED` (`624-challenge.log`), as implemented by `audit-core.ts::fetchDilutorOnce/checkDilutorLiveness`. `admin-satellite-republish/SKILL.md` opens a live site's cycle with a deployed baseline and **no ideas**. It is useful machinery, not an already documented single-URL repair. No claim that the public host currently challenges this machine.

9. **F9, #625: exact parser defect reproduced, full Lighthouse/browser run omitted.** HEAD `lighthouse-floor.test.ts` still uses `/lighthouse=(\S+)/`. Applied it to the gate's documented output form with `/tmp/Doctor Lanna/node_modules/...`: captured `/tmp/Doctor` (`probe.log`). The printing side in `verify-lighthouse-floor.js` prints the full path. This is a test parser failure, not evidence that Lighthouse cannot run from a spaced checkout.

10. **F10, #627: reproduced with the reported test.** `satellite-live-replay-cases.test.ts -t 'print-plan builds'` exits 1 with child exit 2 / `dirty-worktree` (`627.log`). The checkout already had other agents' uncommitted chart files. `run-satellite-live-replay.ts::main` calls `createReplayConsumer` for print-plan; `satellite-replay-consumer.ts::createReplayConsumer` rejects any nonempty source `git status --porcelain` before archive/install. This occurs before paid work. The guard is intentional for real capture provenance. The test uses the ambient live checkout instead of a controlled committed source.

11. **F11, #628: requested network dispatch fixed already; bank outcome not checkable.** Commit `e4bc7d8e2c` changes `satellite-network-v2.md::per-site-domain-purchase` to `route: default`; the phase text says one network pass. It is an ancestor of HEAD. The old `runRendererPurchase`/`registerDomainRequest` path is gone. Current `scripts/purchase-domains.ts::settleOutcome` retains the registrar error code and message, introduced with `e54aa9f3dd`; raw replies are preserved in attempts. Three focused offline tests pass (`628.log`). **Limit:** the current loop still polls/settles one registration before starting the next. A single network run is not one combined charge or simultaneous registration batch. Neither the bank's cause nor a guarantee against future declines is proven. If the desired outcome has become 'submit all POSTs before any poll', that is a new concurrency/money-path fork, not this dispatch bug still reproducing.

12. **F12, #629: producer/refusal mechanism reproduced with real HEAD functions.** Built a tiny synthetic source carrying tracked `.spec/example.md` and `.claude/installed-release` using existing `setupPair/publishRelease`. The real release builder retained both. Fed those actual resulting paths to `run-factory-update.ts::planUpdate`: both receive `reserved` refusals (`629.log`). `bun-pin-drop.fixtures.ts` and `project-wrangler.fixtures.ts` still clone the live checkout and publish it as source. Full fixtures were not run because they install packages, fetch binaries and copy substantial history. Do not loosen the updater's correct reserved-path refusal.

13. **F13, #630: not reproduced on this host; affected configuration remains in source.** Reported focused deploy test passes here, 1 pass / 0 fail (`630.log`), because Bun is `/usr/bin/bun`. `deploy-core.test.ts::pathWithoutWrangler` returns `/usr/bin`, node's directory and extras, while discarding the filtered `dirs` it computes. `writeWranglerWrapper` invokes bare `bun`. Thus a Bun location outside those directories is still omitted. No machine without `/usr/bin/bun` was available for an exact failing run. A green result here cannot close this report.

14. **F14, ownership:** `akrogon status` lists check-review, humanizer-retirement, topic-theme-fit and form-delivery-other-deploys. None owns these report identities in open `brief.md`, `ISSUE.md` or `readiness.yaml` searches. Read their issue indexes as well: topic ownership is not the dilutor swap repair. No open-leaf duplication found. #622's delivered changes belong to label-lines history; #628's fixes are already on HEAD. Existing dirty files were left untouched.

## Proposed destinations and forks

Group labels below name separate destinations. Multiple consumer failures do **not** imply one shared fix. Apart from the updater source-fixture pair, keep the mechanisms separate. All proposals are fix-forward, with no live-site migration.

### G1. Consumer-safe updater fixtures: #618 and #629

Shared mechanism: tests treat the ambient consumer checkout as framework source. Grounding: `release-strip.fixtures.ts::workflowStep`, `bun-pin-drop.fixtures.ts` and `project-wrangler.fixtures.ts` setup, `fixture-harness.ts::setupPair`, `release-publisher.ts::publishRelease`, `release-build.ts::RELEASE_DROPS`.

- **Q1:** Where is the source-only workflow assertion executed? O1: source CI owns checking the actual workflow; installed consumer tests exercise the shared release builder on controlled source fixtures. O2: release packages carry a separate workflow fixture. Recommend O1: O2 creates another copy of the workflow contract. Do not silently return when the live workflow is absent.
- **Q2:** What supplies release source for installation fixtures? O1: minimal recorded old-release inputs plus current updater code in controlled repos. O2: reconstruct a canonical framework-owned tree from the consumer's install record. Prefer O1 if it preserves each fixture's real Bun/ffmpeg/Wrangler transition. O2 must prove it tests current code rather than accidentally retesting the old installed release. Never publish arbitrary consumer state or alter production release drops just to accommodate a bad fixture.
- **Q3:** How is temporary storage bounded? O1: fixture-owned disposable roots with cleanup on ordinary failure and bounded source inputs. O2: keep full live clones and add cleanup handlers. Prefer O1. Handlers cannot guarantee cleanup after hard kills, and a full consumer clone remains unnecessary exposure to its size.

Practitioner questions: Which fixtures require historical objects versus only manifest/lock snapshots? Which real install/download behavior is essential? Can an interrupted run leave only small disposable data? Source-only checks must remain exercised somewhere truthful.

Split: one leaf for source-independent updater fixtures covering #618 workflow and #629. A separate small leaf for the #618 temporary-root lifetime if it does not naturally leave with that fixture rewrite. No dependency unless the second actually consumes the first's new shared harness. Keep the operator's definition of blocking checks explicit if Q1 changes execution membership.

External operations and cheapest observations: local `git init/clone/fetch/archive/read-tree/write-tree/commit-tree/update-ref` through existing fixture helpers against throwaway local repos; `bun .../release-build.ts` against a local bare origin proves publish without GitHub writes. Install-transition claims additionally use `bun install --frozen-lockfile` and the real registry/ffmpeg download path already named by the fixtures. Put both install and cache roots in scratch and record downloads/cleanup before promising them. This mapping proved builder/refusal and missing-workflow boundaries only. Do not promise all install fixtures green based on those probes.

### G2. Retirement check's search scope: #619

Grounding: `artifact-contracts.test.ts::one link-plan schema` uses Git's tracked-file search but does not distinguish executable source from historical records.

- **Q4:** What is the invariant's search universe? O1: all tracked files outside historical `issues/`. O2: only the explicit live runtime/authoring roots that can refer to the old schema. O1 is the smallest repair consistent with the report; O2 is narrower but must include root config, docs and generators that matter. Do not delete history to make the check pass.

Practitioner question: should a live command in docs referencing the retired file count? Set that boundary before selecting pathspecs. Pitfall: a short directory allowlist misses a future caller, while an unrestricted scan makes keeping history impossible.

Split: one leaf. Operation: `git grep -n --fixed-strings ... -- <agreed pathspecs>` under the existing Bun test. Cheapest proof is the existing history-only failure plus a scratch tracked live reference that still fails. No provider or model call. Existing failure recorded now; modified checker acceptance belongs to the leaf.

### G3. Rewrite sibling comparison: #617

Grounding: F1, `batch-size-fit.ts::rewriteBatchItems/siblingHeroes`, `write-batch/SKILL.md`, `write-review-copy/SKILL.md` and website lane selection.

- **Q5:** Which existing stage owns comparison against untouched siblings? O1: writer receives bounded, shared comparison material covering actual page kinds, once per batch instead of repeated whole sections per item. O2: copy review owns it, reading untouched siblings as comparison inputs while editing only selected units; writer's duplicate payload/log duty goes. O2 could remove duplication, but current selected-only review is not proof that it already does this. Do not choose 'skip hero-less pages' and claim the guarantee survived.
- **Q6:** What defines a sibling comparison set? O1: semantic page type/family from the manifest. O2: common URL parent. Recommend O1 for comparison purpose, since flat root/product routes turn O2 into all unrelated pages or hundreds of products. Establish which repeated product facts are legitimate before changing the comparison rule.

Pitfalls: full `product-detail` text includes unrelated purchase data, one-item batches may still exceed the context ceiling, and logging every input verbatim multiplies cost again. A first-section substitute assumes another section order contract. A new persistent summary would introduce invalidation and another fact owner unless actually needed.

Split: one leaf spanning producer and the chosen comparison consumer, with product/category/brand/service cases and a 140-sibling scale case. No hard dependency on #620. Their designs must agree that URL flattening does not define content similarity.

Operations/proof: `bun batch-lane.ts rewrite ... --units ...` plus actual `fitSlot/buildSlotRender/checkFit` on anonymized scratch manifests. Prove exact selected coverage, untouched files and the emitted size, not just extraction. If done-criteria promise worker/reviewer judgment after prompt changes, use the existing `claude -p` recording route with the approved model/effort and a separately recorded grant within remaining N1. No paid launch in this map; source tests alone cannot prove a model still compares the intended siblings.

### G4. Website URL policy: #620

The operator's two-segment limit and removal of the service prefix are the request, not forks to reopen. Grounding: F4 and `url-design.md::Hub Pages/E-commerce URL Patterns/URL Uniqueness`. The latter already requires uniqueness; use it rather than inventing a second collision rule.

- **Q7:** Which pages retain hub prefixes? O1: `/services` may remain a standalone hub, service pages move to `/<service>`, optional service categories use distinct root slugs; other established two-segment namespaces remain. O2: remove the `/services` hub too and move all category hubs to one newly chosen namespace. Recommend O1 unless the operator intended deletion of the hub itself. Set collisions among hub, service and reserved root pages by actual page intent, not arbitrary numeric suffixes.
- **Q8:** How are national/catalog taxonomies represented under two segments? O1: retain the taxonomy and navigation/breadcrumb relationships while each page has a stable shallow route. O2: remove intermediate category pages. Recommend O1: hierarchy is functionality, and URL path depth need not delete those pages. Set category/product slug allocation with duplicate names across departments explicitly.
- **Q9:** Where does this single rule live? O1: one shared policy consumed/referenced by IA and audit instructions; examples are consistent applications. O2: coordinated copies in every kit/process/blueprint. Recommend O1 to remove the drift mechanism. Keep the existing uniqueness check; adding a new mechanical gate is a separate operator-owned block change.

Practitioner questions: does trailing slash count as a segment (recommend nonempty pathname segments, root zero)? Which prefixes other than `/services/` are intentionally retained? Can breadcrumb parentage differ from path parentage? These need concrete examples across local, national and ecommerce routes. Satellite depth rules stay out. Existing live URL redirects/migrations stay out by the session lock, and historical fixture URLs need not all be rewritten merely because they contain `/services/`.

Split: one policy leaf can cover producer, audit and live templates coherently. Split only if a separately approved new validator is requested; it would depend on the producer policy. No dependency on a live-site migration.

Operations/proof: local skill/contract scans and the existing IA route/checker commands on synthetic local, national and catalog trees. A promised actual generated IA requires one bounded real `claude -p --model claude-opus-5-5 --effort medium` recording through existing capture machinery, with scope/budget granted before handoff. No SEO-performance claim or search-engine call is needed to implement an operator URL rule.

### G5. Automatic skill type coverage: #621

Grounding: F5, `package.json::skills:typecheck`, `tsconfig.skills.json`, `tsconfig.hooks.json`, and the installed TypeScript compiler's file closure.

- **Q10:** What source set is meant to be checked? O1: every executable skill script and its imported libraries, with intentional invalid test inputs identified by their existing fixture location. O2: every skill TypeScript file including tests and fixtures. The report asks for script coverage; settle the broader test scope before using the entire skills glob.
- **Q11:** How does coverage expand automatically? O1: a project include with correct Bun/compiler settings. O2: generated explicit argv. Recommend O1 using the existing project as the starting surface. A generated list adds machinery when a compiler project already expresses the set.

Pitfalls: imports mean a missing argv entry is not alone proof a file is unchecked, which is why F5 checked the closure. Activating the existing project currently fails before code checking. Do not hide newly exposed diagnostics behind broad casts, `skip` lists or weaker strictness. Inventory baseline errors after the project can load, then distinguish necessary repairs from unrelated cleanup. Do not silently create a second compiler mode with conflicting module settings.

Split: one leaf for automatic script coverage and the minimum repairs required by that chosen scope. A genuinely large baseline repair set needs its own chart decision before expansion. This changes what verify blocks and needs the operator-owned needs-sheet entry before handoff. It is not a prerequisite for unrelated bug fixes that can run their explicit compiler check now.

Operations/proof: installed `tsc --noEmit -p <project>` and `--listFilesOnly`, followed by the existing configured verify command. A scratch newly added script with a real type error must be included without editing a filename list. Its error must fail and its repaired body must pass. No provider call, registry install or paid recording is needed if using current installed dependencies.

### G6. Menu script output: #623

Grounding: F7, `packageMenuHtml`, `test/package-menu.test.ts`, `scripts/render-sites.ts::RENDERER_VERSION` and `freeze-renderer.ts`. The frozen bundle, not just the source emitter, is production input.

- **Q12:** Are Escape/refocus and focus-leave close still required behavior? O1: native details only, explicitly accepting loss of those enhancements. O2: preserve the enhancements while moving behavior outside a fixed inline HTML literal. The session's no-functionality-loss lock prevents calling O1 equivalent without that decision.
- **Q13:** If O2, what exact output is being prohibited? O1: the common inline executable fragment in HTML. O2: any byte-identical executable asset obtainable across sites. An external asset can satisfy O1 while leaving O2 unchanged. Do not sell an external shared file or variable renaming as eliminating all correlatability. First settle the observed-output goal, not an unmeasured ranking theory.

Practitioner question: can the current model-owned chrome/asset contract carry the selected implementation without introducing a second menu system? Pitfalls: CSP treatment changes with script delivery, event behavior/focus can regress, and altering an existing frozen version breaks reproducibility. Keep one behavior implementation and issue a new renderer version/freeze. No bulk rebuild of live sites.

Split: one renderer leaf after the behavior/output question is settled. Operations/proof: the real emitter, existing local Chromium menu test, two distinct site packages, then `bun .../freeze-renderer.ts` and the existing frozen-bundle fixture verification in the implementation worktree. Observe generated HTML and actual menu behavior for both packages. No provider or model session is needed for a purely deterministic emitter change. Current literal identity is proven; future browser/frozen output acceptance is the leaf's proof.

### G7. Targeted live dilutor repair: #624

Grounding: F8, `predeploy-dilutor-swap.ts::main`, `dilutor-opener.ts::loadSwapContext`, `admin-satellite-republish` baseline contract, and `satellite-network/runbook.md` limiting predeploy swap to never-deployed networks.

- **Q14:** What useful outcome is being delivered? O1: one targeted swap opener for citing deployed sites using the existing `dilutor_refresh` and deployed-baseline machinery. O2: only refuse the predeploy command before writing when its target has no eligible never-deployed sites. Recommend O1 for the reported blocked rebuild; O2 is a valid smaller alternative expressly present in the report, but leaves the live repair need open. Do not make network-wide cadence a disguised prerequisite.
- **Q15:** How does the targeted opener join existing update work? O1: append to a compatible open per-site cycle, keeping frozen/finished entries and existing ideas untouched. O2: require a fresh cycle and refuse a busy one. Choose based on the same baseline/cycle rules as republish, not a new competing live-state record. The exact mixed live/never-deployed case and duplicate invocation outcome must be specified.
- **Q16:** Does a bot challenge remain unverified? O1: keep current liveness judgment and replace the cited URL. O2: add a human-verified override with its own evidence/lifetime. Prefer O1 for this request: it fixes the missing repair producer without introducing a second liveness authority. Any changed refusal or override belongs on the needs sheet.

Pitfalls: withdrawing globally before discovering unsupported targets can poison untouched live content. Conversely, making every later failure roll back withdrawal would contradict the current intentionally persistent dead-URL record (`predeploy-dilutor-swap.test.ts::withdrawal`). Validate support/targets before the first write, then state what an accepted withdrawal means. Preserve candidate fit, per-site reuse caps, deployed snapshot baselines and approval/deploy semantics. A successful local rebuild alone does not publish repaired live content.

Split: one narrow repair leaf, reusing the existing selector and cycle producer. Scope excludes automatic migration/republication of existing networks. If O2 is chosen, a separate live-repair leaf remains necessary, not falsely closed by the refusal patch. No dependency on topic-theme-fit's open leaves established by the inspected code.

Operations/proof: existing local opener tests and `admin-satellite-republish/scripts/republish.ts --confirm` machinery on a synthetic deployed snapshot; existing update/rebuild commands on that scratch network. Liveness uses HTTP GET with manual redirects and `cf-mitigated` inspection, not browser verification. Cheapest external prerequisite is one recorded real response already held by the consumer, with headers/status/body needed by that detector and anonymized identifying data; then a loopback replay proves challenge handling. No live GET was made here. A later promised live deploy would add Cloudflare Workers operations and approval and should be excluded from this repair contract unless separately proven. Content-authoring judgment, if promised, needs an approved bounded recording, not merely fabricated output.

### G8. Lighthouse path parsing: #625

Grounding: F9, `lighthouse-floor.test.ts` and `verify-lighthouse-floor.js` output.

- **Q17:** What owns the log record boundary? O1: the current newline-delimited output, with the test capturing the rest of that line. O2: change production output to structured JSON. Recommend O1. The producer already emits the correct value; changing its interface is unnecessary scope.

Pitfall: whitespace is valid inside a filesystem path, but a newline terminates this particular log record. Preserve the real browser/Lighthouse assertion, rather than replacing it with a regex-only test.

Split: one tiny leaf. Operations/proof: the installed Node/Lighthouse CLI and local Chromium through the existing `test:lighthouse-floor` real-run case from a scratch checkout path containing a space. The smallest meaningful completion proof must reach that actual case. This map proved the parser boundary only. No public website or paid operation is necessary.

### G9. Replay test source isolation: #627

Grounding: F10, `satellite-live-replay-cases.test.ts`, `run-satellite-live-replay.ts::main`, `satellite-replay-consumer.ts::createReplayConsumer`.

- **Q18:** Which tree does the automated print-plan test use? O1: a controlled committed scratch source fixture/archive. O2: allow dirty source specifically for print-plan. Recommend O1: it removes ambient state from the test without weakening capture provenance. Keep the real dirty-tree refusal tested separately.

Practitioner question: does the test need an entire installed consumer and registry install to prove recorded research inputs, or can an existing prepared fixture reach that same deterministic planning code? Pitfalls: exporting only committed HEAD from the ambient repo can miss uncommitted code under test, while archiving dirty files can bind evidence to no commit. Do not mutate the operator's trust store during an offline test. Inspect whether print-plan needs trust at all before retaining that side effect.

Split: one leaf. Operations/proof: real `git archive`, local extraction, `bun install --frozen-lockfile` only if the chosen path still needs it, and `bun run-satellite-live-replay.ts --print-plan --evidence-dir <scratch>`. Cheapest proof runs the same test with a dirty unrelated caller file while retaining the source-clean guard for actual capture. Installs must use scratch caches if outside writes are prohibited. No `claude` session is needed to print a plan. Mapping failure reached the dirty guard before install/trust, not the successful downstream path.

### G10. Wrangler fixture interpreter: #630

Grounding: F13 and `deploy-core.test.ts::pathWithoutWrangler/writeWranglerWrapper`.

- **Q19:** How should the fixture invoke its interpreter while PATH contains a Wrangler decoy? O1: use the already running Bun executable's absolute path in its shim. O2: put Bun's directory back onto the stripped PATH. Recommend O1: it removes the fixture's Bun lookup dependency and works even when Bun and a real global Wrangler share a directory. Preserve the decoy proof that production resolves project-local Wrangler.

Pitfalls: correct quoting for spaces and Windows wrappers, preserving the original interpreter version, and accidentally weakening the decoy test by removing its marker/assertions. The unused `dirs` calculation is not a reason to broaden production changes.

Split: one small test-only leaf. Operations/proof: local Bun, shell/cmd wrapper and the existing fake Wrangler, with Cloudflare transport mocked. Cheapest real proof places the interpreter in a path with spaces and runs in an environment lacking a searchable `bun`; verify the decoy was not called. This host's `/usr/bin/bun` masks the reported failure, so a purpose-built scratch environment or a recorded affected-host run is still required before claiming that environment covered. No real Wrangler deploy or API call.

## Proposed split and ordering

- **D1:** Close the delivered failures #622 and #628 against the commits above after A's normal identity audit. Keep their proof limits visible. Do not create paid re-recording or registrar work merely to re-close already fixed code.
- **D2:** Route G1 first as the update/test path prerequisite in the session priorities. G2, G8, G9 and G10 are independent deterministic test repairs, not a serial chain. G5 is a separate change to check coverage, requiring its own block decision.
- **D3:** G3, G4, G6 and G7 are distinct runtime/policy outcomes. G3 and G4 share route assumptions to settle, but no existing code dependency requires one to wait for the other. G7 has the strongest reported late-run block. G6's footprint consequence remains unmeasured, so do not rank it as demonstrated production loss.
- **D4:** No new external-service authority is inferred. Remaining N1 money is not assigned to these new recordings by this map; token-unavailable N2 is not reopened. Any later retained real fixtures use N6 anonymization. Every added/removed refusal or newly blocking check needs the exact operator-owned needs-sheet record before handoff.

All factual conclusions above come from the named local source/tests or the supplied intake. No outside research was used and no model-knowledge claim about search ranking, bank fraud policy or native menu equivalence is asserted. The remaining questions are decisions or explicitly bounded proof gaps, not implementation facts.
