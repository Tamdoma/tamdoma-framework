# Review B: raster-image-gate

Date: 2026-11-08. Phase: check.review. Verdict: **fix**.

Base: `cbc1a8d3ba61ae7c2d192c956dbf83361eff210c`.
Reviewed head: `d0235784b6db2b7c1d9e0b552ef63a6e6cac59d6`.

Reviewed the complete initial diff against brief, design, plan, implementation report and the live publisher/wrapper/build-origin contracts. No peer review was read. No code was changed or committed.

## Fixes

### F1: Absolute URLs on the build's own site bypass the raster gate

Location: `.claude/skills/dev-build-astro/scripts/lib/architecture/raster-image-check.js:26–34`, called at lines 139–141.

Realistic source: a component author supplies the site's absolute image URL to the existing OptimizedImage string form, for example `<OptimizedImage src="https://example.com/images/hero.png" width={800} height={600} alt="Hero" />` on a site whose recorded `site` is `https://example.com`. The current kit accepts that value at `kit/pattern-optimized-image-template.astro:99–128`, preserves it in `plainImg.src`, and renders it into `<img src>` at lines 203–205. This is an existing supported component input. `kit/pattern-build-origin.cjs` records the configured site in `.build-origin.json`.

The checker instead resolves against `http://g` and skips every host other than `g`. It reads the real build-origin record only for `base`. Consequently, an unmapped public PNG ships and architecture-compliance exits successfully when the author uses the site's absolute URL. The same omission affects same-site URLs in both srcset surfaces because they share this resolver.

Concrete CLI proof on a temporary copy of the committed all-green fixture, with its existing `public/images/hero.png` and recorded site:

| Added img src | Verifier exit | Check 29 |
|---|---:|---|
| `/images/hero.png` | 1 | `RASTER_IMAGE_PUBLIC_UNMAPPED` |
| `https://example.com/images/hero.png` | 0 | PASS |
| `//example.com/images/hero.png` | 0 | PASS |

Evidence, read back with `akrogon log`:

`check review-b-own-origin: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/raster-image-gate/raster-image-gate/implementation/check-review-b-own-origin-1794158240032-2739915.log`

The assertion expected `[1,1,1]` and observed `[1,0,0]`. This red has a direct cause in the new resolver, so it is not a base-red candidate. The earlier empty `review-b-own-origin` run fed a heredoc to a runner that does not forward stdin and established no proof. The cited rerun uses `node -e`.

Contract hit: brief's output rule and design D2 require every same-site raster to satisfy the map/emitted rule. Plan D5's synthetic-host algorithm does not fulfill that binding rule. Resolve against the recorded site and compare against that site before applying the existing map/public/emitted classification. Keep genuinely external hosts excluded and add a regression at the real CLI boundary.

## Verification

- V1: The exact planned command, `akrogon run-check --name raster-gate-selftest -- bun run test:sb-arch-raster-gate`, passes on the reviewed head. It covers C1's seven violating URLs across the required surfaces, C2's allowed shapes/query/base, C3's offer binding, C4's normal/strict/skip-report behavior and C5's documentation checks. Evidence: `check raster-gate-selftest: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/raster-image-gate/raster-image-gate/implementation/check-raster-gate-selftest-1794158289166-2769490.log`, read back. The green cases do not exercise F1.
- V2: Independently completed the design's deliberate break using a temporary require hook that removes only `if (mapUrls.has(sitePath)) continue;` in subprocess memory. The real self-test exited 1 and `clean-normal` failed on `/media/brand/logo.png`. Evidence: `check review-b-deliberate-break: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/raster-image-gate/raster-image-gate/implementation/check-review-b-deliberate-break-1794158264454-2754139.log`, read back. The wrapper command passed by asserting the broken run was red. V1 then passed with the original code. All temporary copies/hooks were removed.
- V3: Read back implementation's current-head suite evidence: `check raster-gate-suite: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/raster-image-gate/raster-image-gate/implementation/check-raster-gate-suite-1794158062163-2612348.log`. Existing self-tests still run alongside the new entry. No planned test or runner configuration was skipped, filtered or disabled, and no proof-command correction was made. The suite ran after the final implementation commit and all relevant test/helper/fixture changes.
- V4: Read back configured cheap verification: `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/raster-image-gate/raster-image-gate/implementation/check-cheap-1794158083697-2617747.log`. The implementation report records `akrogon verify` green on the reviewed head. No required full-check rerun is needed for this unchanged diff.

