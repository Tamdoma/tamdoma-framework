# Review B: cut-heavy-hooks-shared

Date: 2026-12-07. Phase: check.review. Verdict: **fix**.

Base: `7823fe226283014ab4005c83e64c4ffd63bda8f0`.
Reviewed head: `58c03a89e2cc19800298c440ffe8e2767b8693b5`.
Reviewed the brief, design, plan including gap decisions, implementation report, nomination artifacts, branch diff, live callers, documentation and kept logs. No peer review was read. No branch file was edited and no commit was made.

## Fixes

### F1 — Owned on-demand browser tests and browser self-test mode remain

**Source and trace:** `.claude/hooks/tests/verify-on-demand.txt:58` still lists `.claude/skills/dev-lens-connector/test/selection-rendered.test.ts`. Its test stages an HTML artifact, then at `:26` executes the real `test-audit-design-impeccable/kit/scripts/review-variants.mjs` CLI. That CLI reaches `run()`'s default `launchIsolatedBrowser()` at `review-variants.mjs:221`, followed by capture and CDP operations. `page-measure.mjs:1329-1349` resolves and launches a real Chrome-family browser. No stub or injected browser is supplied by the test. This file is explicitly named in the design's heavy-work list, yet the nomination calls it `fast-postcut` with zero hits.

The same on-demand inventory still lists `review-variants.mjs` at `:92`. Its `--self-test` branch calls `selfTest()` at `:794`, which launches a browser at `:754` and runs the browser case set. The design explicitly requires a production script's heavy `--self-test` mode to go while its product path stays.

Two more owned browser specs remain tracked under `_shared/subroutines/validation/fixtures/formspark/`: `formspark.spec.ts` uses Playwright's page fixture and the `fixture-server.mjs` child server, and `upload.spec.ts` imports Playwright at `:8`, spawns `upload-serve.mjs` at `:74`, then drives pages. The live `.claude/skills/AREA.md` documents their ad-hoc Playwright command. These are test specs, not production modules bearing a `.spec.ts` name.

**Consequence today:** the documented on-demand commands still launch browsers and child fixture servers after a leaf whose required outcome removes those recurring tests. A green run of the 13 selected on-demand files does not cover these surviving entries.

**Hits:** brief criteria 2 and 6, design Leaf architecture / What counts as heavy / Wiring. Delete or reduce these owned test paths and the heavy self-test mode, apply the only-catcher rule, remove their dead on-demand entries, and sweep only their unread helpers/fixtures. Keep the product browser functions.

### F2 — The nomination does not provide the required inventory or call evidence

**Source and trace:** `implementation/nominate-heavy.ts:53-64` recognizes test-name suffixes only. It omits `*.fixtures.ts`, custom runners such as `admin-factory-update/test/run-fixtures.ts`, the Formspark specs outside a `/test/` directory, and even the workflow `.spec.mjs` files its condition excludes at `:56`. The artifact's `runner_times` is a table of parsed land-log lanes, not a read of every owned runner and its calls. The original `VERDICTS` table is empty. At `:358-375`, nominate mode consequently writes every file as `fast` and discards all call evidence, retaining only `scan_raw_hits` counts. The saved pre-cut JSON has **644 files, 262 files with raw hits, and zero files with any `heavy` evidence**. Its validation thus validates no primitive line references.

Post-cut mode at `:339-345` skips product scripts in the closure, although the criterion explicitly includes calls through spawned product scripts. Its spawn resolver also misses the real `join(repo, '.claude/skills/.../review-variants.mjs')` path in F1. The post-cut JSON has 41 hit files, and labels the actual browser-driving lens test `fast-postcut`. This is a demonstrated false negative, not a request for a more elaborate static analyzer. Manual source-following and recorded decisions can supply the inventory without building machinery.

**Consequence today:** the claimed complete read and clean post-cut proof cannot establish criteria 1/6 and has already missed F1. The current report also names no surviving port-0 mock doubles with their measured times, as criterion 2 requires. Counts and uncovered lists derived from this incomplete ownership set must be reconciled before using them as criterion 8 evidence.

**Hits:** brief criteria 1, 2, 6 and the dependent accounting in 8. Repair the existing one-shot artifact and record the actual source-to-call edges, runner coverage, manual false-positive decisions and mock-double times. Re-run its validation/post-cut observation and update the report. No permanent guard or new test file is requested.

### F3 — The factory-update runner still exceeds the required 5-second bound

**Source and trace:** the real `test:factory-update` command invokes `admin-factory-update/test/run-fixtures.ts`, which sequentially imports all remaining 62 fixture files. The implementation report at line 22 and its accounting table report **23.5 seconds wall** after the cut. The final D3 log confirms that this runner still executes the 62 fixtures (`62 passed, 0 skipped, 0 failed`, line 625), but records no per-runner elapsed measurement for that invocation. The earlier factory timing log is pre-cut (`TOTAL 96.8s over 71 fixtures`) and cannot prove the final runner.

**Consequence today:** making each individual fixture small has not met the separate required outcome for the named custom runner. The report's per-case-only interpretation does not weigh the brief's explicit words “case or runner” or the design's explicit treatment of this runner and slow spines. This is a criterion contradiction, not a preference for a different timing interpretation.

**Hits:** brief criteria 1 and 3, design Scoped verify Q1 and Spines, plan C3. Reduce the remaining work of this owned runner and retain the required post-cut timing. Do not silently drop “runner” from the acceptance rule. A change to that locked outcome belongs to A rather than a reviewer waiver.

### F4 — The newly committed build recordings have no capture command or kept capture run

**Source and trace:** the diff adds `fixtures/schema-spine/recorded-build/`, `recorded-build-404/`, `fixtures/csp-spine/recorded-build/` and `fixtures/composition-spine/recorded-build/`. The spines now trust these bytes in place of executing their removed build stages. The build records supply dates and build identities, but neither a capture command nor a source revision identifying the capture inputs. No capture provenance file is added. The report says these were captured from the prior staging, but quotes no capture invocation, `check` line or build output. Its named runs are nomination, plants, timing, lanes, setup and cheap. D5's claim that implementation builds nothing cannot account for newly captured build output.

**Consequence today:** a maintainer cannot recover the recording's capture procedure or verify that the bytes replacing the live stages came from the asserted staging. Existing model-recording stamps in earlier stages do not identify these new build captures.

**Hits:** standing-design recorded-output line and build-run line, design Fixtures and recordings stamp rule, criteria 2/5's recorded-input proof. Recover and cite the original capture command, input revision/date and kept output in the report and recording provenance. If that evidence does not exist, obtain the missing one-time recording through existing tools in repair. Do not hand-patch recordings, add a recurring build test or retain a new test file.

### F5 — The risk audit does not account for the deleted foreign-lock data-loss catcher

**Source and trace:** the leaf deletes `hook-state.test.ts`'s `writeHookState aborts when lock held by another PID` test (base lines 596-620, now the empty section at head `:595`). It asserted three distinct outcomes: the write throws, the saved state is unchanged, and the foreign lock remains owned. The production path is still `hook-state-core.ts:1089-1124`: a real writer that cannot acquire the state lock must throw before persistence and before releasing a foreign lock. The surviving tests in this file exercise concurrent successful writes and stale-lock reclamation, which do not exercise failed acquisition. The report lists this deletion only as a 5-second cut. Its only-catcher table names neither a surviving catcher for this failure nor a fast replacement/plant.

**Consequence today:** the recorded risk audit cannot show that this removal preserves the data-loss protection required by criterion 4. In a real contended state write, ignoring failed acquisition can overwrite state or release another writer's lock. The runtime being 5 seconds permits cutting the slow test but does not waive the only-catcher obligation.

**Hits:** brief criterion 4 and design Only-catcher rule (data loss). Name the surviving case that catches the same failed-acquisition outcome and its evidence, or provide the required fast replacement in an existing wired file with green and planted-red evidence. Apply the same risk read to the other slow protection deletions rather than treating elapsed time as their complete risk verdict.

## Gap decisions and scope

D1's older full first-leg land log is reasonable because heavy-out removed the relevant targets from the literal latest run. D2's reuse of measured lane observations can avoid paying for redundant runs, but it does not excuse missing owned runners or missing call evidence (F2/F3). D3's owned-only run is a sensible scope for this cross-cutting leaf, but the chosen files and recorded measurements must cover the owned outcome (F1-F3). D4's existing-file replacement hosts and D6's artifact names meet the brief. D5 avoids a farewell full-suite build, but does not remove capture provenance requirements for the new build recordings (F4).

