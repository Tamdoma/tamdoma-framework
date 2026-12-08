# Review B: cut-heavy-satellite

Date: 2026-12-07
Phase: check.review
Verdict: **fix**
Base: `efd22dd76cf0bd5ebb5bd8e65df269635f617055`
Reviewed head: `50d9a21e229ce536e302dbf6ec6e18e689b6a440`

## Scope and evidence

Read the brief, design, readiness, nomination script/output, caller table, leaf summary, worker report, affected documentation and the full changed-file list. `plan.md` and `implementation/report.md` do not exist. The available `implementation/leaf-summary.md` was read as evidence, not rejected for its filename. No peer review was read and no product or test file was changed.

The diff has 82 paths, 273 insertions and 41,935 deletions. Product imports from the stripped fixture module remain present, including the capture/weave imports, planning helpers, seedRun and trap. The renderer recorder remains for freeze-renderer. No AREA.md changed. No lesson line changed. No covered/live or paid operation was launched. No operator action is needed to address these findings, and no missing proof machinery was identified.

Read back these kept logs through `akrogon log`:

- `implementation/check-cheap-1796631523369-2814228.log`: recorded cheap verification is green. This does not exercise hooks:selftest.
- `implementation/check-final-lanes-1796631196762-2713875.log`: 146 seo, 81 render, 242 audit-unit and 287 arch-plan tests pass. This retained log contains summaries only, without the command or individual current timings.
- `implementation/check-area-arch-plan-final-1796630993320-2693161.log`: 287 pass, 0 fail, 38.41 seconds total. The earlier detailed render and network-text replacement logs are green as well. The final trailer-only commit does not change their code inputs.
- `implementation/check-review-dangling-callers-1796631649065-2846906.log`: review reproduction, exit 1, three failures caused by this leaf's runner deletion. Command below.
- `implementation/check-review-documented-spine-1796631780694-3013033.log`: documented fixture command returns 0 with empty stdout/stderr after its CLI was removed.
- The nominated verify-area-lanes first-leg log confirms the four pure font cases below take 0.12 ms, 0.02 ms, no printed duration, and 0.01 ms. It also confirms replan c10 ran and passed in 83.92 seconds.

Review reproduction (setup completed unchanged under the install lock):

```sh
akrogon run-check --name review-dangling-callers -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile" && bun test --isolate ./.claude/hooks/tests/prereq-fails-repair.test.ts ./.claude/hooks/tests/halt-signal.test.ts ./.claude/hooks/tests/scratch-root-inventory.test.ts --test-name-pattern "fixture filter with no matching case|run-fixtures.ts.*keeps no HALT|run-fixtures.ts does not expose"'
```

Receipt: `check review-dangling-callers: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/cut-heavy-satellite/implementation/check-review-dangling-callers-1796631649065-2846906.log`.

The filter selects only the three known readers, avoiding unrelated build/browser cases. No full merge suite was run. This red has a direct cause in the leaf diff, so it is not a known-red/base retry case.

## Fixes

### F1: Deleting the audit runner breaks surviving hook tests

Source: normal `hooks:selftest`, included in the repository verification scripts, still executes `prereq-fails-repair.test.ts:10`, `halt-signal.test.ts:90-95` and `scratch-root-inventory.test.ts:517-519`. They launch or read `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`, deleted by 7c3d44977e. The narrow run on the reviewed head fails all three with Module not found / ENOENT. `prereq-fails.test.ts:56` is a fourth surviving launch of the same deleted runner.

Consequence today: the normal hooks lane cannot pass after this cut. Criterion 7 specifically requires a run over every surviving tracked test that read deleted helpers/runners, and the caller table missed these real readers. Resolve all readers of the removed runner while preserving the chosen cut. Do not retain or restore the heavy runner merely to satisfy obsolete tests. Any necessary ownership change must be handled explicitly rather than assumed covered by the current four-folder scope.

### F2: Replacement placement violates the locked scope and no-new-file criterion

Source: commit 679afac53f adds `.claude/skills/dev-render-satellite/test/package-nav.test.ts` (89 lines), although criterion 5 says no new test file and criterion 4/design Only-catcher rule require replacements inside an existing wired file of this area. Commit 208ef303b5 also adds the P11 replacements to `_shared/libraries/network-text/network-text.test.ts`, outside the four owned areas; the design explicitly leaves `_shared` to cut-heavy-hooks-shared.

Consequence today: the submitted replacement design creates a new suite file and edits another leaf's test area despite the handoff's explicit boundaries. Keep the needed tiny cases in existing wired files inside the owned area. The packageNav trailer explains the behavioral gap but supplies neither an exception to the brief nor an existing-file placement. No design relaxation is requested.

### F3: The sole crash-recovery catcher is removed without the required fast replacement

