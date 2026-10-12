# Slot B review: check-scratch

Date: 2026-10-11
Base: `35bd4ce02db82187c70f687f8e65d9fcc378eecf`
Reviewed head: `13c68fc4d81f3812b2837aef64786c23552583e7`
Verdict: **fix**

## Scope and grounding

Initial blind review of the complete base-to-head implementation against brief.md, design.md, plan.md including implementation notes, readiness.yaml, and implementation/report.md. Debate is off, so positions-B.md and rebuttal-B.md are absent as expected. No peer review was read or peer contacted. Read akrogon config and the check-issue ponytail guidance. Followed docs/reference-index.md to hook README/AREA and .claude/docs/validation.md, and inspected the changed capture fixture READMEs and their actual producer/cleanup contracts. No AREA.md or lesson removal appears in the diff. The unchanged validation documentation's sandbox/isolate description remains accurate. Changed capture documentation is assessed with its live writers below.

## Verification

- `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'`: exit 0, no dependency changes.
- `bun test --timeout=30000 --isolate ./.claude/hooks/tests/run-with-root-state-guard.test.ts ./.claude/hooks/tests/check-slot-scratch-run.test.ts ./.claude/workflow/scripts/dispatch-costs-route.test.ts`: exit 0, 56 pass, 0 fail. Log: implementation/review-B-evidence/run-0.log. The real wrapper case plants `.temp/planted`, obtains exit 1 despite child exit 0, and asserts the path diagnostic. Existing root-sentinel and flag-off behavior also passes.
- `bun test ./.claude/skills/dev-cf-pages-deploy/test/regression/concurrent-ledger-write.test.ts`: exit 0, 1 pass. At process exit its private TMPDIR still contained `ledger-Rg8IvA/ledger.json`. Log: implementation/review-B-evidence/run-1.log.
- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t 'writeJsonAtomic preserves formatted JSON output'`: exit 0, 1 pass, 273 filtered. At process exit its private TMPDIR still contained `dev-cf-workers-deploy-json-atomic-9jjSez` with project, handoff, config, and atomic output files (20 nonsymlink entries in the listing). Log: implementation/review-B-evidence/run-2.log.
- `bun .claude/workflow/scripts/run-batch-lane-trace.ts`: exit 2 for the driver's documented dirty-tree refusal. Used a copied private Git index with `package.json` removed from that index only, and a private TMPDIR. Real working tree/index unchanged. At exit `batch-lane-trace-x338JX` remained. Log and condition/result: implementation/review-B-evidence/batch-dirty-failure.log and batch-dirty-failure-result.json.
- All proof scratch trees were removed by the reviewer after recording their post-exit existence. No live model sessions, consumer mutations, trust-store changes, or external API calls were made. readiness grants and retained lists are empty. No operator action is needed for these local findings.
- The report supplies prior full `hooks:selftest` evidence (3515 pass, 0 fail and identical ignored-entry listings), parity 23/23, contracts pass and hooks:typecheck pass. These are reported implementation evidence, not new B runs. Configured checks overlap those results. B reran only the focused tests and failure scenario needed to resolve cleanup concerns. No configured check was red, so the red-on-base rule did not apply. No merge_checks were run.

## Fixes

### F1: moved test writers still leave their run roots after passing

Locations: `.claude/skills/dev-cf-pages-deploy/test/regression/concurrent-ledger-write.test.ts:9`, `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:676,939`, `.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts:42`, `.claude/skills/dev-render-satellite/test/run-render-sites.test.ts:26`.

Actual source: running the repository's real moved ledger regression test or Workers deploy atomic-output test through `bun test`, as recorded above. Both allocate their own mkdtemp root, complete successfully, and retain it. The ledger test has no cleanup. Workers deploy's afterEach restores environment/mocks only and does not remove fixture roots. The moved Workers setup fixture allocator likewise has no matching root teardown. Renderer run-render-sites removes child roots in some cases but has no cleanup for its new parent RUNS root.

Consequence today: every normal run can leave fixture data, projects, handoffs, and configs outside the checkout. Moving those bytes to TMPDIR does not satisfy the operator's delete-by-default requirement. A passing checkout sensor cannot detect this leak because it only sees checkout ignored entries.

Hits brief criterion 3 (each moved writer's root absent after normal exit), D3, and the per-writer cleanup proof in plan acceptance evidence. Fix root ownership/teardown on success and failure, including parent mkdtemps, and add a real process-boundary proof that catches retained roots. Audit the other moved test writers for the same omission. The preload's separate pre-existing `tamdoma-hooks-spec-*` residue observed in these runs is not attributed to this leaf or included as a Fix.

### F2: moved live/recording drivers keep scratch consumers instead of exporting evidence and cleaning scratch

Locations: `.claude/workflow/scripts/run-batch-lane-trace.ts:497`, `.claude/workflow/scripts/run-effort-guard-live.ts:253`, `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts:515,552`, `capture-verify.ts:141`, `capture-stage-4-pitch.ts:263`.

Actual source: the supported batch trace CLI's dirty-tree refusal, exercised above, creates its default root before assertCleanTree and exits 2 without removing it. The same driver has no run-root teardown on its successful path. `run-effort-guard-live` creates/copies a full consumer per run, writes receipts, and returns without cleanup. `capture-review` and `capture-verify` require a later separate cleanup invocation and retain their full consumer trees on the record path. Pitch capture deletes case subdirectories in finally but leaves the newly allocated parent EVIDENCE_ROOT.

Consequence today: even ordinary refused batch runs leak roots. Completed or failed live drivers can leave full framework/consumer copies rather than only named logs/evidence. The effort checker currently depends on reading the retained consumer, so a repair must export the needed evidence before deletion, not simply delete its inputs and break checking.

Hits criteria 3 and 7 and design's explicit kept-set rule (logs/named evidence only, exported before scratch removal). A consumer tree is not all kept evidence merely because its root is called evidence-root. Separate kept artifacts from owned scratch and clean every owned root on all normal success/failure exits. Preserve only the caller's evidence holder. Add lifecycle failure proof at the real CLI boundary without launching a live session.

### F3: mockup writers still share a fixed symlink between runs

Locations: `.claude/workflow/scripts/record-mockup-bundle.ts:62-74`, `.claude/workflow/scripts/record-mockup-video.ts:90-102`.

Actual source: two invocations of either supported recording CLI against its configured CONSUMER, including `--no-rebuild`. Each resetScratch makes a private mkdtemp but unconditionally removes the same `CONSUMER/.temp/mockup-bundle` or `CONSUMER/.temp/mockup-video` path and recreates it pointing to its own root. Subsequent writes in both invocations still use the fixed SCRATCH_REL inside the consumer.

Concrete trace: A creates the shared link pointing at root A. B removes it and links the same name to root B. A's next consumer-relative scratch write now lands in B's root. When B exits it removes root B while A still references the shared link. Distinct mkdtemp target names therefore do not isolate the actual write path. The exit handlers also leave the fixed link dangling.

Consequence today: concurrent runs can see/overwrite each other's scratch and lose files when a sibling exits. Hits criterion 4, the brief's reason for moving fixed-name writers, and D3. Remove the shared writable alias from the run path. Keep consumer path strings only where they are inert evidence/contract fields, with a per-run consumer or equivalent actual isolated target. Verify two overlapping invocations preserve the sibling's files through one run's cleanup. No live recapture was performed or required to establish this traced reachable concurrency defect.

### F4: failure evidence ignores the caller's named holder

Locations: `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-landing.ts:55-60,660-664,684`, `capture-local.ts:92-96,675`, `capture-website.ts:84-88,752,781`, `capture-research.ts:58-62,595,616`; `.claude/skills/dev-render-satellite/test/variant-geometry.test.ts:332`.

Actual source: a supported landing/local/website capture with `--evidence-root <holder>` whose session or validation fails. The catch path writes the partial recording to failureDir(), which always allocates another mkdtemp unrelated to that supplied path. The final cleanup removes the run under the supplied holder. Research capture has no caller-holder option for its new failure root. The real variant-geometry test similarly retains trace.zip and boxes.json in an unreported random temp directory without any caller-named route.

Consequence today: the caller cannot collect the promised failure evidence from its named holder, and retained artifacts remain in arbitrary temporary directories. This breaks the leaf's evidence contract even though some paths are printed. Hits criteria 5 and 7 and the design exclusion assigning kept-artifact export routes to this leaf. Provide a caller-named destination for kept evidence, write/export failure evidence there before scratch cleanup, and prove both artifact survival and scratch absence on failure. D5's explicitly allowed evidence-only defaults for slot/effort checkers are not included in this finding.

### F5: required writer-route/isolation proofs are missing at the moved boundaries

Locations: `.claude/skills/dev-cf-pages-deploy/test/_helpers/site-fixture.ts:31`, `network-fixture.ts:90`; `.claude/hooks/tests/batch-lane-fixtures.test.ts:27`, `gate-repairs-adapter.test.ts:38`, and most other moved writer test files.

Scenario: two overlapping site-fixture or network-fixture invocations must allocate separate roots, maintain independent files, and leave no scratch after their owning runs end. Plan Acceptance evidence explicitly names site-fixture/network-fixture as collision-critical pair proofs, alongside route/cleanup proof for each moved writer. No added test covers those fixture root lifecycle outcomes. Existing concurrent-ledger/deploy-index cases exercise updates within one fixture rather than isolation of two fixture runs. Most W1 changes replace the root and add cleanup calls without any route/post-exit assertion.

Consequence today: criterion 4 has no regression proof for these named collision-critical writers, and criterion 3's failures can pass the entire existing suite, as F1 demonstrates. The sensor cannot substitute for those tests because outside-checkout residue is invisible to it. Hits criteria 3/4 and the explicit plan verification map. Supply the smallest actual writer-boundary route/cleanup and overlapping-pair proofs. These may share a harness, but must execute the real writers and catch shared-root or omitted-cleanup behavior rather than grep source. F1-F4 fixes also need their corresponding regression proof. The existing size-fit two-live-roots/cleanup case is useful and is not rejected merely because construction is sequential.

## Test-change trailer review

Read the installed akrogon `src/test-files.ts`: test/fixture/e2e directory segments and test/spec/e2e basenames all count, including fixture READMEs and capture scripts. Listed below are every Test-Change trailer and its original continuation from base..HEAD, grouped by commit.

Judgment: scratch relocation citations refer to this leaf's brief criteria 1/3 and plan D3/D4, which require the old checkout destination to change. Changes to handoff paths preserve the actual consumer path contract, and deploy-core's corresponding asserted values follow the new scratch boundary. The replaced record-satellite refusal expectation contradicts fresh mkdtemp allocation and is correctly replaced by preservation/cleanup assertions. Restoring the spec override is supported by the actual preload-to-spawn path reported and inspected, and the sandbox test now checks that contract plus the no-prior case. The removed validate-handoff fixture mkdir/rm pair supplied no assertion or required fixture content. The receipt tree pin changes with the actual design-create-components test tree and does not erase a verdict. Capture fixture docs/scripts cite the changed root interface; their outstanding lifecycle defects are F2/F4, not an unsupported expectation change. Later citation-only commits add fuller explanations for originally empty trailers. Those empty trailers alone do not constitute a functional defect, because the supporting brief/source is available in the plan, diff and fuller citations. New route/sensor tests do not need an old-expectation source. No test mocks its own changed unit under test: the spawn spies inspect the real spawner's constructed env, with lifecycle coverage gaps separately recorded above.

### 719f3df2b66b

```text
Test-Change: .claude/hooks/tests/batch-size-fit.test.ts moved scratch root to os.tmpdir per check-scratch plan
Test-Change: .claude/hooks/tests/batch-lane-fixtures.test.ts moved scratch root to os.tmpdir per check-scratch plan
Test-Change: .claude/hooks/tests/batch-lane-rewrite.test.ts moved scratch root to os.tmpdir per check-scratch plan
Test-Change: .claude/hooks/tests/batch-scripts.test.ts moved scratch root to os.tmpdir per check-scratch plan
Test-Change: .claude/hooks/tests/gate-repairs-adapter.test.ts moved scratch root to os.tmpdir per check-scratch plan
Test-Change: .claude/hooks/tests/inject-schema-facts.test.ts moved scratch root to os.tmpdir per check-scratch plan
```

### cc7325eda787

```text
Test-Change: .claude/hooks/tests/csp-spine.test.ts scratchDir and the stage-5 prep root moved to os.tmpdir mkdtemp plus a createScratchRepo root pinned via CLAUDE_PROJECT_DIR for the in-process runPrep call; SITE_GENERATED now also removes the fixture site's build-published record and node_modules so git status stays unchanged; no expectation weakened.
Test-Change: .claude/hooks/tests/schema-spine.test.ts SCRATCH moved from <repo>/.temp/schema-spine-test to a createScratchRepo root with a node_modules symlink for bunx; repoRel anchors scratch files at the scratch root and lane children spawn there so receipt dirs compare clean; recorded proof-34b strings kept verbatim; no expectation weakened.
Test-Change: .claude/hooks/tests/verification-gates.test.ts both satellite sandboxes now mkdtemp under os.tmpdir instead of <cwd>/.temp; no expectation weakened.
Test-Change: .claude/hooks/tests/slot-render.test.ts fixtureRoot moved to a createScratchRepo root cleaned in afterAll; temp skill dirs still land under the real skills tree via the repoRoot constant; no expectation weakened.
Test-Change: .claude/hooks/tests/unit-outcome-consumers.test.ts fixtureRoot moved to a createScratchRepo root and spawned batch-lane runs with cwd inside it so '/'-rooted and absolute paths resolve under the scratch root; no expectation weakened.
Test-Change: .claude/hooks/tests/context7-connector.test.ts per-run tmpBase moved to an os.tmpdir mkdtemp removed in afterAll; connector script does no repo-relative writes so spawn cwd unchanged; no expectation weakened.
Test-Change: .claude/hooks/tests/foundation-split-acceptance.test.ts compRoot moved under <scratch>/.temp inside a createScratchRepo whose git root anchors the spawned lane CLIs; inject-context gets the scratch-absolute handoff because it resolves paths against its own script tree; no expectation weakened.
Test-Change: .claude/hooks/tests/apply-change-routes.test.ts recorded .temp/apply-change-proof mount moved from the checkout into a createScratchRepo root validated under pinned CLAUDE_PROJECT_DIR/TAMDOMA_TEST_SPEC_ROOT with seeded workspace state; recorded handoff strings verbatim; no expectation weakened.
```

### fcd57327782a

```text
Test-Change: .claude/hooks/tests/check-slot-scratch-run.test.ts check-scratch brief-3 AC2-3 (caller-named artifact path, mkdtemp default): fixtures pass --artifact inside their own mkdtemp dir, added --artifact routing and no-flag/.temp-absent cases; no existing expectation weakened.
Test-Change: .claude/hooks/tests/handoff-resolver.test.ts check-scratch brief-3 AC1 (no owned writes under checkout .temp): TEST_DIR pinned under the existing createTempProjectRoot mkdtemp and the repo-root cache reset, instead of resolveInRepo against a possibly stale cache; no existing expectation weakened.
Test-Change: .claude/hooks/tests/residue-triage.test.ts check-scratch brief-3 AC1 (no owned writes under checkout .temp): seedArtifact and binding files moved from process.cwd() to a createScratchRepo root pinned via CLAUDE_PROJECT_DIR; no existing expectation weakened.
```

### a6d9275ab803

```text
Test-Change: .claude/hooks/tests/run-with-root-state-guard.test.ts
```

### 5382ebc2885c

```text
Test-Change: .claude/workflow/scripts/dispatch-costs-route.test.ts check-scratch brief-5 AC1-3,5 (env routing, flag routing): new file proves captures write under <dir>/hook-capture and <dir>/skill-response-capture when TAMDOMA_CAPTURE_DIR is set and under <repo>/.temp when unset, spawn-env routing for session-trace and runClaude via a Bun.spawn stub, findAttestation's env/fallback capture lookup, and the --scratch-root/--receipts/--artifact defaults and overrides; no existing expectation weakened.
```

### dcce7ac3656c

```text
Test-Change: .claude/skills/arch-create-analytics-config/test/declined-import.test.ts check-scratch brief-6 AC1 (owned scratch leaves checkout .temp): fixture root moved to mkdtemp under os.tmpdir with .claude and node_modules symlinks; no expectation weakened.
Test-Change: .claude/skills/arch-create-analytics-config/test/selftest-aggregation.test.ts check-scratch brief-6 AC1: copied skill roots sit under .claude/skills/<skill> in a scratch repo with symlinked .claude siblings and node_modules so the 4-level repoRoot lookup still resolves; no expectation weakened.
Test-Change: .claude/skills/arch-define-entity/test/generate-persona.test.ts check-scratch brief-6 AC1: run root moved to mkdtemp with CLAUDE_PROJECT_DIR and TAMDOMA_TEST_SPEC_ROOT pinned and restored; no expectation weakened.
Test-Change: .claude/skills/arch-define-entity/test/select-identity.test.ts check-scratch brief-6 AC1: fixture root moved to mkdtemp under os.tmpdir; no expectation weakened.
Test-Change: .claude/skills/arch-differentiate-satellite-anatomy/test/acceptance.test.ts check-scratch brief-6 AC1: spawn children run against a mkdtemp scratch root via CLAUDE_PROJECT_DIR env; no expectation weakened.
Test-Change: .claude/skills/arch-differentiate-satellite-anatomy/test/question-records.test.ts check-scratch brief-6 AC1: fixture root moved to mkdtemp under os.tmpdir; no expectation weakened.
Test-Change: .claude/skills/design-create-components/test/coverage-runner-aggregation.test.ts check-scratch brief-6 AC1: copied skill roots sit under .claude/skills/<skill> with symlinked siblings so shared-library lookups resolve; no expectation weakened.
Test-Change: .claude/skills/design-create-compositions/test/aggregation.test.ts check-scratch brief-6 AC1: same scratch repo layout for the 4-level repoRoot verifier scripts; no expectation weakened.
Test-Change: .claude/skills/dev-cf-pages-deploy/test/_helpers/network-fixture.ts check-scratch brief-6 AC1: fixture root moved to mkdtemp; no expectation weakened.
Test-Change: .claude/skills/dev-cf-pages-deploy/test/_helpers/site-fixture.ts check-scratch brief-6 AC1: fixture root moved to mkdtemp; no expectation weakened.
Test-Change: .claude/skills/dev-cf-pages-deploy/test/regression/concurrent-ledger-write.test.ts check-scratch brief-6 AC1: fixture root moved to mkdtemp; no expectation weakened.
Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts check-scratch brief-6 AC1: fixture roots moved to mkdtemp pinned via CLAUDE_PROJECT_DIR and TAMDOMA_TEST_SPEC_ROOT with a node_modules symlink; handoff fields and run* calls emit repo-relative paths via repoRelativePath; marker-rooted test restructured to real /.temp and /.spec markers; no expectation weakened.
Test-Change: .claude/skills/dev-cf-workers-setup/test/setup-core.test.ts check-scratch brief-6 AC1: fixture root moved to mkdtemp; no expectation weakened.
Test-Change: .claude/skills/dev-render-satellite/test/render-frozen-tight-list.test.ts check-scratch brief-6 AC1: scratch moved to mkdtemp; no expectation weakened.
Test-Change: .claude/skills/dev-render-satellite/test/run-render-sites.test.ts check-scratch brief-6 AC1: scratch moved to mkdtemp; no expectation weakened.
Test-Change: .claude/skills/dev-render-satellite/test/variant-geometry.test.ts check-scratch brief-6 AC1: scratch moved to mkdtemp; no expectation weakened.
Test-Change: .claude/skills/test-audit-satellite-network/test/fixture-reporting.test.ts check-scratch brief-6 AC5 (no new !! entries): asserts no tmpdir leftovers instead of checkout .temp leftovers; no expectation weakened.
Test-Change: .claude/skills/write-satellite-content/test/batch-admission.test.ts check-scratch brief-6 AC1: handoffs written under a mkdtemp spec root and passed as /.spec/ args so enforce/inject-context resolve them through the spec-root override; no expectation weakened.
Test-Change: .claude/skills/write-satellite-content/test/batch-sentinel-instruction.test.ts check-scratch brief-6 AC1: SKILL.md arg moved to /.spec/ under the mkdtemp spec root; no expectation weakened.
```

### b2ea42b58b4b

```text
Test-Change: .claude/hooks/tests/spec-sandbox-paths.test.ts
```

### a14489564dad

```text
Test-Change: .claude/hooks/tests/record-satellite-write-stage.test.ts
check-scratch brief-7 AC1-3 (mkdtemp scratch root): replaces the
'pre-existing scratch is refused' test with a 'pre-existing checkout
scratch is preserved' test that asserts the run scratch lands under
os.tmpdir() and is removed on failure, since mkdtemp makes the
pre-existing collision unrepresentable; failure-attempt tests now also
assert the logged scratch root is gone; validate-handoff-fixtures.test.ts
loses only the dead .temp mkdir/rmSync, no expectation weakened.
```

### dd5371f6739f

```text
Test-Change: .claude/hooks/tests/validate-handoff-fixtures.test.ts removed a dead .temp/fixtures/lens-connector mkdir/rmSync pair; no expectation changed
Test-Change: .claude/skills/admin-satellite-network-decommission/test/run-fixtures.ts mkdtemp root replaces checkout .temp; fixture behavior unchanged
Test-Change: .claude/skills/cast-draft-changelog/test/run-fixtures.ts mkdtemp roots replace checkout .temp; fixture behavior unchanged
Test-Change: .claude/skills/cast-satellite-status-report/test/run-fixtures.ts mkdtemp root replaces checkout .temp; fixture behavior unchanged
Test-Change: .claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts mkdtemp root replaces checkout .temp; fixture behavior unchanged
Test-Change: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts mkdtemp roots replace checkout .temp; fixture behavior unchanged
Test-Change: .claude/workflow/scripts/e2e/mockup-video-playback.spec.mjs stale .temp comment updated only
```

### 33365a923cca

```text
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/README.md evidence-root wording updated for mkdtemp defaults; no fixture bytes changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/recordings/README.md evidence-root wording updated for mkdtemp defaults; no fixture bytes changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/README.md evidence-root wording updated for mkdtemp defaults; no fixture bytes changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/README.md evidence-root wording updated for mkdtemp defaults; no fixture bytes changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-landing.ts default evidence root moved to mkdtemp; --evidence-root verbatim
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-local.ts default evidence root moved to mkdtemp; --evidence-root verbatim
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-research.ts default evidence root moved to mkdtemp; --evidence-root verbatim
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts default evidence root moved to mkdtemp; --case cleanup requires --evidence-root
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-stage-4-pitch.ts default evidence root moved to mkdtemp
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-verify.ts default evidence root moved to mkdtemp; --case cleanup requires --evidence-root
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts default evidence root moved to mkdtemp; --evidence-root verbatim
Test-Change: .claude/hooks/tests/fixtures/shape-inline-trace/trace-receipt.json source_skill_tree re-pinned to HEAD tree after leaf moved skill test scratch
Test-Change: .claude/hooks/tests/fixtures/size-fit/size-fit-copy.ts mkdtemp parent under os.tmpdir plus node_modules symlink for copied-script requires
Test-Change: .claude/skills/dev-render-satellite/test/record-expectations.ts default run root moved to mkdtemp under os.tmpdir
```

### 13c68fc4d81f

```text
Test-Change: .claude/hooks/tests/record-satellite-write-stage.test.ts replaces refused-scratch case with mkdtemp scratch assertion; validate-handoff-fixtures loses only a dead .temp mkdir
Test-Change: .claude/hooks/tests/run-with-root-state-guard.test.ts new check-scratch describe covers sensor AC cases; existing guard assertions untouched
Test-Change: .claude/hooks/tests/spec-sandbox-paths.test.ts asserts reset-restores-previous semantics plus unset-when-no-prior case
```

## Disposition

No Nits, reusable lesson additions, operator actions, or commits in this review. Request check.repair with verdict fix. Actual phase result will be recorded after the command.

Phase command: `akrogon phase check-scratch check.repair --slot B --verdict fix` exited 0 and returned `moved check.repair`. It also reported `held framework on caa617ec986c15fe9d79fe1a427bdf2fd21bb8a7` for the configured framework:verify merge command. This review did not execute that merge command.

## 2026-10-11 check.repair — slot B

Starting reviewed head: `13c68fc4d81f3812b2837aef64786c23552583e7`.
Repair head: `32547d9da4017b1b274ef748f25fbf6d812a9dbd`.

### Repaired

**F1:** added a process-boundary regression test, then fixed teardown for the ledger regression, Workers deploy/setup fixture roots, renderer RUNS parent, and the gate-build-at-commit parent uncovered during the audit. The audit also found that both shared Pages fixture helpers leaked their roots in all callers. They now register each root immediately after allocation and remove owned roots in afterEach, including when fixture construction or test assertions fail. Checked all helper imports: only the four Pages test suites use them. No existing expectations, fixtures, or recorded outputs changed.

- Test commit: `c9293977b` (`scratch-writer-cleanup.test.ts`). New file, so no old-test Test-Change trailer required.
- Fix commit: `32547d9da`. Contains one Test-Change trailer per changed existing test/helper file, citing review-B F1 and brief criterion 3.
- Initial before-fix run: `bun test ./.claude/hooks/tests/scratch-writer-cleanup.test.ts`, exit 1, 0 pass/5 fail, each failing because its real child's owned root remained after exit. Log: implementation/repair-B-evidence/check-scratch-F1-before.log.
- Audit before-fix run: same command, exit 1, 5 pass/2 fail. The two additional real Pages writer cases left `dev-cf-pages-deploy-*` and `network-deploy-tests-*` roots. Log: implementation/repair-B-evidence/check-scratch-F1-audit-before.log.
- After-fix run: same command, exit 0, 7 pass/0 fail. Log: implementation/repair-B-evidence/check-scratch-F1-after.log. Each case uses a private TMPDIR, runs a real existing test through a separate Bun process, checks post-exit root absence, and removes its proof container in finally. Pre-existing unrelated spec preload roots are not treated as leaf-owned writers.
- Full affected suites: `bun test --timeout=300000 --isolate ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts ./.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts ./.claude/skills/dev-cf-pages-deploy/test/network-deploy.test.ts ./.claude/skills/dev-cf-pages-deploy/test/renderer-deploy-contract.test.ts ./.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts`, exit 0, 378 pass/0 fail. Log: implementation/repair-B-evidence/check-scratch-F1-suites.log.

### Handed to A

- **F2:** live/recording scratch cleanup plus evidence export across batch trace, effort runner/checker and review/verify/pitch capture. Separating retained evidence from consumer trees and preserving checker inputs is too large for this repair pass. The recorded dirty-tree batch refusal still leaks its default root. No partial F2 repair was committed.
- **F3:** mockup bundle/video write through a shared fixed consumer alias and also mutate the same consumer outside scratch. Correct isolation needs per-run consumer ownership across those pipelines, not just a different symlink name. That repair is too large for this pass. Both concurrency defects remain open.
- **F4:** missing caller-holder/export units for capture failure recordings and variant-geometry evidence, with artifact survival/cleanup proof. These are missing planned units and need the producer/export work together with the F2 lifecycle changes. Existing capture failures still put their artifacts outside the caller's named holder.
- **F5:** missing planned per-writer route proofs and overlapping site/network fixture pair proofs. F1 now supplies process-boundary cleanup proof for the seven audited cases, but this does not replace the remaining inventory's route proofs or concurrent pair outcomes. Hand the remaining planned units to A.

This follows check-issue's check.repair rule: “B repairs every Fix except plan or design changes, missing planned units, required live runs, and work B judges too large for its pass.” Each exception goes under Handed to A, then B moves to check.fix. No operator-only finding is open. No live runs or external mutations were performed, and readiness grants/retained lists remain empty. No plan/design edits or reusable Nit additions.

### Done-criterion proofs and checks

1. **Clean hooks:selftest:** configured selftest command exited 0, 3522 pass/0 fail across 234 files. Full checkout `git status --porcelain --ignored` was identical before/after. Sensor active through the package script.
2. **Planted leftover fails and names it:** the full selftest includes the real wrapper's child-exit-0/planted `.temp/planted` case and combined sentinel/child-failure cases, all passing. No sensor code changed during repair.
3. **Owned temp roots disappear:** seven F1 real-process cases pass after showing failures before the repair. Full leaf criterion remains incomplete while F2 and the remaining F5 writer proofs are open.
4. **Concurrent isolation:** existing size-fit two-live-root/cleanup case passes inside full selftest. The mockup alias violates this outcome (F3) and site/network overlapping pair proof remains missing (F5), so this criterion is not claimed complete.
5. **Named evidence holder:** hooks selftest includes slot-scratch artifact routing. `bun test --isolate ./.claude/workflow/scripts/dispatch-costs-route.test.ts` exited 0, 12 pass/0 fail (implementation/repair-B-evidence/check-scratch-repair-holder-proof.log), covering effort path flags and capture env routes. F4 still prevents full criterion completion.
6. **No checkout scratch instruction:** inspected `.temp` references in repaired/new files. Remaining hits are the unchanged marker-rooted handoff test and fixture-private `.temp` path, or filenames containing `.template`. Added code contains no checkout scratch instruction. No documentation changed in repair.
7. **Failure keeps named artifact, drops scratch:** F1 teardown is attached to afterEach/finally, and affected suites include expected validation/failure cases. Whole-leaf artifact survival/export outcome remains incomplete under F2/F4, with the existing dirty-tree failure evidence retained in the review. No missing outcome is presented as passing.
8. **Every configured checks command:** parity, contracts, test, test_changed and selftest all exited 0. Each command, arguments, log path, terminal exit status and before/after checkout comparison are recorded in implementation/repair-B-evidence/results.json. All checkout comparisons were unchanged. Logs retained beside it. Contracts emits warnings but returns its normal successful `contracts: ok` result. No red/base comparison was needed. No merge_checks command ran.

`git diff --check` passed. The code worktree is clean after the two F1 commits. Request check.fix for the four Handed to A items. Phase result follows below.

Actual phase result: `akrogon phase check-scratch check.fix --slot B` exited 0 and returned `moved check.fix`. It again reported the existing framework hold at `caa617ec986c15fe9d79fe1a427bdf2fd21bb8a7` for the configured framework:verify merge command. This pass did not run that merge command.


## 2026-10-11 check.review re-check after A check.fix — slot B

Repair-diff base: `32547d9da4017b1b274ef748f25fbf6d812a9dbd` (B's recorded repair head).
Reviewed head: `6cc49f8c5b4365b8eae7268871fb4dcda3ec11d3`.
Initial reviewed head: `13c68fc4d81f3812b2837aef64786c23552583e7`.
Verdict: **fix**.

### Scope and verification

Reviewed only A's five repair commits after B's F1 repair, confirming F2–F5 against the unchanged brief/design criteria and the updated plan/report implementation notes. F1 remains closed. No replay evidence was required because this check.fix did not follow a red merge. Read the changed capture fixture README behavior and live script headers. No AREA.md or lesson deletion is in the repair diff. The implementation notes' broader definition of retained evidence does not satisfy the brief's root-removal/caller-holder outcomes or the design's explicit export-before-removal rule.

- Dependency setup: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'`, exit 0, no changes.
- Focused command: `bun test --isolate ./.claude/hooks/tests/scratch-writer-cleanup.test.ts ./.claude/hooks/tests/scratch-writer-isolation.test.ts ./.claude/hooks/tests/context-acceptance-consumer-lock.test.ts`, exit 0, **17 pass/0 fail**. Log: `implementation/recheck-B-evidence/focused-tests.log`.
- F6 CLI probe: ran the real effort runner with a caller scratch root and named receipts holder, private HOME/TMPDIR, and a local claude executable that writes a transcript under the original cwd's Claude project slug. No live model session or real trust store was used. Selected the runner's verified receipt and supplied identical verified evidence at original/exported consumers to isolate transcript lookup. The real checker exits **0** for the original consumer, then **1** for the runner's exported consumer with exactly `transcript-missing`. Commands, exit statuses, receipt paths and checker artifacts: `implementation/recheck-B-evidence/transcript-results.json`, `transcript-runner.log`, `transcript-original.log/json`, `transcript-exported.log/json`. The probe is corroborating evidence for the actual runner-cwd → transcript-slug → receipt-consumer flow traced below, not a claim of a live guard run.
- Proof container removed in finally, confirmed absent. Code worktree stayed clean. `git diff --check` passed. No commits, external mutations, operator actions or merge_checks in this review.
- A's final report supplies full current-head check evidence: hooks:selftest 3530 pass/0 fail across 235 files, unchanged ignored entries, parity 23/23, contracts and hooks:typecheck green. No extra full rerun was needed. The expected-red F6 probe has a direct cause in the repair diff, so no unrelated-red base comparison applies.

