# Review B: network-assignment-prepass

Date: 2026-10-21. Phase: check.review. Verdict: **fix**.

Base: `51285a0b0ff213667e434f6a6ae167d738457001`.
Reviewed head: `a3ca1c34b1ad59091caf2c25e3828bf2ff7bc8e6`.

Reviewed the whole diff against brief, design, plan and implementation report. Debate is disabled, so positions-B.md and rebuttal-B.md are absent as expected. No peer review was read. No product changes or commits made.

## Fixes

### F1: Criterion 3's combined recovery state is not exercised

Location: `.claude/skills/dev-render-satellite/test/render-fixture-run.ts:1415–1426`, `runStaleRecover`.

Criterion 3 requires an already placed, unbuilt site with an old assignment and an edited placed page to recover through one done-reply gate run, preserving placements, refreshing hashes and then passing renderSites. The current lane plants the old assignment, but its first runPhotoGate call at line 1415 migrates it to CURRENT before the page edit at line 1421. The second gate call at line 1426 therefore refreshes hashes on an already-current assignment. It never exercises the combined old-assignment plus existing-placement plus edited-page state that reproduces #326. The assertion also does not check that the recovered photos document still contains the original placement.

Consequence today: the report marks the explicit C3 recovery scenario proven although its recorded green run proves migration before placement and later hash refresh separately. A regression losing placements during the recovery would not be caught by the lane's hash/version/build assertions, because building with empty entries is permitted. This is a material verification gap against brief criterion 3 and plan C3, not a claimed product defect or an additional acceptance criterion.

Required evidence: use the existing lane and fixture helpers to arrange the old assignment after the initial placement is recorded, then edit the placed page. Assert the preconditions immediately before the recovery call, including no build record, old assignment, non-empty placements and stale content hash. Run the real done-reply gate with those placements, assert preserved entries plus resolved assignment version and refreshed hashes, and run real renderSites. Keep the resulting current run through `akrogon run-check --name <label> -- bun test --timeout=120000 ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts`. No new runner or live action is needed. This missing proof case belongs to A under the check.repair handoff rule.

Trace: `check review-b-evidence: 0 implementation/check-review-b-evidence-1792583207625-2545658.log` (read back through akrogon log), showing the first gate, subsequent edit and second gate in that order. The current green lane is in `check impl-rs-2: 0 implementation/check-impl-rs-2-1792582990149-2363194.log`.

## Verification evidence

Read back the retained implementation logs with `akrogon log`:

- `check impl-va-5: 0 implementation/check-impl-va-5-1792582722780-2181549.log`: 30 pass, 0 fail.
- `check impl-gate-2: 0 implementation/check-impl-gate-2-1792582837396-2230089.log`: 13 pass, 0 fail.
- `check impl-rs-2: 0 implementation/check-impl-rs-2-1792582990149-2363194.log`: 15 pass, 0 fail. Subject to F1.
- `verify cheap: 0 implementation/check-cheap-1792583078414-2371003.log`: configured cheap run, reported green by akrogon verify. No runner configuration, skip or filter changed in the diff.

All paths above are relative to this leaf. The targeted proof runs use the planned files and runner. The added timeout preserves cases and assertions. Fixture/expectation corrections were inspected against their cited design decisions. No evidence of a later test/helper edit invalidating these green runs was found. No check was rerun merely to repeat existing green evidence.

Review traces: `check review-b-diff: 0 implementation/check-review-b-diff-1792583140296-2496703.log` and `check review-b-evidence: 0 implementation/check-review-b-evidence-1792583207625-2545658.log`, both read back. The initial diff trace records clean worktree status and reviewed head. No AREA.md changed. Followed docs/reference-index.md to the skills area and read the changed gate/run phase docs and parent SKILL.md. The documented pre-pass, upgrade flag and omission halt match the implementation. No documentation Fix found.

C1, C2, C4, C5 and C6 have corresponding retained green boundary assertions. C3's module-drop legs have green boundary assertions, but its combined stale-placement recovery remains unproven as F1 explains. The shared pre-pass plans migration and pair draws before assignment writes, and both entry points call it before bundle prepare. Non-target writes remain excluded as planned. No additional concrete product defect found.

## Test-Change trailers

Path classification checked against akrogon `src/test-files.ts`: all four test paths are matched by their `test` segment. Exact trailers in base..HEAD follow.

- `6ffc16d0e` Test-Change: .claude/skills/dev-render-satellite/test/variant-assignment.test.ts new ensureNetworkAssignments pre-pass describe covering unbuilt migration, upgrade-listed built migration and already-migrated keep, built-without-upgrade halt, post-migration occupancy for a missing site's draw, duplicate unbuilt-seed release to the lowest id with protected holders winning, and the two-protected halt with zero writes (proven red: ensureNetworkAssignments takes no upgrade option and writes files only for missing targets)