## Documentation and scope

Opened `docs/reference-index.md`, `.claude/skills/AREA.md`, the SKILL.md Prohibited Operations section, Prohibition 0, gate description and fixture README. The three requested rule descriptions were updated, the dimensions claim was removed, and the linked prohibition defines build-emitted as having no public copy. The code calls Check 29 unconditionally and adds failures in both modes. No AREA.md or lesson file changed, so no changed-AREA path listing or lesson-removal audit applies. The documented same-site promise is broken by F1.

## Test-Change trailers

Enumerated `cbc1a8d3ba61ae7c2d192c956dbf83361eff210c..HEAD` and checked the installed akrogon `src/test-files.ts` path rule. Commit `f41b6c555c` adds new fixtures and the package entry, with no existing test expectation changed. Commit `d0235784b6` has these eight trailers, listed verbatim:

```text
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/raster-gate/project/public/images/legacy.png added public <source srcset> case file; no existing expectation changed
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/raster-gate/project/dist/images/legacy.png added built copy of the <source srcset> case file; no existing expectation changed
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/raster-gate/offer-bound/public/images/legacy.png added public <source srcset> case file; no existing expectation changed
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/raster-gate/offer-bound/dist/images/legacy.png added built copy of the <source srcset> case file; no existing expectation changed
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/raster-gate/project/public/images/responsive.png added public srcset candidate file; no existing expectation changed
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/raster-gate/project/dist/images/responsive.png added built copy of the srcset candidate file; no existing expectation changed
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/raster-gate/offer-bound/public/images/responsive.png added public srcset candidate file; no existing expectation changed
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/raster-gate/offer-bound/dist/images/responsive.png added built copy of the srcset candidate file; no existing expectation changed
```

All eight accurately describe additions implementing brief C1's public srcset/source scenarios. No old expectation was weakened or deleted. Evidence: `check review-b-final-audit: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/raster-image-gate/raster-image-gate/implementation/check-review-b-final-audit-1794158288309-2769489.log`, read back.

## Operator actions and grants

None. No covered live or paid operations were launched. Implementation check logs and timing entries show local fixture/verification activity, with no grant consumption or unexplained paid activity. The worktree remains clean. No Nits are retained.

## 2026-11-08 check.repair

Starting head: `d0235784b6db2b7c1d9e0b552ef63a6e6cac59d6`. Repaired head: `b3f6026bfe3f1df3eac42aa756045818f19cd359`. Base remains `cbc1a8d3ba61ae7c2d192c956dbf83361eff210c`. Read both initial reviews and repaired both behavior Fixes, identified below by seat to distinguish their shared F1 label.

### A-F1: Encoded filenames

Reproduction commit: `06f1e0b1c6730f68af1e4ab56eb46091c88e6c09`. Adds one `encoded-raster-paths` scenario to the existing real-CLI self-test. It references a map-kept PNG and a build-emitted WebP whose actual filenames contain spaces using percent-encoded HTML URLs. The map keeps the publisher's raw filename form. Both compliant images were incorrectly rejected before the fix.

Fix commit: `cd8a9d4e5e7e838080f5c4f83dd72d3a3b2925a0`. Decodes the resolved site pathname before the shared map, extension and public/dist existence checks. This uses the standard URI decoder with no fallback or waiver. The existing map inventory remains authoritative.

Before: `check repair-b-encoded-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/raster-image-gate/raster-image-gate/implementation/check-repair-b-encoded-red-1794158699848-3027923.log`.

