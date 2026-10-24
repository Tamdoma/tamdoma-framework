# Review B

Verdict: **fix**

Base: `246f42f36a484ba7aa3cc4a7103b67c90abb1100`
Reviewed head: `a5f63d21346c80f8fbaa703db2c39e48905a1bfe`
Phase: initial `check.review`, 2026-10-23. Debate is off. No peer review was read.

## Fixes

### F1: The hero photo covers the split hero's Explore card

Source: a normal `partner_business` site with the shipped `hero-split` assignment, a photo-gate `hero-background` JPEG, and a service page whose `parent_url_path` is `/`. `sectionRoots` in `_shared/libraries/chrome-copy.ts` supplies that service link to `ctx.nav`, and `heroModule` emits it in `.hero-side`.

`templates/styles.ts:280` positions `.hero-bg` above normal-flow content. Only `.hero-scrim` gets a positioned foreground layer. The split grid and `.hero-side` remain below the image. At both 360 and 1440, the Explore heading and Repairs link are covered. A center hit-test on the link returns `img.hero-bg`, so a user cannot click the link. This breaks the design's retained Explore card and criterion 2's split-aside output contract.

Proof used the existing Lighthouse fixture with the real `dev-build-astro/test/remote-image/site/src/assets/hero.jpg`, changing the assignment to `hero-split` and supplying the service's ordinary sitemap parent and chrome label. It rendered through `renderSiteDist`, served actual assets, and probed Chromium. Both outputs were `{"text":"Repairs","href":"/repairs","hit":"hero-bg","reachable":false}`.

Evidence: `check review-B-split-links: 0 implementation/check-review-B-split-links-1792748888875-3071848.log` (read back with `akrogon log`). The zero means the observation command completed, not that the link worked. Earlier heading-only probe agrees: `check review-B-split-paint: 0 implementation/check-review-B-split-paint-1792748855340-3054549.log`.

Repair the stacking at its shared source, add the red-before/green-after browser reproduction for the retained card and real link, then refreeze 1.10.3. Historical freezes must remain unchanged.

### F2: The frozen encoder does not select the locked Bun backend

`scripts/site-dist.ts:944` starts image pipelines without setting `Bun.Image.backend = "bun"`. The new frozen `render.js` has the same omission. This directly breaks the derivative-source binding decision.

Source and consequence: running this frozen bundle on macOS uses Bun's default `system` pipeline, whose resize stage uses Accelerate/vImage instead of the locked Highway pipeline. The installed Bun declarations document that default and the `bun` backend's byte-identical Linux output. The bundle pins a Bun version, not that image backend. Linux-only repeat renders therefore do not establish the promised encoder choice on a supported host. This is a criterion 9/design contract defect, not a claim that a macOS reproduction was run here.

Evidence: `check review-B-contracts: 0 implementation/check-review-B-contracts-1792748863541-3061249.log`, read back with `akrogon log`, includes `node_modules/bun-types/bun.d.ts:8277-8290` and the frozen pipeline. Set the locked backend before scheduling pipelines and refreeze.

### F3: Criterion 3's positive rendered-contrast proof is missing

`test/hero-photo.test.ts` runs `evaluateTextStyleEvidence` only on two mutated outputs of `hero-lede`. It never passes the unmodified photo output through the evaluator. The main matrix checks computed white text and the scrim string, but computes image/hero rectangles without asserting coverage, checks only h1 box width rather than document overflow, and does not assert the split lede or plain/not-found omissions. The no-photo test merely checks a few strings for `hero-lede`, rather than comparing the variants with 1.10.2.

Criterion 3 explicitly requires the existing rendered evaluator to pass for all four photo variants on home/non-home at phone/desktop, alongside the geometry and omission outcomes. No other proof supplies that matrix: `scheme-foreground.test.ts` audits a no-photo fixture. Thus the green hero suite does not prove this done-criterion and would miss a positive audit rejection. F1 also demonstrates an actual missed visual failure.

Evidence: `check review-B-tests: 0 implementation/check-review-B-tests-1792748775364-2958326.log` and `check review-B-proof-index: 0 implementation/check-review-B-proof-index-1792748787349-2970509.log`. Existing green result read with `akrogon log`: `check r-hero: 0 implementation/check-r-hero-1792748617497-2872064.log` (5 pass).