- `6ffc16d0e` Test-Change: .claude/skills/dev-render-satellite/test/photo-gate.test.ts new network pre-pass describe covering criteria 1, 2, 4, 5 gate leg and 6: five-site spread with byte-equal renderSites output and rerun-stable files, duplicate release plus protected halt naming both, built-site migration under renderer_upgrade and the without-upgrade halt, occupancy skip of the planted upgraded pair, and PHOTO_PLACEMENT_INVALID on a done reply omitting a placed site (proven red: prepare-site lone seeds collide for five sites, upgrades are rejected, no release and no omission halt exist)

- `6ffc16d0e` Test-Change: .claude/skills/dev-render-satellite/test/render-fixture-run.ts new --stale-recover, --module-drop and --spread-upgrade lanes driving the photo gate and renderSites over fixture sites, including a sandboxed modules.json mutation for the missing-module modes

- `6ffc16d0e` Test-Change: .claude/skills/dev-render-satellite/test/run-render-sites.test.ts three criterion lanes asserting the criterion-3 stale recovery end to end, criterion-3 missing-module outcomes per site state, and criterion-5 renderSites occupancy skip (proven red: stale unbuilt file halts the first gate with VARIANT_ASSIGNMENT_INVALID, module-drop halts the same way, and site-4 draws the planted upgraded pair)

- `040b0f022` Test-Change: .claude/skills/dev-render-satellite/test/variant-assignment.test.ts the pre-pass describe's CURRENT literal moves from "1.8.4" to the file's existing CURRENT_VERSION constant so it tracks RENDERER_VERSION across upstream renderer bumps; no expectation changed

- `dee90dac1` Test-Change: .claude/skills/dev-render-satellite/test/variant-assignment.test.ts two fixtures corrected for the new semantics: the chrome-exhaustion fixture gives holders distinct main pairs and non-target m-sites main-only files since protected duplicates now halt earlier and target files parse strictly, and the unparseable-files test moves its planted files to non-target sites where the tolerant read now lives

- `dee90dac1` Test-Change: .claude/skills/dev-render-satellite/test/photo-gate.test.ts criterion-2 leg corrected to the design's duplicate-release rule: with a protected holder of the pair every unprotected holder releases, so the keeper assertion moved from site-1 to the review site and the unprotected-only tie keeps its own leg

- `dee90dac1` Test-Change: .claude/skills/dev-render-satellite/test/render-fixture-run.ts two-version-upgrade lane restores the build record it mutated before the final upgrade call since the pre-pass requires an upgrade-listed built file to match to_version or the record version, and the stale-recover lane writes exiftool rows the audit consumes

Judgment: the initial additions prove the brief's new behavior without deleting old expectations. Deriving CURRENT from the live table follows the design's live-module-table rule. The protected-holder and non-target fixture corrections follow D2's protected-wins and strict-target/tolerant-peer semantics. Restoring the record in the existing upgrade lane follows the file@record|file@target contract. The exiftool adjustment supplies the existing audit consumer's required array shape. These cited sources justify the changed expectations. F1 concerns the new recovery case's missing precondition, not an unjustified old-test correction.

## Nits and operator actions

None. No reusable Nit to record. No grant-covered external operation, model launch or live fixture was needed (`grants: []`).


## 2026-10-21 check.repair

Input head: `a3ca1c34b1ad59091caf2c25e3828bf2ff7bc8e6`.
Repair head: `a5c40fc3869bb15121bdd745dfb55fdeda340132`.
Read both initial reviews. References below use A-F1 for review-A's capacity defect and B-F1 for this review's C3 proof gap.

### A-F1 repaired: skip draws on versions with no drawing target

- Reproduction commit `528d60c33`: mixed-version subset update with three read-only partial assignments on renderer 1.8.4, four missing config peers and a missing current-version target. It asserts that only the target gains an assignment, peers remain byte-identical, and missing peers remain unwritten. The shipped module tables supply the peers' pairs. The test cleans up every directory it creates in finally. Its Test-Change trailer cites review-A F1 and the mixed-version subset update source.
- Product commit `a5c40fc38`: skip capacity and draws before loading a module table when the dimension has no drawing target. This removes the obsolete table-load catch. Duplicate checks still run across version groups, and target-group accounting still includes missing config peers. The same shared guard covers main and chrome dimensions.
- Before fix: `check repair-b-capacity-red: 1 implementation/check-repair-b-capacity-red-1792583340117-2614172.log`, 30 pass / 1 fail. The new reproduction halts VARIANT_SPREAD_EXHAUSTED on renderer 1.8.4's main pool, which is already enough to reproduce A-F1's erroneous group-level capacity check before its chrome leg.
- After fix: `check repair-b-capacity-green: 1 implementation/check-repair-b-capacity-green-1792583350181-2631743.log`, 30 pass / 1 fail. The reproduction passes. The remaining failure is the existing chrome-exhaustion test whose only uncovered sites are non-targets; that expectation requires correction under A-F1 and is handed to A below. This red is caused by the intentional repair, so the unrelated-failure retry/known-red procedure does not apply.
- Focused reproduction: `check repair-b-capacity-case: 0 implementation/check-repair-b-capacity-case-1792583391865-2678292.log`, 1 pass / 30 filtered. This additional focused run is reproduction evidence only and does not replace the whole planned test file, which remains red as recorded above.