After: `check repair-b-encoded-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/raster-image-gate/raster-image-gate/implementation/check-repair-b-encoded-green-1794158710617-3034414.log`.

### B-F1: Own-site absolute URLs

Reproduction commit: `6498ac3d5538c971d2d61cab7944f316c3988cf7`. Adds one `own-site-absolute-rasters` scenario through the real CLI. Own-site absolute mapped/emitted URLs must still pass. Unmapped public PNGs must fail through img src, a scheme-relative img srcset and an absolute picture source srcset. All three violations previously passed.

Fix commit: `b3f6026bfe3f1df3eac42aa756045818f19cd359`. Resolves references against the recorded build site and compares origins with that site. The shared resolver covers all three surfaces. External origins remain excluded.

Before: `check repair-b-own-site-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/raster-image-gate/raster-image-gate/implementation/check-repair-b-own-site-red-1794158736949-3050078.log`.

After: `check repair-b-own-site-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/raster-image-gate/raster-image-gate/implementation/check-repair-b-own-site-green-1794158753613-3060147.log`.

### Current-head proof

Both regression tests were run red and committed before their respective product fixes. Each test commit ends in a Test-Change trailer citing the finding's existing publisher or wrapper source. These are the only new tests written in repair. No existing assertion or expected result was corrected. No proof command or locked design decision changed. The dated Implementation notes entry in plan.md records the two omitted resolution steps required by brief What and design D2.

All affected done-criterion proofs were rerun after the final commit, using the original planned command and its existing CLI proof machinery:

- V5: `check raster-gate-selftest: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/raster-image-gate/raster-image-gate/implementation/check-raster-gate-selftest-1794158769171-3069574.log`. C1–C5 pass alongside both regression scenarios. The original planned cases were written by A and remain unchanged.
- V6: `check repair-b-arch-suite: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/raster-image-gate/raster-image-gate/implementation/check-repair-b-arch-suite-1794158771113-3069573.log`. Full architecture self-test command from A's repair brief passes, including 17 scan-helper and 11 composition tests.

All six cited repair/proof logs were read back with `akrogon log`. Both observed red runs are caused by the reviewed implementation and became green after their fixes. No base-red retry or filing applies.

Final diff inspection found only the shared raster module and two regression blocks in the existing verifier self-test. No unrelated edits, dependency changes or temporary helpers remain. Both regression scenarios remove their runtime fixture copies in finally blocks.

No items are handed to A and no operator actions are open. A-N2's encoded-srcset concern uses the repaired decoder. A-N1 is not retained: the current self-test never overwrites `dist/second/index.html`, and its committed second page is scanned. No reusable Nit remains to record.

V7: `akrogon verify` completed with `verify leaf b3f6026bfe3f1df3eac42aa756045818f19cd359: green`. Configured checks only, including own-modules and framework:verify:cheap. Evidence: `verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/raster-image-gate/raster-image-gate/implementation/check-cheap-1794158804679-3082156.log`, read back. Final worktree status is clean and `git diff --check` passes. No merge_checks, live operations or paid launches ran. Disposition: both Fixes repaired, ready for merge.

## 2026-11-08 merge: red land run

Attempt: `ef3272b0-5d7d-41af-b1e6-a4f3c41366cd`. Recorded rebase target and base: `cbc1a8d3ba61ae7c2d192c956dbf83361eff210c`. Applied top and tested head: `b3f6026bfe3f1df3eac42aa756045818f19cd359`. The worktree already holds that top and is clean. No fetch, rebase, repair or push was performed in this pass.

The command-owned land run `bd3a3e9a-e794-4b36-8b56-22c255569b9c` failed `akrogon verify --attempt ef3272b0-5d7d-41af-b1e6-a4f3c41366cd`. Its configured merge check is `akrogon verify --attempt <id>`, expanded for this attempt. Evidence, read with `akrogon log`: `check verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/raster-image-gate/raster-image-gate/implementation/check-verify-1794159220336-3131014.log`.