Source: c1bcb5ce91 deletes `network-plan.test.ts`'s `replan c10` and `replan-kill-child.ts`. At the base, that case seeds real early-cycle records, kills a real plan writer at rename/choice-deletion/ledger boundaries, reruns the real planner, and compares the complete artifact set, hashes, completed entries and config hash. The current skill's Route plan / interrupted-replan instructions still promise this recovery to operators. The summary itself states there is no surviving catcher.

Consequence today: interrupted replans that lose or diverge recorded artifacts/ledger state no longer have an automatic catcher, contrary to criterion 4's data-loss only-catcher protection. The summary's decision that the recovery class was removed by design, and its statement that no data-loss outcome was found, ignore this documented recovery contract and the actual deleted case. The 5-second rule removes the exhaustive slow matrix, not the protection requirement. A must revisit this recorded classification using that evidence and select a fast replacement in a kept file, then prove it red under a relevant plant and green without it. This finding does not ask to keep the slow 31-process matrix.

### F4: Whole-file deletion removes four unrelated fast deterministic cases

Source: 3281da75ec deletes all of `chain-capture-font-gate.test.ts`. Its base lines 34-48 contain four direct `assessFontEvidence` calls over tiny objects, before the separate browser-boundary describe. They do not call the font fixture, boot a server, build a site or launch a browser. The land log confirms sub-millisecond execution where a duration is printed. The real consumer remains `capture-chain-evidence.ts:95,214`; no surviving `assessFontEvidence` test was found.

Consequence today: the real capture gate loses its small checks for decoded, applied and visibly used font evidence as collateral of deleting the browser cases. This contradicts design Leaf architecture (“Fast cases that build, boot and browse nothing are not judged again”) and standing-design's mixed-file deletion rule. Preserve those fast cases with browser stages/imports removed, and inspect the other mixed-file deletions for the same mistake. Do not recreate browser tests.

### F5: Kept cases still carry timeout overrides above 10000

Source: current tracked files include `about-titles-plan.test.ts:62,82` (120_000), `photo-gate-completion.test.ts:328,350,370,390,415,447,491` (300_000), `satellite-ledger-cli.test.ts:122,131,137,149,160` (30000/60000), and `body-binding.test.ts:471` (30000). These are actual case overrides, not merely subprocess timeouts or numeric fixtures.

Consequence today: these cases retain permission to run well beyond the per-case bound the cut requires. Criterion 3 and design Per-case timeouts require stripping every owned kept-case override above 10000, not only the two edited files. Audit all four folders, remove the remaining case overrides and retain a current lane run. The separate K2 runner/global lock remains the collapse leaf's work.

### F6: Nomination is incomplete and has no post-cut result

Source: `implementation/heavy-cases.json` is the only nomination output. It describes 70 test files from an intermediate tree, includes deleted source paths such as one-client-link-e2e-runner and chain capture suites, and does not enumerate deleted render files such as text-gate.test.ts as heavy cases. The final tree has 53 owned .test.ts files, versus 97 at the reviewed base. The script scans tokens and only one import level, restricted to paths inside its tracked test roots, without tracing product-script/spawn calls to their actual invocation or attributing each heavy call to its case. Several runner timings are explicitly unmeasured, while the Bun lane entries use summed old case timings rather than the required measured runner invocation.

Consequence today: criteria 1 and 6 cannot be verified from this artifact. There is no final nomination demonstrating that no recurring owned case/runner reaches heavy work, with the explicitly retained product recorder/helpers distinguished from test execution. Complete the per-case/transitive read and runner measurements, preserve the pre-cut evidence and record the after-cut nomination against the final revision. Do not launch retired heavy runners just to measure a deletion; cite their existing kept measurement where it exists and state any unavailable historical measurement explicitly.

### F7: Required planning and proof records are missing in substance

Source: neither `plan.md` nor `implementation/report.md` exists in the authoritative leaf. The alternative leaf summary lists green logs but no planned proof commands, no Gap decisions, no kept red-under-plant command/log for either replacement group, no named measured retained port-0 doubles, and no full deleted-case/replacement count required by criterion 8. The packageNav commit and summary assert a planted inversion was red, but there is no retained red output or invocation to inspect. The worker report supplies a green render lane, not those missing proofs.

Consequence today: B cannot audit the planner's choices or establish that all required replacement failures were demonstrated, and cannot check planned-command equivalence/current inputs. This is a material gap in criteria 1, 3, 4, 8 and 10, not a demand for a particular heading or filename. Restore the authoritative planning decisions/proof mapping and produce a report carrying the commands, revision and kept results for the required outcomes. Existing runners and test helpers can supply these records; no new proof machinery or paid run is needed. A owns the missing planning/model-choice record, while missing ordinary cases/captures/recordings follow B's repair split.

### F8: The documented fixture command now reports success without doing the documented work