No new test file was added. The eight hook-guard exclusions are byte-unchanged. No lane line was changed. The reduced spines use recorded bytes, and media-intake's build blocks are removed while its publisher stages remain. The form-delivery extraction preserves the prior settle logic on inspection. Its three replacement cases name wrong outcomes and use small observations. The plant makes two cases red by removing the in-flight/freshness condition. The recovery plant is causally relevant: dropping `--staged` leaves the index unrestored, while the existing recovery fixture remains green on head. P9 and P10's named surviving cases remain.

The commit groups are identifiable, with replacements before the major cuts. Later corrections restore accidental timeout-strip arguments and deleted neighbor cases. The final two commits add trailers only. No lesson line was removed. No model-written-output proxy gate was added.

## Documentation

Opened `docs/reference-index.md`, the hooks/skills/workflow AREA entry points, the affected factory-update and design-audit skill docs, and `subroutines/phases/rendered-variant-review.md`. No AREA.md is changed, so no changed-area pointer listing is required. No documented product behavior changed. The live AREA documentation of the surviving Formspark browser suite is evidence for F1, not a dead-pointer finding. A scoped search found no live Markdown reference to the deleted e2e paths or motion-probe runner paths.

## Verification evidence

- Existing required leaf receipt: run `5906ad24-4d7c-436a-afda-b9deb668f76c`, head `c6864cfed350021df9a0713aa2e2a11ee1837e5b`, setup 0 and cheap 0, confirmed in the registered checkout's `issues/verify-runs.jsonl`. Read back `implementation/check-cheap-1796617887533-4044507.log` with `akrogon log`. The reviewed head has the same tree, so this receipt remains current. No rerun or known-red disposition was needed.
- Read back `check-d3-owned-lanes-5-1796617422300-3779278.log` and `check-d3-on-demand-full-1796617663635-4027410.log` with `akrogon log`. The selected tests are green. The latter ends with 222 pass, 0 fail across 13 files; it does not exercise all remaining on-demand browser entries. These logs do not prove the missing outcomes above.
- Read back `check-plant-formdelivery-classifier-1796611665615-3029248.log` (two planted classifier failures) and `check-plant-recovery-1796615856330-3353358.log` (index-restore failure), plus `check-nomination-final-1796615867723-3353971.log` and `check-factory-fixture-timing-1796611604588-2985173.log`.
- Review's read-only audit: `check review-b-static-audit-current: 0 implementation/check-review-b-static-audit-current-1796618248746-4065579.log`, read back with `akrogon log`. It confirms the fixed base/head, unchanged receipt tree, missing nominated paths, empty pre-cut heavy evidence, unchanged exclusions, zero added test/spec files, no new recording stamp candidates, no changed AREA file, and 168 trailers. This is factual inventory evidence, not a gate deciding the review.
- The first `review-b-static-audit` attempt used Python stdin through run-check and produced an empty log. It establishes nothing and is superseded by the explicit `python -c` invocation above. No covered operation or paid session ran in review. No fixture or external resource was created by the audit.

## Test-Change assessment

Read the installed `src/test-files.ts`: modified/deleted paths include files in test/fixture folders; new named tests exclude fixture data. The 168 trailers below include the exact-path citations added by 9a3559338a and 58c03a89e2, alongside the earlier group citations. Timeout-only modifications cite criterion 3 and remove overrides. Recorded fixture additions cite criterion 2 and fill the recorded-input role rather than adding a test file. Heavy/browser deletions cite this leaf's cut rule. Their substantive acceptance remains subject to F1-F5, especially the protection deletion in F5. The report's group table identifies the corresponding changes; it does not retain the trailer-generation invocation planned by C9, so scripted authorship is not independently established here. That omission alone is not evidence that the trailers were written manually.

## Operator actions

None.

## Disposition

Request `check.repair` with verdict `fix`. There are doable record/proof corrections for B (F2 and recovery of F4 evidence), so this is not the all-Fixes-handed-to-A direct move. B must route code-plus-proof pairs and any locked-decision change before editing, as the skill requires. No missing proof machinery or dependency on another unmerged leaf was found.

## Test-Change trailers in base..HEAD


### 58c03a89e2cc test(lean-tests): Test-Change citations for recorded-build fixtures