Failure triage, corrected after reading the proxy-control runner:

- M1: `bun test --isolate ./.claude/skills/admin-satellite-discard/test/` (`test:satellite-update-discard`): `isCheckpointPending (D6) > treats awaiting_user and reviewing as pending, stopped and absent as not` timed out after 5000ms. The test imports the approval gate and exercises saved checkpoint states.
- M2: `node .claude/skills/dev-build-astro/test/remote-image/proxy-control.js && node .claude/skills/dev-build-astro/test/remote-image/run.js` (`test:remote-image`) initially appeared red because of `[FAIL] no network attempts during build: CONNECT cdn.shopify.com:443`. That line belongs to the deliberate negative control, which injects a fetch and requires rejection. The normal build passed in the first run. This was not an initial blocking failure. The unchanged-head retry did expose a real M2 failure, recorded below.
- M3: `bun .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts --self-test` (`test:variant-parity`): `fixture fail-fallback-never-runs: expected failure on "forced-fallback:scenario:tail/reveal", got: native:scenario:tail/reveal, forced-fallback:scenario:tail/reveal`.

The leaf changes none of these test sources, fixtures, runners, or the image wrapper. Its package change only appends the new raster self-test to the existing architecture self-test group. The new raster gate runs on built HTML in the architecture CLI and is not called by the remote-image build or the other two tests. No causal path from the leaf diff was found. Under merge-issue's Shared endings, started one unchanged-head retry with the exact command `akrogon verify --attempt ef3272b0-5d7d-41af-b1e6-a4f3c41366cd`, run `bceffad2-05cb-4609-8248-ca4cae5158ac`.

The failed run's verify receipt records the executed failing command as `bun run framework:verify` (exit 1). The commands above identify the inspected units, with M1 and M3 actually failing this first run. The receipt confirms the exact tested head, merge scope and a completed run, with no configured command recorded as blocked.

### Retry result and required repair

The unchanged-head retry completed red: `verify verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/raster-image-gate/raster-image-gate/implementation/check-verify-1794159719707-3623935.log`. Read its output through `akrogon log` and checked the receipt. Executed command: `bun run framework:verify`. Tested head and rebase target remain the SHAs above.

M1 passed in 756.55ms and M3's `fail-fallback-never-runs` fixture passed, so those individual failures are inconsistent across the two kept runs. The overall configured command remains red. M2's normal build now failed with:

```text
[FAIL] no network attempts during build: GET /; GET /
remote-image: 1 assertion(s) failed
```

The test's expected CONNECT rejection also appears in this retry but is not the blocking result. The real failure is the additional normal-build GET requests, confirmed by the absence of `remote-image: all assertions passed` and the unit's exit 1. All raster-gate scenarios, including both repair regressions, pass in this full retry.

Ran the required comparison command exactly: `akrogon verify --attempt ef3272b0-5d7d-41af-b1e6-a4f3c41366cd --known-red`. It exited 1 with `verify known-red b3f6026bfe3f1df3eac42aa756045818f19cd359: fail`. The command reused completed head evidence and skipped a new base pass because the merge-base tree already has whole-green run `534aeecd-1bcd-4c9c-a92d-12018e9f2dc2` on `cbc1a8d3ba61ae7c2d192c956dbf83361eff210c`.

Read that base command's log with `akrogon log`: `/home/ivan/Work/infra/tamdoma/framework/issues/open/withdrawn-dilutor-swaps/swap-candidate-reshare/implementation/check-verify-1794156843860-1459656.log`. It records `bun run framework:verify` exit 0, the normal remote-image `no network attempts during build` PASS and `all assertions passed`, M1 passing, and M3's expected failure fixture passing. Its CONNECT failure text is likewise the intentional control. Runner completeness and causal fit therefore agree with the comparison's fail judgment. There is no accepted base-red result to file, and no intake issue was created.

### Handed to A