### Findings confirmed

**F2 remains Fix, partially repaired.** Dirty-tree batch refusal now removes its root, effort's owned per-run consumers are removed after .spec export, and review/verify clean their consumers. However, `run-batch-lane-trace.ts:508–513` retains its entire run root whenever any trace receipt exists. The real successful trace path builds the full consumer in that root (`:529`) and writes `trace-receipt.json` (`:894`), so ordinary successful CLI runs still retain the archived consumer tree rather than exporting only named evidence. Calling that root evidence in the plan note does not remove the full framework copy. `capture-stage-4-pitch.ts:275–278` now also retains every full case consumer on a supported capture/session/validation failure, logging its directory without extracting kept artifacts. Consequence: ordinary completed trace runs and failed pitch captures leave full scratch trees on disk. Hits brief criteria 3/7 and design kept-set/export rule. Separate retained checker/recording inputs from full scratch, preserve those inputs at the named holder, and remove owned roots. The new batch test covers refusal only, not the successful retained-consumer path.

**F3 closed.** Both mockup recorders acquire the same consumer flock before ensureConsumer, reset and recording writes. The lock remains held for the full process and is reentrant for the existing inner builder acquisition. Scratch cleanup removes the alias only when it still targets that process's root. Serialization prevents overlapping runs from changing each other's alias or deleting their files. The real two-process lock/claim test passes, including signal cleanup and successor waiting. This satisfies the actual concurrent-isolation outcome without requiring a different consumer topology.