- `Test-Change: .claude/hooks/tests/fixtures/composition-spine/recorded-build/astro.config.mjs cut-heavy-hooks-shared criterion 2: committed recorded build output feeding the spine's fast stages`
- `Test-Change: .claude/hooks/tests/fixtures/composition-spine/recorded-build/.build-published.json cut-heavy-hooks-shared criterion 2: committed recorded build output feeding the spine's fast stages`
- `Test-Change: .claude/hooks/tests/fixtures/composition-spine/recorded-build/composition-maps/templates/service.json cut-heavy-hooks-shared criterion 2: committed recorded build output feeding the spine's fast stages`
- `Test-Change: .claude/hooks/tests/fixtures/composition-spine/recorded-build/dist/.build-origin.json cut-heavy-hooks-shared criterion 2: committed recorded build output feeding the spine's fast stages`
- `Test-Change: .claude/hooks/tests/fixtures/composition-spine/recorded-build/dist/services/drain-cleaning/index.html cut-heavy-hooks-shared criterion 2: committed recorded build output feeding the spine's fast stages`
- `Test-Change: .claude/hooks/tests/fixtures/composition-spine/recorded-build/dist/services/plumbing/index.html cut-heavy-hooks-shared criterion 2: committed recorded build output feeding the spine's fast stages`
- `Test-Change: .claude/hooks/tests/fixtures/composition-spine/recorded-build/normalized-pages.log cut-heavy-hooks-shared criterion 2: committed recorded build output feeding the spine's fast stages`
- `Test-Change: .claude/hooks/tests/fixtures/composition-spine/recorded-build/.page-bindings.json cut-heavy-hooks-shared criterion 2: committed recorded build output feeding the spine's fast stages`
- `Test-Change: .claude/hooks/tests/fixtures/composition-spine/recorded-build/.page-map.json cut-heavy-hooks-shared criterion 2: committed recorded build output feeding the spine's fast stages`
- `Test-Change: .claude/hooks/tests/fixtures/composition-spine/recorded-build/src/components/Footer.astro cut-heavy-hooks-shared criterion 2: committed recorded build output feeding the spine's fast stages`
- `Test-Change: .claude/hooks/tests/fixtures/composition-spine/recorded-build/src/components/Header.astro cut-heavy-hooks-shared criterion 2: committed recorded build output feeding the spine's fast stages`
- `Test-Change: .claude/hooks/tests/fixtures/composition-spine/recorded-build/src/components/sections/SectionContent.astro cut-heavy-hooks-shared criterion 2: committed recorded build output feeding the spine's fast stages`
- `Test-Change: .claude/hooks/tests/fixtures/composition-spine/recorded-build/src/components/sections/SectionCta.astro cut-heavy-hooks-shared criterion 2: committed recorded build output feeding the spine's fast stages`
- `Test-Change: .claude/hooks/tests/fixtures/composition-spine/recorded-build/src/components/sections/SectionStats.astro cut-heavy-hooks-shared criterion 2: committed recorded build output feeding the spine's fast stages`
- `Test-Change: .claude/hooks/tests/fixtures/composition-spine/recorded-build/src/data/services/drain-cleaning.json cut-heavy-hooks-shared criterion 2: committed recorded build output feeding the spine's fast stages`
- `Test-Change: .claude/hooks/tests/fixtures/composition-spine/recorded-build/src/data/services/plumbing.json cut-heavy-hooks-shared criterion 2: committed recorded build output feeding the spine's fast stages`
- `Test-Change: .claude/hooks/tests/fixtures/composition-spine/recorded-build/src/layouts/BaseLayout.astro cut-heavy-hooks-shared criterion 2: committed recorded build output feeding the spine's fast stages`
- `Test-Change: .claude/hooks/tests/fixtures/composition-spine/recorded-build/src/pages/[...service].astro cut-heavy-hooks-shared criterion 2: committed recorded build output feeding the spine's fast stages`
- `Test-Change: .claude/hooks/tests/fixtures/composition-spine/recorded-build/src/utils/inner-content-styles.ts cut-heavy-hooks-shared criterion 2: committed recorded build output feeding the spine's fast stages`
- `Test-Change: .claude/hooks/tests/fixtures/composition-spine/recorded-build/src/utils/markdown.ts cut-heavy-hooks-shared criterion 2: committed recorded build output feeding the spine's fast stages`
- `Test-Change: .claude/hooks/tests/fixtures/composition-spine/recorded-build/src/utils/section-content-original.ts cut-heavy-hooks-shared criterion 2: committed recorded build output feeding the spine's fast stages`
- `Test-Change: .claude/hooks/tests/fixtures/composition-spine/recorded-build/src/utils/section-content.ts cut-heavy-hooks-shared criterion 2: committed recorded build output feeding the spine's fast stages`
- `Test-Change: .claude/hooks/tests/fixtures/csp-spine/recorded-build/build-published.recorded.json cut-heavy-hooks-shared criterion 2: committed recorded build output feeding the spine's fast stages`
- `Test-Change: .claude/hooks/tests/fixtures/csp-spine/recorded-build/built-dist/about/index.html cut-heavy-hooks-shared criterion 2: committed recorded build output feeding the spine's fast stages`
- `Test-Change: .claude/hooks/tests/fixtures/csp-spine/recorded-build/built-dist/.build-origin.json cut-heavy-hooks-shared criterion 2: committed recorded build output feeding the spine's fast stages`
- `Test-Change: .claude/hooks/tests/fixtures/csp-spine/recorded-build/built-dist/contact/index.html cut-heavy-hooks-shared criterion 2: committed recorded build output feeding the spine's fast stages`
- `Test-Change: .claude/hooks/tests/fixtures/csp-spine/recorded-build/built-dist/_headers cut-heavy-hooks-shared criterion 2: committed recorded build output feeding the spine's fast stages`
- `Test-Change: .claude/hooks/tests/fixtures/csp-spine/recorded-build/built-dist/index.html cut-heavy-hooks-shared criterion 2: committed recorded build output feeding the spine's fast stages`
- `Test-Change: .claude/hooks/tests/fixtures/csp-spine/recorded-build/built-dist/sitemap.xml cut-heavy-hooks-shared criterion 2: committed recorded build output feeding the spine's fast stages`
- `Test-Change: .claude/hooks/tests/fixtures/csp-spine/recorded-build/csp-policy.json cut-heavy-hooks-shared criterion 2: committed recorded build output feeding the spine's fast stages`
- `Test-Change: .claude/hooks/tests/fixtures/csp-spine/recorded-build/public-headers cut-heavy-hooks-shared criterion 2: committed recorded build output feeding the spine's fast stages`
- `Test-Change: .claude/hooks/tests/fixtures/schema-spine/recorded-build-404/build-published.recorded.json cut-heavy-hooks-shared criterion 2: committed recorded build output feeding the spine's fast stages`
- `Test-Change: .claude/hooks/tests/fixtures/schema-spine/recorded-build-404/dist/404.html cut-heavy-hooks-shared criterion 2: committed recorded build output feeding the spine's fast stages`
- `Test-Change: .claude/hooks/tests/fixtures/schema-spine/recorded-build-404/dist/.build-origin.json cut-heavy-hooks-shared criterion 2: committed recorded build output feeding the spine's fast stages`
- `Test-Change: .claude/hooks/tests/fixtures/schema-spine/recorded-build-404/schema-facts.json cut-heavy-hooks-shared criterion 2: committed recorded build output feeding the spine's fast stages`
- `Test-Change: .claude/hooks/tests/fixtures/schema-spine/recorded-build/build-published.recorded.json cut-heavy-hooks-shared criterion 2: committed recorded build output feeding the spine's fast stages`
- `Test-Change: .claude/hooks/tests/fixtures/schema-spine/recorded-build/dist/.build-origin.json cut-heavy-hooks-shared criterion 2: committed recorded build output feeding the spine's fast stages`
- `Test-Change: .claude/hooks/tests/fixtures/schema-spine/recorded-build/dist/contact/index.html cut-heavy-hooks-shared criterion 2: committed recorded build output feeding the spine's fast stages`
- `Test-Change: .claude/hooks/tests/fixtures/schema-spine/recorded-build/dist/index.html cut-heavy-hooks-shared criterion 2: committed recorded build output feeding the spine's fast stages`
- `Test-Change: .claude/hooks/tests/fixtures/schema-spine/recorded-build/dist/services/drain-cleaning/index.html cut-heavy-hooks-shared criterion 2: committed recorded build output feeding the spine's fast stages`
- `Test-Change: .claude/hooks/tests/fixtures/schema-spine/recorded-build/dist/services/pipe-repair/index.html cut-heavy-hooks-shared criterion 2: committed recorded build output feeding the spine's fast stages`
- `Test-Change: .claude/hooks/tests/fixtures/schema-spine/recorded-build/dist/thank-you/index.html cut-heavy-hooks-shared criterion 2: committed recorded build output feeding the spine's fast stages`
- `Test-Change: .claude/hooks/tests/fixtures/schema-spine/recorded-build/schema-facts.json cut-heavy-hooks-shared criterion 2: committed recorded build output feeding the spine's fast stages`

### 9a3559338a11 test(lean-tests): Test-Change citations for every changed test file