M2 blocks this attempt after the second red on the same configured command. Reproduce the normal-build failure on rejected head `b3f6026bfe3f1df3eac42aa756045818f19cd359` using the narrowest command `akrogon run-check --name remote-image-merge-repro -- node .claude/skills/dev-build-astro/test/remote-image/run.js`. The complete configured unit is the two-node-command pipeline listed under M2. Trace the unexpected proxy GET requests before choosing a product repair or a proof-command correction. Any proof-command correction follows plan-issue's equivalence guard and belongs to A. No expectation was changed by B, and the intentional negative control must remain meaningful.

Record the rejected command/output, base and head, reproduction result, and eventual green rerun in implementation/report.md for re-review. No B merge repair or commit was made. No push or merged call was attempted. No operator-only action or grant consumption is involved. Requesting `check.fix` under the current attempt.

## 2026-11-08 check.review after check.fix

Verdict: **ready**. No new Fix or Nit.

Prior merge-reviewed head and handed-off head are both `b3f6026bfe3f1df3eac42aa756045818f19cd359`. Prior and handed-off base are both `cbc1a8d3ba61ae7c2d192c956dbf83361eff210c`. The worktree is clean. A's refresh was a fetch with no branch movement.

Computed `git range-diff cbc1a8d3ba61ae7c2d192c956dbf83361eff210c..b3f6026bfe3f1df3eac42aa756045818f19cd359 cbc1a8d3ba61ae7c2d192c956dbf83361eff210c..HEAD`: all six commits are unchanged. The repair diff and its Test-Change trailer list are empty. Evidence: `check recheck-b-context: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/raster-image-gate/raster-image-gate/implementation/check-recheck-b-context-1794160049760-201044.log`, read back. No documented behavior changed.

Confirmed implementation/report.md records the rejected merge command and actual GET failure, its base/head, the narrow reproducing command and arguments, a matching red on the rejected head, and the unchanged command's later green result. Read both kept logs with `akrogon log`:

- `check remote-image-merge-repro: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/raster-image-gate/raster-image-gate/implementation/check-remote-image-merge-repro-1794159836349-29413.log` reproduces `GET /; GET /` in the normal build.
- `check remote-image-rerun: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/raster-image-gate/raster-image-gate/implementation/check-remote-image-rerun-1794160003261-163005.log` has `[PASS] no network attempts during build` and `remote-image: all assertions passed` with the same source and arguments.

M2 is **inconsistent**, as M1 and M3 were on the earlier full retry. The logs establish inconsistent results, not the identity of the client making the stray GET requests. A's attribution to an environmental client remains an inference. No product repair, assertion change, proof-command correction or waiver was made. The plain green replay is sufficient for this disposition; instrumented exploratory runs are not used as substitutes for the original command. A green retry is not filed as a base-red issue.

Both original raster findings remain repaired by the previously reviewed commits. Their planned proof inputs are unchanged, so prior current-head green raster/architecture evidence remains applicable. The configured leaf-check receipt `cee16890-6440-4cff-b428-09722fcc50fe` still covers this exact head and `bun run framework:verify:cheap`. No new test run is required for an empty repair diff. This does not turn either earlier red merge receipt green: the next merge attempt must obtain its own valid merge verification.

No paid/live operation was launched, no operator action is open, and no reusable Nit is retained. Requesting merge with the ready verdict.

## 2026-11-08 merge attempt 5623d3f1: red land run

Attempt: `5623d3f1-98d5-4bc0-99bd-4ea1f4049173`. Rebase target/base: `cbc1a8d3ba61ae7c2d192c956dbf83361eff210c`. Recorded applied top and tested head: `b3f6026bfe3f1df3eac42aa756045818f19cd359`. Worktree clean, no branch changes since re-review. No fetch, rebase, repair or push performed.