Source: `docs/reference-index.md` links the surviving `test/fixture-network/README.md`. That README still describes the full real step table, its printed report and the executable Fixture spine command `bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`. The leaf deletes the CLI and most of that table but leaves these claims. The current documented invocation was run through run-check and exits 0 with empty stdout/stderr.

Consequence today: a developer following the live reference index receives a successful-looking command that runs none of the promised fixture checks. This is an affected documented contract of the criterion-2 runner cut. Update the surviving documentation/index description to the actual retained helper/recording role and remove the obsolete executable-spine instructions. Preserve capture/weave commands that remain real consumers.

Receipt: `check review-documented-spine: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/cut-heavy-satellite/implementation/check-review-documented-spine-1796631780694-3013033.log`.

## Test-Change audit

The complete trailers in `efd22dd76cf0bd5ebb5bd8e65df269635f617055..HEAD` follow below. Source rules used: brief criteria 2/3/4 and the locked design, not an operator-approved path ledger (none exists). All modified/deleted paths classified by src/test-files.ts have a covering trailer. Extra trailers naming files already removed on the base are harmless after the rebase. No added test file lacks a reason describing its gap, but the explicit new-file ban still makes its addition F2. Duplicate trailers for different changes in network-plan.test.ts do not by themselves change the verdict.

The blanket criterion-2 reasons cover the genuinely heavy deletions. They do not justify the unrelated pure cases in F4. The criterion-3 c10 reason contradicts the protected-risk requirement in F3. The outside-area replacement and added packageNav file are F2. The reduction of ledger stress iterations from 50 to 6 preserves the same interleaving assertions and both seed parities, and is consistent with the named slow-work cut. Timeout removals and on-demand cleanup have the stated brief source. Fixture/helper deletions have that same source, subject to the live-reader failure in F1.