- `Test-Change: .claude/hooks/tests/admission-scratch-479.test.ts cut-heavy-hooks-shared criterion 3: per-case timeout overrides above 10000 stripped`
- `Test-Change: .claude/hooks/tests/apply-change-recordings.test.ts cut-heavy-hooks-shared criterion 3: per-case timeout overrides above 10000 stripped`
- `Test-Change: .claude/hooks/tests/batch-scratch-admission.test.ts cut-heavy-hooks-shared criterion 3: per-case timeout overrides above 10000 stripped`
- `Test-Change: .claude/hooks/tests/browser-policy-hooks.test.ts cut-heavy-hooks-shared criterion 3: per-case timeout overrides above 10000 stripped`
- `Test-Change: .claude/hooks/tests/business-write-process.test.ts cut-heavy-hooks-shared criterion 3: per-case timeout overrides above 10000 stripped`
- `Test-Change: .claude/hooks/tests/capture-failure-mode.test.ts cut-heavy-hooks-shared criterion 3: per-case timeout overrides above 10000 stripped`
- `Test-Change: .claude/hooks/tests/context-acceptance-consumer-lock.test.ts cut-heavy-hooks-shared criterion 3: per-case timeout overrides above 10000 stripped`
- `Test-Change: .claude/hooks/tests/crashed-child-stop.test.ts cut-heavy-hooks-shared criterion 3: per-case timeout overrides above 10000 stripped`
- `Test-Change: .claude/hooks/tests/effort-evidence-reconcile.test.ts cut-heavy-hooks-shared criterion 3: per-case timeout overrides above 10000 stripped`
- `Test-Change: .claude/hooks/tests/fixtures/mockup-bundle/README.md cut-heavy-hooks-shared criterion 7: wiring or citation upkeep`
- `Test-Change: .claude/hooks/tests/fork-scratch.test.ts cut-heavy-hooks-shared criterion 3: per-case timeout overrides above 10000 stripped`
- `Test-Change: .claude/hooks/tests/frozen-status-admission.test.ts cut-heavy-hooks-shared criterion 3: per-case timeout overrides above 10000 stripped`
- `Test-Change: .claude/hooks/tests/gate-runs-outside-hooks.test.ts cut-heavy-hooks-shared criterion 3: per-case timeout overrides above 10000 stripped`
- `Test-Change: .claude/hooks/tests/handback-refusal.test.ts cut-heavy-hooks-shared criterion 3: per-case timeout overrides above 10000 stripped`
- `Test-Change: .claude/hooks/tests/handoff-resolver.test.ts cut-heavy-hooks-shared criterion 3: per-case timeout overrides above 10000 stripped`
- `Test-Change: .claude/hooks/tests/hook-runtime-overhead.test.ts cut-heavy-hooks-shared criterion 3: per-case timeout overrides above 10000 stripped`
- `Test-Change: .claude/hooks/tests/hook-syntax.test.ts cut-heavy-hooks-shared criterion 3: per-case timeout overrides above 10000 stripped`
- `Test-Change: .claude/hooks/tests/lost-receipt-replay.test.ts cut-heavy-hooks-shared criterion 3: per-case timeout overrides above 10000 stripped`
- `Test-Change: .claude/hooks/tests/mockup-bundle.test.ts cut-heavy-hooks-shared criterion 3: per-case timeout overrides above 10000 stripped`
- `Test-Change: .claude/hooks/tests/orchestrator-wrapper.test.ts cut-heavy-hooks-shared criterion 3: per-case timeout overrides above 10000 stripped`
- `Test-Change: .claude/hooks/tests/page-data-annotations-dispatch.test.ts cut-heavy-hooks-shared criterion 3: per-case timeout overrides above 10000 stripped`
- `Test-Change: .claude/hooks/tests/photo-intake-optimizer.test.ts cut-heavy-hooks-shared criterion 3: per-case timeout overrides above 10000 stripped`
- `Test-Change: .claude/hooks/tests/port-contract.test.ts cut-heavy-hooks-shared criterion 3: per-case timeout overrides above 10000 stripped`
- `Test-Change: .claude/hooks/tests/posttool-read.test.ts cut-heavy-hooks-shared criterion 3: per-case timeout overrides above 10000 stripped`
- `Test-Change: .claude/hooks/tests/posttool-skill.test.ts cut-heavy-hooks-shared criterion 3: per-case timeout overrides above 10000 stripped`
- `Test-Change: .claude/hooks/tests/pretool-skill.test.ts cut-heavy-hooks-shared criterion 3: per-case timeout overrides above 10000 stripped`
- `Test-Change: .claude/hooks/tests/record-design-step-timing.test.ts cut-heavy-hooks-shared criterion 3: per-case timeout overrides above 10000 stripped`
- `Test-Change: .claude/hooks/tests/recorder-proof-isolation.test.ts cut-heavy-hooks-shared criterion 3: per-case timeout overrides above 10000 stripped`
- `Test-Change: .claude/hooks/tests/repair-skill-admission.test.ts cut-heavy-hooks-shared criterion 3: per-case timeout overrides above 10000 stripped`
- `Test-Change: .claude/hooks/tests/republish.test.ts cut-heavy-hooks-shared criterion 3: per-case timeout overrides above 10000 stripped`
- `Test-Change: .claude/hooks/tests/review-phase-placement.test.ts cut-heavy-hooks-shared criterion 3: per-case timeout overrides above 10000 stripped`
- `Test-Change: .claude/hooks/tests/run-with-root-state-guard.test.ts cut-heavy-hooks-shared criterion 3: per-case timeout overrides above 10000 stripped`
- `Test-Change: .claude/hooks/tests/scratch-writer-isolation.test.ts cut-heavy-hooks-shared criterion 3: per-case timeout overrides above 10000 stripped`
- `Test-Change: .claude/hooks/tests/session-lease-held.test.ts cut-heavy-hooks-shared criterion 3: per-case timeout overrides above 10000 stripped`
- `Test-Change: .claude/hooks/tests/session-lease-replay.test.ts cut-heavy-hooks-shared criterion 3: per-case timeout overrides above 10000 stripped`
- `Test-Change: .claude/hooks/tests/slot-dispatch.test.ts cut-heavy-hooks-shared criterion 3: per-case timeout overrides above 10000 stripped`
- `Test-Change: .claude/hooks/tests/subagent-stop-completion.test.ts cut-heavy-hooks-shared criterion 3: per-case timeout overrides above 10000 stripped`
- `Test-Change: .claude/hooks/tests/validate-handoff-schema.test.ts cut-heavy-hooks-shared criterion 3: per-case timeout overrides above 10000 stripped`
- `Test-Change: .claude/hooks/tests/validate-photo-intake.test.ts cut-heavy-hooks-shared criterion 3: per-case timeout overrides above 10000 stripped`
- `Test-Change: .claude/hooks/tests/validate-video-intake.test.ts cut-heavy-hooks-shared criterion 3: per-case timeout overrides above 10000 stripped`
- `Test-Change: .claude/hooks/tests/video-intake-optimizer.test.ts cut-heavy-hooks-shared criterion 3: per-case timeout overrides above 10000 stripped`
- `Test-Change: .claude/hooks/tests/video-intake-recordings.test.ts cut-heavy-hooks-shared criterion 3: per-case timeout overrides above 10000 stripped`
- `Test-Change: .claude/skills/admin-factory-update/test/framework-history/accept-release-runner.fixtures.ts cut-heavy-hooks-shared criterion 4: file deleted, heavy or 5s+ cases`
- `Test-Change: .claude/skills/admin-factory-update/test/framework-history/bun-pin-drop.fixtures.ts cut-heavy-hooks-shared criterion 4: file deleted, heavy or 5s+ cases`
- `Test-Change: .claude/skills/admin-factory-update/test/framework-history/history-read-count.fixtures.ts cut-heavy-hooks-shared criterion 4: file deleted, heavy or 5s+ cases`
- `Test-Change: .claude/skills/admin-factory-update/test/framework-history/history-read-parity.fixtures.ts cut-heavy-hooks-shared criterion 4: file deleted, heavy or 5s+ cases`
- `Test-Change: .claude/skills/admin-factory-update/test/framework-history/project-wrangler.fixtures.ts cut-heavy-hooks-shared criterion 4: file deleted, heavy or 5s+ cases`
- `Test-Change: .claude/skills/admin-factory-update/test/framework-history/transition-five.fixtures.ts cut-heavy-hooks-shared criterion 4: file deleted, heavy or 5s+ cases`
- `Test-Change: .claude/skills/admin-factory-update/test/framework-history/transition-single.fixtures.ts cut-heavy-hooks-shared criterion 4: file deleted, heavy or 5s+ cases`
- `Test-Change: .claude/skills/admin-factory-update/test/framework-history/wrangler-removed.fixtures.ts cut-heavy-hooks-shared criterion 4: file deleted, heavy or 5s+ cases`
- `Test-Change: .claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts cut-heavy-hooks-shared criterion 3: per-case timeout overrides above 10000 stripped`
- `Test-Change: .claude/skills/arch-differentiate-satellite-anatomy/test/page-records-e2e.test.ts cut-heavy-hooks-shared criterion 3: per-case timeout overrides above 10000 stripped`
- `Test-Change: .claude/skills/arch-discover-providers/test/pool-parity.test.ts cut-heavy-hooks-shared criterion 3: per-case timeout overrides above 10000 stripped`
- `Test-Change: .claude/skills/dev-lens-connector/test/selection-rendered.test.ts cut-heavy-hooks-shared criterion 3: per-case timeout overrides above 10000 stripped`
- `Test-Change: .claude/skills/_shared/libraries/browser-owner/browser-owner.test.ts cut-heavy-hooks-shared criterion 4: file deleted, heavy or 5s+ cases`
- `Test-Change: .claude/skills/_shared/libraries/browser-owner/runtime.test.ts cut-heavy-hooks-shared criterion 3: per-case timeout overrides above 10000 stripped`
- `Test-Change: .claude/skills/_shared/libraries/hosting-ledger/live.test.ts cut-heavy-hooks-shared criterion 3: per-case timeout overrides above 10000 stripped`
- `Test-Change: .claude/skills/_shared/libraries/page-measure-full-id.test.ts cut-heavy-hooks-shared criterion 4: file deleted, heavy or 5s+ cases`
- `Test-Change: .claude/skills/_shared/libraries/page-measure-lifecycle.test.ts cut-heavy-hooks-shared criterion 4: file deleted, heavy or 5s+ cases`
- `Test-Change: .claude/skills/_shared/libraries/page-measure-runtime.test.ts cut-heavy-hooks-shared criterion 4: file deleted, heavy or 5s+ cases`
- `Test-Change: .claude/skills/_shared/libraries/page-measure.test.ts cut-heavy-hooks-shared criterion 4: file deleted, heavy or 5s+ cases`
- `Test-Change: .claude/skills/_shared/libraries/page-measure-text-style.test.ts cut-heavy-hooks-shared criterion 4: file deleted, heavy or 5s+ cases`
- `Test-Change: .claude/skills/_shared/libraries/satellite-site-capture.test.ts cut-heavy-hooks-shared criterion 4: file deleted, heavy or 5s+ cases`
- `Test-Change: .claude/skills/_shared/scripts/check-site-design-header-fit.test.ts cut-heavy-hooks-shared criterion 4: file deleted, heavy or 5s+ cases`
- `Test-Change: .claude/skills/_shared/scripts/check-site-design-state-contrast.test.ts cut-heavy-hooks-shared criterion 4: file deleted, heavy or 5s+ cases`
- `Test-Change: .claude/skills/test-audit-design-impeccable/kit/scripts/lib/motion-probe-visibility.test.ts cut-heavy-hooks-shared criterion 4: file deleted, heavy or 5s+ cases`
- `Test-Change: .claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts cut-heavy-hooks-shared criterion 4: file deleted, heavy or 5s+ cases`
- `Test-Change: .claude/skills/test-audit-design-impeccable/kit/scripts/lib/port-parallel.test.ts cut-heavy-hooks-shared criterion 4: file deleted, heavy or 5s+ cases`
- `Test-Change: .claude/skills/test-audit-design-impeccable/test/motion-probe/bun.lock cut-heavy-hooks-shared criterion 4: file deleted, heavy or 5s+ cases`
- `Test-Change: .claude/skills/test-audit-design-impeccable/test/motion-probe/fixture-server.mjs cut-heavy-hooks-shared criterion 4: file deleted, heavy or 5s+ cases`
- `Test-Change: .claude/skills/test-audit-design-impeccable/test/motion-probe/.gitignore cut-heavy-hooks-shared criterion 4: file deleted, heavy or 5s+ cases`
- `Test-Change: .claude/skills/test-audit-design-impeccable/test/motion-probe/motion-probe.spec.ts cut-heavy-hooks-shared criterion 4: file deleted, heavy or 5s+ cases`
- `Test-Change: .claude/skills/test-audit-design-impeccable/test/motion-probe/package.json cut-heavy-hooks-shared criterion 4: file deleted, heavy or 5s+ cases`
- `Test-Change: .claude/skills/test-audit-design-impeccable/test/motion-probe/playwright.config.ts cut-heavy-hooks-shared criterion 4: file deleted, heavy or 5s+ cases`
- `Test-Change: .claude/skills/test-audit-design-impeccable/test/motion-probe/run.js cut-heavy-hooks-shared criterion 4: file deleted, heavy or 5s+ cases`
- `Test-Change: .claude/skills/test-audit-design-impeccable/test/motion-probe/serve.mjs cut-heavy-hooks-shared criterion 4: file deleted, heavy or 5s+ cases`
- `Test-Change: .claude/skills/test-audit-design-impeccable/test/variant-review-timeout-teardown.test.ts cut-heavy-hooks-shared criterion 4: file deleted, heavy or 5s+ cases`
- `Test-Change: .claude/skills/test-verify/test/site-capture-by-unit.test.ts cut-heavy-hooks-shared criterion 4: file deleted, heavy or 5s+ cases`
- `Test-Change: .claude/skills/test-verify/test/storefront-capture-repairs.test.ts cut-heavy-hooks-shared criterion 4: file deleted, heavy or 5s+ cases`
- `Test-Change: .claude/skills/test-verify/test/storefront-evidence.test.ts cut-heavy-hooks-shared criterion 4: file deleted, heavy or 5s+ cases`
- `Test-Change: .claude/skills/write-satellite-content/test/assemble-page.test.ts cut-heavy-hooks-shared criterion 3: per-case timeout overrides above 10000 stripped`
- `Test-Change: .claude/skills/write-satellite-content/test/contact-no-reply.test.ts cut-heavy-hooks-shared criterion 3: per-case timeout overrides above 10000 stripped`
- `Test-Change: .claude/skills/write-satellite-content/test/prepare-briefs-live-plan.test.ts cut-heavy-hooks-shared criterion 3: per-case timeout overrides above 10000 stripped`
- `Test-Change: .claude/workflow/scripts/e2e/mockup-bundle.spec.mjs cut-heavy-hooks-shared criterion 4: file deleted, heavy or 5s+ cases`
- `Test-Change: .claude/workflow/scripts/e2e/mockup-video-playback.spec.mjs cut-heavy-hooks-shared criterion 4: file deleted, heavy or 5s+ cases`
- `Test-Change: .claude/workflow/scripts/e2e/playwright.config.ts cut-heavy-hooks-shared criterion 4: file deleted, heavy or 5s+ cases`
- `Test-Change: .claude/workflow/scripts/e2e/satellite-live-replay.spec.mjs cut-heavy-hooks-shared criterion 4: file deleted, heavy or 5s+ cases`
- `Test-Change: .claude/workflow/scripts/e2e/satellite-update-replay.spec.mjs cut-heavy-hooks-shared criterion 4: file deleted, heavy or 5s+ cases`

