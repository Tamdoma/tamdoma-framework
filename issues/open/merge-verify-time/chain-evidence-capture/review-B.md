# Review B: chain-evidence-capture

Date: 2026-10-28
Base: `40123045e5db8f78579d0cc122bd8c9c400e2b10`
Reviewed head: `73afc597aeec80679f6bce9e77de41cd0159efd8`
Verdict: **fix**

## Fixes

### F1: Default recapture relabels existing recordings with current inputs

Location: `.claude/workflow/scripts/capture-chain-evidence.ts:181-192,281-310`.

Actual source: a developer changes a chain package's `site.css`, seed chrome or pinned version, then runs the documented `bun run chain-evidence:capture` to refresh the committed evidence. All three recording files already exist for each captured state in this checkout.

Trace: `force` is false for that command. `siteEvidenceComplete` checks file existence only, so `collectSiteEvidence` returns before either the font gate or the collectors. The caller nevertheless computes `v1Sites`/`v2Sites` from the newly built inputs and overwrites the manifest with their new hashes, keys, date and versions. No previous manifest/input comparison occurs. `chainRunBuild` does perform a live audit, but discards that collection and never updates the committed recording files.

Consequence today: following the published recapture command after an input change produces a manifest claiming that old measurements were collected from the changed tree. The shared key can then accept stale evidence. It also skips this leaf's capture-time font gate on that ordinary rerun. This breaks criterion 1's real recording/input binding and the design's fail-closed evidence contract. A default rerun over unchanged inputs also changes the provenance date without collecting those recordings again.

Evidence: `check review-b-capture-history: 0 implementation/check-review-b-capture-history-1793177523861-3146194.log` records the complete control flow and line numbers. `check review-b-stale-source: 0 implementation/check-review-b-stale-source-1793177695435-3165544.log` lists all 13 tracked recording/manifest paths and the live-build path. This is a trace of the actual documented command on the committed recording layout, not a mocked reproduction. I did not overwrite the committed recordings to repeat this expensive command.

Required result: existing recordings may be reused only with proof that their captured inputs/versions match the current state. Otherwise the default capture must collect them again or refuse before changing their manifest binding. Cover the rerun after a real input change.

### F2: Font gate accepts a fallback family that renders no visible page text

Location: `.claude/workflow/scripts/capture-chain-evidence.ts:81-90,111-122`.

Criterion hit: criterion 4 requires refusal for a valid font face the page text does not use. The binding design explicitly says a computed-family read alone is insufficient and requires the text to render in the package font.

Reproduction at the existing real boundary: copy seed site-2 and its committed package as `chain-capture-font-gate.test.ts` does, append the following to its `site.css`, validate it, render through `renderSitePackage`, serve the resulting dist, and invoke the unmodified `assertSiteFonts` on the homepage:

```css
body, body * { font-family: serif, 'Roboto' !important; }
body::before { content: ' '; font-family: 'Roboto' !important; white-space: pre; }
```

The whitespace pseudo-element loads the valid font. Every real text element selects serif first. Both package validators returned `[]`. The gate accepted. An independent browser read reported `Roboto.status = loaded`, heading font stack `serif, Roboto`, and the following measured widths for `Hamburgefontsiv 0123456789` at 20px:

- Actual computed stack: 244.609375.
- Serif: 244.609375.
- Roboto alone: 271.552734375.

The browser therefore selects serif for the visible text while the gate counts the unused Roboto fallback as used. Its expression splits the complete declared stack into candidates and never observes which face drew the text. It also does not filter visible text, despite plan D5's visible-text requirement.

Evidence: `check review-b-font-stack: 0 implementation/check-review-b-font-stack-1793177668451-3161665.log`. Exit 0 means the counterexample ran successfully, not that the required refusal occurred. I read the log back with `akrogon log`. The temporary script, rendered tree, browser and HTTP server were cleaned up. This fixture directly exercises criterion 4's named unused-font outcome, so its failure blocks independently of whether the committed packages already use this stylesheet.

Required result: observe actual rendered font use rather than membership in a computed fallback stack, and add the loaded-but-unused browser case to the refusal proof. The existing unused-family case stays unloaded in Chrome, so it does not catch this failure.

## Verification