- `50d9a21e22` Test-Change: .claude/skills/arch-plan-satellite-network/test/fixtures/one-client-link-e2e/body-generic.md cut-heavy-satellite criterion 2: fixture of the deleted one-client-link-e2e browser render test
- `50d9a21e22` Test-Change: .claude/skills/arch-plan-satellite-network/test/fixtures/one-client-link-e2e/body-home-client.md cut-heavy-satellite criterion 2: fixture of the deleted one-client-link-e2e browser render test
- `50d9a21e22` Test-Change: .claude/skills/arch-plan-satellite-network/test/fixtures/one-client-link-e2e/body-review.md cut-heavy-satellite criterion 2: fixture of the deleted one-client-link-e2e browser render test
- `50d9a21e22` Test-Change: .claude/skills/arch-plan-satellite-network/test/fixtures/one-client-link-e2e/client-anchor-text.json cut-heavy-satellite criterion 2: fixture of the deleted one-client-link-e2e browser render test
- `923e068d1a` Test-Change: .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts cut-heavy-satellite criterion 2: network trap restored; the runner core stays stripped
- `679afac53f` Test-Change: .claude/skills/dev-render-satellite/test/package-nav.test.ts cut-heavy-satellite criterion 2: fast in-process replacement for the deleted site-nav-routes render proof
- `5a74ae2baa` Test-Change: .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts cut-heavy-satellite criterion 2: runner core stripped; capture-needed exports kept for product callers
- `5a74ae2baa` Test-Change: .claude/workspaces/seo/satellite-network/test/satellite-ledger-concurrency.test.ts cut-heavy-satellite criterion 3: reduced spawn-round iterations 50 to 6, same wrong outcome
- `5a74ae2baa` Test-Change: .claude/hooks/tests/verify-on-demand.txt cut-heavy-satellite criterion 2: entries of deleted files removed
- `3281da75ec` Test-Change: .claude/workspaces/seo/satellite-network/test/chain-capture-private-browser.test.ts cut-heavy-satellite criterion 2: deleted real-capture browser suite
- `3281da75ec` Test-Change: .claude/workspaces/seo/satellite-network/test/chain-capture-font-gate.test.ts cut-heavy-satellite criterion 2: deleted browser font-gate suite
- `3281da75ec` Test-Change: .claude/workspaces/seo/satellite-network/test/chain-capture-refresh.test.ts cut-heavy-satellite criterion 2: deleted recapture suite
- `3281da75ec` Test-Change: .claude/workspaces/seo/satellite-network/test/chain-recorded-audit.test.ts cut-heavy-satellite criterion 2: deleted chain audit replay over real builds
- `3281da75ec` Test-Change: .claude/workspaces/seo/satellite-network/test/chain-evidence.test.ts cut-heavy-satellite criterion 2: deleted live capture-plan suite
- `3281da75ec` Test-Change: .claude/workspaces/seo/satellite-network/test/chain-evidence-replay.test.ts cut-heavy-satellite criterion 2: deleted recorded audit replay
- `3281da75ec` Test-Change: .claude/workspaces/seo/satellite-network/test/site-design-chain.test.ts cut-heavy-satellite criterion 2: deleted whole-site chain render suite
- `3281da75ec` Test-Change: .claude/workspaces/seo/satellite-network/test/site-nav-routes.test.ts cut-heavy-satellite criterion 2: deleted whole-site chain render suite
- `3281da75ec` Test-Change: .claude/workspaces/seo/satellite-network/test/run-fixture-network.test.ts cut-heavy-satellite criterion 2: deleted runner-core test of the stripped fixture runner
- `3281da75ec` Test-Change: .claude/workspaces/seo/satellite-network/test/phases-run-fixture-network.test.ts cut-heavy-satellite criterion 2: deleted phase-selector test of the stripped fixture runner
- `3281da75ec` Test-Change: .claude/workspaces/seo/satellite-network/test/chain-timeout.test.ts cut-heavy-satellite criterion 2: deleted scaffolding tests of the deleted chain-test harness
- `3281da75ec` Test-Change: .claude/workspaces/seo/satellite-network/test/chain-test.ts cut-heavy-satellite criterion 2: orphaned subprocess test harness, all readers deleted
- `3281da75ec` Test-Change: .claude/workspaces/seo/satellite-network/test/chain-font-fixture.ts cut-heavy-satellite criterion 2: orphaned fixture helper of the deleted capture suites
- `3281da75ec` Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/phases/phases.ts cut-heavy-satellite criterion 2: runner-only phase modules
- `3281da75ec` Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/phases/negative-suite.ts cut-heavy-satellite criterion 2: runner-only phase modules
- `3281da75ec` Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/phases/phase-lib.ts cut-heavy-satellite criterion 2: runner-only phase modules
- `3281da75ec` Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/phases/boundary-test.ts cut-heavy-satellite criterion 2: runner-only phase modules
- `3281da75ec` Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/phases/chain-negative.ts cut-heavy-satellite criterion 2: runner-only phase modules
- `3281da75ec` Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/phases/contract-test.ts cut-heavy-satellite criterion 2: runner-only phase modules
- `3281da75ec` Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/phases/pools-test.ts cut-heavy-satellite criterion 2: runner-only phase modules
- `3281da75ec` Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/phases/rendered-pairs-test.ts cut-heavy-satellite criterion 2: runner-only phase modules
- `3281da75ec` Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/phases/working-title-test.ts cut-heavy-satellite criterion 2: runner-only phase modules
- `3281da75ec` Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/tools/record-model-artifacts.ts cut-heavy-satellite criterion 2: runner-only recording tool
- `c1bcb5ce91` Test-Change: .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts cut-heavy-satellite criterion 3: deleted 5 s case, no surviving catcher, class removed by design
- `c1bcb5ce91` Test-Change: .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts cut-heavy-satellite criterion 3: stripped timeout override
- `c1bcb5ce91` Test-Change: .claude/skills/arch-plan-satellite-network/test/replan-kill-child.ts cut-heavy-satellite criterion 2: deleted build/boot/browser suite
- `c1bcb5ce91` Test-Change: .claude/skills/arch-plan-satellite-network/test/appended-page-records-e2e.test.ts cut-heavy-satellite criterion 3: stripped timeout override
- `b6ffc243bf` Test-Change: .claude/skills/arch-plan-satellite-network/test/one-client-link-e2e.test.ts cut-heavy-satellite criterion 2: deleted build/boot/browser suite
- `b6ffc243bf` Test-Change: .claude/skills/arch-plan-satellite-network/test/one-client-link-e2e-runner.ts cut-heavy-satellite criterion 2: deleted build/boot/browser suite
- `eee59f4f64` Test-Change: .claude/skills/dev-render-satellite/test/render-fixture-run.ts cut-heavy-satellite criterion 2: deleted build/boot/browser suite
- `eee59f4f64` Test-Change: .claude/skills/dev-render-satellite/test/photo-fixtures.ts cut-heavy-satellite criterion 2: deleted build/boot/browser suite
- `eee59f4f64` Test-Change: .claude/skills/dev-render-satellite/test/favicon-draw.ts cut-heavy-satellite criterion 2: deleted build/boot/browser suite
- `eee59f4f64` Test-Change: .claude/skills/dev-render-satellite/test/text-gate-fixture.ts cut-heavy-satellite criterion 2: deleted build/boot/browser suite
- `eee59f4f64` Test-Change: .claude/skills/dev-render-satellite/test/fixtures/photos/large-1600.jpg cut-heavy-satellite criterion 2: deleted build/boot/browser suite
- `eee59f4f64` Test-Change: .claude/skills/dev-render-satellite/test/fixtures/photos/small-500.jpg cut-heavy-satellite criterion 2: deleted build/boot/browser suite
- `d4a69ef57c` Test-Change: .claude/skills/dev-render-satellite/test/run-render-sites.test.ts cut-heavy-satellite criterion 2: deleted build/boot/browser suite
- `d4a69ef57c` Test-Change: .claude/skills/dev-render-satellite/test/favicon-e2e.test.ts cut-heavy-satellite criterion 2: deleted build/boot/browser suite
- `d4a69ef57c` Test-Change: .claude/skills/dev-render-satellite/test/fixture-once.test.ts cut-heavy-satellite criterion 2: deleted build/boot/browser suite
- `d4a69ef57c` Test-Change: .claude/skills/dev-render-satellite/test/operator-photos-e2e.test.ts cut-heavy-satellite criterion 2: deleted build/boot/browser suite
- `d4a69ef57c` Test-Change: .claude/skills/dev-render-satellite/test/dilutor-liveness-prepass.test.ts cut-heavy-satellite criterion 2: deleted build/boot/browser suite
- `d4a69ef57c` Test-Change: .claude/skills/dev-render-satellite/test/jsonld-slot-fill.test.ts cut-heavy-satellite criterion 2: deleted build/boot/browser suite
- `d4a69ef57c` Test-Change: .claude/skills/dev-render-satellite/test/site-address-binding.test.ts cut-heavy-satellite criterion 2: deleted build/boot/browser suite
- `d4a69ef57c` Test-Change: .claude/skills/dev-render-satellite/test/site-package-render.test.ts cut-heavy-satellite criterion 2: deleted build/boot/browser suite
- `d4a69ef57c` Test-Change: .claude/skills/dev-render-satellite/test/photo-gate.test.ts cut-heavy-satellite criterion 2: deleted build/boot/browser suite
- `d4a69ef57c` Test-Change: .claude/skills/dev-render-satellite/test/new-pooled-refusal.test.ts cut-heavy-satellite criterion 2: deleted build/boot/browser suite
- `d4a69ef57c` Test-Change: .claude/skills/dev-render-satellite/test/frozen-contact-package.test.ts cut-heavy-satellite criterion 2: deleted build/boot/browser suite
- `d4a69ef57c` Test-Change: .claude/skills/dev-render-satellite/test/render-frozen-titles.test.ts cut-heavy-satellite criterion 2: deleted build/boot/browser suite
- `d4a69ef57c` Test-Change: .claude/skills/dev-render-satellite/test/render-frozen-tight-list.test.ts cut-heavy-satellite criterion 2: deleted build/boot/browser suite
- `d4a69ef57c` Test-Change: .claude/skills/dev-render-satellite/test/render-frozen-nav.test.ts cut-heavy-satellite criterion 2: deleted build/boot/browser suite
- `d4a69ef57c` Test-Change: .claude/skills/dev-render-satellite/test/renderer-pair-release.test.ts cut-heavy-satellite criterion 2: deleted build/boot/browser suite
- `d4a69ef57c` Test-Change: .claude/skills/dev-render-satellite/test/package-freeze.test.ts cut-heavy-satellite criterion 2: deleted build/boot/browser suite
- `d4a69ef57c` Test-Change: .claude/skills/dev-render-satellite/test/package-nav-groups.test.ts cut-heavy-satellite criterion 2: deleted build/boot/browser suite
- `d4a69ef57c` Test-Change: .claude/skills/dev-render-satellite/test/persona-bounds.test.ts cut-heavy-satellite criterion 2: deleted build/boot/browser suite
- `d4a69ef57c` Test-Change: .claude/skills/dev-render-satellite/test/local-qa-answer-attribution.test.ts cut-heavy-satellite criterion 2: deleted build/boot/browser suite
- `d4a69ef57c` Test-Change: .claude/skills/dev-render-satellite/test/package-desktop-nav.test.ts cut-heavy-satellite criterion 2: deleted build/boot/browser suite
- `d4a69ef57c` Test-Change: .claude/skills/dev-render-satellite/test/package-menu.test.ts cut-heavy-satellite criterion 2: deleted build/boot/browser suite
- `d4a69ef57c` Test-Change: .claude/skills/dev-render-satellite/test/package-scriptless-menu.test.ts cut-heavy-satellite criterion 2: deleted build/boot/browser suite
- `d4a69ef57c` Test-Change: .claude/skills/dev-render-satellite/test/menu-photo-release.test.ts cut-heavy-satellite criterion 2: deleted build/boot/browser suite
- `d4a69ef57c` Test-Change: .claude/skills/dev-render-satellite/test/link-states-stylesheet.test.ts cut-heavy-satellite criterion 2: deleted build/boot/browser suite
- `d4a69ef57c` Test-Change: .claude/skills/dev-render-satellite/test/photo-display-bound.test.ts cut-heavy-satellite criterion 2: deleted build/boot/browser suite
- `d4a69ef57c` Test-Change: .claude/skills/dev-render-satellite/test/page-measure-case-browser.test.ts cut-heavy-satellite criterion 2: deleted build/boot/browser suite
- `d4a69ef57c` Test-Change: .claude/skills/dev-render-satellite/test/home-display-render.test.ts cut-heavy-satellite criterion 2: deleted build/boot/browser suite
- `d4a69ef57c` Test-Change: .claude/skills/dev-render-satellite/test/package-output-signatures.test.ts cut-heavy-satellite criterion 2: deleted build/boot/browser suite
- `d4a69ef57c` Test-Change: .claude/skills/dev-render-satellite/test/home-display-freshness.test.ts cut-heavy-satellite criterion 2: deleted build/boot/browser suite
- `d4a69ef57c` Test-Change: .claude/skills/dev-render-satellite/test/site-dist-client-link.test.ts cut-heavy-satellite criterion 2: deleted build/boot/browser suite
- `d4a69ef57c` Test-Change: .claude/skills/dev-render-satellite/test/site-dist-frontmatter.test.ts cut-heavy-satellite criterion 2: deleted build/boot/browser suite
- `d4a69ef57c` Test-Change: .claude/skills/dev-render-satellite/test/site-dist-photos.test.ts cut-heavy-satellite criterion 2: deleted build/boot/browser suite
- `d4a69ef57c` Test-Change: .claude/skills/dev-render-satellite/test/text-gate.test.ts cut-heavy-satellite criterion 2: deleted build/boot/browser suite
- `7c3d44977e` Test-Change: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts cut-heavy-satellite criterion 2: deleted capture/build runner
- `7c3d44977e` Test-Change: .claude/skills/test-audit-satellite-network/test/transient-fs.ts cut-heavy-satellite criterion 2: deleted capture/build runner
- `7c3d44977e` Test-Change: .claude/skills/test-audit-satellite-network/test/transient-fs.test.ts cut-heavy-satellite criterion 2: deleted capture/build runner
- `7c3d44977e` Test-Change: .claude/skills/test-audit-satellite-network/test/asserters/byte-identical.ts cut-heavy-satellite criterion 2: deleted capture/build runner
- `7c3d44977e` Test-Change: .claude/skills/test-audit-satellite-network/test/fixtures/cross-leaf-enum-inventory.json cut-heavy-satellite criterion 2: deleted capture/build runner
- `7c3d44977e` Test-Change: .claude/skills/test-audit-satellite-network/test/fixtures/lighthouse-12.8.2-noindex.json cut-heavy-satellite criterion 2: deleted capture/build runner
- `208ef303b5` Test-Change: .claude/skills/_shared/libraries/network-text/network-text.test.ts cut-heavy-satellite criterion 4: P11 replacement for the deleted text-gate build suite