### c6864cfed350 test(lean-tests): multiline setTimeout kill-timer in hook-state restored

- `Test-Change: .claude/hooks/tests/hook-state.test.ts cut-heavy-hooks-shared criterion 3: second strip corruption restored`

### dbf43d1d6006 test(lean-tests): four timeout-strip regex corruptions restored

- `Test-Change: .claude/hooks/tests/gate-timeout-failure.test.ts cut-heavy-hooks-shared criterion 3: strip corruption restored`

### 8ff8ad8c903c test(lean-tests): record-mockup-bundle dead playwright step removed, wiring entries for deleted files cleaned, LANE_CHECKS typed partial

- `Test-Change: .claude/workflow/scripts/record-mockup-bundle.ts cut-heavy-hooks-shared criterion 7: escape-proof spec deleted, recorder step removed`
- `Test-Change: .claude/hooks/tests/client-voice-spine.test.ts cut-heavy-hooks-shared criterion 4: satellite (h) deleted, LANE_CHECKS Partial typing`

### 51015d362a5d test(lean-tests): verify-on-demand entries for deleted files removed, dead selftest ignore dropped

- `Test-Change: .claude/hooks/tests/verify-on-demand.txt cut-heavy-hooks-shared criterion 7: 18 entries for deleted files removed`

### ee6b60de9c5b test(lean-tests): per-case timeout overrides above 10000 stripped in owned files

- `Test-Change: .claude/hooks/tests cut-heavy-hooks-shared criterion 3: timeout overrides stripped`

### cffad251ab47 test(lean-tests): run-fixtures historyPresent dangling reference removed

- `Test-Change: .claude/skills/admin-factory-update/test/run-fixtures.ts cut-heavy-hooks-shared criterion 4: framework-history enumeration removed with the folder`

### 600e9ecd730a test(lean-tests): site-capture-reuse changed-browser case deleted

- `Test-Change: .claude/skills/test-verify/test/site-capture-reuse.test.ts cut-heavy-hooks-shared criterion 4: browser override case deleted`

### 858da2e59129 test(lean-tests): phase-advance-replays and pruned-child-replay slow-case deletions corrected

- `Test-Change: .claude/hooks/tests/phase-advance-replays.test.ts cut-heavy-hooks-shared criterion 4: eight 5s+ cases deleted, neighbors restored`
- `Test-Change: .claude/hooks/tests/pruned-child-replay.test.ts cut-heavy-hooks-shared criterion 4: criterion 2 deleted`

### b43715ab38ba test(lean-tests): slow-case deletions across hook orchestration tests

- `Test-Change: .claude/hooks/tests/fixture-weave-recorder-repair.test.ts cut-heavy-hooks-shared criterion 4: file deleted, all cases 5s+ replay machinery`
- `Test-Change: .claude/hooks/tests/capture-review.test.ts cut-heavy-hooks-shared criterion 4: file deleted, only case 11s`
- `Test-Change: .claude/hooks/tests/effort-guard-export.test.ts cut-heavy-hooks-shared criterion 4: file deleted, only case 5s+`
- `Test-Change: .claude/hooks/tests/agent-ledger.test.ts cut-heavy-hooks-shared criterion 4: lock-timeout breakdown case deleted`
- `Test-Change: .claude/hooks/tests/client-voice-spine.test.ts cut-heavy-hooks-shared criterion 4: satellite (e-compat) and (h) steps deleted`
- `Test-Change: .claude/hooks/tests/declared-output-window.test.ts cut-heavy-hooks-shared criterion 4: legacy backup recovery case deleted`
- `Test-Change: .claude/hooks/tests/driver-failure-mode.test.ts cut-heavy-hooks-shared criterion 4: record-mockup-video iteration deleted`
- `Test-Change: .claude/hooks/tests/fork-terminal-stop.test.ts cut-heavy-hooks-shared criterion 4: two slow synthetic p11 variant cases deleted`
- `Test-Change: .claude/hooks/tests/hook-state.test.ts cut-heavy-hooks-shared criterion 4: lock-ownership case deleted`
- `Test-Change: .claude/hooks/tests/phase-advance-replays.test.ts cut-heavy-hooks-shared criterion 4: deferral-unit-supersede C1-C4 and effort forked pin cases deleted`
- `Test-Change: .claude/hooks/tests/pruned-child-replay.test.ts cut-heavy-hooks-shared criterion 4: child-proof failure case deleted`
- `Test-Change: .claude/hooks/tests/satellite-live-replay-cases.test.ts cut-heavy-hooks-shared criterion 4: print-plan case deleted`
- `Test-Change: .claude/hooks/tests/scratch-root-inventory.test.ts cut-heavy-hooks-shared criterion 4: script-execution gate self-test case deleted`
- `Test-Change: .claude/hooks/tests/stop-refusal.test.ts cut-heavy-hooks-shared criterion 4: failed counter write case deleted`
- `Test-Change: .claude/hooks/tests/subagent-stop-handler.test.ts cut-heavy-hooks-shared criterion 4: four slow lost-stop/effort/delivery cases deleted`