**F4 remains Fix, partially repaired.** Landing/local/website/research failure recordings now route under `--evidence-root`, including new holder options for local/research. The remaining real variant-geometry test still always creates a random retained `variant-geometry-*` directory (`variant-geometry.test.ts:332–339`) for trace.zip and boxes.json with no caller-named export route. Printing that path improves discovery but does not let the caller name its holder. Consequence: running the real geometry test still stores retained trace/boxes outside the caller's evidence destination. Hits brief criterion 5 and design's assigned export route. Add the caller route and a boundary proof of artifact survival plus scratch removal. The trailer's “reported named path” does not establish the required caller-named path.

**F5 remains Fix, partially repaired.** New real-process route cases cover site/network fixtures, batch-lane-fixtures and gate-repairs, supplementing B's seven cleanup cases. But `scratch-writer-isolation.test.ts:178` pairs site with network, then network with site. It never overlaps two site runs or two network runs. A regression giving either helper its own fixed shared root would still produce disjoint site/network roots and pass this test, while two invocations of that same helper could delete each other's files. The brief criterion 4 and plan's collision-critical acceptance scenario explicitly require two runs of the same writer. Supply site/site and network/network overlap proofs at the existing real helper boundary. The remaining moved inventory also lacks the per-writer route/absence proofs required by criterion 3 and the plan acceptance evidence. The green checkout sensor does not prove absence outside the checkout.