## Routing

No Nits or Operator actions. Verdict is fix. Request check.repair because multiple Fixes are within B's ordinary proof/expectation/docs repair scope. F3's recorded model choice and the missing plan choices in F7 need A under the recorded-choice exception. B routes every Fix before editing and resolves the remaining ownership restrictions under the skill's repair rules. There is no basis for a failed stop: the needed runner and temp-fixture tools already exist, and none of these findings requires another leaf's unmerged implementation to run a proof.

## Actual phase result

The requested `akrogon phase cut-heavy-satellite check.repair --slot B --verdict fix` returned exit 1: `Illegal move check.repair -> check.repair`. A fresh status read confirms this exact head was already moved from check.review to merge at 08:20:36 UTC, then from merge to check.repair at 08:24:42 UTC after red run `d1e72afe-ec68-49f3-beab-33c70444fa5a`. The command therefore did not record this review verdict or make a new transition. The leaf remains check.repair with these eight findings saved for its repair pass. No state was manually changed and no repair was attempted in this check.review turn.

## 2026-12-07 check.repair: routing before edits

Incoming merge exit: red. Run: `d1e72afe-ec68-49f3-beab-33c70444fa5a`. Rejected top/current starting head: `50d9a21e229ce536e302dbf6ec6e18e689b6a440`. The prompt supplies no refusal, base or base_verdict fields. The kept merge row records patch_base `efd22dd76cf0bd5ebb5bd8e65df269635f617055`.