### 78c4599c0293 test(lean-tests): factory-update framework-history deleted, release-strays deleted, release-drop shrunk to a tiny Git fixture

- `Test-Change: .claude/skills/admin-factory-update/test/framework-history/ cut-heavy-hooks-shared criterion 1+5s: folder deleted, full-release constructions removed`
- `Test-Change: .claude/skills/admin-factory-update/test/release-strays.fixtures.ts cut-heavy-hooks-shared criterion 1: deleted, full-repo release construction`
- `Test-Change: .claude/scoreboard/release-drop.test.ts cut-heavy-hooks-shared: case 1 reduced to tiny Git fixture, case 2 (suite execution) deleted`

### a3ef51df7603 test(lean-tests): wireframe-readers-move c4 astro build case deleted

- `Test-Change: .claude/hooks/tests/wireframe-readers-move.test.ts cut-heavy-hooks-shared criterion 1: c4-build case deleted, fidelity and parser cases unchanged`

### 59d9903d15d3 test(lean-tests): build-routes, page-map-bindings, page-data-build-entry build stages cut

- `Test-Change: .claude/hooks/tests/build-routes.test.ts cut-heavy-hooks-shared criterion 1: astro build emission case deleted`
- `Test-Change: .claude/hooks/tests/page-map-bindings.test.ts cut-heavy-hooks-shared criterion 1: build-wired collision case deleted as redundant`
- `Test-Change: .claude/hooks/tests/page-data-build-entry.test.ts cut-heavy-hooks-shared criterion 1: file deleted, build-pipeline proof moves to L1 one-time proof`

### 70b15741a239 test(lean-tests): composition-spine stage-11 astro build cut to committed recorded build

- `Test-Change: .claude/hooks/tests/composition-spine.test.ts cut-heavy-hooks-shared criterion 1: astro build stage removed, recorded build fixture added; surviving expectations unchanged`

### 4a1d9a78af4e test(lean-tests): media-intake-spine astro build stages cut

- `Test-Change: .claude/hooks/tests/media-intake-spine.test.ts cut-heavy-hooks-shared criterion 1: astro build regions and their dist assertions deleted; surviving expectations unchanged`

### 21d2b9cfaaf7 test(lean-tests): csp-spine stage-4 astro build cut to committed recorded dist

- `Test-Change: .claude/hooks/tests/csp-spine.test.ts cut-heavy-hooks-shared criterion 1: fixture astro build removed, recorded build output committed; no surviving expectation changed`

### 44a28200087a test(lean-tests): schema-spine build stages cut to committed recorded dists

- `Test-Change: .claude/hooks/tests/schema-spine.test.ts cut-heavy-hooks-shared criterion 1: astro build stages removed, rebuild-propagation case deleted, recorded dist fixtures added; surviving expectations unchanged`

### e7bf14b5448f test(lean-tests): form-delivery settle classifier extracted, fast replacement cases added

- `Test-Change: .claude/skills/_shared/libraries/form-delivery/verify-form-delivery.test.ts cut-heavy-hooks-shared only-catcher replacement cases added, no existing expectation changed`


## check.repair — 2026-12-07 — routing before edits

Starting head: `58c03a89e2cc19800298c440ffe8e2767b8693b5`. Re-read the phase skill/references, brief, design, plan, report and all five Fixes. The worktree is clean and the reviewed head is unchanged. No merge-exit fields were supplied.

### Handed to A

- **F1:** repairing the cut requires deleting recurring test cases, which check.repair explicitly forbids B to do. The deletion verdicts, missing risk decisions and corresponding nomination proof form a code-plus-proof pair. Keep product browser paths and update their affected documentation.
- **F2:** the recorded `fast` / `fast-postcut` classifications and report's complete-read decision must be redone on the demonstrated omitted sources. A recorded model choice belongs to A. Its nomination-code corrections and corrected ownership/call evidence travel together. Include the missing runner inventory, surviving port-0 mock names/times and accounting reconciliation already named by F2.
- **F3:** the report's per-case-only acceptance decision must be redone weighing the locked “case or runner” outcome and the observed 23.5-second runner. A recorded model choice belongs to A. Preserve the locked result unless a separately authorized decision changes it. Any runner reduction and its acceptance evidence travel together.

### B-owned repairs

- **F4:** recover capture commands from A's named implementation session and establish the missing capture record with existing Astro/Bun tools. No product implementation will change. The session confirms the original captures were plain shell commands rather than kept run-check runs, so recovered console output alone cannot satisfy L1. Preserve original recording bytes and establish provenance rather than claiming the original commands ran through run-check.
- **F5:** criterion 4 lacks a small failed-acquisition case. Add that case to the existing wired `hook-state.test.ts`, exercising the unchanged real state writer and filesystem while advancing only the wait clock. Prove a deliberate removal of the product's failed-acquisition refusal turns the same case red in scratch, then run the unchanged product green. No new test file or product change.

The F4 capture and F5 risk proof are already required by design “Fixtures and recordings” and brief criterion 4. No locked plan/design change is needed. No absent proof machinery or unmerged dependency was found.


## check.repair — 2026-12-07 — completed B repairs

Resulting head: `63531803d8` (parent `4092f256210ccf07cef98169582d8c7cb7acb800`). The initial reviewed head was `58c03a89e2cc19800298c440ffe8e2767b8693b5`. No rebase or product code change was made.

### F5 repaired — fast foreign-lock refusal proof

Commit `4092f256210ccf07cef98169582d8c7cb7acb800` adds one case to existing wired `hook-state.test.ts`: `a timed-out foreign lock never permits a state write or releases its owner lock`. The old proof was deleted with its 5-second real wait. The new proof calls the unchanged real writer against real scratch files. Only `Date.now` and the lock wait are advanced to the production 5000-ms deadline, with both restored in `finally`. It asserts the same three required outcomes: throw, unchanged saved state and unchanged foreign owner. No old expectation is widened or removed.

- Green: `check repair-f5-green: 0 implementation/check-repair-f5-green-1796618615849-4083538.log`. Command: setup under the configured install lock, then `bun test --isolate ./.claude/hooks/tests/hook-state.test.ts`. Result: 34 pass, 0 fail, 122 assertions, 1.95 seconds. The added case took 0.34 ms.
- Deliberate break: `check repair-f5-plant: 1 implementation/check-repair-f5-plant-1796618653975-4084597.log`. A fresh detached scratch worktree received the same added case and one product mutation: `if (!lockAcquired)` became `if (false)` in `hook-state-core.ts`. The same full file ran with no filters: 33 pass, exactly the added case failed because the writer did not throw. 1.89 seconds. The mutation was never applied to the leaf worktree.
- Types and changed-file lint: `check repair-f5-types: 0 implementation/check-repair-f5-types-1796618698819-4085954.log`. After locked setup, `bun run hooks:typecheck` and `./node_modules/.bin/biome lint --diagnostic-level=error .claude/hooks/tests/hook-state.test.ts` passed.

All three logs were read back with `akrogon log`. This repairs criterion 4's named foreign-lock outcome using the existing Bun runner and temp-project helper. Broader nomination/risk classifications remain with A under F2 rather than being silently judged complete by this one case.

### F4 repaired — recovered procedures and kept capture evidence

Commit `63531803d8` adds a `PROVENANCE.md` stamp to each of the four existing recorded-build directories. The original captured payload bytes are unchanged. Recovered procedure source is preserved in `implementation/build-capture-source.md`, from A's implementation session `2026-12-07T02-28-10-975Z_01a24e54-825f-775c-a0e1-c6718445b429.jsonl`, including the subsequent schema dependency-link correction and CSP build-publication copy. It records no paid/model call. The single dated plan implementation note adds the previously missing capture observation under the design's existing provenance/L1 requirement.