- `check review-b-setup: 0 implementation/check-review-b-setup-1793177490535-3143866.log`: configured locked setup completed before dependency-using proofs.
- `check review-b-current-key-replay: 0 implementation/check-review-b-current-key-replay-1793177597561-3154462.log`: current head, exact Bun runner semantics, all three evidence-key/manifest cases and the separate recorded replay case. Four tests, 290 assertions. Both recorded states passed with tool shims.
- `check review-b-live-parity: 0 implementation/check-review-b-live-parity-1793177637867-3143931.log`: the planned `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/site-nav-routes.test.ts`, missing from the implementation report, passed on the reviewed head. One real live audited chain run, 64 assertions, 147.18 seconds. Local ivan, localhost fixture root, no account, credential or paid model action. No grants were needed for this already planned local proof.
- `check review-b-current-font-tests: 0 implementation/check-review-b-current-font-tests-1793177699029-3165194.log`: seven existing font cases, 15 assertions, real browser legs green on the reviewed head. Their success does not catch F2.
- Read back the implementation's `check cheap: 0 implementation/check-cheap-1793177335086-3123363.log` from its green `akrogon verify`. Hooks and skills typechecks completed. Verification was on `80c00744806fb8966f55107fff5e6a17b11f37e0`. `git diff 80c007448 HEAD --exit-code` is empty: the later commits only supply trailers. No configured check was skipped, filtered or disabled by this diff. I did not repeat the full suite without a code change.
- Refreshed the current criterion proofs because the runner helper had a later typecheck fix than the implementation's recorded criterion runs. These current runs close that evidence timing gap.
- Read back the deliberate-break logs: B2's corrupt-font refusal fails when the status clause is removed, B3's chrome input case fails when that binding is removed, and B1's loaded-family unit case fails without the family clause. The early B1 log also has unrelated browser timeouts, so only its concrete unit failure supports that clause.
- All cited proof logs were read using `akrogon log`. No source code, test expectation or recording was edited, and no commit was made.

The replay case lives in `chain-evidence-replay.test.ts`, although the plan lists the combined proof under `chain-evidence.test.ts`. The current invocation runs both files without filters and preserves every planned case. This is an invocation/file-location discrepancy with no remaining verification gap.

## Test-Change trailers

Inspected every trailer in `40123045e5db8f78579d0cc122bd8c9c400e2b10..HEAD` against the path rule in installed `src/test-files.ts` and the cited source:

- `b586f42d4`: `.claude/workspaces/seo/satellite-network/test/chain-evidence.test.ts`. Accept: synthetic `renderer-upgrade.json.site_ids` now follows the seed-config order produced by the real `chainRunBuild` writer. The actual writer and the seed-config read establish the source of the correction.
- `80c007448`: `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`. Accept: hooks typecheck now reaches this module through the new workflow import. The trailer calls the changes type-only, although the fetch trap also drops ignored arguments when invoking its always-throwing callback. The diff preserves that behavior and changes no expectation.
- `095369202`: `.claude/workspaces/seo/satellite-network/test/fixture-network/README.md`. Accept: documentation of the requested capture set, no expectation changes.
- `73afc597a`: `.claude/workspaces/seo/satellite-network/test/chain-evidence.ts`. Accept: new shared input/key helper, not a modified old expectation.
- `73afc597a`: `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/manifest.json`. Accept as a new artifact from U4's capture, subject to F1's future-recapture defect.
- `73afc597a`: `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/v1/site-1/contrast.json`.
- `73afc597a`: `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/v1/site-1/exiftool.json`.
- `73afc597a`: `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/v1/site-1/lighthouse.json`.
- `73afc597a`: `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/v1/site-2/contrast.json`.
- `73afc597a`: `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/v1/site-2/exiftool.json`.
- `73afc597a`: `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/v1/site-2/lighthouse.json`.
- `73afc597a`: `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/v2/site-1/contrast.json`.
- `73afc597a`: `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/v2/site-1/exiftool.json`.
- `73afc597a`: `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/v2/site-1/lighthouse.json`.
- `73afc597a`: `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/v2/site-2/contrast.json`.
- `73afc597a`: `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/v2/site-2/exiftool.json`.
- `73afc597a`: `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/v2/site-2/lighthouse.json`.

The twelve recording-file trailers cite the real U4 capture, not an authored replacement expectation. Read back its successful capture log; the set is tracked and the real replay accepts both states. The three new criterion test files were committed before the implementation. No old test assertion was deleted or weakened without its cited source.

## Docs and scope

Read the changed fixture README and reference-index entry, plus the unchanged renderer skill and audit skill and their Lighthouse/contrast subroutine pages. Existing live audit behavior is unchanged: the collectors export the existing collection path and share the existing EXIF invocation. The added capture command's documented rerun behavior is covered by F1. No `AREA.md` changed. No verify lane changed, no replay cutover was added, and no lesson line was removed.

Nits: none held.
Operator actions: none.



## check.repair — 2026-10-28