Read the full 24,275-line merge log through `akrogon log`: `implementation/check-verify-1796631876045-2841878.log`. It ends by the runner's verdict, with exactly four failing titles, all in hooks:selftest and all referencing the audit run-fixtures.ts deleted in this leaf. These are F1's three reproduced failures and its fourth reader prereq-fails.test.ts. This is leaf-caused, not a main red or an inconsistent run. The review's kept narrow red on the same head already proves three of the four. The land log proves the fourth. No full-suite retry or known-red run is warranted.

B will repair F4's four removed pure font cases, F5's remaining case timeout overrides, and F8's affected fixture documentation. Product code stays unchanged. B will also preserve the ordinary red-under-plant recordings missing in F7 using the existing Bun runner and scratch worktree, without adding cases for those recordings.

### Handed to A

- F1: resolving obsolete hook cases requires case deletion and a decision about the locked four-folder ownership boundary. B's correction rule forbids deleting cases, and no corrected outcome of those removed-runner cases remains to assert. Preserve the runner cut and resolve the four actual callers, with the narrow run red on the rejected head and green after repair.
- F2: recorded replacement-placement choices did not weigh the explicit existing-file/owned-area requirements. Redo those choices and move the same coverage into existing owned wired files. No case should be lost and no new suite file should remain in the final diff.
- F3: recorded risk classification must be redone against the actual crash-recovery case and the documented interrupted-replan promise, then supply the required fast coverage. Recorded-model-choice exception.
- F6: redo the recorded nomination/classification after following actual calls, rather than tokens/imports alone, and complete its before/after record. The missing input is the full base-to-final owned-case inventory and transitive call trace. Recorded-model-choice exception. Existing Bun/run-check and temp-root helpers suffice, so this is not missing proof machinery.
- F7 (planning/report decisions): restore the missing authoritative plan/Gap decisions and its proof mapping, and reconcile final counts, retained mocks and final nomination after the above decisions. Recorded-model-choice exception. B supplies the ordinary plant recordings and its own repair evidence below.