### New defect introduced by the repair

**F6 Fix: effort receipt export breaks transcript lookup.**

Locations: `run-effort-guard-live.ts:188–192,325–329`; `check-effort-guard-live.ts:92–119,235–246`.

Actual source: the supported live runner launches Claude with `cwd = scratch`. Claude's main transcript belongs to that original consumer's project slug under `~/.claude/projects`. The repair exports only .spec and changes `receipt.consumer` to `<receipts-dir>/consumers/<run>`. The unchanged checker uses receipt.consumer both for .spec inputs and to calculate the transcript slug. It therefore searches the export's slug, which has no transcript. Its fallback only scans directory names containing `effort-dispatch-guard`; the default `effort-guard-live-scratch-*` roots and supported arbitrary caller roots do not match it. This affects normal default runs as well as named-root runs, not just the probe's fixture path.

Consequence today: a valid run with verified/block evidence and an existing original transcript now waits 30 seconds per receipt and fails with transcript-missing. Blocked receipts additionally lose their required error tool_result evidence. The before/after consumer lookup proof above isolates that failure using the real runner-generated receipt and checker. Hits the existing runner/checker replay contract and F2's explicit requirement to preserve checker inputs while cleaning scratch. Export the transcript or preserve its original source separately from the exported .spec consumer, then prove the runner-produced receipts remain checkable after scratch removal. The new lifecycle test stubs only session_id and never calls the checker, so it misses this regression.

### Test-Change trailer judgment

All added test expectations retain the prior assertions. Existing-file changes cite F2/F3/F4 or the brief criteria, so there is no unsupported expectation deletion. The geometry citation and pitch failure rationale do not close F4/F2 for the reasons above. The local/research caller-route additions and capture failure destinations match the cited criterion. New scratch-writer-isolation.test.ts requires no old-test citation, but its missing same-writer outcomes remain F5. Listed repair trailers follow.

```text
Test-Change: .claude/hooks/tests/context-acceptance-consumer-lock.test.ts review-B F3 and fix-brief-3 AC4 require a real-flock pair proof; add a two-process case exercising the recorders' acquire+claim sequence, asserting the successor waits while the holder lives and that link plus mkdtemp target are gone after signal and normal exits.

Test-Change: .claude/skills/dev-render-satellite/test/variant-geometry.test.ts review-B F4 requires retained trace/boxes under a reported named path; print the kept dir, assertions unchanged.
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-landing.ts review-B F4 and criterion 5 require failure evidence inside the caller's holder; failureDir now writes under evidence-root.
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-local.ts review-B F4 and criterion 5 require failure evidence inside the caller's holder; adds --evidence-root and cleans only the case dir.
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts review-B F4 and criterion 5 require failure evidence inside the caller's holder; failureDir now writes under evidence-root.
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-research.ts review-B F4 and criterion 5 require failure evidence inside the caller's holder; adds --evidence-root.
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts review-B F2 and criterion 3 require consumer removal post-run; finishEvidenceRun owns the default-root lifecycle.
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-verify.ts review-B F2 and criterion 3 require consumer removal post-run; finishEvidenceRun owns the default-root lifecycle.
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-stage-4-pitch.ts review-B F2 and criterion 3 require the default root removed on success; failure keeps and prints the evidence dirs.
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-shared.ts adds finishEvidenceRun; cleanup/removeTrustEntries signatures unchanged.

Test-Change: .claude/hooks/tests/scratch-writer-cleanup.test.ts review-B F2 and brief criteria 3/7 require post-exit lifecycle proof at the real CLI boundary; new cases only, existing expectations untouched.
```

### Disposition

Request check.repair with verdict fix for unresolved F2/F4/F5 and repair-introduced F6. F1 and F3 are closed. No Nits or operator actions. Actual phase result follows.

Actual phase result: `akrogon phase check-scratch check.repair --slot B --verdict fix` exited 0 and returned `moved check.repair`. The command again reported the existing framework hold at `caa617ec986c15fe9d79fe1a427bdf2fd21bb8a7` for the configured framework:verify merge command. This review did not run that command.


## 2026-10-11 check.repair round 2 — slot B

Starting reviewed head: `6cc49f8c5b4365b8eae7268871fb4dcda3ec11d3`.
Repair head: `c5f364d74fb07df573edb6ffa8ca8bd2ac7d8192`.
Read the latest re-check findings F2/F4/F5/F6. F1/F3 remain closed.

### Repaired

**F6:** preserve the original transcript consumer independently from the exported state consumer. The runner writes `transcript_consumer` before repointing `consumer` to the .spec export. The checker uses that original consumer's Claude project slug for its transcript lookup, even after the owned scratch root is removed. Older receipts without the field continue using their existing consumer path. No evidence requirement was weakened, and no existing test/fixture/output was changed.

- Regression test commit: `79f562fde`. New `effort-guard-export.test.ts` runs the real runner with a named receipts holder, private HOME/TMPDIR and a local Claude CLI fixture producing cwd-keyed transcripts and verified/block hook evidence. The changed runner/checker are real processes. It asserts owned-root absence before checking all four actual runner receipts and their exported .spec inputs. Fixture artifacts and transcripts are removed in finally.
- Before-fix command: `bun test ./.claude/hooks/tests/effort-guard-export.test.ts`, exit 1, 0 pass/1 fail. The verified receipt fails with exactly `transcript-missing` after the scratch root has already been removed. Log: `implementation/repair-B-round2-evidence/F6-before.log`.
- Fix commit: `c5f364d74`. Only the two production runner/checker scripts changed. Neither matches the test-file path rule, so no Test-Change trailer is required.
- After-fix same command: exit 0, 1 pass/0 fail, 11 assertions. All four runner-produced receipts pass, including the three blocked outcomes requiring transcript error tool_result evidence. Log: `implementation/repair-B-round2-evidence/F6-after.log`.
- Holder/capture interface proof: `bun test --isolate ./.claude/workflow/scripts/dispatch-costs-route.test.ts`, exit 0, 12 pass/0 fail. Log: `implementation/repair-B-round2-evidence/holder-routing.log`.

### Handed to A

- **F2:** retained full batch-trace consumers and failed pitch-capture consumers still need explicit artifact extraction, receipt/checker path reconciliation, and scratch removal. This is larger than this repair pass. The plan note redefining a complete consumer as evidence must be reconciled with the unchanged brief/design export-before-removal outcome. No partial F2 change was made here.
- **F4:** the caller-named geometry trace/boxes export route and its lifecycle proof are missing planned units. A owns this remaining producer/holder work. Printing the random directory is not the caller route.
- **F5:** same-writer site/site and network/network pair proofs, plus remaining inventoried per-writer route/absence cases, are missing planned units. A must supply them. The current cross-writer pair does not catch a shared-root regression within either writer.

Disposition follows [check-issue SKILL.md](/home/ivan/.codex/skills/check-issue/SKILL.md): “B repairs every Fix except plan or design changes, missing planned units, required live runs, and work B judges too large for its pass.” These three exceptions go to A, while the small repair-introduced F6 is fixed here. No operator actions, Nits, grants, live model sessions, external mutations, plan/design edits or merge_checks in this pass.

### Done-criterion proofs and configured checks

1. Clean hooks:selftest: configured command exited 0, **3531 pass/0 fail across 236 files**. Full git status --porcelain --ignored was identical before/after, with the scratch sensor active. Log: `implementation/repair-B-round2-evidence/selftest.log`.
2. Planted leftover fails/names its path: the same full selftest includes the real wrapper's planted child-exit-0 case and composition with existing root/child failures. All pass. The sensor was unchanged in this repair.
3. Writer root absence: the new F6 real-runner case proves the owned root is absent before replaying all four receipts. The seven earlier cleanup cases and four route cases pass in the full selftest. Full criterion remains incomplete for retained batch/pitch trees and missing inventory proofs under F2/F5.
4. Concurrent isolation: size-fit and real consumer lock/claim cases pass in the full selftest. Same-writer site/network pair outcomes remain unproven under F5, so whole-leaf completion is not claimed.
5. Named evidence holder: F6's runner receipts and state exports are replayed from its caller-named holder after root removal. The separate capture/path interface suite passes 12/12. Geometry's missing caller route remains F4.
6. No checkout scratch instruction: new/changed code directs proof fixtures to os.tmpdir(), original transcripts to the Claude project store, state evidence to the existing named receipts holder, and artifacts to the named proof holder. No checkout .temp scratch instruction was added. Updated runner/checker headers describe the current state/transcript path split. Existing consumer capture .temp contract is unchanged.
7. Failure preserves named artifact and drops root: the runner's three blocked outcomes retain their required hook decisions and transcript error tool_results while the owned root is absent in F6's regression. This does not replace the outstanding failed pitch/geometry lifecycle outcomes under F2/F4 or claim those complete.
8. Every configured checks command: parity, contracts, test, test_changed and selftest all exit 0 with unchanged checkout listings. Exact commands, logs and exit statuses are in `implementation/repair-B-round2-evidence/results.json`. Every command performs the printed dependency setup first. No failed check or unrelated-red base comparison occurred. No merge_checks ran.

`git diff --check` passes and code worktree is clean after the F6 test/fix commits. Request check.fix for F2/F4/F5. Actual command result follows.

Actual phase result: `akrogon phase check-scratch check.fix --slot B` exited 0 and returned `moved check.fix`. The command also reported the existing framework hold at `caa617ec986c15fe9d79fe1a427bdf2fd21bb8a7` for the configured framework:verify merge command. This pass did not run that merge command.


## 2026-10-11 check.review re-check after A check.fix round 2 — slot B