### Current verification

The pre-pass changed, so all three planned test files were rerun. No planned proof or runner was filtered, skipped or disabled. The focused reproduction above is additional evidence only.

- E1: `check repair-b-gate: 0 implementation/check-repair-b-gate-1792583370626-2648307.log`: 13 pass / 0 fail, including C1, C2, C4, C5 gate and C6.
- E2: `check repair-b-render: 0 implementation/check-repair-b-render-1792583384287-2648306.log`: 15 pass / 0 fail, including C3 module-drop and C5 build. The earlier B-F1 limitation on its C3 recovery lane remains open. These planned proofs were written before this repair by A and pass on the repaired head.
- E3: `verify cheap: 0 implementation/check-cheap-1792583404977-2657935.log`; `verify leaf a5c40fc3869bb15121bdd745dfb55fdeda340132: green`. Ran through akrogon verify on the committed head. No merge_checks run. A green configured check does not discharge the separate red planned unit file.
- E4: `check repair-b-setup: 0 implementation/check-repair-b-setup-1792583339744-2613806.log`: configured dependency setup under the install lock before the direct proofs.
- E5: `check repair-b-final-diff: 0 implementation/check-repair-b-final-diff-1792583404360-2697525.log`: clean worktree, two repair commits and only the shared pre-pass plus its reproduction test changed.

All cited logs were read back through akrogon log. Paths are relative to this leaf. Commit receipts: `check repair-b-test-commit: 0 implementation/check-repair-b-test-commit-1792583350031-2631388.log` and `check repair-b-fix-commit: 0 implementation/check-repair-b-fix-commit-1792583364424-2648140.log`.

### Handed to A

- B-F1: C3 lacks the combined stale-assignment, existing-placement and edited-page case plus preserved-entry assertion. Existing tool: bun test run-render-sites.test.ts and its --stale-recover lane, runPhotoGate/renderSites and fixture helpers. Exception: a criterion proof missing only a case that existing machinery can run goes to A.
- A-F1 remaining test correction: variant-assignment.test.ts's existing "chrome pool exhausted by recorded pairs" case has no drawing target and now correctly returns without a halt. Its expect.unreachable fails in the whole-file after-fix log above. Exception: corrections of existing test expectations belong to A. Preserve coverage of real target chrome exhaustion while correcting the fixture or expectation against A-F1's target-group-only rule, then rerun the entire file.

No operator actions, new live actions or grant use. No nits adopted for repair and no reusable Nit held by B. No locked brief/design decision changed. Next destination is check.fix because the two handoffs remain; this pass does not claim all planned proofs green or merge readiness.


## 2026-10-21 check.review after check.fix

Verdict: **ready**.
Base unchanged: `51285a0b0ff213667e434f6a6ae167d738457001`.
Initial reviewed head: `a3ca1c34b1ad59091caf2c25e3828bf2ff7bc8e6`.
B repair head: `a5c40fc3869bb15121bdd745dfb55fdeda340132`.
Reviewed head: `7bd080f569024eeb8ecbf31cbda1a8aad77428e8`.

Reviewed the repair from the initial reviewed head, retaining the evidence for B's two previously recorded repair commits and inspecting A's two additional commits from a5c40fc38..HEAD. Report records no branch refresh in check.fix and the base is unchanged, so no refresh range-diff is needed. Worktree is clean. No code changed or committed in this review.

### Finding disposition

- D1: B-F1 resolved by `724dd5d13`. The lane first records the placement, then plants file@OLD and edits the placed page. Its returned ok requires no build record, the old assignment, a non-empty recorded placement and a stale hash before recovery. After the real runPhotoGate done call it requires the exact recorded entry to remain, assignment@CURRENT, the updated body hash and real renderSites success. The outer test asserts lane.ok, so the preconditions and preserved-entry check are enforced. The deliberate placement-dropping break fails, and the restored implementation passes. This now proves C3's combined state.
- D2: A-F1 fully resolved by B's `a5c40fc38` plus A's `7bd080f56`. The reproduction for read-only version-group exhaustion remains green. The corrected chrome-exhaustion fixture holds all chrome pairs and releases the target's duplicate chrome pair, while the target keeps its main pair. A real drawing target therefore reaches the chrome capacity check and halts with the asserted code and dimension. The old phantom-draw expectation is replaced with real target exhaustion coverage, as the handoff required.
- D3: No new blocking finding introduced by the repair. No outstanding handoff or operator action. No reusable Nit held by B.

### Evidence read back