No operator actions. No missing machinery or dependency on another leaf's unmerged implementation was found.

## 2026-12-07 check.repair: completed B work

Starting head: `50d9a21e229ce536e302dbf6ec6e18e689b6a440`.
Handed-off head: `cb196fb567d6cbb3930f836487ae0ee9220399fd`.
Base unchanged: `efd22dd76cf0bd5ebb5bd8e65df269635f617055`.

F4's four original pure font cases are restored in `b47ed070b4022bf4aeba1565086ba0aaca6a556e`. Only the tiny cases and their needed imports remain; no browser fixture, server, heavy stage or product edit was restored. Their assertions are byte-for-byte the original assertions. A still audits other mixed-file classifications under F6.

F5 is repaired in `cb196fb567d6cbb3930f836487ae0ee9220399fd`. The same AST scan found 18 oversized literal case overrides before, zero after, with the same 632 static test registrations in 54 files. Removed overrides from about-titles-plan (2), photo-gate-completion (7), body-binding (1), rework-content-review (1), satellite-ledger-cli (5), and topic-ownership-fixtures (2). The values were 30000, 60000, 120000 and 300000; the new value is the runner default. No cases or assertions changed. Removed body-binding's now-inaccurate comment justifying its old budget. Hook and subprocess limits were left alone. This is a command/configuration correction against the explicit criterion-3 bound, with before/after evidence and actual unchanged cases passing, not a product expectation correction.

F8 is repaired in `f7e99bd0954f0e603c8f1ca0c5f0429743ca28b0`. Before: “Step table (buildSteps() order; report prints kind/run per step)” and the executable “Fixture spine” command. After: “The module has no CLI runner: invoking it directly performs no checks and prints no report.” Removed the deleted full-run stage claims, described the six retained stage descriptions and helper consumers, and corrected the reference index. All named capture/weave entry points still exist. The README trailer cites F8/criterion 2 and the review's actual empty successful CLI invocation. No new docs test was added.

### Kept proof receipts

Every log below was read back with `akrogon log`. Setup ran first under the repository install lock and reported no dependency changes. No credentials were opened, outside calls made or paid sessions started.

- `check repair-font-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/cut-heavy-satellite/implementation/check-repair-font-green-1796632063894-3084936.log`. Command: `akrogon run-check --name repair-font-green -- bun test --isolate ./.claude/workspaces/seo/satellite-network/test/chain-capture-font-gate.test.ts`. Result: 4 pass, 0 fail, 4 expects, 467 ms whole file.
- `check repair-font-plant-argv: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/cut-heavy-satellite/implementation/check-repair-font-plant-argv-1796632103664-3093398.log`. Detached scratch worktree at the pre-repair head, with the restored test copied in and the actual assessFontEvidence result inverted: valid loaded/used evidence returns an error, all other evidence returns no violations. The same Bun command executes all four original cases: 0 pass, 4 fail, 4 expects. Scratch removal completed in finally, and the temp root's absence was read back.
- `check repair-timeout-before: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/cut-heavy-satellite/implementation/check-repair-timeout-before-1796632146929-3108617.log`: 18 violations.
- `check repair-timeout-after: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/cut-heavy-satellite/implementation/check-repair-timeout-after-1796632176986-3119608.log`: zero violations, same registrations.
- `check repair-area-lanes: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/cut-heavy-satellite/implementation/check-repair-area-lanes-1796632237849-3122250.log`. Exact command: `akrogon run-check --name repair-area-lanes -- bun run --sequential --no-exit-on-error test:satellite-network test:render-satellite test:audit-satellite-network:unit test:satellite-network-plan`. Results: seo 150 pass (11.65 s total), render 81 pass (2.56 s), audit-unit 242 pass (446 ms), arch-plan 287 pass (37.85 s). Every case is below 5 s; slowest is the ledger interleaving case at 2329.60 ms. These are aggregate lane times, not individual case times. All 760 cases pass. The run exercises the actual timeout changes. No filters, skips, runner/config edits or case removal were introduced. The later commit contains exactly the tested edits.
- `check repair-replacements-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/cut-heavy-satellite/implementation/check-repair-replacements-green-1796632242205-3142395.log`. Exact command: `akrogon run-check --name repair-replacements-green -- bun test --isolate ./.claude/skills/dev-render-satellite/test/package-nav.test.ts ./.claude/skills/_shared/libraries/network-text/network-text.test.ts`. Result: 27 pass, 0 fail, 262 ms.
- `check repair-replacements-plant: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/cut-heavy-satellite/implementation/check-repair-replacements-plant-1796632254685-3143121.log`. Detached scratch at `f7e99bd0954f0e603c8f1ca0c5f0429743ca28b0`; actual packageNav ancestor membership inverted (`selected.has` to `!selected.has`), and actual gateNetworkText return changed to discard inputFailures and repeatGroups. The same unfiltered 27-case Bun command runs in that worktree. Two navigation cases and all three gate-routing replacements fail, the other 22 pass, total 256 ms. No tests were rewritten or mocked. Both product changes exist only in the scratch worktree. Cleanup removed the worktree and confirmed its temp root absent.