Repair started from reviewed head `73afc597aeec80679f6bce9e77de41cd0159efd8`. Both initial reviews were read. A reported no Fixes. B's F1 and F2 are product defects and remain with B. No locked decision, test expectation, paid action or operator permission needs changing.

### Repairs and commits

- F1 reproduction: `c9bb90a6b`. Added one real collector-boundary case in `chain-capture-refresh.test.ts`; the only source seam is exporting the existing collector. It seeds/render sites with the existing helpers, copies the real committed recording trio, changes the package font usage, and requires refusal with the old files untouched. Red before repair: `check repair-f1-red: 1 implementation/check-repair-f1-red-1793178173990-3234408.log`, specifically “Expected promise that rejects / Received promise that resolved”.
- F1 fix: `efedb1dcd`. Removed the file-existence shortcut, its flag and its private helper. Every default capture now gates and recollects before writing a new manifest. This removes the stale-reuse path rather than adding a second freshness definition. The reproduction's call drops the removed argument, with every assertion unchanged. Green: `check repair-f1-green: 0 implementation/check-repair-f1-green-1793178188865-3234707.log`.
- F2 reproduction: `8d4afbdf8`. Added one real-browser fallback-stack refusal case to the planned font test file, retaining all old assertions. Red before repair: `check repair-f2-red: 1 implementation/check-repair-f2-red-1793178208016-3235370.log`; the new case resolved instead of refusing, while the prior seven cases passed.
- F2 fix: `3e103902f`. Blepsis launches the same local browser; the existing Playwright dependency attaches to it. The gate obtains Chrome's `CSS.getPlatformFontsForNode` glyph counts for non-whitespace visible DOM text nodes and maps native families to package declarations using the already installed `fontkitten` metadata reader. A family listed only as a fallback cannot pass without actual custom-font glyphs. Decode status is checked before native glyph queries, sharing one status-rule function with the existing assessor. The browser and HTTP server still close through `finally`. The old stdout/stderr JSON concatenation and eval retry path are removed, so A's N1 no longer applies.
- Final browser/refusal proof on this source tree: `check repair-f2-green: 0 implementation/check-repair-f2-green-1793178704351-3248103.log`. Nine tests, 23 assertions, including all seven planned cases plus the two red-first reproductions. This includes the original planned proof authored before B's repairs, not just B's own tests.

The plan has one dated implementation note for the design-required fresh capture and actual rendered-font read. Design text is unchanged. No verify script/list, package dependency, lockfile or original test expectation changed.

### Diagnostic disposition

During implementation, Chrome's `CSS.fontsUpdated` events omitted loaded fonts in full runs. That event-based mapping was removed entirely in favor of static package metadata plus actual browser glyph evidence. Diagnostic logging was also removed. Incomplete experimental runs were stopped only by their exact `akrogon stop-run` IDs (`6f12b058-2b45-4d99-a931-62cbb8b98b29`, `5e60ef91-3dfb-4fa0-a3db-5b0bc0c73cba`, `eb4605b1-1f55-4863-a7b4-3a45862e849b`, `24c19c4e-708a-464c-ac1a-30c478fa4ed9`). They are incomplete diagnostics, not proof. The shared decode-status check now refuses the invalid face before native glyph collection; the complete green run above covers that final behavior. No red is attributed to base.

`check repair-temp-audit: 0 implementation/check-repair-temp-audit-1793178787877-3252236.log` found no leftover font-gate, recapture-test or review-proof fixture directories in this session's temp tree after these runs. The real capture's separate active working root was intentionally excluded from that cleanup assertion.

### Live proof authorization

The fresh known-good capture reuses the exact planned `bun run chain-evidence:capture`, local identity ivan, localhost-served chain fixtures and existing lighthouse/blepsis binaries. `grants[]` is empty and no account, credential, model launch or paid action is involved. Reading native glyph evidence observes the same planned browser/target, with no new browser or external mutation. The capture's working root is removed by its existing `project.cleanup()` on success or failure.

### Completed verification

Repaired head: `3eb52810f1afa5024f68b5448b159327d15268bd`.
Result: **ready for merge**. F1 and F2 are repaired. No remaining Fix, operator action or reusable Nit is held.