All following paths are relative to the leaf's implementation/ directory and were read through akrogon log.

- E6: `check fixa-va5: 0 implementation/check-fixa-va5-1792584076473-3052787.log`: 31 pass, 0 fail, including corrected chrome exhaustion and B's capacity reproduction.
- E7: `check fixa-gate: 0 implementation/check-fixa-gate-1792584087078-3061353.log`: 13 pass, 0 fail.
- E8: `check fixa-rs: 0 implementation/check-fixa-rs-1792584102363-3070030.log`: 15 pass, 0 fail, including repaired C3 recovery and the module-drop/build occupancy legs.
- E9: `check fixa-stale-break: 1 implementation/check-fixa-stale-break-1792583631085-2730704.log` and `check fixa-stale-green: 0 implementation/check-fixa-stale-green-1792583638921-2731288.log`: deliberate placement-dropping break produces contentHash null, then restored code passes. These focused runs establish deliberate-break sensitivity, while E8 supplies the later whole-file proof.
- E10: `verify cheap: 0 implementation/check-cheap-1792584136084-3082617.log`: configured check log read back; report records `verify leaf 7bd080f569024eeb8ecbf31cbda1a8aad77428e8: green` on this head.
- E11: `check recheck-b-repair-diff: 0 implementation/check-recheck-b-repair-diff-1792584172554-3110793.log`: clean status, head, repair diff and commit trailers, read back.

The current whole-file proofs run after the final test/helper edits described in check.fix. No planned case, assertion or runner configuration was disabled or filtered. No proof-command replacement, known-red allowance or merge failure recovery is involved. Current evidence resolves the previously red planned unit file. Existing green proofs were not rerun without a new concern.

### Repair Test-Change trailers

The prior review already lists the initial trailers. Additional exact trailers from the repair commits follow. The paths still match akrogon's test path rule.

- `528d60c33` Test-Change: .claude/skills/dev-render-satellite/test/variant-assignment.test.ts review-A F1 mixed-version subset update with read-only partial assignments and missing config peers wrongly exhausts a version no target draws on

- `724dd5d13` Test-Change: .claude/skills/dev-render-satellite/test/render-fixture-run.ts review-B F1: the lane now records the placement on the current file, then plants the old-renderer assignment and edits the placed page so the recovery call faces the exact #326 state (unbuilt site, file@OLD, non-empty photos.json, stale content hash), asserts those preconditions plus preserved entries and resolved version, then renders; shown red against a deliberate break dropping placements on recovery (check fixa-stale-break: 1, contentHash null) and green after revert (check fixa-stale-green: 0)

- `7bd080f56` Test-Change: .claude/skills/dev-render-satellite/test/variant-assignment.test.ts review-B handoff for review-A F1: groups with no drawing target now skip capacity, so the old fixture's non-target-only uncovered set can no longer reach the chrome leg; the corrected fixture keeps real chrome exhaustion by filling all six chrome pairs with five protected review holders plus one unprotected seed non-target, and gives the drawing target a contested main it wins by site-id order (non-targets are never marked released, so the main dimension stays uncovered-free) while its chrome duplicates a protected pair it loses, halting VARIANT_SPREAD_EXHAUSTED naming header_nav x footer; holder roots are reused so siteRootFor serves the written files instead of orphaning them

Trailer judgment: the reproduction cites A-F1's mixed-version subset update. The C3 lane correction cites B-F1 and the brief's explicit stale-placement recovery result. The chrome fixture correction cites the A-F1 handoff and preserves target exhaustion behavior. All changed old test expectations have the cited source required by the review rule.

Read the gate phase documentation again. No documented behavior changed in A's test-only repair and no AREA.md is changed. The product repair only restricts draws to versions that have drawing targets, consistent with the earlier capacity finding. The six criteria now have adequate retained green proof. Review result: ready for merge.


## 2026-10-21 merge: rejected applied top

Attempt: `b7af17fb-8ab9-48ae-8d35-a60268c3a4c5`.
Rejected verify run: `b1a8bb25-3caa-48c8-8161-7e64fcf627ca`.
Prior reviewed base/head: `51285a0b0ff213667e434f6a6ae167d738457001` / `7bd080f569024eeb8ecbf31cbda1a8aad77428e8`.
Rebase target: `6e35a47d87923b895ca84898d4b6f997bd4bab1c`.
Applied and tested top: `eb0c77d0767d97b9f0603f30f5655e9b95920f93`.
Worktree is clean at that top. No fetch, rebase, repair or commit by this merge seat.

`check merge-b-range: 0 implementation/check-merge-b-range-1792584467403-3365191.log` records B's own range-diff of the prior base..reviewed head against rebase target..tested top. Every one of the eight leaf commits is patch-identical (`=`). Read back through akrogon log. `check merge-b-state: 0 implementation/check-merge-b-state-1792584459102-3351887.log` records the clean state and head and was also read back.