The initial `repair-font-plant` log ending `1796632086249-3087098.log` is discarded evidence: run-check does not forward the here-document to python, so it executed no proof and the log is empty. The corrected argv-based invocation above contains the actual four failures and cleanup. All invocations printed a completed check line; there are no abandoned captures in this pass.

### Timeout command retained for replay

The before and after commands differ only in run-check label. They validate an explicit numeric contract using the installed TypeScript parser, rather than matching prose. The scan is not added to the suite.

```sh
akrogon run-check --name repair-timeout-after -- bun -e 'import ts from "typescript";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
const roots = [".claude/skills/dev-render-satellite/", ".claude/workspaces/seo/satellite-network/", ".claude/skills/test-audit-satellite-network/", ".claude/skills/arch-plan-satellite-network/"];
const files = execFileSync("git", ["ls-files", "--", ...roots], {encoding:"utf8"}).trim().split("\n").filter(path => /\.(test|spec)\.[cm]?[jt]sx?$/.test(path));
const violations = [];
let cases = 0;
for (const path of files) {
 const source = ts.createSourceFile(path, readFileSync(path,"utf8"), ts.ScriptTarget.Latest, true);
 const visit = node => {
  if (ts.isCallExpression(node) && /^(test|it)(\.[a-zA-Z]+)*$/.test(node.expression.getText(source))) {
   cases++;
   for (const arg of node.arguments) {
    const values = ts.isNumericLiteral(arg) ? [arg] : ts.isObjectLiteralExpression(arg) ? arg.properties.filter(property => ts.isPropertyAssignment(property) && property.name.getText(source) === "timeout" && ts.isNumericLiteral(property.initializer)).map(property => property.initializer) : [];
    for (const value of values) {
     const milliseconds = Number(value.text);
     if (milliseconds > 10000) violations.push({path, line: source.getLineAndCharacterOfPosition(value.getStart(source)).line + 1, milliseconds});
    }
   }
  }
  ts.forEachChild(node, visit);
 };
 visit(source);
}
console.log(JSON.stringify({files:files.length,cases,violations},null,2));
process.exitCode = violations.length === 0 ? 0 : 1;
'
```

### Narrow command A must run for the merge red

The retained land output is red on the rejected head and names all four missing-runner cases. After repairing F1, run the four complete surviving hook files, rather than the merge suite:

```sh
akrogon run-check --name repair-audit-callers -- bun test --isolate ./.claude/hooks/tests/prereq-fails-repair.test.ts ./.claude/hooks/tests/prereq-fails.test.ts ./.claude/hooks/tests/halt-signal.test.ts ./.claude/hooks/tests/scratch-root-inventory.test.ts
```

Record that run's head/base, exact command and green result in implementation/report.md. The required correction record must explain any removed obsolete case against the actual deleted runner, without silently filtering or accepting module-load errors.

### Handoff status

F4 (the four concrete pure cases), F5 and F8 are repaired. F7's ordinary replacement plant recordings are supplied. F1, F2, F3, F6 and F7's missing planning/final report decisions remain with A under the Handed to A list above. The new implementation/report.md records this pass without inventing the missing original plan or claiming the whole leaf complete.

The working tree is clean. Each repair has its own commit with its applicable Test-Change trailers. The repair range has no whitespace errors. No scratch worktree or temporary script remains. No Nits or Operator actions were added. Moving to check.fix requires no akrogon verify run, and the full merge suite remains owned by land.