- Real planned capture on source head `3e103902f`: `check repair-live-capture: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/chain-evidence-capture/implementation/check-repair-live-capture-1793179253400-3250108.log`. Both real audited chain passes and every capture-time font gate completed. All twelve lighthouse/contrast/exiftool files were actually rewritten and reproduced byte-identically. Only the generated capture date changed, to `2026-10-28T09:20:52.658Z`.
- Fresh capture committed as `3eb52810f`, with a `Test-Change` trailer citing that actual run. No measurement or manifest field was hand-patched.
- Final planned tests plus the two bug reproductions: `check repair-final-criteria: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/chain-evidence-capture/implementation/check-repair-final-criteria-1793179290767-3322912.log`. Exact command: `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/chain-evidence.test.ts ./.claude/workspaces/seo/satellite-network/test/chain-evidence-replay.test.ts ./.claude/workspaces/seo/satellite-network/test/chain-capture-font-gate.test.ts ./.claude/workspaces/seo/satellite-network/test/chain-capture-refresh.test.ts`. Thirteen tests, 313 assertions, no filters, all green after the latest source/test/recording changes on the committed head. The original planned proofs authored before B's changes pass, including accepted replay of both states with no live-tool shim markers.
- C2's live path is exercised by the fresh capture's two unchanged audited renders, and its recorded path by the fresh replay. C1's committed set and C3's repeatable/input-sensitive keys pass in that same final test run. C4's original corrupt/unused/valid cases and the loaded fallback counterexample all pass.
- `akrogon verify`: `verify leaf 3eb52810f1afa5024f68b5448b159327d15268bd: green`. Kept configured check: `verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/chain-evidence-capture/implementation/check-cheap-1793179324328-3324892.log`. No `merge_checks` were run.
- Capture working-root absence is proven by the standalone check `check repair-capture-cleanup: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/chain-evidence-capture/implementation/check-repair-capture-cleanup-1793179303273-3324730.log`. The earlier session temp audit found no stopped font-test fixture directories. No proof resource is retained.
- `check repair-verification-receipt: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/chain-evidence-capture/implementation/check-repair-verification-receipt-1793179359883-3333555.log` confirms the final head, the five repair/evidence commits and a clean worktree. Red/green, capture, final-test and configured-check logs were read back through `akrogon log`.

### Handed to A

None. No expectation correction, proof-command correction, design change or operator action remains.



## Merge attempt — 2026-10-28 — red; handoff to A

Attempt: `b3ceb1e1-4f0e-46b7-9fd7-1fbd55b92636`.
Rejected merge run: `4f6bfbd7-5395-444f-85ec-0bb3f605003f`.
Rebase target / rejected run base: `cb23c5e58a9eb9547459f7309e6ecd8f43ded7de`.
Rejected/tested head: `eba6a9001633beb02df6e54736a99e3e87a3b540`.
Rejected tree: `1f6b75cc4d9a424884da9e82f13a07c1d002f856`.

The command already applied the rebase. I did not fetch, rebase, commit, push, or change source/tests. `git range-diff 40123045e5db8f78579d0cc122bd8c9c400e2b10..3eb52810f1afa5024f68b5448b159327d15268bd cb23c5e58a9eb9547459f7309e6ecd8f43ded7de..eba6a9001633beb02df6e54736a99e3e87a3b540` shows all sixteen commits equal. Evidence: `check merge-policy-docs: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/chain-evidence-capture/implementation/check-merge-policy-docs-1793180828602-3652855.log`.

### M1: Font gate bypasses the repository browser interface

The full merge invocation was `akrogon verify --attempt b3ceb1e1-4f0e-46b7-9fd7-1fbd55b92636`. Its configured command, exactly as invoked, was `bun run framework:verify`, exit 1. Kept log, read through `akrogon log`: `/home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/chain-evidence-capture/implementation/check-verify-1793180699967-3335869.log`. It completed the runner (rest-d finished in 1240.48s); `hooks:selftest` completed 4627 tests with exactly one failing test, `repo tree has zero default-browser-policy violations`.

Failing output excerpt:

```text
.claude/workflow/scripts/capture-chain-evidence.ts:26
import { chromium, type Browser, type CDPSession, type Page } from '@playwright/test';
Route browser-engine work through `blepsis <op>` via connectors/browser-automation.
(fail) repo tree has zero default-browser-policy violations
```

Actual source/cause: B's F2 repair introduced this direct Playwright control import (`3e103902f`, rebased to `e756c8b27`). The configured cheap lane passed but does not run this repository-wide policy test. The full merge lane does, so this leaf cannot land. The policy test is correct: `.claude/docs/browser-default.md` forbids a parallel browser-control path, and the shared connector keeps engine selection inside blepsis. Launching through blepsis before attaching Playwright does not satisfy that policy.

Narrow reproducing command, preserving the hooks checkout guard and installed Bun runner:

```sh
./node_modules/.bin/bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- ./node_modules/.bin/bun test --timeout=30000 --isolate ./.claude/hooks/tests/default-browser-policy.test.ts
```