`check repair-f4-recapture: 0 implementation/check-repair-f4-recapture-1796618773110-4092676.log` rebuilt all four recordings in a fresh detached scratch checkout at `4092f256210ccf07cef98169582d8c7cb7acb800`, through the existing Bun/Astro tools, under run-check after configured setup. Each captured output was compared with the committed recording. All four comparisons were empty. The comparison disregards only generated `built_at`, scratch `built_root`, and the instrumented composition trace filename, never rendered content or build identity.

Actual child commands inside that run, whose source is retained in the procedure artifact:

```sh
bun /tmp/akr-run/run-fP3TB/repair-f4-uh5qojpl/capture-schema.ts /tmp/akr-run/run-fP3TB/repair-f4-uh5qojpl/tree
bun /tmp/akr-run/run-fP3TB/repair-f4-uh5qojpl/capture-status404.ts /tmp/akr-run/run-fP3TB/repair-f4-uh5qojpl/tree
bun /tmp/akr-run/run-fP3TB/repair-f4-uh5qojpl/capture-csp.ts /tmp/akr-run/run-fP3TB/repair-f4-uh5qojpl/tree
bun /tmp/akr-run/run-fP3TB/repair-f4-uh5qojpl/capture-composition.ts /tmp/akr-run/run-fP3TB/repair-f4-uh5qojpl/tree/.claude
```

The kept build output reports 5 schema pages, 1 status page, 3 CSP pages and 2 composition pages built, followed by `COMPARE schema []`, `COMPARE status404 []`, `COMPARE csp []`, `COMPARE composition []`. This establishes the missing observation without describing the original unkept shell commands as run-check runs.

- Deliberate break: `check repair-f4-recording-plant: 1 implementation/check-repair-f4-recording-plant-1796618852269-4095870.log`. In another detached scratch checkout, damage the schema home HTML, 404 HTML, CSP built headers and composition plumbing HTML. Run the same unfiltered three spine files. All 107 cases run, with 20 failures including each damaged recording's consumer. The leaf payloads stay unchanged.
- Green on committed repair head: `check repair-f4-recording-green: 0 implementation/check-repair-f4-recording-green-1796618875864-4097442.log`. After locked setup, `bun test --isolate ./.claude/hooks/tests/schema-spine.test.ts ./.claude/hooks/tests/csp-spine.test.ts ./.claude/hooks/tests/composition-spine.test.ts`: 107 pass, 0 fail, 760 assertions in 2.87 seconds. Same test files and cases as the plant.

Capture and plant logs were read back with `akrogon log`. Each owned scratch worktree was removed in `finally`; `git worktree list` confirms no F4/F5 worktree remains. Temporary capture scripts were removed with their scratch roots. The retained procedure document is durable evidence needed to recover the capture commands. No grant-covered outside operation ran and no external fixture was created.

### Handoff result

F4 and the named F5 outcome are repaired. **F1, F2 and F3 remain Handed to A under the routing above.** A must finish the browser-test cuts, redo the complete nomination/risk classifications and resolve the runner outcome before final area-lane/nomination/cheap verification. No current whole-leaf green claim is made. The changed proofs run above pass without their deliberate breaks. A check.fix handoff needs no `akrogon verify`, so B runs none. No operator actions remain.

Repair commits are isolated by finding. `4092f25621` carries the exact-path Test-Change trailer for the added lock case. `63531803d8` carries one exact-path trailer per added provenance stamp. No new test file, production change or unrelated edit was introduced.


## check.review re-check — 2026-12-07

Verdict: **fix**.
Original reviewed base: `7823fe226283014ab4005c83e64c4ffd63bda8f0`.
Original reviewed head: `58c03a89e2cc19800298c440ffe8e2767b8693b5`.
B repair/handoff head: `63531803d885d7d4ee836ce3be54410f2c738747`.
Current reviewed head: `a023a17535480c21bc89324a3804957dc5e325e0`.

Re-read the skill and references, brief, design, plan including implementation notes, report and prior findings. Re-check covers the repairs after the original reviewed head, with B's already-proven F4/F5 changes unchanged and A's new diff at `63531803d8..a023a17535` inspected in detail. No branch refresh or rebase is recorded or present: the merge base remains `7823fe226283014ab4005c83e64c4ffd63bda8f0`. No main commits are included as repair and no range-diff refresh analysis is needed. No branch file was edited and no commit was made in this review.

### Earlier findings

- **F1 resolved for the named browser leftovers.** `selection-rendered.test.ts`, both Formspark specs and their dedicated fixture folder are deleted. The heavy review-variants self-test mode is gone, while the product `run()` body remains unchanged. Its two obsolete on-demand entries and the dead lens ignore entry are removed. `port-contract.test.ts` drops only the removed server's section. The obsolete AREA description is removed. The report names the surviving classifier/upload-worker checks and records its deletion decision. No additional browser proof is requested merely to delete these tests.
- **F2 remains open**, with the concrete omissions below.
- **F3 resolved for its named factory-update runner.** The current kept full-chain run records `CHAINLINE test:factory-update 3.01 exit=0`, with the 63 fixture files passing. That proves the runner's required wall outcome without a fresh review run. The split used to reach it introduces F6 below, which does not negate the measured time.
- **F4 and F5 remain resolved.** A did not change the provenance stamps, original build payloads, the restored fast foreign-lock case or its product inputs. B's existing capture and planted-red/green evidence remains applicable.

### F2 — required inventory and build-call evidence still absent

This is the original blocking finding, not a new audit of untouched scope.

The report says the rewritten nomination now supplies reproducible evidence chains, but the live script still has an empty `VERDICTS` table. Its nominate-mode assignment still discards scanned call evidence unless a verdict is explicitly `boot` or `build`. The freshly saved `heavy-cases.json` now enumerates **622 current files**, not the pre-cut nomination: 305 have raw hits, **zero contain any heavy-call evidence**, and none of the deleted F1 nominees is retained there. Adding chain formatting and validating references cannot prove call evidence which the artifact does not contain.

The unchanged filename predicate still omits `*.fixtures.ts` and custom runners. Both saved artifacts omit these real tracked paths, including the runner and fixture just changed by this repair:

- `.claude/skills/admin-factory-update/test/run-fixtures.ts`
- `.claude/skills/admin-factory-update/test/root-lock.fixtures.ts`
- `.claude/skills/admin-factory-update/test/root-lock-staged.fixtures.ts`

Post-cut mode still executes `if (mode === "postcut" && !inOwnedTestOrHelper(closureRel)) continue`, excluding product-script edges which the required read explicitly includes. The corrected `.claude/` resolution addresses one demonstrated resolver error, but does not remove this exclusion or populate the missing owned-runner read. The new chain-wall table is useful timing evidence, not the missing per-runner/per-case call inventory. The report also still lacks the required named surviving port-0 mock list and measured times, and its old 644-file reconciliation is unreconciled with the newly regenerated 622-file artifact.

**Actual source:** the review's acceptance of the leaf's own nomination/report against the real changed custom runner and its tracked fixtures. **Consequence today:** criteria 1/6 and dependent accounting still cannot be verified; the report's claimed complete read is contradicted by its own output. These are absent required records/paths, not a different taste judgment of a recorded choice. **Hits:** original F2, brief criteria 1, 2, 6 and 8.

Redo the classification/completeness decision on these named facts and finish the required one-shot inventory and report. Preserve a base/pre-cut nomination that actually lists the deleted build/boot/browser calls. Manual source-following is acceptable; no additional scanner framework or permanent guard is requested. The source-to-call read must include custom runner/fixture paths and invoked product scripts rather than accepting a green validator over empty evidence.

### F6 — the repair adds a recurring test file despite criterion 5

Introduced by `56b8ad9f8361fa4e013915c2407cbc6023f5e704`.

**Actual source and trace:** the repair adds `.claude/skills/admin-factory-update/test/root-lock-staged.fixtures.ts` (300 lines of executable lock-policy test cases). This is a new test file in substance, not merely a helper matching a filename convention: it runs the moved staged-finish assertions, and `run-fixtures.ts`'s `*.fixtures.ts` glob adds it to every recurring factory-update run. The report confirms the recurring fixture-file count rises from 62 to 63. `root-lock-shared.ts` and `run-one.ts` are helpers and are not the basis for this finding.