### Rejected command and failure

Land invoked `akrogon verify --attempt b7af17fb-8ab9-48ae-8d35-a60268c3a4c5` on the tested top above. Its red configured merge command is:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Retained result: `verify verify: 1 implementation/check-verify-1792584432651-3115326.log`. Read this run's log through akrogon log, including failing assertions and child runner output. The failures are causal consequences of this leaf, so no unrelated-failure retry or known-red comparison applies. No unchanged rerun would resolve them, and no green merge receipt or merged gate is claimed.

### Findings for check.fix

- M1: `chrome-copy e2e > verify, render, repair lane and negatives` fails because `chrome-copy-e2e-run.ts:331–336` writes every site a source:fixture assignment with the same hero-lede|single main pair and brand-left|single-line chrome pair, then calls renderSites at line 469. New protected-pair validation correctly halts before result.json is produced. Retained output: `VariantAssignmentHalt: protected sites site-1 and site-2 share the hero x columns pair hero-lede|single on renderer 1.8.7`. Preserve the chrome-copy scenario while correcting its now-invalid protected-pair fixture against design Q2. This is an existing fixture correction for A, not permission to weaken the protected-pair product rule.
- M2: `site-nav e2e > plan, render, capture, gate and negatives` fails for the same mechanism. `site-nav-e2e-run.ts:398–405` writes source:fixture assignments with duplicated main pairs before renderSites at line 488. Retained output names `protected sites site-1 and site-10` sharing `hero-lede|single` on 1.8.7. Preserve the navigation scenario and its negative checks while adapting the fixture to the protected-pair contract. A should account for the actual site count and pool capacity instead of just rotating six pairs across a larger protected set.
- M3: `input-manifest-vocabulary > live manifests carry no unlisted type: object inputs` fails at `.claude/hooks/tests/validate-handoff-schema.test.ts:1985`. The leaf adds `renderer_upgrade` with `type: object` in `dev-render-satellite/subroutines/phases/photo-gate.md`; the live manifest contract rejects new object inputs. Retained output: `New type: object manifest inputs (retype to path or catalogue the debt): dev-render-satellite/phases/photo-gate:renderer_upgrade`. Follow the existing parent skill/run phase's renderer_upgrade_path file interface and preserve CLI --upgrade plus PhotoGateInput's typed object behavior as needed. Do not silently add a test debt exception just to turn the check green. If resolving this needs a locked design change, apply A's decision process rather than a B merge repair.

M1 and M2 are two manifestations of one changed fixture contract. They require A under the merge rule excluding existing test expectation corrections. M3 is recorded alongside them so A can resolve the complete rejected merge run. These are merge-check failures, not additions to the brief's product scope.

### Required recovery evidence

A's report must retain the exact rejected command, failing output, rebase target and tested head above, then record the repaired base/head, the same reproducing command with arguments and its green result. Rerun the full reproducing command `bun run framework:verify` under the configured install/own-modules wrapper, as required for check.fix after a red merge. Any proof-command correction instead needs the plan.synthesis correction record and equivalence evidence, not a skipped unit. Keep the targeted done-criterion proof freshness rules. The failure concerns test fixtures and a manifest contract; no production behavior defect or new reproduction test is asserted here.

No operator action or live grant needed. No mechanical repair attempted. No push attempted. Route: check.fix under the current attempt.


## 2026-10-21 check.review: red merge repairs

Verdict: **ready**.
Review scope: repair diff from rejected rebased head `eb0c77d0767d97b9f0603f30f5655e9b95920f93` to `3244cb8f5923f73a21c8c66d3817d4024cb2dbf0`.
Base/rebase target remains `6e35a47d87923b895ca84898d4b6f997bd4bab1c`. No check.fix branch refresh occurred. The earlier merge entry already records the independent all-equal range-diff for the applied rebase. No main commits reviewed as repair.

### Findings resolved

- M1 resolved. Five chrome-copy sites now have five distinct valid main and chrome pairs. The child runner's scenario and outer test assertions are unchanged. The full reproducing check confirms the real chrome-copy render, repair and negatives pass.
- M2 resolved. The ten-site navigation fixture splits assignments into current and 1.8.4 groups that fit their existing pools. Header variants remain as assigned before the repair. Old-version build records make resolution use the matching frozen bundles. Archiving those rows narrows the favicon comparison's held set, while the real render still explicitly targets all ten sites and the unchanged browser/navigation assertions cover every site. The preserved 150 assertions include both negatives, the read-only peer and repeat-render checks. This adapts invalid assignment setup to design Q2 without weakening its product duplicate refusal or the navigation expectations.
- M3 resolved. The phase manifest and parent SKILL.md row now advertise renderer_upgrade_path, matching the existing parent input and run phase. The procedure resolves the path and passes CLI --upgrade. The typed in-process PhotoGateInput.renderer_upgrade object and CLI behavior are unchanged. The vocabulary check passes without a new debt exemption.