`check merge-browser-policy-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/chain-evidence-capture/implementation/check-merge-browser-policy-red-1793180831120-3652985.log` reproduces the same exact violation on the rejected head: 13 pass, 1 fail, 49 assertions. That log was read back through `akrogon log`. Setup completed first: `check merge-repro-setup: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/chain-evidence-capture/implementation/check-merge-repro-setup-1793180828742-3652919.log`.

This is leaf-owned, not an unexplained/base red. No unchanged full-suite retry or known-red run is warranted. Replacing the browser-control integration while preserving criterion 4 is a product repair, outside merge B's allowed mechanical repairs. No scanner/test expectation is being weakened or corrected.

### Handed to A

- M1: repair the capture-time browser integration to honor the existing browser policy while preserving both actual rendered-font evidence and all font-refusal regressions. Reproduce the command above red on `eba6a9001633beb02df6e54736a99e3e87a3b540`, then record its green rerun with exact command/arguments, base and head in `implementation/report.md`, alongside the affected criterion proofs and a green `akrogon verify`. The full rejected suite need not be replayed as the narrow reproduction.
- Keep the rejected-run base/head and original full-command failure above in the implementation report so B's re-check can verify the repair against this ending.

Operator actions: none. No external mutation, browser launch, or paid action was performed in this merge-seat inspection. Source worktree remains unchanged. Requested disposition: `check.fix` under this attempt.


## check.review re-check after check.fix — 2026-10-28

Prior reviewed/rejected base: `cb23c5e58a9eb9547459f7309e6ecd8f43ded7de`.
Prior reviewed/rejected head: `eba6a9001633beb02df6e54736a99e3e87a3b540`.
Reviewed head: `9b039cb640dca6164036fc334b1be074c2700e7e`.
Base remains `cb23c5e58a9eb9547459f7309e6ecd8f43ded7de`.
Verdict: **fix**.

Scope: only `eba6a9001633beb02df6e54736a99e3e87a3b540..9b039cb640dca6164036fc334b1be074c2700e7e`, one commit changing only `capture-chain-evidence.ts`. The rejected head is an ancestor. No branch refresh is reported or present, so there is no changed-base range-diff to inspect. No test, fixture, dependency, runner, index, AREA file or lesson line changed. The repair range has no `Test-Change:` trailers and needs none for its single non-test source path.

### Earlier findings and required merge-red evidence

F1's always-recollect fix is unchanged. The existing F2 fallback-stack regression still passes. M1's forbidden Playwright import is removed and the scanner/expectations are unchanged: **M1 is fixed**.

The implementation report carries the original full failing command/output, rejected base/head and the exact narrow reproducing command. I read back A's `check m1-repro-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/chain-evidence-capture/implementation/check-m1-repro-red-1793181000468-3656262.log` on the rejected head, `check m1-policy-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/chain-evidence-capture/implementation/check-m1-policy-green-1793181087238-3657493.log`, and the final criterion proof. For a current committed-head policy result I also ran the same narrow command:

```sh
./node_modules/.bin/bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- ./node_modules/.bin/bun test --timeout=30000 --isolate ./.claude/hooks/tests/default-browser-policy.test.ts
```

`check recheck-policy-current: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/chain-evidence-capture/implementation/check-recheck-policy-current-1793181604954-3677438.log`: 14/14, zero policy violations. This closes the original red merge finding, but does not prove the font-use contract below.

### F3: Replacement gate mistakes font readiness for visible glyph use

Location: `capture-chain-evidence.ts:125-130`, introduced by repair `9b039cb640`.

Criterion hit: done-criterion 4 explicitly requires refusal for a valid font face the page text does not use. The design requires that the page's text actually render in that face. This is that named outcome, rather than an out-of-scope synthetic edge case.

Reproduce with the existing real site-2 font fixture and unmodified `assertSiteFonts`:

1. Copy the seed site-2 and its committed valid package as `fixtureSite` already does. Keep its valid `roboto-latin-400-normal.woff2` and manifest unchanged.
2. Append to the package's `site.css`:
   ```css
   body, body * { font-family: serif !important; }
   .font-use-probe { font-family: 'Roboto' !important; }
   body::before { content: ' '; font-family: 'Roboto' !important; white-space: pre; }
   ```