The existing browser/evaluator helpers can run the missing cases. Hand the proof-case completion to A under the check.repair exception, and require a current green run plus the planned deliberate break evidence. No new runner is needed.

### F4: Criterion 6's recorded Lighthouse proof is incomplete

The kept successful log `check-c6-lighthouse-1792747005616-1912300.log` contains only render version, Lighthouse 12.8.2, audit pass, and a temporary WORK path that no longer exists. It contains no per-page scores, retained report output, candidate-repository identity, or frozen-bundle identity. The later final proof command exits 1 in the score-collection tail with `SyntaxError: JSON Parse error: Unexpected EOF`. Its retained `/tmp/lh-proof-1103/result.json` contains only a generic pass and `evidence_paths: []`. The report's exact scores and LCP numbers have no supporting kept capture in these cited outputs.

The report also records later Buffer/decode fixes and refreezes, but does not establish that a successful score-bearing proof used those final bytes. The live script currently renders the actual worktree's freeze through a hard-coded REPO path, which does not prove the required candidate freeze in an isolated temporary repository before the real freeze. This is a material criterion 6 and locked leaf-shape verification gap, rather than a claim that Lighthouse itself failed its floors.

Evidence read with `akrogon log`: `check c6-lighthouse: 0 implementation/check-c6-lighthouse-1792747005616-1912300.log`; `check c6-lighthouse2: 1 implementation/check-c6-lighthouse2-1792747669196-1946870.log`. Supporting inspection: `check review-B-boundaries: 0 implementation/check-review-B-boundaries-1792748806726-2995150.log` and `check review-B-final-evidence: 0 implementation/check-review-B-final-evidence-1792748930837-3088873.log`.

Use the existing audit machinery to complete the planned candidate/final proof and retain the command, input path, candidate/final identity, Lighthouse version, actual scores, output path, and explicit statement that this is not the #371 photo. Correct the proof-command tail through A if required by the proof-command correction rule. Do not substitute asserted numbers for the capture.

## Other review evidence

- Read brief, design, full plan, report, ponytail, reference index, renderer SKILL.md and quickref before judging behavior. The quickref's derivative line describes the requested behavior. No AREA.md is changed, and no affected index pointer was removed.
- Scope is the whole initial diff. The last commit adds trailers only, so the earlier code proof head and reviewed head have identical tracked product/test bytes. No code or tests were edited in this review.
- Read the existing kept logs rather than rerunning the full check set: cheap green via the implementation's `akrogon verify`; viewport 13 pass; scheme 3 pass; preload 1 pass/5 filtered (the planned preload selection); phone 815 pass; allowlist positive and 10 negatives; expectation sweep reproduces all shipped versions and current source matches 1.10.3. Their final `r-*` log filenames are listed in implementation/report.md. These successes do not resolve F1-F4.
- Historical renderer diff against the reviewed base is empty for 1.0.0 through 1.10.2. The new files are confined to 1.10.3. Evidence: `check review-B-final-evidence: 0 implementation/check-review-B-final-evidence-1792748930837-3088873.log` (`historical-diff-exit=0`) and the complete changed-file listing in `review-B-context`.
- The exploratory `review-B-split-layer` command failed because the inherited fixture had no section-root nav entries. The corrected probes above use the real service-parent contract. This was a probe error, not a failed configured check or product proof.
- Setup ran under the configured install lock: `check review-B-setup: 0 implementation/check-review-B-setup-1792748829185-3014220.log`. Browser probes used existing local Chromium/static-server helpers, with temporary fixture copies removed in finally blocks. No paid or credentialed operation, grant, or operator action was needed.

All abbreviated log paths above are relative to this leaf. No reusable deferred Nit is held. No Operator actions are open.

## Test-Change trailers

Listed from `246f42f36a484ba7aa3cc4a7103b67c90abb1100..HEAD`, with the path rule checked against the installed akrogon `src/test-files.ts`:

- `2aa33d420`: viewport-fit (new wrap case, #364), phone-chrome (new menu cases, #373), design-profiles (body preload, #372), hero-photo (new file, criteria 3/5), scheme-foreground (new file, criterion 2), check-colour-allowlist (new self-test fixtures). These additions match the cited brief outcomes. The script is not itself matched by the current path rule, though its self-tests remain review input.
- `ea32068c5`: hero-photo corrects the lede selector to `.lede`, negative filters to actual blepsis excerpts, and the dark negative to inherited scheme foreground. `render-page.ts` and the evidence path support those corrections. F3 identifies the remaining missing positive proof.
- `9f2bf2a55`: photo-emission and operator-photos-e2e replace CSS-background/card expectations with the locked image/scrim outcome, which criteria 3/5 authorize. The hero-photo trailer cites async spawning to keep its server responsive and the emitted scrim regex. Those corrections have a real implementation source.
- `5fc1f6162`, `56586ad5d`, `eb93fd269`: only the new `test/fixtures/renderer-expectations/1.10.3.json` is added/re-recorded for successive pre-review freezes. No historical expectation is changed. The final expectation sweep is green after the last refreeze.
- `a5f63d213`: check-colour-allowlist citation references U4/D7. It adds no product/test diff. The substantive self-test additions and literal allowances were reviewed against criterion 4.

No existing test expectation change is rejected for lack of an outcome source. No planned test was disabled or runner configuration filtered by the diff. The blocking verification gaps are F3 and F4.

## check.repair — 2026-10-23

Input reviewed head: `a5f63d21346c80f8fbaa703db2c39e48905a1bfe`.
Handed-off head: `858c951aa27715452e54fe138041b779b49900eb`.
The branch was not refreshed or rebased in this pass. `review-A.md` was absent. All four Fixes above were considered.

### Source repairs

- F1: reproduction commit `49340e8d945b8d21de9ae38724128e0b22cc5fab`, fix commit `faed20c1b1bdf512c9f8999bce4a282695497507`. One scoped CSS rule positions the photo hero's entire content container above the image, including the retained Explore card and any hero-image content. The reproduction renders a real photo-gate JPEG and a section-root service link through the actual site renderer, serves its assets, checks heading/link hit targets, and taps the link at 360/1440 in light/dark. Red: `check repair-B-F1-red-path: 1 implementation/check-repair-B-F1-red-path-1792749155380-3124246.log` (Explore and Repairs covered). Green: `check repair-B-F1-green: 0 implementation/check-repair-B-F1-green-1792749179153-3126675.log` (all four combinations).
- F2: reproduction commit `ecb9f6999673d0e4be5718076af2521b62bc6127`, fix commit `858c951aa27715452e54fe138041b779b49900eb`. The hero-background branch sets `Bun.Image.backend = "bun"` before scheduling any resize pipeline. The reproduction starts with the actual system backend, renders the real JPEG, checks the selected backend and emitted derivative count, and restores the previous backend in cleanup. Red: `check repair-B-F2-red: 1 implementation/check-repair-B-F2-red-1792749201819-3128565.log` (system remained selected). Green: `check repair-B-F2-green: 0 implementation/check-repair-B-F2-green-1792749213637-3130025.log`.

Each bug has its own red-test and product-fix commits. The test commits carry Test-Change trailers naming the realistic source. Existing expectations were not edited. These are source repairs, not a claim that the frozen release is repaired yet.

### Verification at handed-off head

All cited logs were read back with `akrogon log`. Paths remain relative to this leaf.

| Outcome | Evidence |
| --- | --- |
| C3/C5 existing hero suite plus both reproductions, 7 pass | `check repair-B-hero-trace: 0 implementation/check-repair-B-hero-trace-1792749280258-3190551.log` |
| C1 planned long-word case, 1 pass | `check repair-B-viewport: 0 implementation/check-repair-B-viewport-1792749244838-3153561.log` |
| C2 scheme suite including real rendered audit, 3 pass | `check repair-B-scheme: 0 implementation/check-repair-B-scheme-1792749250896-3153565.log` |
| C4 allowlist, positive plus scoped positive and 10 negatives | `check repair-B-allowlist: 0 implementation/check-repair-B-allowlist-1792749244283-3153566.log` |
| C7 planned preload case, 1 pass | `check repair-B-preload: 0 implementation/check-repair-B-preload-1792749246244-3153567.log` |
| C8 planned links matrix, 12 pass | `check repair-B-phone: 0 implementation/check-repair-B-phone-1792749254544-3153572.log` |
| C9 aggregation tests, 2 pass, all historical/frozen expectations reproduce, source drift remains red | `check repair-B-freeze-status: 1 implementation/check-repair-B-freeze-status-1792749303836-3192014.log` |
| Required checks through `akrogon verify`, green on `858c951aa27715452e54fe138041b779b49900eb` | `verify cheap: 0 implementation/check-cheap-1792749314530-3192833.log` |

The existing planned hero cases, which B did not write, pass after both product changes. F3 still limits what that suite proves. C9 fails for the expected source-to-freeze difference introduced by F1, so it is attributable to this leaf and does not take a known-red retry. No merge_checks ran. C6 was not rerun against the stale frozen bundle because that would not validate these repairs.

Reproduction traces are retained under `implementation/repair-B-traces/split-hero-card-DFXoMf/{360,1440}-{light,dark}.zip`, with headless Chromium, trace screenshots/snapshots, and no video. Fixture roots and local servers close in finally blocks. No new credentials, grants, outside action, helper script, or dependency was introduced. Worktree is clean and diff whitespace checks pass.

### Handed to A

- F3 / C3: add the missing positive rendered-contrast matrix and the missing geometry/omission/no-photo cases with the existing browser/evaluator helpers. This meets the explicit check.repair exception for a criterion missing only cases/captures the existing runner can execute.
- F4 / C6: correct the Lighthouse score-collection command under plan.synthesis's proof-command equivalence guard, complete the candidate/final runs through the existing audit, and retain the actual scores, input, bundle identities, and output. This meets both the proof-command-correction exception and the missing-capture exception. The planned live action is unchanged, and no missing machinery or operator action was found.
- F1/F2 release completion / C9: after F4's corrected candidate proof passes on the repaired source in a temporary repository, regenerate only the unmerged 1.10.3 bundle and its existing recorded expectation, then run final Lighthouse and the full expectation/source-drift proof. Updating an existing test expectation is explicitly assigned to A, and the locked candidate-before-real-freeze sequence must be observed. B has left all freezes and expectation files untouched. The observed C9 failure above remains blocking until this finishes.
- Proof-command execution note: the first new reproduction invocation using `bun test .claude/...` found no files (`check repair-B-F1-red: 1 implementation/check-repair-B-F1-red-1792749144204-3123346.log`). Bun's diagnostic directs callers to use `./.claude/...`. Subsequent tests used that explicit path prefix with the same files and selection filters. A should record this command-path normalization alongside the proof-command corrections. The failing product reproductions above, not the file-selection failure, establish fail-before evidence.

Disposition: request `check.fix` for A. No operator-only action or deferred Nit is open. Required checks are green, but C3, C6, and C9 are not complete, so merge is not requested.

## Re-check after check.fix — 2026-10-23

Verdict: **ready**. F1-F4 are closed. No new blocking defect, deferred Nit, or operator action is held.

Prior reviewed base/head: `246f42f36a484ba7aa3cc4a7103b67c90abb1100` / `a5f63d21346c80f8fbaa703db2c39e48905a1bfe`.
Prior B repair handoff: `858c951aa27715452e54fe138041b779b49900eb`.
Current base/head: `f1475b4e9dd1e42038e94c4e62fc27be1b53cb81` / `73976c0bcc2e8532b9aa377b924f86679a3671e5`.

Computed both range-diffs locally. The original 13 commits are unchanged across the refresh. B's four reproduction/fix commits are also unchanged. A added only the criterion-3 proof completion (`b49fad76e`) and the repair refreeze (`73976c0bc`). No conflict resolution or main-branch commit is being treated as repair. Evidence, read back with `akrogon log`: `check recheck-B-reviewed-range: 0 implementation/check-recheck-B-reviewed-range-1792751012736-3511206.log` and `check recheck-B-range: 0 implementation/check-recheck-B-range-1792750926427-3504695.log`.

### Findings resolved

- F1: the container stacking fix and browser reproduction survived the rebase and are now included in frozen 1.10.3. The final hero suite passes its Explore-card hit-tests and real taps at both widths and schemes.
- F2: both current source and frozen 1.10.3 select the Bun backend before encoding hero derivatives. The backend reproduction passes on the final head.
- F3: the repair adds the unmodified real contrast audit for all four photo variants, alongside the per-width/per-scheme white-copy and layout assertions. It asserts photo coverage, page width, split lede, plain title-only behavior, 404 lede omission, and compares no-photo hero markup with the actual frozen 1.10.2 renderer. The existing weakened-scrim/dark-foreground negatives remain active. Current proof: `check g-hero: 0 implementation/check-g-hero-1792750804499-3464458.log` (8 pass), read back after inspecting the changed tests. This run follows the last change to the test and its inputs.
- F4: retained candidate/final records and all eight raw Lighthouse reports now support the reported scores. Both candidate-first and final runs passed the unchanged real audit at the original floors. Report files identify Lighthouse 12.8.2, separate local origins, scores 100 performance / 100 accessibility / 96 best-practices / 100 SEO, and home LCP around 1651ms. The input is explicitly the real hero.jpg fixture, not the #371 photo. Current final bundle SHA-256 is `effd6ae614e7af6bc260016d5ee45c7bcbc20711aaf372935130175caa4cdeb9`, matching the captured final run and the pre-rebase final bundle byte-for-byte.

F4 evidence read with `akrogon log`: `check f4-candidate3: 0 implementation/check-f4-candidate3-1792750515536-3411311.log`, `check f4-final: 0 implementation/check-f4-final-1792750601046-3421922.log`, and B's raw-report/hash read-back `check recheck-B-recording-values: 0 implementation/check-recheck-B-recording-values-1792750986669-3508286.log`. The real report JSON remains at `implementation/lh-reports-{candidate,final}/`; `lh-proof-{candidate,final}.json` retains capture identities and commands.

### Proof corrections and checks

Accepted the reported command corrections: the explicit `./` prefix selects the same Bun test files and cases, and async Lighthouse spawning plus reading output-path files completes score capture without starving the local server. The audit, sample routes, floors, and real image remain the same. The existing hero negative tests still reject broken scrim/foreground output. B additionally replayed the retained final scores through the unchanged audit boundary with an impossible performance floor of 101: it rejected all four routes with `LIGHTHOUSE_FLOOR_FAILED`. Evidence, read back: `check recheck-B-floor-guard: 0 implementation/check-recheck-B-floor-guard-1792751116665-3518065.log`. This is supplemental refusal evidence, not a substitute for either live Lighthouse run.

The first two supplemental floor probes had fixture-setup errors (missing ledger, then URL routes instead of the audit's slug format). The completed probe above supplies both contracts and reaches the intended floor gate. Those probe errors did not run configured checks and do not indicate a product regression.

C9 is now green: `check g-expectations: 0 implementation/check-g-expectations-1792750883066-3496576.log` reproduces every shipped freeze and confirms current source matches 1.10.3. The refreeze diff contains exactly B's two product lines plus closure/expectation hashes. No historical freeze changes relative to the current base exist. Required checks already passed through `akrogon verify` on this exact head: `verify cheap: 0 implementation/check-cheap-1792750761952-3454951.log`. Both logs were read back. No reason was found to rerun the completed checks or repeat a live Lighthouse call.

Repair Test-Change trailers: B's `7c4ca23e8` and `b145952dc` cite F1/F2's real sources. A's `b49fad76e` cites criterion 3/F3 for the added proof cases and replacement of the weaker no-photo check. A's `73976c0bc` re-records only 1.10.3's expectation after the authorized source fixes. The source repairs and green expectation reproduction justify those changed hashes. Earlier trailers retain their initial-review disposition through the unchanged range-diff.

No documented behavior changed beyond the already reviewed fixes. The renderer quickref remains accurate. No AREA.md or index pointer changed in the repair. B made no code/test changes or commits during this re-check. Request merge.