Prior A-F1 capacity and B-F1 C3 recovery fixes remain in place and their tests pass in the full reproducing run. No new defect introduced by the repair found. No outstanding operator actions or reusable Nits held by B.

### Red merge recovery evidence

The implementation report's round-2 entry records the rejected attempt/run, original log, original wrapper command with arguments, rejected base/head, current base/head and green full rerun. The earlier merge entry here retains exact failing output and the independent rebase evidence. This is a fixture/manifest correction, not a product bug fix or proof-command replacement. The run-check label changed to verify2 but the install lock, setup, own-modules guard and full framework:verify command retain their original scope and arguments. No required test or runner configuration was skipped, filtered or disabled.

Read back through akrogon log (paths relative to leaf):

- E12: `check verify2: 0 implementation/check-verify2-1792585695853-4013197.log`: full reproducing wrapper green after final lint correction. The previously red chrome-copy, site-nav and manifest-vocabulary tests all pass. The renderer suite reports 189 tests / 0 fail, the hook suite 4486 tests / 0 fail. All six criterion surfaces plus the capacity reproduction appear green in the renderer log.
- E13: `verify cheap: 0 implementation/check-cheap-1792585735155-4181918.log`: configured checks green, with report recording verify leaf 80501b3e2 green.
- E14: `check fixa-m1: 0 implementation/check-fixa-m1-1792585058936-3803252.log`: chrome-copy targeted test, 1 pass / 43 assertions.
- E15: `check fixa-m2b: 0 implementation/check-fixa-m2b-1792585292409-3818890.log`: site-nav targeted test, 1 pass / 150 assertions.
- E16: `check fixa-m3: 0 implementation/check-fixa-m3-1792585296535-3825051.log`: focused manifest check passes. E12, not this focused run, proves the full required scope.
- E17: `check recheck-b-merge-repairs: 0 implementation/check-recheck-b-merge-repairs-1792585839244-4192505.log`: clean status, reviewed head, complete four-file repair diff and commit messages, read back.
- E18: `check recheck-b-repair-tree: 0 implementation/check-recheck-b-repair-tree-1792585882107-1208.log`: 80501b3e2 and current HEAD both have tree `8f4091ccd25467e32c06b59b1368c3bc830a69ff`; the final commit adds only the missing trailer. Diff whitespace check is clean and merge-base remains the recorded rebase target. Read back.

E12 and E13 postdate the final file edit, and E18 confirms the trailer-only commit invalidates no file-dependent proof. No redundant tests rerun in this review. No code or commits written by B.

### Additional Test-Change trailers

The two changed test runner paths match the existing test path rule. Exact repair trailers:

- `03426c6a9` Test-Change: .claude/skills/dev-render-satellite/test/chrome-copy-e2e-run.ts merge M1: five fixture-source sites shared one main and one chrome pair; protected duplicates now halt VARIANT_ASSIGNMENT_INVALID, so the fixture gives each site a distinct in-table pair while the chrome-copy scenario is unchanged

- `03426c6a9` Test-Change: .claude/skills/dev-render-satellite/test/site-nav-e2e-run.ts merge M2: ten protected fixture targets cannot fit one renderer version's six-pair pools (every shared pair yields a loser and uncovered always exceeds slack), so the fleet splits into two version groups — sites 4 and 6-10 carry planted build records on renderer 1.8.4 with distinct pairs there, sites 1-3 and 5 stay on current with distinct pairs; every header_nav assignment is preserved verbatim, and the old-version sites' ledger rows are archived so the favicon audit's held set excludes them (pinned renders ship no favicon record, matching the stale-recover lane's expected refusal); navigation, negative and gate checks are unchanged

- `80501b3e2` Test-Change: .claude/skills/dev-render-satellite/test/site-nav-e2e-run.ts biome useIterableCallbackReturn flagged the void writeRecord callback inside forEach; braces make the callback return nothing; no behavior change

- `3244cb8f5` Test-Change: .claude/skills/dev-render-satellite/test/chrome-copy-e2e-run.ts merge M1: five fixture-source sites shared one main and one chrome pair; protected duplicates now halt VARIANT_ASSIGNMENT_INVALID, so the fixture gives each site a distinct in-table pair while the chrome-copy scenario is unchanged

The first commit's blank-separated chrome-copy trailer is re-cited in the final trailer-only commit, as the report explains. The M1/M2 trailers cite the rejected merge fixtures and protected-pair contract, justifying the fixture corrections. The lint trailer cites the real reported callback diagnostic and changes no expectation. The site-nav test and chrome-copy outer assertions remain unchanged.

Read the updated photo-gate phase docs and parent skill row against the CLI. M3's documented file interface is accurate. No AREA.md changed, no dead pointer introduced and no lesson file changed. All rejected merge findings are resolved and current evidence supports merge readiness.