Command-owned run `12e91608-efb2-4e3a-9ec3-f0aceeb69d8c` ran `akrogon verify --attempt 5623d3f1-98d5-4bc0-99bd-4ea1f4049173`, executing `bun run framework:verify` (exit 1). Read its completed receipt and its log with `akrogon log`: `check verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/raster-image-gate/raster-image-gate/implementation/check-verify-1794160502776-242726.log`. No configured command was blocked.

Actual failures this time:

- M4: `test:meta-content-coverage`, `.claude/skills/test-verify/test/storefront-evidence.test.ts`: `image evidence records size, srcset choice, lazy state, bytes and remote flags` failed `srcset image not recorded` (received undefined).
- M5: Same runner/file: `scroll-0 evidence is identical with and without card measurement` failed its image-evidence equality assertion at line 266.
- M6: `test:cf-workers-deploy`, `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`: `capture waits for the current document load after a previous document loads during goto` expected the SHA-256 of `loaded` but received undefined for a recorded response.

M2's normal remote-image build passes, with the expected negative-control CONNECT refusal distinguished from that passing result. Every raster-gate case passes. The affected storefront and deployment runners, fixtures and implementations have no changes in the leaf diff. Their real browser captures use separate fixtures and do not invoke the new architecture CLI check. No causal path from this leaf was found.

Started the required one unchanged-head retry: `akrogon verify --attempt 5623d3f1-98d5-4bc0-99bd-4ea1f4049173`, run `92cde664-f5b8-4b86-a911-980467c547fd`.

### Completed retry and comparison

The retry completed red on the same base/head: `verify verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/raster-image-gate/raster-image-gate/implementation/check-verify-1794160967838-778339.log`. Executed failing configured command: `bun run framework:verify`. Read the completed log with `akrogon log` and checked its receipt.

M4 and M5 repeat with the same missing-srcset/evidence-equality failures. Their configured unit is `bun test --isolate ./.claude/skills/test-verify/test/ && bun .claude/skills/test-verify/scripts/test-meta-content-coverage-cases.ts`; the first leg fails. M6 passes on retry and is inconsistent across the two completed runs. M2's normal remote-image build and all raster-gate cases pass.

The retry also fails `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/` (`test:satellite-network`) in `.claude/workspaces/seo/satellite-network/test/chain-capture-font-gate.test.ts`:

- M7: `font gate at the browser boundary > a loaded font missing every visible glyph assigned to it refuses` expected a Roboto-specific refusal but received `CDP connection refused`.
- M8: `font gate at the browser boundary > a loaded fallback font with no visible text use refuses` expected a Roboto-specific refusal but received `send: Target page, context or browser has been closed`.

These browser checks and the storefront capture code are untouched by this leaf. No mechanical repair inside the raster diff was identified. No assertion was changed and no additional retry was started.

Ran `akrogon verify --attempt 5623d3f1-98d5-4bc0-99bd-4ea1f4049173 --known-red`: exit 1, `verify known-red b3f6026bfe3f1df3eac42aa756045818f19cd359: fail`. It reused completed red head evidence and the existing whole-green merge-base tree instead of launching a new base pass. Base run `534aeecd-1bcd-4c9c-a92d-12018e9f2dc2`, SHA `cbc1a8d3ba61ae7c2d192c956dbf83361eff210c`, ran the same `bun run framework:verify` with exit 0.

Read the base log with `akrogon log`, `/home/ivan/Work/infra/tamdoma/framework/issues/open/withdrawn-dilutor-swaps/swap-candidate-reshare/implementation/check-verify-1794156843860-1459656.log`: M4, M5, M6, M7 and M8 all log their real test names as passing. The head failures are completed test failures, not a blocked runner. The comparison's fail judgment therefore agrees with the observed head/base evidence. No accepted base-red result exists and no intake issue was filed.

### Handed to A for attempt 5623d3f1