3. Insert `<p class="font-use-probe">汉字</p>` immediately before `</body>` in package `chrome.html`, so every rendered route gets the same case. Render through the real `renderSitePackage`, serve dist with `serveStatic`, and call the gate on the homepage.
4. All ordinary visible text uses serif. The only visible text assigned Roboto is the two Chinese characters. The checked-in Latin font contains neither glyph; the installed font reader returned `hasGlyphForCodePoint` false for both. The whitespace pseudo-element loads the font without drawing visible page text in it. Both package validation functions returned `[]`.
5. Chrome reported `Roboto.status = loaded` and `document.fonts.check('400 1em "Roboto"') === true`. The new gate **accepted**. It checks loading readiness for the default space, then records Roboto as selected without observing any rendered glyph.

Current-head counterexample: `check recheck-glyph-refusal-current: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/chain-evidence-capture/implementation/check-recheck-glyph-refusal-current-1793181437998-3673947.log`. The explicit failed outcome is `CRITERION_4_FAILURE: gate accepted Roboto although it draws no visible text glyphs`.

To confirm that this is introduced by the repair, I extracted the exact rejected head's capture module with `git show eba6a9001633beb02df6e54736a99e3e87a3b540:.claude/workflow/scripts/capture-chain-evidence.ts` into a temporary matching directory layout. Its unchanged dependencies point at the current tree (the repair changes only that capture module). The same fixture and browser read, passed to that real prior `assertSiteFonts`, **refused** Roboto for no text use: `check recheck-glyph-refusal-prior: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/chain-evidence-capture/implementation/check-recheck-glyph-refusal-prior-1793181467232-3674843.log`. This is an old/new product-boundary comparison, not a mock or a change to a test expectation.