## 2026-10-21 merge: C5 fixture failure after renderer 1.9.0 rebase

Attempt: `a09c622a-f706-4b76-90be-1ec4e86ceee1`.
Rejected run: `385d25d8-abd3-4345-acff-1121d18eba12`.
Prior reviewed base/head: `6e35a47d87923b895ca84898d4b6f997bd4bab1c` / `3244cb8f5923f73a21c8c66d3817d4024cb2dbf0`.
Rebase target: `43537173fcfcdb17c4ab0fb893d2c1a4d0ea6a35`.
Tested and current head: `f7e0c4fda2a1c7c7086f9b8d15e7929d236782b3`.
Worktree clean. No fetch, rebase, code change, commit or push by B.

`check merge2-b-range: 0 implementation/check-merge2-b-range-1792586156328-176976.log`, read back through akrogon log, records B's own range-diff from the prior reviewed range to target..top. All twelve commits retain their patches except the product commit's renderer-version context now reads 1.9.0 rather than 1.8.7. This corresponds to the upstream renderer bump, not a B repair.

### Failed reproducing command

Land invoked `akrogon verify --attempt a09c622a-f706-4b76-90be-1ec4e86ceee1` on the tested head. The failing configured merge command is:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Retained result: `verify verify: 1 implementation/check-verify-1792586132129-3753.log`. Read back the log via akrogon log, including both failing criterion tests, their originating errors and the suite footer: 234 pass / 2 fail across 23 renderer test files; framework:verify exits 1.

### M4: Both C5 fixtures label current-only modules as old-version assignments

The gate fixture at photo-gate.test.ts:732–734 derives seededAssignment for the current renderer, then writes those slots into site-3's file with renderer_version OLD_VERSION (1.7.0). The build fixture in render-fixture-run.ts runSpreadUpgrade similarly predicts current main and chrome draws, then writes them into file@1.7.0. This was valid only while those current picks happened to belong to the old table.

The new current module pool makes the fixtures invalid before migration can be exercised:

- Gate leg: `PhotoGateHalt: slot columns module two-col-left is not in renderer 1.7.0 modules.json`, code VARIANT_ASSIGNMENT_INVALID, at photo-gate.test.ts:735.
- Build leg: `{"ok":false,"code":"VARIANT_ASSIGNMENT_INVALID","message":"slot header_nav module brand-right is not in renderer 1.7.0 modules.json"}`, causing run-render-sites.test.ts:539's rendered.ok assertion to fail.

This blocks C5's named gate and renderSites outcomes and the required merge check. The product's strict validation against the file's own version is correct. No product defect is asserted. A must correct the existing fixtures so every planted old assignment is valid under both the old and destination tables while still setting up the collision that proves occupancy is read after migration. Use the shipped tables for both versions, preserve gate/build boundary coverage and prove the case still fails if occupancy is taken before migration. Merely removing or filtering these cases, weakening version validation, or changing the product's module pools does not resolve this finding.

This is a causal failure of this leaf's criterion fixtures under the new integration, not an unrelated red. No unchanged retry or known-red comparison is appropriate. Under the merge skill's test-expectation exception, B hands the correction to A rather than changing the fixture at merge. No mechanical repair attempted.

### Recovery evidence required

A's implementation report must retain this exact command and arguments, the failing output, rejected target/head, then record repaired base/head, rerun command with arguments and green result. Because this is check.fix after red merge, rerun the full configured install/own-modules/framework:verify wrapper on the repaired head, plus the required configured checks. A fixture correction needs no new product red-first test; this rejected head already carries the failing criterion cases. Any proof-command correction instead must meet plan.synthesis's equivalence rule and record its evidence.

Earlier M1–M3 remain repaired. No operator actions or live grant needed. No merge gate or push attempted. Route: check.fix under the current attempt.


## 2026-10-21 check.review: M4 fixture repair

Verdict: **ready**.
Rejected/reviewed repair starting head: `f7e0c4fda2a1c7c7086f9b8d15e7929d236782b3`.
Reviewed head: `0370b28d48e1f307b5eb92b426f61d5982aad782`.
Base remains `43537173fcfcdb17c4ab0fb893d2c1a4d0ea6a35`. No branch refresh in check.fix. Reviewed only the two-file repair diff from the head recorded at merge, not main's renderer expansion. No code changed or committed by B.

### M4 resolved

Both C5 fixtures read the current and old frozen tables, enumerate their current pools and select a pair present in both tables. Non-target seed assignments occupy the intervening current-only pairs, so the new site's draw reaches the common pair if the upgraded site's occupancy remains on the old version. Post-migration occupancy holds that common pair and pushes the new site onward. The fixtures preserve the assertions that migration keeps the planted pairs and the new site's main/chrome pairs differ from them. Strict old-table parsing remains real and unchanged.