The second red of `bun run framework:verify` blocks this merge. Rejected base/rebase target: `cbc1a8d3ba61ae7c2d192c956dbf83361eff210c`; rejected tested head: `b3f6026bfe3f1df3eac42aa756045818f19cd359`. Reproduce the repeating storefront failures with `akrogon run-check --name storefront-merge-repro -- bun test --isolate ./.claude/skills/test-verify/test/storefront-evidence.test.ts`. Reproduce the new font-gate browser failures with `akrogon run-check --name font-gate-merge-repro -- bun test --isolate ./.claude/workspaces/seo/satellite-network/test/chain-capture-font-gate.test.ts`. These are the narrow affected test files, not the full merge suite.

Record the red-on-rejected-head reproduction, any repair or justified proof-command correction, and the green rerun with commands, arguments, base and head in implementation/report.md. A proof-command correction or test-expectation correction belongs to A under the skill's exceptions. The current output does not justify weakening either assertion. Preserve the existing raster proof and repaired URL behavior.

No code change, commit, fetch, rebase, push, paid/live operation or grant consumption occurred in this pass. No operator action is needed. Requesting `check.fix` under attempt `5623d3f1-98d5-4bc0-99bd-4ea1f4049173`.

## 2026-11-08 check.review after second check.fix

Verdict: **ready**. No new Fix or Nit.

Rejected merge-reviewed head and current handed-off head: `b3f6026bfe3f1df3eac42aa756045818f19cd359`. Previous and refreshed base: `cbc1a8d3ba61ae7c2d192c956dbf83361eff210c`. A fetched without branch movement and committed nothing. Independently computed the required range-diff of those two base/head ranges: all six commits are unchanged, with no repair diff and no new Test-Change trailers. Evidence: `check recheck-b-second-range: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/raster-image-gate/raster-image-gate/implementation/check-recheck-b-second-range-1794161179661-1426145.log`, read back. No documented behavior changed.

Read implementation/report.md's second check.fix entry. It carries the rejected command/failing output, full base/head SHAs, narrow replay commands and green results. Read these kept logs with `akrogon log`:

- `check storefront-merge-repro: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/raster-image-gate/raster-image-gate/implementation/check-storefront-merge-repro-1794161068279-1303543.log`: 9/9 tests pass, including both M4 and M5.
- `check font-gate-merge-repro: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/raster-image-gate/raster-image-gate/implementation/check-font-gate-merge-repro-1794161082909-1332539.log`: Chrome exits before announcing DevTools, so the expected Roboto refusal is not reached.
- `check font-gate-retry: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/raster-image-gate/raster-image-gate/implementation/check-font-gate-retry-1794161134551-1347625.log`: 9/9 pass on the same unchanged source. The font replay is inconsistent, with no product repair or weakened assertion. M6 already passed on the completed full-suite retry and its source remains unchanged.

A's narrow logs identify system Bun 1.4.4, whereas the merge suite uses pinned Bun 1.4.3-canary.1 (620b50f6a). Closed that verification gap directly: ran the configured locked setup, then the same two affected test files sequentially with `./node_modules/.bin/bun test --isolate`, preserving all cases. Both logs identify the merge suite's pinned revision:

- `check recheck-b-pinned-storefront: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/raster-image-gate/raster-image-gate/implementation/check-recheck-b-pinned-storefront-1794161250159-1449355.log`: 9/9 pass, including M4 and M5.
- `check recheck-b-pinned-font-gate: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/raster-image-gate/raster-image-gate/implementation/check-recheck-b-pinned-font-gate-1794161332172-1480219.log`: 9/9 pass, including M7 and M8.

Read both pinned-runtime logs back. These are unchanged test files, not new tests or replacement expectations. No proof-command correction or product change was made. The completed pinned replays establish inconsistent outcomes in the affected narrow tests, without assigning an unproven environmental cause. A green retry is not filed as a base-red issue.

Both raster URL fixes and all prior planned raster proof inputs remain unchanged. The exact-head green configured leaf-check receipt remains applicable. The earlier red merge receipts remain red, and merge still requires its own green verification. Final worktree status is clean. No paid/live operation, operator action, reusable Nit or unresolved review finding remains. Requesting merge with the ready verdict.