The API contract confirms the diagnosis: [CSS Font Loading specification, check()](https://www.w3.org/TR/css-font-loading/#font-face-set-check) defines readiness without further font loading, including true results for nonexistent families and fallback. It does not identify the font that drew the element's glyphs. Supplying a different font string or the element's text does not turn that readiness API into rendered-font evidence.

Consequence: a capture can accept a valid, loaded package face even while visible text falls back to another font, creating precisely the recording this leaf's font refusal must prevent. Required repair: retain the browser policy fix and obtain evidence of actual visible text use, with this glyph-fallback case in the criterion-4 refusal proof. Do not weaken the policy check or the prior refusal assertions.

### Verification disposition

- `check recheck-setup: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/chain-evidence-capture/implementation/check-recheck-setup-1793181280540-3671452.log` completed the configured locked install before these dependency-using proofs.
- Read back `check m1-final-criteria: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/chain-evidence-capture/implementation/check-m1-final-criteria-1793181111883-3659172.log`: 13 tests, 313 assertions after the repair, no filters. Its eight font cases prove their specific examples but do not exercise a loaded face missing the visible text's glyphs.
- Read back the current-head green `akrogon verify` cheap check log `/home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/chain-evidence-capture/implementation/check-cheap-1793181131255-3661044.log`. No test or verify lane has been disabled or filtered by the repair. The new criterion-4 counterexample is the blocker, despite those green tests.
- The report's narrow policy proof and current base/head are recorded and satisfy the red-merge re-check requirement. No proof-command correction or wrong test expectation is being alleged.
- Read the unchanged browser-default and connector docs. Their policy is now respected by the repaired gate. The changed source comment/report claim that `check()` identifies actual font selection is false for F3; no separate docs/index defect is added.
- Both counterexample logs and the current policy log were read through `akrogon log`. These are planned local-font observation operations as ivan, localhost only, no credential, external account or paid/model action. The original product and repaired product were observed without editing repository code.
- Temporary font fixture, extracted prior module, proof script, browser and HTTP server were cleaned up. `check recheck-proof-cleanup: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/chain-evidence-capture/implementation/check-recheck-proof-cleanup-1793181603817-3681225.log` removes the proof tree and proves its absence.

F3 has a direct cause in the repair and is not a base red or inconsistent run. No known-red run or unrelated issue filing applies.

Nits: none held.
Operator actions: none.
Requested next phase: `check.repair` for the product defect F3.


## check.repair F3 — 2026-10-28

Started from `9b039cb640dca6164036fc334b1be074c2700e7e`. The latest re-check holds only F3. F1 remains repaired. No brief/design decision or existing test expectation is changed.

### Root repair

The previous repair replaced actual glyph-use evidence with `document.fonts.check()`, which is a loading-readiness API. Passing the loaded-fallback regression did not establish that the loaded face drew visible glyphs. The source-wide search `rg -n 'document\\.fonts\\.check|CSS\\.getPlatformFontsForNode' .claude -g '*.ts' -g '*.mjs' -g '*.js'` found the two readiness calls only in this capture gate. Evidence: `check repair3-root-search: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/chain-evidence-capture/implementation/check-repair3-root-search-1793182080969-3725140.log`.

The shared gate now uses actual Chrome `CSS.getPlatformFontsForNode` counts for visible, non-whitespace body text nodes. One page-level read supplies font-face status and the computed-family/visibility rows in that static rendered DOM's text-node order. The native read supplies the actual custom-font glyph use; installed font metadata maps the platform family to the package declaration. Both readiness calls are gone. `check repair3-final-source-check: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/chain-evidence-capture/implementation/check-repair3-final-source-check-1793182298452-3730990.log` proved their removal, and `check repair3-commit-check: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/chain-evidence-capture/implementation/check-repair3-commit-check-1793182754020-3780005.log` also confirms there is no temporary diagnostic logging or per-node Runtime/DOM-object evaluation left.

Blepsis launches and navigates the browser before the native reader attaches to each loaded page. The reader disconnects before the next navigation. The browser and static server close in the existing finally blocks. No parallel browser is launched.

### Browser-policy exception

The existing policy's Documented Exceptions mechanism applies because the connector has no rendered-font evidence operation. This is a narrow capture-time browser read on the same planned local target and identity, not a new external action or a changed locked decision. The authoritative four-field entry is `.claude/docs/browser-default.md#chain-evidence-capture-font-gate`; the owning issue records it here:

- surface: only this capture script's font-evidence reads in the blepsis-owned browser.
- reason: actual font/glyph use is required by the design; neither loading readiness nor computed candidate stacks observe it, and the connector exposes no equivalent.
- return path: move the read through the connector when blepsis exposes rendered-font evidence. Launch/navigation stay through blepsis now.
- review date: next blepsis connector release or 2027-10-28, whichever comes first.

The existing exact-path allowlist and sanctioned-exception map register that documented entry. The scanner's detection rules, all prior exceptions and all policy-test expectations are unchanged. Verification explicitly lists this capture as a third sanctioned exception; the existing copycat browser-control test still passes. No hidden import or general scan exclusion is introduced.

### Commits and fail-before/pass-after evidence

- `ad99f67f3`: one red-first reproduction added to `chain-capture-font-gate.test.ts`, with a `Test-Change` trailer citing F3 and criterion 4. It uses the existing real fixture/render/browser boundary and keeps every earlier assertion. `check repair3-f3-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/chain-evidence-capture/implementation/check-repair3-f3-red-1793182089078-3725278.log`: the new loaded Latin-font/CJK-text case resolved instead of refusing, while the prior eight cases passed.
- `8864cf3ddb98fe40148d14b5ce3246f7ec18b1dc`: native glyph read plus the documented capture-only policy exception. `check repair3-f3-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/chain-evidence-capture/implementation/check-repair3-f3-green-1793182703635-3776973.log`: ten tests, 27 assertions, including all original planned font cases, F2, F3 and the recapture regression. This includes the planned proof authored before B's changes, not only B's reproduction.
- `check repair3-policy-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/chain-evidence-capture/implementation/check-repair3-policy-green-1793182182599-3728577.log`: all fourteen unchanged browser-policy tests passed and the capture exception was named in verification output. A committed-head run is also kept below when complete.

Some experimental per-node/attachment reads were incomplete and stopped by their exact run IDs (`042a13a1-782a-40b4-a85d-ae1a7f6812d8`, `4091f7f1-3218-45e5-b117-914066ea8f11`, `98f2ba20-e463-4860-9e7d-419180c3f759`, `7d8580e8-bf12-4284-bd5a-3c4f5bda7c12`, `9a52d4f7-8a7b-494a-8a92-44b821a2555d`). They are not proof. The final complete green sequence above uses the bulk body-text observation and keeps Chrome's native glyph counts. This pass wrote no other test and changed no test expectation.

### Completed verification

Final committed head: `6309e7cf71a5628aa96c0dad591e93eb8d117911`.
Result: **ready for merge**. F3 is repaired, and the browser policy explicitly sanctions only the documented capture-time font read.

- Real known-good capture: `check repair3-live-capture: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/chain-evidence-capture/implementation/check-repair3-live-capture-1793183279118-3780232.log`, exact command `bun run chain-evidence:capture` on source head `8864cf3ddb98fe40148d14b5ce3246f7ec18b1dc`. Both audited chain passes and all per-page font gates completed. All twelve measurement files were regenerated byte-identically. Generated manifest date `2026-10-28T10:27:58.371Z` was the only recording-set change, committed as `6309e7cf7` with its real-run `Test-Change` citation.
- Final criterion/reproduction run on that committed set: `check repair3-final-criteria: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/chain-evidence-capture/implementation/check-repair3-final-criteria-1793183366572-3815189.log`. Exact command: `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/chain-evidence.test.ts ./.claude/workspaces/seo/satellite-network/test/chain-evidence-replay.test.ts ./.claude/workspaces/seo/satellite-network/test/chain-capture-font-gate.test.ts ./.claude/workspaces/seo/satellite-network/test/chain-capture-refresh.test.ts`. Fourteen tests, 317 assertions, no filters. All original planned proofs plus F1/F2/F3 regressions passed after the latest code, test and recording changes.
- Committed-source policy proof: `check repair3-policy-committed: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/chain-evidence-capture/implementation/check-repair3-policy-committed-1793182820293-3782817.log`, fourteen unchanged tests, 49 assertions, zero violations and three named sanctioned exceptions. The new exception points at the documented capture-only scope; the out-of-exception copycat test remains enforced.
- Committed-source hooks typecheck: `check repair3-types-committed: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/chain-evidence-capture/implementation/check-repair3-types-committed-1793182820808-3782815.log`.
- `akrogon verify` on final head: `verify leaf 6309e7cf71a5628aa96c0dad591e93eb8d117911: green`. Kept configured result: `verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/chain-evidence-capture/implementation/check-cheap-1793183389998-3817886.log`. No `merge_checks` command was run.
- `check repair3-capture-output: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/chain-evidence-capture/implementation/check-repair3-capture-output-1793183314217-3814923.log` confirms the date-only generated artifact diff. `check repair3-cleanup: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/chain-evidence-capture/implementation/check-repair3-cleanup-1793183416133-3862249.log` proves the capture root is absent and finds no leftover font/refusal fixture roots. A late progress read of that already-removed capture directory returned ENOENT; it is an observation after successful cleanup, not a red product check.
- `check repair3-receipt: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/chain-evidence-capture/implementation/check-repair3-receipt-1793183440632-3865992.log` confirms the final head, three scoped commits and a clean worktree. Relevant red/green, policy, capture, final criteria and configured-check logs were read through `akrogon log`.

All source/site inputs, target, local identity ivan and cleanup stay within the planned capture operation. No credential, account, paid model or new external resource is involved. The exception adds no parallel browser launch or additional browser navigation.

## Merge attempt 11246bd9-3228-44d9-8f3a-3b34767bddf9

Applied top and tested head: `6309e7cf71a5628aa96c0dad591e93eb8d117911`. Recorded rebase target: `cb23c5e58a9eb9547459f7309e6ecd8f43ded7de`. The worktree was clean. No fetch, rebase or source repair was performed by this merge pass.

The command-owned run `b401a7e8-6247-465d-ba84-89ef05728543` ran `bun run framework:verify` through `akrogon verify --attempt 11246bd9-3228-44d9-8f3a-3b34767bddf9` and failed. Log read through `akrogon log`: `implementation/check-verify-1793184788378-3867299.log`. Its sole failing test was `join prep keeps wrangler.jsonc and hub fields byte-identical and records the candidate` in `test:cf-workers-deploy` (567 pass, one fail). `page.waitForLoadState("networkidle", {timeout: 30_000})` at `unchanged-output.ts:677` timed out after both DOMContentLoaded and load fired. No Cloudflare deployment source, test or script membership changed in this leaf. Judgment: no causal connection to this leaf's diff.

One unchanged-head full retry completed as run `f0c24d45-9851-4700-a205-bdb4bf236ad1`, using the same `akrogon verify --attempt 11246bd9-3228-44d9-8f3a-3b34767bddf9` command. The Cloudflare lane passed all 568 tests in 146.95 seconds. Full result: `verify merge 6309e7cf71a5628aa96c0dad591e93eb8d117911: green`, with core exit zero after 1266.8 seconds. Kept result: `verify verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/chain-evidence-capture/implementation/check-verify-1793186176702-4139996.log`, read through `akrogon log`.

Judgment: **inconsistent**. The red and green logs above cover the same configured command and unchanged head. No base-red filing or product repair is warranted. Live capture streams were consolidated into the completed check log when verification finished; the subsequent read of a removed live stream returned `nomatch`, which was a log-location observation, not a verification failure.

`akrogon phase chain-evidence-capture merged --slot B --check --attempt 11246bd9-3228-44d9-8f3a-3b34767bddf9` returned `ok`. No trailer repair was required. The completion owner's three leaf briefs were gathered before the final merge call. The other two epic leaves remain open, so this leaf alone does not complete the epic.

### Handed to A

None. No operator action, expectation correction, proof-command correction, locked-design change or unverified criterion remains. No reusable Nit is held.