Repair-diff base: `c5f364d74fb07df573edb6ffa8ca8bd2ac7d8192` (B's recorded F6 repair head).
Reviewed head: `eda6230a55cf764a9e450a4f35153188a1878265`.
Verdict: **fix**.

### Scope and verification

Reviewed only A's three repair commits, six changed code/test/doc files, against the latest F2/F4/F5 handoff and the brief/design/plan/report. F1/F3/F6 are unchanged and remain closed. Reviewed the recording README and pitch/geometry/batch script headers describing the changed behavior. No AREA.md or lesson removal in this diff. No red-merge replay requirement applies.

- Printed dependency setup `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'`: exit 0, no changes.
- Focused command `bun test ./.claude/hooks/tests/scratch-writer-cleanup.test.ts ./.claude/hooks/tests/scratch-writer-isolation.test.ts -t 'prunes the consumer|overlapping same-writer|csp-spine.test.ts routes'`: exit 0, **3 pass/0 fail**, 55 filtered. Log: `implementation/recheck-B-round2-evidence/focused.log`. The last case passes by explicitly asserting that the moved CSP scratch leak remains, not by proving cleanup.
- Real geometry command `bun test ./.claude/skills/dev-render-satellite/test/variant-geometry.test.ts -t 'retains trace and closes browser'` with TAMDOMA_CAPTURE_DIR pointing to a private named holder: exit 0, trace.zip and boxes.json both present under that holder. Command/result/listing: `implementation/recheck-B-round2-evidence/geometry-holder.json`; log: `geometry-holder.log`. Private proof containers removed afterwards. A short random system-temp directory was used for Chromium's socket TMPDIR; its path length limit prevents using the long nested leaf TMPDIR for that socket. This directory was also removed. No live model session, API call, real trust-store mutation or operator action occurred.
- A's report supplies current-head full check evidence: **3575 pass/0 fail across 236 files**, unchanged ignored entries, parity 23/23, contracts okay, hooks:typecheck clean. Only specific concerns were rerun here. No unexpected red/base comparison or merge_checks.
- `git diff --check` passed; code worktree remains clean. No review commits.

### Earlier findings

**F2 closed.** Batch success now prunes the copied consumer to the explicit receipt-bound file set after the receipt write. Traced check-batch-lane-trace's manifest, handoff, repairs and artifact-hash reads against that set: their absolute paths stay valid; unrelated .claude copies, package/dependency files and unbound state are removed. The focused pruning check passes. Pitch failure now removes the archived code/dependencies and retains the explicit error/trap/state/output set, with --evidence-root routing. These remaining directories contain named evidence rather than full scratch consumers. Retaining evidence at its bound paths avoids breaking replay and meets the cleanup intent without requiring a purely cosmetic relocation. The new pitch caller-holder success bug is separately F7 below.

**F4 closed.** Geometry now honors TAMDOMA_CAPTURE_DIR as the retained-evidence parent. The real boundary probe confirms both trace and boxes appear at the caller-named holder. Prior capture failure-route repairs remain unchanged. The inventory's geometry route case still exercises only the default, which is an outstanding proof limitation under F5 rather than an unchanged producer-route defect.

**F5 remains Fix, partially repaired.** Same-writer site/site and network/network cases now exercise the real helpers, check separate roots and surviving held markers through sibling cleanup, and pass. The broader inventory proofs are useful, but the new CSP case (`scratch-writer-isolation.test.ts:131–137`) has no owned prefixes and instead marks `csp-spine-embeds-*` as kept, requiring that it remain after exit. This is the actual moved scratch writer: `csp-spine.test.ts:176–186` allocates the os.tmpdir root to feed temporary embed inputs into runWritePolicy; the leaf moved it from checkout .temp. Those inputs are neither caller-named evidence nor logs. The real selected CSP test runs that path and the new test passes only when those roots survive. It would fail a correct cleanup repair. Consequence: criterion 3's moved-writer absence outcome is contradicted by the repair's test, so full selftest can pass while the known moved scratch leak remains. The new test's 'report-only' scope note does not change the brief criterion or design delete-by-default rule. Replace that positive leak expectation with the required absence proof and close the moved writer's cleanup, rather than classifying scratch as retained evidence. Do not expand this into cleanup of unmoved/pre-existing apply-change-routes/spec-setter/shutdown-site roots merely because the file also maps them.

The geometry inventory case supplies no TAMDOMA_CAPTURE_DIR and no trace/boxes assertions at a named holder, so it cannot catch removal of the new caller route. Add that named-holder outcome to the actual boundary case, as the previous F4 handoff requested. Live-only failure paths are listed as inspection rather than runnable artifact-survival/root-absence proofs, so the report's claim that all planned F5 proofs are completed is broader than the evidence. These remain the earlier missing-proof finding, not new unrelated code review.

### New repair defect

**F7 Fix: successful pitch capture deletes the caller's entire evidence holder.**

Location: `capture-stage-4-pitch.ts:285–297,313–316`.

Actual realistic source: the newly documented supported action `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-stage-4-pitch.ts --case accept --evidence-root <holder>`, run successfully using a shared existing evidence holder such as a leaf implementation folder. parseArgs now resolves the supplied path directly into EVIDENCE_ROOT. On successful completion, finally removes the owned case dirs and then unconditionally recursively removes EVIDENCE_ROOT itself. This root removal was safe only when the script allocated its own mkdtemp; the repair added caller-root support without changing that ownership condition.

Consequence today: a successful capture destroys unrelated logs, reports or evidence already under the caller's holder. The README newly documents this whole-root removal, but that does not authorize deleting unrelated caller files. Hits the caller-owned evidence-holder contract and introduces reachable data loss. Track whether the root is owned and remove only owned case scratch, preserving caller holder contents. Add a successful named-holder case with an unrelated sentinel file and prove that sentinel survives. The trace establishes this through the real supported CLI → resolved holder → success cleanup flow; no live capture or operator grant is needed to demonstrate the unconditional recursive delete.

### Test-Change trailers

`3bd5b60a4` changes existing scratch-writer-cleanup.test.ts but has no Test-Change trailer. Its commit body cites F2 and the checker-bound file set; it adds a new pruning case without changing old expectations. `eda6230a5` changes scratch-writer-isolation.test.ts without a Test-Change trailer; its commit body cites F5. Most prior route cases are replaced by broader cases or existing cleanup/helper proofs, but the new positive moved-CSP-leak expectation contradicts the actual cited cleanup outcome and is F5 above. The missing literal trailer alone is not a functional Fix. New tests need no old-expectation citation. The three present trailers follow, with their behavior judged against F2/F4 and F7 above.

```text
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-stage-4-pitch.ts failure path keeps a named reduced set instead of the full consumer; --evidence-root added per sibling convention; no recording content changed
Test-Change: .claude/skills/dev-render-satellite/test/variant-geometry.test.ts retained trace and boxes honor TAMDOMA_CAPTURE_DIR; unset keeps the mkdtemp plus print fallback; no expectation weakened
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/recordings/README.md capture docs updated for --evidence-root and the reduced failure kept set; no fixture bytes changed
```

### Disposition

Request check.repair with verdict fix for unresolved F5 and repair-introduced F7. F1/F2/F3/F4/F6 are closed. No Nits or operator actions. Actual phase result follows.

Actual phase result: `akrogon phase check-scratch check.repair --slot B --verdict fix` exited 0 and returned `moved check.repair`. The command reported the existing framework hold at `caa617ec986c15fe9d79fe1a427bdf2fd21bb8a7` for framework:verify. This review did not run the merge command.


## 2026-10-11 check.repair round 3 — slot B

Starting reviewed head: `eda6230a55cf764a9e450a4f35153188a1878265`.
Repair head: `75cd24d3a3edbab25d405a7f9fd9013c8288f663`.
Read the latest F5/F7 findings. F1/F2/F3/F4/F6 remain closed.

### Repaired

**F5, CSP and geometry proof portions:** replaced the positive moved-CSP-leak expectation with observed-root absence and removed the outdated CSP pinned-leak header line. The actual CSP policy helper now removes its embed input root in finally, including write/spawn/read errors. This changes no policy assertion or output content. Unmoved apply-change-routes/spec-setter/shutdown-site roots were not changed. Added a real geometry process-boundary case with TAMDOMA_CAPTURE_DIR and assertions for trace.zip and boxes.json inside that named holder, and no default geometry holder in the private TMPDIR.

- CSP test commit: `459c3429c`. Before command `bun test ./.claude/hooks/tests/scratch-writer-isolation.test.ts -t 'csp-spine.test.ts routes'`, exit 1, 0 pass/1 fail: `writer root survived process exit: csp-spine-embeds-WTE0vq`. Log: `implementation/repair-B-round3-evidence/F5-before.log`.
- CSP fix commit: `c50d2910c`. Same command afterwards, exit 0, 1 pass/0 fail. Log: `F5-after.log` in the same directory. Existing-test trailers cite F5 and the brief criterion contradicting the old retained-leak assertion.
- Geometry proof commit: `75cd24d3a`. Command `bun test ./.claude/hooks/tests/scratch-writer-isolation.test.ts -t 'variant geometry retains'`, exit 0, 1 pass/0 fail. Log: `F5-geometry.log`. Temporarily disabling the real geometry test's captureRoute makes the same command exit 1 because the named evidence holder is absent. Log: `F5-geometry-break.log`. The original production source was restored in finally and is unchanged in this repair. No temporary scripts or files remain in the checkout.

**F7 repaired:** the pitch parser now records root ownership. Its success cleanup removes its owned case directories and recursively removes the evidence root only when the script allocated that default root. A caller-supplied holder and unrelated evidence survive. Updated the script header/recording README to describe that behavior. Extracted the actual success cleanup and made CLI execution conditional on import.meta.main so the root-ownership logic can be tested without live sessions, trust mutation or mocking the code under test. Both normal CLI and tests use the same parser and cleanup function.

- Test commit: `38c02a14d`. Exposes the existing parser/cleanup with unchanged deletion behavior and adds pitch-capture-cleanup.test.ts. Before command `bun test ./.claude/hooks/tests/pitch-capture-cleanup.test.ts`, exit 1, 1 pass/1 fail: successful cleanup deletes the unrelated existing-report.md sentinel in the caller holder. The default-root removal case passes. Log: `implementation/repair-B-round3-evidence/F7-before.log`.
- Fix commit: `39c7faf0f`. Same command afterwards, exit 0, 2 pass/0 fail. The case directory is absent, the unrelated sentinel retains its original bytes, and the default-root case still proves absence. Log: `F7-after.log` in that directory. Script and README Test-Change trailers cite F7's real caller-holder data-loss source.
- `bun run hooks:typecheck`: exit 0. Log: `implementation/repair-B-round3-evidence/typecheck.log`.

### Handed to A

**F5 remaining missing planned units:** the mapped live-boundary writers still lack runnable failure-mode artifact-at-named-holder/root-absence proofs. The concrete missing set is the client-voice capture drivers (landing/local/research/review/verify/website/pitch) and mapped live recorder/trace success/failure paths. Their actual boundary cases must preserve named failure evidence and remove owned scratch without launching an ungranted external session. The CSP cleanup mismatch and geometry caller-route case are repaired above, so do not repeat those units or expand into the unmoved roots. Code inspection in an inventory header does not replace the plan's required failure-mode outcome. These missing planned units remain with A under the skill exception.

This disposition follows [check-issue SKILL.md](/home/ivan/.codex/skills/check-issue/SKILL.md): “B repairs every Fix except plan or design changes, missing planned units, required live runs, and work B judges too large for its pass.” The small behavior fixes and existing proof defects were repaired here. No plan/design edits, reusable Nits, operator actions, live sessions, external mutations or merge_checks in this pass. Local proof roots are removed in finally. No grant was needed or widened.

### Checks and mandatory base comparison

Configured parity, contracts, test and test_changed all exit 0 with unchanged full checkout status listings. hooks:typecheck also exits 0. Exact configured commands, exits and log paths are in `implementation/repair-B-round3-evidence/results.json`.

The configured selftest command exits **1**, **3577 pass/1 fail across 237 files**, with unchanged checkout status. Failure: playback-probe.test.ts, “real recorded background controls must be reachable to prove visitor pause”, recorded regressions/variant-01-hidden-toggle.html returns paused_persists="unknown" where false is expected. Log: `implementation/repair-B-round3-evidence/selftest.log`, failure trace around lines 2552–2566 and terminal result at the end. F5/F7 focused cases and their full-selftest cases pass.

Inspected the whole AKROGON_BASE..HEAD changed-file list and the real source path: playback-probe.test.ts copies committed fixtures/mockup-video media/HTML into its own TMPDIR root, serves them, calls unchanged page-measure.mjs and test-audit-design-impeccable/kit/scripts/lib/playback-probe.mjs, then checks paused_persists. None of that test, those fixtures, or those libraries is touched by the leaf. Mockup recorder changes do not run in this recorded-fixture test. No plausible leaf diff cause was identified, so the required same-command base comparison was performed once.

- Base: `35bd4ce02db82187c70f687f8e65d9fcc378eecf`, detached via mktemp under the leaf TMPDIR then git worktree add --detach.
- Same command/args/folder scope: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run hooks:selftest'`, in the detached base repository root, same host tools/environment and the printed frozen-lock dependency setup. The base's own package selftest script determines its harness, as required by the same command rule.
- Base completed with exit **0**; the playback test passes. Full terminal count is retained in `implementation/repair-B-round3-evidence/base-selftest.log`. Metadata/command/exit: `base-result.json`. Setup: `base-setup.log`.
- Detached base was removed with git worktree remove --force, exit 0, before disposition. Log: `base-cleanup.log`. Confirmed it is absent from the worktree list.

This completed base pass does not establish red-on-base. No base-defect claim or red-on-base stop applies. The red leaf check remains blocking under the skill's failed-check rule; no speculative fix or additional retry was performed.

### Additional handoff to A

**Required selftest check:** investigate the recorded playback false-versus-unknown failure and obtain a green configured selftest at the final head. Its cause is not established by this repair, and its unchanged browser/media source is outside the small F5/F7 changes. It is handed to A as work too large/unclear for this pass, alongside F5's missing planned driver proofs. Do not weaken the existing real regression's assertion without a cited brief outcome or actual source proving that expectation wrong.

### Done-criterion dispositions

1. Checkout clean: both the failed leaf selftest and the other configured checks show identical before/after status, and the active guard reports no scratch violation. Criterion 8 remains blocked by the test failure.
2. Planted leftover guard cases pass in the full leaf selftest, including child-exit-0 failure/path reporting. Sensor unchanged.
3. CSP owned embed roots now disappear at the real writer boundary; existing route/cleanup cases pass. F5's remaining mapped-driver proofs are not claimed complete.
4. Size-fit, consumer flock, cross-writer and same-writer site/network overlap cases pass in the full selftest. Isolation code unchanged here.
5. Geometry named-holder trace/boxes case passes and turns red when the route is disabled. Existing receipt/capture routes and F6 transcript replay cases pass in the full selftest.
6. No checkout scratch instruction added. CSP uses os.tmpdir with finally teardown. Pitch documentation now correctly distinguishes owned defaults from caller holders. Consumer .temp output strings remain unchanged.
7. Named-holder success preserves unrelated evidence in the pitch test and owned defaults disappear. F5's driver failure artifact/root proofs remain handed to A, not treated as a complete outcome.
8. Four configured checks plus typecheck pass; configured selftest fails on the leaf and passes once on the base as recorded above. No merge_checks ran.

`git diff --check` passes and code worktree is clean. Request check.fix for the remaining F5 planned units and the unresolved red selftest. The lifecycle command owns repair-cap disposition. Actual result follows.

Base terminal result: **3504 pass/0 fail across 233 files**, 172.87s, exit 0.

Actual phase result: `akrogon phase check-scratch check.fix --slot B` exited 0 and returned `moved check.fix` (the repair cap did not stop this move). The command reported the existing framework hold at `caa617ec986c15fe9d79fe1a427bdf2fd21bb8a7` for framework:verify. This pass did not run that merge command.


## 2026-10-11 check.review re-check after A check.fix round 3 — slot B

Repair-diff base: `75cd24d3a3edbab25d405a7f9fd9013c8288f663` (B's recorded round-3 repair head).
Reviewed head: `5a84019e939aad6a55835f014dbe7195a88cda1e`.
Verdict: **fix**.

### Scope and verification

Reviewed only A's four repair commits/four changed files against the latest F5 handoff and failed-check disposition. F1/F2/F3/F4/F6/F7 prior repairs are unchanged and remain closed. Followed the capture-local header/local README's failure-recording contract and the recorder headers' fixed trusted-consumer/--no-rebuild contract. The local change now preserves committed recordings through failed sessions, matching the documented kept-failure behavior. No AREA.md or lesson removal appears in this diff.

- Printed dependency setup `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'`: exit 0, no changes.
- Focused command `bun test ./.claude/hooks/tests/capture-failure-mode.test.ts ./.claude/hooks/tests/driver-failure-mode.test.ts -t 'capture-local.ts --case sab keeps named|run-batch-lane-trace: claude failure|run-effort-guard-live:'`: exit 0, **4 pass/0 fail**, 15 filtered. Log: `implementation/recheck-B-round3-evidence/focused.log`. The tests use private TMPDIR/HOME and fake claude, with actual driver processes. Selected only the private capture/batch/effort cases, not the unsafe recorder cases identified as F8. The shared recorder-test sentinel was confirmed absent so its afterAll did not run shared cleanup.
- No live model/API session, real trust-store mutation, recorder fixture restore/clean, or shared-consumer seed was performed by this review. Local proof containers cleaned by the tests. Checkout stays clean; git diff --check passes. No commits or merge_checks.
- A's report gives current-head full hooks:selftest **3597 pass/0 fail across 239 files**, identical ignored entries, parity 23/23, contracts okay and hooks:typecheck clean. This resolves the previous required-check red for this head. The previous B playback failure passed on detached base, and A reports it passing standalone and in the current full gate. Its asserted semantics remain unchanged. No fresh unexpected red or base comparison in this review.
- The report says B saw a batch-sentinel red. B's retained round-3 full log has only the playback-probe failure. That attribution is inaccurate, but not a material correctness gap: the watcher change retains all assertions and yields before closing to let queued events arrive. No new blocking finding is based on that report wording.

### F5 remains Fix, partially repaired

The seven capture-driver caller/default failure matrix now executes actual consumer construction and first-session failure, checks required failure artifacts, scoped trust removal, sentinel survival, no archived .claude/node_modules in retained evidence, and unchanged checkout. The local recording fix is exercised by the selected real failure boundary and passes. Effort's owned-root case proves exported .spec/receipts survive outside the removed root. These close the corresponding missing-proof portions.

The new batch failure case (`driver-failure-mode.test.ts:177–217`) does not establish the required failure cleanup. Instead, it asserts that the caller-holder's full consumer `.claude` and `integrations` trees remain (`:206–207`) after the real first-session failure. This positively guards retained framework scratch, not the brief criterion 7 outcome of named kept artifacts surviving while scratch is removed. The focused real CLI case passes with that full tree retained, so the mismatch is demonstrated by ordinary supported `run-batch-lane-trace --scratch-root <holder>` execution through a failed Claude integration. Calling it a debug tree does not turn all copied framework source/dependencies into the design's explicit logs/named-evidence kept set.

Consequence: the required failure cleanup can remain broken while the newly added F5 proof is green, and repairing it would make that proof red. Correct the proof to require explicit failure evidence at the named holder plus removal of full scratch, and supply the actual export/cleanup behavior it tests. This is the remaining earlier F5 missing/bad-proof finding, with the newly introduced positive-retention assertion as its current mechanism. F2's success receipt-pruning repair is unchanged and is not rejected here.

### F8 Fix: new recorder tests overwrite shared consumer state and discard developer fixture edits

Locations: `driver-failure-mode.test.ts:34,95–118,126,166–171,301–305`.

Actual realistic source: a developer runs hooks:selftest/bun test after editing a tracked mockup-bundle or mockup-video fixture, or adding an untracked fixture, or while the configured main-checkout proof consumer already contains a real recording run's state. The new recorder cases are in the normal selftest folder. They seed the hard-coded main-checkout consumer before the recorder acquires its flock, overwrite its existing blueprint without saving bytes, and run --no-rebuild against it. restoreConsumer records only top-level names and whether workspaces existed, so it cannot restore overwritten baseline contents. Concurrent selftests in separate worktrees also share that same path and identical sentinel, outside the recorder's protected acquisition.

Finally, regardless of initial fixture edits or test outcome, each case executes `git restore --source=HEAD --worktree -- <fixtureRoot>` and `git clean -fdx -- <fixtureRoot>` in the real worktree. Those commands discard prior tracked edits and delete untracked/ignored fixture files. Checking git status afterwards detects the loss only after the bytes are gone. If a failed case leaves the fixed sentinel, the new afterAll deletes every shared-consumer entry, including baseline entries, because sentinel presence does not prove ownership of the entire existing tree.

Consequence today: ordinary selftest can erase unrelated developer work or change an existing shared recording consumer; concurrent worktree tests can corrupt each other's consumer state. This is reachable data loss/concurrency introduced by the repair's test infrastructure, not a hypothetical production input or a request to expand recorder features. It violates the user rule not to revert unrelated changes, the worktree-isolation purpose and criterion 4. Use private owned consumer/fixture roots for these proofs, run the real recorder code against that isolated boundary, and clean only the test's owned paths. Do not use unconditional git restore/clean or a fixed sentinel as ownership of caller data. Prove pre-existing unrelated fixture/consumer bytes survive the test and overlapping invocations do not touch the same owned root. The complete source trace is sufficient to establish this defect, so the destructive recorder cases were not rerun on real user data.

### Test-Change trailers

`f5bfa949e` changes the existing capture-local fixture script without a trailer; its commit/source preserves recordings until successful capture, corroborated by the F5 real failure case. No old assertion/output is removed, so the absent literal trailer alone is not a functional Fix. New capture-failure-mode.test.ts needs no old-test citation. The two present trailers are listed below. The driver citation does not override criterion 7's scratch-cleanup requirement or authorize the F8 destructive fixture cleanup. The watcher trailer cites an async event-delivery race and retains the existing route/absence assertions.

```text
Test-Change: .claude/hooks/tests/scratch-writer-isolation.test.ts finish() dropped queued inotify events on close; async drain preserves the same assertions
Test-Change: .claude/hooks/tests/driver-failure-mode.test.ts review-B F5 round-3 requires runnable failure-mode proofs for the live recorder/trace drivers; stub claude exits 1 so the mockup recorders drop their mkdtemp root and consumer link and free the flock, run-batch-lane-trace keeps the caller-named debug root with no default root, and run-effort-guard-live records nonzero receipts with .spec exports while pruning the owned root or keeping caller consumers verbatim.
```

### Disposition

Request check.repair with verdict fix for unresolved F5 and repair-introduced F8. Previous playback check red is resolved by the reported current-head full green run. No Nits or operator actions. Actual phase result follows.

Actual phase result: `akrogon phase check-scratch check.repair --slot B --verdict fix` exited 0 and returned `moved check.repair`. The command reported the existing framework hold at `caa617ec986c15fe9d79fe1a427bdf2fd21bb8a7` for framework:verify. This review did not run the merge command.


## 2026-10-11 check.repair round 4 — slot B

Starting reviewed head: `5a84019e939aad6a55835f014dbe7195a88cda1e`.
Repair head: `a85008a29235328a858a8f3a2f2223e41615b45c`. Base remains `35bd4ce02db82187c70f687f8e65d9fcc378eecf`.
Repaired the latest F5 and F8. F1/F2/F3/F4/F6/F7 remain closed.
Evidence directory: `implementation/repair-B-round4-evidence/`.

### F8 repaired

Recorder failure proofs now copy the real source and fixtures into an owned repository, bind only the copied helper's CONSUMER_ROOT to a private consumer, and remove only the owned test root. Removed shared consumer seeding, sentinel cleanup, and unconditional git restore/clean. The actual recorder process, failure boundary, scratch/link teardown, and consumer flock remain exercised.

- Test commit `a1395aedf`: `bun test ./.claude/hooks/tests/recorder-proof-isolation.test.ts`, exit 1, 0 pass/1 fail (`F8-before.log`). Two overlapping actual recorder proof runs in a disposable source copy erase the fixture's prior tracked README bytes before the fix. Fixed-path references in this reproduction are rebound to a disposable pre-existing consumer, preventing any access to the real shared consumer.
- Fix commit `75e601210`: same command, exit 0, 1 pass/0 fail (`F8-after.log`). Prior tracked README bytes and consumer blueprint bytes remain unchanged, the unrelated untracked fixture remains, and both overlapping runs succeed. The test root is removed in finally. Recorder preparation now also occurs inside finally-protected scope.
- The existing-test Test-Change trailer cites F8's developer-data and concurrent-worktree source. It removes unsafe test setup/cleanup without weakening recorder failure or flock assertions.

### F5 repaired and closed

The batch failure proof no longer requires copied framework/integrations scratch to survive. On a nonzero exit without a receipt under a caller-named holder, the real batch CLI moves .spec state/logs and .temp captures to explicit failure-state/failure-captures holders, writes failure.json with exit code and source revision, and removes the entire consumer. Default-root cleanup and successful receipt-bound pruning remain unchanged. The script header describes the failure evidence route.

- Test commit `5a07d2de8`. Before command: `bun test "$TMPDIR/F5-regression.test.ts" -t 'run-batch-lane-trace: claude failure'`, exit 1, 0 pass/1 fail (`F5-before.log`), because the consumer still exists. This is the updated driver test copied temporarily outside the checkout with only repoRoot bound to the actual worktree, allowing the actual CLI's clean-source guard to run before the test commit. Temporary files were deleted after use. Its Test-Change trailer cites brief/plan criterion 7 and the F5 review source contradicting full scratch retention.
- Fix commit `a85008a29`. After command: `bun test ./.claude/hooks/tests/driver-failure-mode.test.ts ./.claude/hooks/tests/recorder-proof-isolation.test.ts`, exit 0, 6 pass/0 fail (`F5-after.log`). The named state/handoff and revision-bound failure metadata survive while the consumer is absent. Both recorder failure/released-lock cases and both effort receipt/ownership cases also pass.
- The complete configured selftest passes again at the final repair head, including the seven-driver caller/default capture failure matrix. This closes F5's remaining bad proof rather than accepting a retained full consumer as evidence.

### Verification and done criteria

`results.json` records the exact commands and exit statuses, with individual logs. Every configured command used its printed frozen-lock setup under the installation flock. Parity, contracts, test, test_changed, and selftest all exit 0. Additional hooks:typecheck exits 0. Full selftest: **3598 pass/0 fail across 240 files**, 304.84s. Parity: 23 pass/0 fail. Contracts: okay with existing warnings. No merge_checks ran and no base comparison was needed.

1. Checkout cleanliness: status-before.txt and status-after.txt are byte-identical. The root-state guard reports no new ignored entries. Git worktree is clean and git diff --check passes.
2. Planted leftovers: the configured full suite passes the sensor's child-exit-0, named-path, existing-directory-child, sentinel composition, exclusions, and non-git cases.
3. Moved writer routing/absence: the full suite passes the runnable writer inventory, CSP cleanup, recorder failure/link cleanup, batch consumer removal, and receipt-export cleanup proofs.
4. Concurrent isolation: size-fit, site/network same-writer and cross-writer cases, consumer flock cases, and the new overlapping recorder-proof preservation regression all pass.
5. Caller-named evidence: full-suite artifact/receipt/capture cases and geometry trace.zip/boxes.json holder proof pass. Batch failure state and metadata survive at the named run directory.
6. Scratch instructions: temp-path-audit.log records the whole leaf's changed-file .temp audit. Remaining paths are consumer contracts, test-owned roots, explicit captures, sensor fixtures, or comments describing their removal. The new batch header names the explicit failure holders. No checkout scratch instruction was introduced.
7. Failure lifecycle: all seven capture-driver default/caller cases, both recorder cases, effort exports, and the repaired actual batch CLI case pass. Named failure evidence survives and owned consumer scratch is absent.
8. All configured checks pass at the final head, including the previously failing playback case without changing its assertion.

No live model/API session or real shared consumer/fixture mutation was performed. Local proof containers are owned and cleaned on success/failure. No open operator action, reusable Nit, or item handed to A remains. Request merge. Actual lifecycle result follows.

Actual phase result: `akrogon phase check-scratch merge --slot B` exited 0 and returned `moved merge`. The command reports the existing framework hold at `caa617ec986c15fe9d79fe1a427bdf2fd21bb8a7` for framework:verify. That merge check was not run in this repair.


## 2026-10-11 merge solo — attempt 56737d2e-fe2c-447c-8a34-0b67c8b7c214

Remote/default branch: origin/main. Prior reviewed head: a85008a29235328a858a8f3a2f2223e41615b45c. Old base: 35bd4ce02db82187c70f687f8e65d9fcc378eecf. Fetch/rebase target and refreshed AKROGON_BASE: ee8255d11184f58ff7ba9fcd0214b4103454a0eb. Rebase resolved head: 3e069da85d98c309ae04f77738a20b37cd7e04be. Current candidate after scoped proof correction: 61aaa948fa5d6813b2e0fda8e582004c5d992a31.

Resolved root-state guard conflict by preserving abandoned-lane sweeping before the scratch baseline snapshot. Preserved main's consumer lane creation/disposal and sweeping, added the scratch-alias lifecycle beside it, and reused its lane-lock helper for the exported process mutex. Recorders retain main's whole-run consumer lock/disposal rather than taking a second lock that would deadlock. Both sets of consumer lock tests survive the append conflict. Recorder headers retain both cleanup contracts and remove the obsolete --no-rebuild claim.

Rebase comparison: git range-diff 35bd4ce02db82187c70f687f8e65d9fcc378eecf..a85008a29235328a858a8f3a2f2223e41615b45c origin/main..3e069da85d98c309ae04f77738a20b37cd7e04be, retained in implementation/merge-range-diff.log. Retired-lesson re-removal helper returned none.

The rebased recorder proof was red at its real boundary because main removed --no-rebuild and now requires a committed clean source. Focused before command: bun test ./.claude/hooks/tests/driver-failure-mode.test.ts -t 'record-mockup-bundle.ts:', exit 1; recorder-before.log in implementation/merge-56737d2e-evidence. Corrected only owned test fixtures: committed copied source/project inputs, private trust under its HOME, and restored only its private fixture before the second run. The outer developer fixture/consumer preservation assertions are unchanged. After command: bun test ./.claude/hooks/tests/driver-failure-mode.test.ts ./.claude/hooks/tests/recorder-proof-isolation.test.ts ./.claude/hooks/tests/context-acceptance-consumer-lock.test.ts -t 'record-mockup|overlapping recorder|mockup', exit 0, 3 pass/0 fail; recorder-after.log. Intermediate fixture setup failures retained separately. Source and reason are in the scoped commit's three Test-Change trailers.

All checks are covered by merge_covers, so the configured filtered merge gate is verify only. The current command includes ancestor guards, copyfile dependency installation and own-modules guard before framework:verify. No live grants/retained resources are configured. No actual shared trust store or consumer was changed by the private recorder proofs.


### Merge gate red — F9 Fix, attributed to check-scratch

Exact configured command and arguments (the full filtered gate):

```sh
akrogon run-check --name verify -- sh -c 'akrogon guard ancestors && flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run framework:verify'"'"''
```

Exit **1**. Rebase target/tested base: `ee8255d11184f58ff7ba9fcd0214b4103454a0eb`. Tested head: `61aaa948fa5d6813b2e0fda8e582004c5d992a31`. Saved holder head on this attempt: `a85008a29235328a858a8f3a2f2223e41615b45c`. Logs: `implementation/merge-56737d2e-evidence/verify.log`, `verify-command.txt`, `verify-result.json`, `failure-summary.log`, and `attributed-diff.log`.

Terminal selftest result: **3615 pass/18 fail across 243 files**, 313.49s. framework:verify:fast and framework:verify exit 1; core does not run after fast fails. Ancestor/install/own-modules guards complete before the failing stage. No issue was pushed and no merged/check acknowledgement was requested. status-before.txt and status-after.txt are byte-identical; git diff --check passes.

**F9:** the leaf's relocated in-process scratch fixtures violate main's newly landed root-influence contract. Actual source is the required configured framework:verify command running hooks:selftest after the supported rebase onto origin/main. gate-repairs-adapter boundRepairs, recorded apply-change validation, residue-triage binding checks, and CSP runPrep set CLAUDE_PROJECT_DIR to a separately initialized scratch git checkout while their calling process cwd stays in the real framework checkout. detectRepoRoot now correctly refuses different git toplevels. This is a concrete integration failure of this leaf's scratch routing, not a request to weaken main's mismatch refusal.

Source traces retained in verify.log: gate-repairs-adapter.test.ts:113 -> gateRunDir -> resolveRepoPathField -> detectRepoRoot (11 failed data/repair cases); apply-change-routes.test.ts:297 -> validateHandoffSchema -> subroutine/skill registry -> detectRepoRoot (one failure, plus its scratch-writer-isolation subprocess case); residue-triage.test.ts:221 -> residueDisposition -> artifactsCurrent -> resolveDeclaredArtifact -> detectRepoRoot (two binding failures); csp-spine.test.ts:588/608 -> runPrep -> resolveDeployPathField -> detectRepoRoot (two header-shipping failures). The remaining residueDisposition accepted-versus-void failure is in the same relocated artifact/binding fixture and must also be resolved, with its original freshness assertion preserved. All 18 names and output are retained in failure-summary.log/full verify.log.

The leaf diff directly introduces the distinct scratch git roots and pins them in these four changed test files, so there is a plausible attributed cause for this red gate. No detached base run is required by the no-cause-on-diff rule, and no red-on-base claim is made. Align the real boundary's cwd and declared root, keeping paths in owned scratch and preserving production mismatch refusal, cleanup and the existing repair/CSP/freshness assertions. After repair, implementation/report.md must carry replay evidence: this exact rejected command/arguments, rejected base/head above, replay base/head, and result. The merge-replay check remains required.

No open operator action or advisory failure. Request check.fix for holder check-scratch under the same attempt. Actual command result and post-command worktree head follow.

Actual lifecycle result: `akrogon phase check-scratch check.fix --slot B --attempt 56737d2e-fe2c-447c-8a34-0b67c8b7c214 --culprit check-scratch` printed `ejected check-scratch` and `moved failed`. State records phase failed, cause attempts, reason fix rounds exhausted (fix_rounds 3). No check.fix move or repair dispatch is claimed. Post-command worktree HEAD remains `61aaa948fa5d6813b2e0fda8e582004c5d992a31`, clean. No push, completion-owner close, or broadcast occurred. Stop at the lifecycle-owned repair cap.


## 2026-10-11 check.review re-check after F9 repair — slot B

Repair-diff base: `61aaa948fa5d6813b2e0fda8e582004c5d992a31` (recorded merge rejection head). Reviewed head: `2826a62caeddb7eca352deb95587fe364b8a2337`. Integration base remains `ee8255d11184f58ff7ba9fcd0214b4103454a0eb`. Verdict: **fix**.

Reviewed only the one repair commit/four changed test files against F9 and the required red-merge replay record. F1–F8 remain closed. Production detectRepoRoot is unchanged. Its existing setRepoRootOverride contract explicitly supports a named in-process caller selecting another checkout, takes precedence over ambient CLAUDE_PROJECT_DIR and clears on resetRepoRootCache. The repaired tests use that actual API with finally/afterAll cache reset and retain the original repair, freshness and CSP assertions. Spawned child env/cwd pairing remains intact. No documented product behavior changed. No AREA.md or lesson change appears in this repair.

Focused command:

```sh
akrogon run-check --name F9-review -- sh -c 'akrogon guard ancestors && flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && bun test ./.claude/hooks/tests/gate-repairs-adapter.test.ts ./.claude/hooks/tests/apply-change-routes.test.ts ./.claude/hooks/tests/residue-triage.test.ts ./.claude/hooks/tests/csp-spine.test.ts'
```

Exit 0, **70 pass/0 fail across four files**, 3.11s, all previously failing direct F9 boundaries included. Log: `implementation/recheck-F9-B-evidence/focused.log`. The printed frozen-lock setup and ancestor/own-modules guards pass. Checkout clean and git diff --check passes. No full merge_checks run by B during this review, no live session/shared consumer mutation, and no commit.

**F9 closed.** Explicit root binding fixes the env/cwd conflict without bypassing the production ambient-state guard. The original accepted-versus-void residue freshness assertion also passes. A reports full current-head hooks:selftest 3633 pass/0 fail, unchanged ignored entries, parity 23/23, contracts and typecheck green.

**F10 Fix: required full rejected-command replay is missing.** The merge ending requires A's check.fix to replay the exact rejected command/arguments and to record rejected and replay base/head plus the result. implementation/report.md:66–69 names the rejected full framework:verify command and the two head/base pairs, but records only hooks:selftest as the replay result and says the full framework:verify runs under a later merge gate. That subset does not replay the configured command: the rejected run stopped during fast and never reached core. Therefore the complete integration result remains unknown and B cannot confirm the required replay evidence before a ready verdict. This blocks under the check-issue red-merge replay requirement and the configured merge gate, not an inferred production defect.

A must run the exact command retained in `implementation/merge-56737d2e-evidence/verify-command.txt` at the repair head (or final repair head if another fix is needed), retain its exit/log, and update implementation/report.md with the complete command and arguments, rejected base/head, replay base/head, and full-command result. Apply the skill's base comparison/disposition if the full gate is red. B's check.review is not authorized to substitute a new merge_checks run for A's specifically required replay. No test assertion should be weakened to satisfy this evidence gap.

Test-Change trailers over origin/main..HEAD are listed in `implementation/recheck-F9-B-evidence/test-change-trailers.log`. The new 2826a62ca commit contains no literal Test-Change trailers. Its four changes preserve every expectation and use the real documented root-binding API to repair the retained F9 source, so missing trailer wording alone is not an additional functional Fix. Earlier citations still identify the scratch moves; any mechanical merge citation refusal remains subject to the solo merge trailer rule.

No reusable Nit or operator action remains. Request check.repair with verdict fix for F10's missing mandatory replay. Actual phase result follows.

Actual phase result: `akrogon phase check-scratch check.repair --slot B --verdict fix` exited 0 and returned `moved check.repair`.


## 2026-10-11 check.repair — F10 handoff, slot B

Latest reviewed/current head remains `2826a62caeddb7eca352deb95587fe364b8a2337`; worktree is clean and git diff --check passes. Read the latest review and report: F1–F9 are closed, and F10 is the only open Fix. No code repair is required in B's scope, and no code or report edits/commits were made.

### Handed to A

**F10 — full rejected merge-command replay and report evidence.** The missing command is framework:verify, a configured merge_checks command. The check-issue rule assigns its red-merge replay specifically to A's check.fix and prohibits B from running merge_checks in check.repair. A must execute the exact command/arguments in `implementation/merge-56737d2e-evidence/verify-command.txt`, retain the completed exit/log, and update implementation/report.md with rejected/replay commands, base/head pairs and full-command result. Current report only gives the selftest-stage result and defers the full gate. Preserve the F9/root guard and all existing expectations. Apply the base-run disposition for an unexplained red as required by the skills.

Verification evidence is unchanged from the immediately preceding review: 70 focused cases pass under the dependency/ancestor/own-modules guards; A's current-head full selftest reports 3633 pass/0 fail with identical checkout entries and parity/contracts/typecheck green. Prior done-criterion evidence remains valid because this pass changes neither code nor integration. No redundant checks were rerun. The required full-command result remains explicitly unverified and handed to A; merge readiness is not claimed. No operator action, live mutation, fixture allocation, retained resource, reusable Nit or other doable Fix exists in this pass.

Request check.fix for F10. The command owns repair-cap disposition. Actual result follows.

Actual result: `akrogon phase check-scratch check.fix --slot B` exited 0 and returned `moved check.fix`. The command accepted the F10 handoff to A.


## 2026-10-11 check.review re-check after F10 replay — slot B

Repair-diff base: `2826a62caeddb7eca352deb95587fe364b8a2337`. Reviewed head: `e543c28346a1e192c134c478aa7f8980e9f0aaf8`. Integration base: `ee8255d11184f58ff7ba9fcd0214b4103454a0eb`. Verdict: **ready**.

Reviewed the three repair commits/three changed test files and the full rejected-command replay evidence. F1–F9 remain closed. The capture/driver checkout assertions now test after-minus-before, matching brief criterion 1 and the demonstrated concurrent removal of pre-existing ignored fixture entries. The separate recorder-proof-isolation regression still preserves existing developer fixture and consumer bytes. The batch failure case runs the actual unchanged driver from a private clean source copy, commits that fixture source and checks the failure receipt against its HEAD. Framework scratch removal and named state/handoff assertions remain intact. Child bun-test timeouts now match the existing selftest budget; no outcome assertion changes. All copied source/test data remains owned by the test root and finally cleanup remains intact.

No documented product behavior changed. No AREA.md or lesson change appears in the repair. The unchanged source and previously reviewed root binding retain F9's closure.

**F10 closed.** implementation/report.md now records the rejected command/base/head, replay command/base/head, final result and retained full log. Checked `implementation/check-verify-1791709530037-2416504.log`: the configured frozen-lock copyfile setup completes; both framework:verify:fast and framework:verify:core have terminal exit_code=0. The fast lane includes full hooks:selftest **3633 pass/0 fail across 243 files**; cheap completes, then all core/rest/deploy/render/review/audit lanes complete. The report's final replay head is the reviewed head. The earlier stage-only result is now supplemented by the full-command result required by the merge rejection.

The intermediate replay logs are retained under implementation/check-verify-*.log, and the report names the concurrency/timeout failures and their scoped fixes. No new unexpected red is observed in the final replay. No base-defect claim is made. This review reuses the completed exact-command evidence at unchanged HEAD instead of rerunning it; B ran no merge_checks and committed nothing. Worktree clean; git diff --check passes.

### Test-Change trailers in the repair range

```text
Test-Change: .claude/hooks/tests/capture-failure-mode.test.ts equality tripped on concurrent fixture cleanup; assert only that the run adds no entry
Test-Change: .claude/hooks/tests/driver-failure-mode.test.ts same pattern, same fix
Test-Change: .claude/hooks/tests/driver-failure-mode.test.ts concurrent suite dirt tripped assertCleanTree on the shared checkout; same private-repo isolation as the recorder proof
Test-Change: .claude/hooks/tests/scratch-writer-isolation.test.ts bun's 5s default child timeout flaked under suite load; assertions unchanged
```

The cited real suite failures and criterion 1 justify the changed status expectation. The private clean copy preserves the actual CLI clean-source contract and failure outcome. The timeout change retains assertions and aligns with the existing harness command. Earlier whole-branch trailer listing remains in implementation/recheck-F9-B-evidence/test-change-trailers.log; the list above covers all new repair trailers.

All Fixes closed. No reusable Nit or operator action. Request merge with verdict ready. Actual phase result follows.

Actual result: `akrogon phase check-scratch merge --slot B --verdict ready` returned `moved merge`.


## 2026-10-11 merge solo — attempt 87bf3329-b670-4cb5-9333-faca62cfb8c2

Prior reviewed head: e543c28346a1e192c134c478aa7f8980e9f0aaf8. Old base: ee8255d11184f58ff7ba9fcd0214b4103454a0eb. Fetched/rebase target and refreshed AKROGON_BASE: c45d6693f3142a888b0f2205a3041eb4f1b79513. Resolved head: ee22d92255af1d3c408afce75581f88e106b706a.

Resolved the CSP test conflict by preserving main's createFixtureRoot/dispose lifecycle, with all site installs/generated output in its private copy. Removed the obsolete unreferenced SITE_GENERATED list introduced by the replayed older scratch-move commit; it is unnecessary with the private fixture copy. All assertions and both branches' scratch routing remain. Rebase comparison: git range-diff ee8255d11184f58ff7ba9fcd0214b4103454a0eb..e543c28346a1e192c134c478aa7f8980e9f0aaf8 origin/main..ee22d92255af1d3c408afce75581f88e106b706a, retained in implementation/merge-87bf3329-range-diff.log. Retired-lesson helper returned none.

All six configured checks are in merge_covers; run the configured verify merge gate only. Fresh checks required because main changed since the prior complete replay. No outstanding code changes, advisory, live grants or retained resources. Gate command/result/status snapshots go in implementation/merge-87bf3329-evidence.

Merge gate completed: exit 0 at head ee22d92255af1d3c408afce75581f88e106b706a on base c45d6693f3142a888b0f2205a3041eb4f1b79513. Exact command and arguments: `akrogon run-check --name verify -- sh -c 'akrogon guard ancestors && flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run framework:verify'"'"''`. Full output: implementation/merge-87bf3329-evidence/verify.log. Result: implementation/merge-87bf3329-evidence/verify-result.json.

verify-stage framework:verify:fast wall_time=493.4s exit_code=0
verify-stage framework:verify:core wall_time=306.7s exit_code=0

Worktree was clean before the gate. Core checks regenerated the tracked context-loading coverage report (42 to 44 phases from existing main sources) and created one Python bytecode cache. Retained the generated diff/status in the evidence directory, restored only that report and removed only that new cache. No code change. Git status --porcelain is now empty; git diff --check passes. No advisory failure.

`akrogon phase check-scratch merged --slot B --check --attempt 87bf3329-b670-4cb5-9333-faca62cfb8c2` exited 0 with `ok`. Completion context read: worktree-isolation/ISSUE.md and all four owner leaf briefs (check-scratch, root-influence, copyfile-install, recording-consumers). All other issue leaves already merged; landing this leaf completes the standalone issue.

Push call exited 0 with non-fast-forward reuse disposition:

`reuse tested=ee22d92255af1d3c408afce75581f88e106b706a pushed=7100f918cd8bcc3af89b92d063aec9e89bac4ecf`

The command certifies unchanged tested code outside issues/learnings and unchanged check configuration. Reuse the green check evidence under the same attempt, then --check and merged again. Completion briefs already gathered above remain applicable.