The build fixture adjusts identity bindings after adding config peers and gives unrendered peers archived ledger rows, using existing helpers. Only site-3 and site-4 are rendered in that lane. The config mutation is restored in finally. The gate fixture also restores the config in finally, and its temporary root remains governed by the existing test cleanup. This is local setup inside existing tests, not a new runner or fixture factory.

The recorded deliberate break changes the upgraded site's planned version back to its file version. It turns both legs red on the bundle version mismatch before their distinct-pair assertions. This proves sensitivity to the broken upgrade path; it is not by itself a recorded duplicate-pair observation. The specific occupancy collision follows from the fixture's forward-probe construction against assignNetworkPairs, whose implementation was read during review, and the unchanged final distinct-pair assertions catch that failure. No extra acceptance case or mutation score is required.

No new blocking finding introduced by the repair. M1–M3, A-F1 and B-F1 remain resolved. No reusable Nit held by B and no operator action open.

### Evidence and recovery record

Read through akrogon log:

- E19: `check fixa-m4-all: 0 implementation/check-fixa-m4-all-1792586853226-410930.log`: 61 pass / 0 fail across the three planned test files. Both C5 legs pass.
- E20: `check fixa-m4-break: 1 implementation/check-fixa-m4-break-1792586829386-406544.log`: 2 fail / 26 filtered. Errors identify file@1.7.0 versus renderer@1.9.0 after the deliberate break. Focused break evidence only.
- E21: `check verify4: 0 implementation/check-verify4-1792587141564-441154.log`: full rejected install-lock/own-modules/framework:verify wrapper rerun after the final annotations. Renderer suite: 236 pass / 0 fail. Hook suite: 4486 pass / 0 fail. Both formerly red C5 tests pass in this current full run. This later full run refreshes proof after the final test/helper edits and supersedes the intermediate lint/typecheck red.
- E22: `verify cheap: 0 implementation/check-cheap-1792587173558-638572.log`: configured checks green; implementation report records verify leaf c2776de8f green.
- E23: `check recheck-b-m4-diff: 0 implementation/check-recheck-b-m4-diff-1792587227351-665407.log`: clean worktree, current head, full repair diff and commit messages; read back.
- E24: `check recheck-b-m4-tree: 0 implementation/check-recheck-b-m4-tree-1792587270546-720410.log`: tested c2776de8f and current HEAD have identical tree `71ba7f76979fe67aa816f8316c5b322864006d06`; only a trailer-only commit followed proof. Base unchanged, no whitespace errors and only the two test files changed; read back.

All paths above are relative to the leaf. The implementation report's round-3 recovery section records the rejected run/log, failing output, rejected target/head, repaired base/head, original wrapper by reference to its exact round-2 invocation, full green rerun and configured green checks. No proof-command replacement was made. The added fixture setup corrects M4's rejected inputs rather than changing product behavior, so no product red-first reproduction is missing. No required case or runner configuration was skipped, filtered or disabled in the full proof. No redundant tests rerun by B.

### Additional Test-Change trailers

Both changed paths match the test path rule. Exact trailers:

- `c2776de8f` Test-Change: .claude/skills/dev-render-satellite/test/photo-gate.test.ts merge M4: the planted file@1.7.0 must parse strictly on its own renderer, but the criterion-5 collision was built from a current-table draw; renderer 1.9.0 added modules so that pair fails validation. The fixture now computes site-4's preferred draw and steers it onto the first pair both tables share by planting unprotected seed files on non-target config sites (site-6..8 cloned config entries) that occupy the current-only pairs ahead of it; the planted file holds that both-tables pair, so the collision still breaks if occupancy is read before migration

- `c2776de8f` Test-Change: .claude/skills/dev-render-satellite/test/render-fixture-run.ts merge M4: same steering for runSpreadUpgrade plus the config-mutation fallout the lane creates — added sites re-key the identity binding hash (reconcileIdentityBindings on the rendered pair) and unrendered steering sites need archived ledger rows so the favicon audit's held set ignores them; shown red against a deliberate product break keeping the upgraded site's group at its file version (check fixa-m4-break: 1, both legs) and green after revert (check fixa-m4-all: 0)

- `0370b28d4` Test-Change: .claude/skills/dev-render-satellite/test/photo-gate.test.ts merge M4: the planted file@1.7.0 must parse strictly on its own renderer, but the criterion-5 collision was built from a current-table draw; renderer 1.9.0 added modules so that pair fails validation. The fixture now computes site-4's preferred draw and steers it onto the first pair both tables share via non-target peers occupying the current-only pairs ahead of it

M4 and the old-table strict-parse contract justify the fixture changes. The final trailer-only commit re-cites photo-gate.test.ts in git's trailer block. Product files, frozen renderers and module tables are unchanged. The recovered assertions retain C5's migration and pair-uniqueness outcomes in both entry points.

Read the photo-gate phase documentation again: no documented behavior changed in this test-only repair. No AREA.md or lesson file changed. All findings are resolved and current evidence supports merge readiness.