**Consequence today:** the delivered repair violates the brief's explicit “No new test file is added” outcome. Moving old cases does not add behavior, but it does add this recurring test file; the criterion prohibits that result, not only new case bodies. The split-file Test-Change trailer gives a timing reason, without authorization to change criterion 5. **Hits:** brief criterion 5 and plan C5's zero-added-test-file proof.

Preserve the required cases and the runner timing using existing test files, or obtain the required change to the locked outcome through A's decision route. Do not waive criterion 5 on review. This is a newly introduced contract breach, not a request for additional test coverage.

### Verification and proof disposition

Required cheap is green and current by tree: receipt `b89da604-9177-413b-8ebb-0ff14bf3b9c8`, head `c0c628e83f4a32b1ec78817881fe3b668a511023`, setup 0 and cheap 0. `git diff c0c628e83f..a023a17535` is empty because the final commit adds only trailers. Read `implementation/check-cheap-1796621257387-567508.log` through `akrogon log`; no rerun is needed.

Read `implementation/check-d3-final-chain-2-1796622202041-899645.log` through `akrogon log`. Its 120 selected lines finish `chain failures: none`, factory-update takes 3.01 seconds, and all 20,586 timed case rows are below 4.8 seconds. These results prove what ran, not the absent F2 inventory. The report explicitly excludes `test:mockup-types-release` from the new chain after a keyring/bus failure. Its direct-run claim is not a kept run-check result and is not accepted here as one. A must accurately account for that omitted runner/proof when finishing F2 rather than calling the chain all owned lines; this review launches no network proof or covered operation.

Current read-only inventory evidence: `check review-b-recheck-inventory: 0 implementation/check-review-b-recheck-inventory-1796622497763-1238344.log`, read back with `akrogon log`. It confirms the head/receipt-tree identity, the two 622-file artifacts and empty nominate evidence, omitted custom paths, unchanged product-closure exclusion, three added repair files, deletion of the named browser specs, every surviving AREA path, and the final chain's factory time/case-time summary. This is a factual read, not a mechanical quality verdict.

No new runtime check was needed to show F2's missing records or F6's added test file. No required check failed in review. No operator action, missing input, missing proof machinery or unmerged dependency was found.

### Documentation and trailers

Opened the reference index, changed `.claude/skills/AREA.md`, factory-update skill documentation and the affected script comments. The AREA line naming the deleted Formspark suite is correctly removed. One shell command listed all concrete paths named by the surviving AREA entry from the repository root; all 19 exist, with the listing also kept in the read-only inventory log. No documented product behavior changed.

All original range trailers are retained above. The 25 A-repair trailers at `63531803d8..HEAD` are listed below. F1's deletions cite the leaf's heavy-test rule and follow the named sources reviewed above. The remaining runner/split citations explain their relationship to F3, but a Test-Change reason does not waive F6. No new behavior assertion or acceptance widening was found in the moved lock cases. No lesson line was removed. No Nit is being used to open repair.

### Handed to A

- **F2:** original recorded completeness/classification choice still contradicts the actual missing evidence and custom paths. Redo that recorded choice and its nomination/proof artifacts together. This remains the recorded-model-choice routing exception.
- **F6:** fixing the newly added fixture test file requires moving/removing recurring cases/file layout and reproving the runner time, or changing the locked criterion. This is a code-plus-proof pair, and B never deletes cases or changes a locked outcome.

B is the sole required reviewer and every outstanding Fix routes to A. Request direct `check.fix --slot B --verdict fix` under the skill's direct-move rule, rather than a no-op repair round. F1/F3/F4/F5 stay resolved as described above.

### A-repair Test-Change trailers


#### a023a1753548 test(lean-tests): Test-Change citations for deleted formspark fixture files

- `Test-Change: .claude/skills/_shared/subroutines/validation/fixtures/formspark/botpoison-stub.mjs cut-heavy-hooks-shared criterion 2: file deleted, Playwright browser fixture`
- `Test-Change: .claude/skills/_shared/subroutines/validation/fixtures/formspark/bun.lock cut-heavy-hooks-shared criterion 2: file deleted, Playwright browser fixture`
- `Test-Change: .claude/skills/_shared/subroutines/validation/fixtures/formspark/fixture-server.mjs cut-heavy-hooks-shared criterion 2: file deleted, Playwright browser fixture`
- `Test-Change: .claude/skills/_shared/subroutines/validation/fixtures/formspark/formspark.spec.ts cut-heavy-hooks-shared criterion 2: file deleted, Playwright browser fixture`
- `Test-Change: .claude/skills/_shared/subroutines/validation/fixtures/formspark/.gitignore cut-heavy-hooks-shared criterion 2: file deleted, Playwright browser fixture`
- `Test-Change: .claude/skills/_shared/subroutines/validation/fixtures/formspark/package.json cut-heavy-hooks-shared criterion 2: file deleted, Playwright browser fixture`
- `Test-Change: .claude/skills/_shared/subroutines/validation/fixtures/formspark/playwright.config.ts cut-heavy-hooks-shared criterion 2: file deleted, Playwright browser fixture`
- `Test-Change: .claude/skills/_shared/subroutines/validation/fixtures/formspark/serve.mjs cut-heavy-hooks-shared criterion 2: file deleted, Playwright browser fixture`
- `Test-Change: .claude/skills/_shared/subroutines/validation/fixtures/formspark/static-botpoison.html cut-heavy-hooks-shared criterion 2: file deleted, Playwright browser fixture`
- `Test-Change: .claude/skills/_shared/subroutines/validation/fixtures/formspark/static-botpoison-origins.html cut-heavy-hooks-shared criterion 2: file deleted, Playwright browser fixture`
- `Test-Change: .claude/skills/_shared/subroutines/validation/fixtures/formspark/static-unprotected.html cut-heavy-hooks-shared criterion 2: file deleted, Playwright browser fixture`
- `Test-Change: .claude/skills/_shared/subroutines/validation/fixtures/formspark/upload-page.html cut-heavy-hooks-shared criterion 2: file deleted, Playwright browser fixture`
- `Test-Change: .claude/skills/_shared/subroutines/validation/fixtures/formspark/upload-serve.mjs cut-heavy-hooks-shared criterion 2: file deleted, Playwright browser fixture`
- `Test-Change: .claude/skills/_shared/subroutines/validation/fixtures/formspark/upload.spec.ts cut-heavy-hooks-shared criterion 2: file deleted, Playwright browser fixture`

#### c0c628e83f4a test(lean-tests): dead selftest ignore entry for selection-rendered removed

- `Test-Change: package.json cut-heavy-hooks-shared criterion 7: dead path-ignore entry for the deleted selection-rendered test removed`

#### 56b8ad9f8361 test(lean-tests): F3 — factory-update runner parallelized under the 5 s runner bound

- `Test-Change: .claude/skills/admin-factory-update/test/run-fixtures.ts cut-heavy-hooks-shared criterion 3: serial fixture chain parallelized under the 5 s runner bound`
- `Test-Change: .claude/skills/admin-factory-update/test/run-one.ts cut-heavy-hooks-shared criterion 3: child worker for the parallel fixture pool`
- `Test-Change: .claude/skills/admin-factory-update/test/root-lock.fixtures.ts cut-heavy-hooks-shared criterion 3: staged cases split out, serial critical path halved`
- `Test-Change: .claude/skills/admin-factory-update/test/root-lock-staged.fixtures.ts cut-heavy-hooks-shared criterion 3: split half of the root-lock cases`
- `Test-Change: .claude/skills/admin-factory-update/test/root-lock-shared.ts cut-heavy-hooks-shared criterion 3: shared helpers for the split root-lock files`

#### d13847e281fc test(lean-tests): F1 — owned on-demand browser tests and heavy self-test mode removed

- `Test-Change: .claude/skills/dev-lens-connector/test/selection-rendered.test.ts cut-heavy-hooks-shared criterion 2: file deleted, drove real browser CLI`
- `Test-Change: .claude/skills/_shared/subroutines/validation/fixtures/formspark cut-heavy-hooks-shared criterion 2: folder deleted, Playwright browser specs`
- `Test-Change: .claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs cut-heavy-hooks-shared criterion 2: heavy --self-test mode removed, product path unchanged`
- `Test-Change: .claude/hooks/tests/port-contract.test.ts cut-heavy-hooks-shared criterion 7: serve.mjs section removed with the deleted fixture server`
- `Test-Change: .claude/hooks/tests/verify-on-demand.txt cut-heavy-hooks-shared criterion 7: two entries for deleted browser tests removed`
