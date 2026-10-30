# Review B: package-output-signatures

Date: 2026-10-29
Phase: check.review
Base: `bee577fdb5bfda10a32803dfddd0fd693988f3e2`
Reviewed head: `3b2d9b8150da56270b7e0b7735af963988ec7480`
Verdict: **fix**

## Fix F1: Markdown escaping does not make all accepted 404 copy literal

Location: `.claude/skills/dev-render-satellite/scripts/site-package-render.ts:428-447` (`mdLiteral`, `packageNotFoundSource`).

Source and trace: the content writer saves `04-content/chrome.json` under `write-satellite-content/subroutines/shared/chrome-copy-instruction.md`. Its `data/chrome.schema.json` admits nonblank strings, including indentation and paragraph breaks, for `not_found.body` and `return_link`. `chrome-copy.ts:212-216` preserves those strings. `loadSiteInputs` passes the parsed copy to the new shared 404 builder, which escapes punctuation but leaves Markdown block structure active.

Consequence today: valid copy becomes code markup with added visible backslashes, or loses the required return link. Using a staged copy of the committed homepage-chain site-1 and package, I rendered both current source and the shipped frozen 1.13.4 bundle, then ran the real save-check CLI:

| Accepted chrome copy | Actual 404 main content, source and frozen | Save check |
| --- | --- | --- |
| body = `"    We couldn't find this page."` | `<pre class="text-role-muted"><code>We couldn\\'t find this page\\.` | exit 0 |
| return_link = `"Go\n\nhome"` | `<p class="text-role-body">[Go</p>` followed by `<p class="text-role-body">home](/)</p>`, with no return anchor | exit 0 |
| ordinary body punctuation and `[Go home](https://example.test)` label | literal text and one return anchor | exit 0 |

This fails brief C3 and the binding design's literal-text requirement. The criterion requires the body text and a homepage link carrying the literal label, so the finding does not depend on an existing production site already containing these whitespace forms. The current single-line literal-copy test passes while these specified outcomes fail.

Repair the shared encoding/render boundary so accepted chrome strings cannot acquire Markdown structure. Add a regression covering these accepted whitespace forms, retain the existing literal-link case and shared save-check source, and regenerate the new freeze and expectations through the prescribed writer. Do not narrow the accepted chrome contract to hide the renderer defect.

Evidence, read back with `akrogon log`:

`check review-b-literal-proof: 0 implementation/check-review-b-literal-proof-1793299555925-3178528.log`

The diagnostic command exits 0 because it records results. Both frozen render processes exit 0 and both save checks exit 0 while their captured HTML demonstrates the C3 failures. The proof used the existing install lock/setup, temp-root fixtures and exact frozen request interface. All temporary scripts and staged trees were removed in exit/finally cleanup. No live service, model or operator grant was used.

## Verification and scope

The whole initial diff was reviewed blind. No peer review was opened. No product code or tests were edited or committed.

- **V1. Planned outcome evidence:** read back `check sig-final: 0 implementation/check-sig-final-1793298492098-2618711.log` (13 pass), `check photos-final: 0 implementation/check-photos-final-1793298496767-2628697.log` (12 pass), `check fm-final: 0 implementation/check-fm-final-1793298497304-2629747.log` (15 pass), `check cl-final: 0 implementation/check-cl-final-1793298498249-2630734.log` (3 pass), and `check pkg-final: 0 implementation/check-pkg-final-1793298499484-2631865.log` (8 pass). The named commands use the plan's existing Bun test runner and ./ paths. No tests, cases or runner configuration were skipped or disabled by the diff.
- **V2. Freeze evidence:** read back `check u3-freeze: 0 implementation/check-u3-freeze-1793298439668-2582383.log`, `check sig-c7-dirs: 0 implementation/check-sig-c7-dirs-1793298502413-2636652.log`, `check sig-c7-expect: 0 implementation/check-sig-c7-expect-1793298538724-2639332.log`, and `check expect-143: 0 implementation/check-expect-143-1793298946537-3008845.log`. Every earlier expectations file and frozen directory is unchanged in base..head. Both runtime runs reproduce earlier versions and current source against frozen 1.13.4. The new runtime entry is produced by the existing expectations runner.
- **V3. Configured checks:** reused the implementation's final `akrogon verify` green result on reviewed head, backed by `check cheap: 0 implementation/check-cheap-1793299437938-3093402.log`, read back including its real fixture-network replay and all runner completions. The earlier leaf-caused stale-evidence red was repaired by re-capture, with `check chain-capture3: 0 implementation/check-chain-capture3-1793299411190-3025197.log`. No known-red waiver is needed. No full-suite rerun was warranted on this unchanged head.
- **V4. Red and deliberate-break evidence:** read back `check sig-tests-red5: 1 implementation/check-sig-tests-red5-1793297123987-2183250.log` (12 fail, pinned-version regression passes), `check sig-b1-break2: 1 implementation/check-sig-b1-break2-1793297062884-2177464.log`, `check sig-b2-break3: 1 implementation/check-sig-b2-break3-1793297242695-2218317.log`, and `check sig-b34-break: 1 implementation/check-sig-b34-break-1793297094112-2179140.log`. The last break fails first on slug-name expectations, so it does not independently isolate cross-page hero selection. The current per-page filter is correct by inspection. This does not add another blocking finding.
- **V5. Proof freshness:** the latest signature test edit is commit `6b4113e3468bca0912d292d289cb3e7002fa3cb7` at epoch 1793298355. `sig-final` runs afterward at 1793298492. Support tests, expectations and final cheap run also follow their latest relevant edits. The two corrected assertions preserve the same cases and outcomes: native anchor attribute order and absence of favicon in share metadata, while retaining the icon link. They are expectation corrections grounded in emitted HTML, not proof-command substitutions.
- **V6. Documentation and diff:** opened the configured reference index, skills AREA, renderer SKILL, fixture-network README, chrome writer instructions/schema and both cited lesson histories. The changed renderer input and licence documentation matches the new behavior. No AREA.md is changed, so no changed-AREA path listing is required. `git diff --check` is clean and the worktree is clean. C1, C2, C4, C5, C6 and C7 have no additional blocking finding.

Inspection trace: `check review-b-final-inspection: 0 implementation/check-review-b-final-inspection-1793299587804-3184753.log`. F1's live boundary trace is the diagnostic log above.

## Test-Change trailers

Reviewed against the installed command's `src/test-files.ts` path rule. The final trailer block supplies paths for every changed existing matched test/fixture file.

| Commit | Trailer(s), as recorded | Judgment |
| --- | --- | --- |
| `38960c9dd5` | `Test-Change: 5 new assertions; 4 updated; 1 moved; 0 removed`; `Test-Change: 0 unchanged assertions kept` | Descriptive counts do not establish proof. No verdict relies on them. |
| `38960c9dd5` | `Test-Change: .claude/skills/dev-render-satellite/test/package-output-signatures.test.ts new file (plan D8): signature tests for criteria 1-6` | New file, backed by brief C1-C6. |
| `38960c9dd5` | `Test-Change: .claude/skills/dev-render-satellite/test/site-dist-photos.test.ts updated (plan D8): asset-name assertions switch basename to page slug` | C4 explicitly changes the old basename expectation. |
| `38960c9dd5` | `Test-Change: .claude/skills/dev-render-satellite/test/site-dist-frontmatter.test.ts updated (plan D8): canned chrome.json added; og:image assertion now page-slug asset` | Design's named fixture correction and C4 justify the actual diff. The changed assertion is the rendered photo reference, despite the trailer calling it og:image. |
| `38960c9dd5` | `Test-Change: .claude/skills/dev-render-satellite/test/site-dist-client-link.test.ts updated (plan D8): canned chrome.json added (required input on new version)` | Required by the locked design, original link cases retained. |
| `38960c9dd5` | `Test-Change: .claude/skills/dev-render-satellite/test/package-freeze.test.ts updated (plan D8): stop removing chrome.json in the freeze-diff leg` | Required by the locked design, frozen-version intent retained. |
| `6b4113e346` | `Test-Change: .claude/skills/dev-render-satellite/test/package-output-signatures.test.ts corrects two expectations on real render output: markdown-it emits the 404's ](/) link as <a href="/" class="text-role-link"> (real output; product normalization removed instead), and the favicon assertion is rescoped to og:image so it no longer matches the retained <link rel="icon"> (criterion bans the og:image favicon fallback, not the icon link); no case added or removed` | Real renderer output and C5 support both changes. Current runs follow the correction. |
| `3fbbc8f7e5` | `Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.13.4.json recorded by freeze-renderer.ts --record at the 1.13.4 freeze (plan U3): the new version's frozen-output expectations` | New generated file, supported by freeze log and C7. |
| `3b2d9b8150` | `Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/manifest.json re-captured by bun run chain-evidence:capture at renderer 1.13.4 (plan U3 freeze): versions.renderer and the per-site evidence keys move to the new renderer; per-site evidence files re-wrote byte-identical` | Supported by real re-capture and current fixture-network replay. |

## Nits and operator actions

No remaining Nit or operator action. F1 is a product repair within the existing design, not a proof-machinery blocker or a request to change a locked decision.

## 2026-10-29 check.repair

Repair start: `3b2d9b8150da56270b7e0b7735af963988ec7480`.
Repaired head: `db8d75a7d4b281e7ab955603207ff52660916f4d`.
Disposition: F1 repaired. No Handed to A items or operator actions.

- **R1. Reproduction commit:** `b518645438ae5a384fd52cad4e1de2c0215b55b7` adds one `sig-c3-whitespace` regression. It stages the committed package with accepted indented body copy and a multiline return label containing Markdown link syntax, renders source and the frozen bundle, checks decoded paragraph text and exactly one return anchor inside main, and runs the save-check CLI. Its final `Test-Change` trailer cites review-B F1 and brief C3. Before the product repair, `check repair-f1-red: 1 implementation/check-repair-f1-red-1793299717920-3202161.log` shows missing literal body paragraphs and the label split into two paragraphs. The expected red is caused by F1, so no retry or known-red waiver applies.
- **R2. Product commit:** `db8d75a7d4b281e7ab955603207ff52660916f4d` replaces punctuation backslash escaping and whitespace collapsing with numeric entities for punctuation and whitespace. Markdown recognizes structure before decoding these entities, preserving the copy as text and keeping blank lines inside the return label. The existing shared builder still serves both render and save-check callers. Regenerated 1.13.4 through `freeze-renderer.ts`; no hand edits to generated files. The expectations writer reproduced identical expectation bytes, and verification on both runtimes restored the same runtime list. Only source, the new frozen render.js and its closure changed in the product commit.
- **R3. Planned proofs on repaired inputs:** `check repair-f1-green: 0 implementation/check-repair-f1-green-1793299735010-3203337.log` runs the plan's complete signature test file: 14 pass, including all 13 original planned tests B did not write and the new regression. `check repair-f1-support: 0 implementation/check-repair-f1-support-1793299749170-3205510.log` runs the existing photo, frontmatter, client-link, package-render and package-freeze suites: 41 pass. All C1-C6 observations were rerun after the shared renderer change, including both preview licence copies, pinned renderers and source/frozen literal whitespace.
- **R4. C7:** `check repair-f1-freeze: 0 implementation/check-repair-f1-freeze-1793299729399-3202980.log` records the prescribed freeze and expectations writer. `check repair-f1-expect: 0 implementation/check-repair-f1-expect-1793299774265-3203338.log` reproduces every version, source/frozen parity and pinning scenarios on Bun 1.4.4 and 1.4.3. `check repair-f1-older: 0 implementation/check-repair-f1-older-1793299778575-3210018.log` compares the earlier renderer directories and expectations against the reviewed base, excluding only 1.13.4: no differences.
- **R5. Required checks:** `akrogon verify` on committed head `db8d75a7d4b281e7ab955603207ff52660916f4d` exits 0 and prints `verify leaf db8d75a7d4b281e7ab955603207ff52660916f4d: green`. Its cheap log is `implementation/check-cheap-1793299801588-3211025.log`. No merge_checks were run. Cited proof logs were read back with `akrogon log`.

`check repair-f1-final-state: 0 implementation/check-repair-f1-final-state-1793299809643-3222017.log` confirms a clean worktree, clean diff checks and the two separate reproduction/fix commits. Test fixtures are removed in finally blocks on success and failure. No temporary helper was retained, no live or paid operation was needed, and no unrelated files were changed.

Read both initial reviews. A has no Fix. A's N1 directory-shaped licence path and N2 additional older-version test remain deferred as recorded, with no repair or additional test. B holds no reusable Nit requiring a lesson entry.

## 2026-10-29 merge, attempt 7a774b49-fbfe-43d8-8a60-b1ff85b000cd

Solo rebase target: `8c89b42d01df51938c496be6cd6f9f7867da6422` (`origin/main`). Prior base: `bee577fdb5bfda10a32803dfddd0fd693988f3e2`. Prior reviewed/repaired head: `db8d75a7d4b281e7ab955603207ff52660916f4d`. Resolved head before mechanical re-freeze: `5455f640747e844500187f35e05d56b4760e3693`.

Resolved overlapping menu construction by retaining upstream nav_links and this leaf's required chrome reads. Preserved upstream's shipped frozen 1.13.4 and current chrome-hash audit manifest rather than overwriting them with this leaf's former 1.13.4 artifacts. The obsolete runtime append was dropped by Git because it is already upstream. The whitespace fix remains in source and its regression is unchanged. D1 requires a new 1.13.5 freeze of the combined source.

Before checks, ran `git range-diff bee577fdb5bfda10a32803dfddd0fd693988f3e2..db8d75a7d4b281e7ab955603207ff52660916f4d 8c89b42d01df51938c496be6cd6f9f7867da6422..5455f640747e844500187f35e05d56b4760e3693` and inspected each changed/dropped commit. Trace: `check merge-b-rebase-finish: 0 implementation/check-merge-b-rebase-finish-1793301346072-3903172.log`. No test expectation was corrected during conflict resolution. Verification and merge result follow below.

### Mechanical integration result

Committed `09d5426e1d4b6cafbf7bedc16d1901b0195f9bc8`: combined renderer 1.13.5, new generated bundle/closure/runtime list and new expectations. The new expectations file has a final `Test-Change` trailer citing brief C7 and plan D1. The original frozen 1.13.4 directory and expectations are byte-identical to origin/main. The retired-lesson helper reported `none`: `check merge-b-lessons: 0 implementation/check-merge-b-lessons-1793301373283-3903928.log`.

`check merge-b-freeze: 0 implementation/check-merge-b-freeze-1793301377182-3904036.log` generated the freeze. `check merge-b-expectations: 0 implementation/check-merge-b-expectations-1793301430914-3904288.log` reproduced every frozen version and current source on Bun 1.4.4 and 1.4.3. These logs were read back. `check merge-b-handoff-state: 0 implementation/check-merge-b-handoff-state-1793301475905-3922736.log` confirms clean worktree/diff and target ancestry. No push was attempted.

### Fix F2, Handed to A: upstream byte-identity expectation contradicts this leaf

The rebase brings in `.claude/skills/dev-render-satellite/test/package-freeze.test.ts:185-208`, whose current-version no-nav_links case compares the entire dist byte-for-byte against frozen 1.13.2. Real 1.13.5 render output necessarily differs in stylesheet banners/hash, chrome-copy 404 and share metadata under brief C1/C3/C5. The test's desktop-nav compatibility intent remains valid, but its whole-output expectation is no longer valid when RENDERER_VERSION includes this leaf. Preserve that intent while correcting the expectation with those brief outcomes as source. This is an existing test expectation correction, which merge-issue explicitly reserves to A: “B corrects no test expectation at merge.” No B test edit was made at merge.

All 14 signature tests, including the F1 source/frozen regression, pass after rebase. The combined supporting run has 57 pass and one fail, exclusively this byte-identity assertion. Kept log: `check merge-b-outcomes: 1 implementation/check-merge-b-outcomes-1793301386077-3904289.log`. Exact command:

```sh
akrogon run-check --name merge-b-outcomes -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile" && bun test --timeout=120000 ./.claude/skills/dev-render-satellite/test/package-output-signatures.test.ts ./.claude/skills/dev-render-satellite/test/site-dist-photos.test.ts ./.claude/skills/dev-render-satellite/test/site-dist-frontmatter.test.ts ./.claude/skills/dev-render-satellite/test/site-dist-client-link.test.ts ./.claude/skills/dev-render-satellite/test/site-package-render.test.ts ./.claude/skills/dev-render-satellite/test/package-freeze.test.ts'
```

Reproduced on committed rejected head `09d5426e1d4b6cafbf7bedc16d1901b0195f9bc8`, base `8c89b42d01df51938c496be6cd6f9f7867da6422`, using the narrow command A should rerun:

```sh
akrogon run-check --name merge-b-freeze-regression -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile" && bun test --timeout=120000 ./.claude/skills/dev-render-satellite/test/package-freeze.test.ts -t "no-nav_links package byte-identical"'
```

`check merge-b-freeze-regression: 1 implementation/check-merge-b-freeze-regression-1793301444109-3914058.log`, read back:

```text
package-freeze.test.ts:208:20 expect(dists[1]).toEqual(dists[0])
(fail) frozen RENDERER_VERSION renders a no-nav_links package byte-identical to 1.13.2
0 pass, 4 filtered out, 1 fail
```

### Rejected configured merge check

Exact invocation: `akrogon verify --attempt 7a774b49-fbfe-43d8-8a60-b1ff85b000cd`. Rebase target/base: `8c89b42d01df51938c496be6cd6f9f7867da6422`. Tested/rejected head: `09d5426e1d4b6cafbf7bedc16d1901b0195f9bc8`. Exit 1, `verify merge 09d5426e1d4b6cafbf7bedc16d1901b0195f9bc8: red`. Kept command log `implementation/check-verify-1793301476346-3914454.log`, read back with akrogon log. The logged merge command expands to:

```sh
bun .claude/hooks/scripts/run-with-root-state-guard.ts -- -- bun .claude/hooks/scripts/run-verify-stages.ts -- bun run framework:verify:cheap -- bun run framework:verify:core
```

Failing output:

```text
STEP_FAIL chain-per-site-site-render: CHAIN_EVIDENCE_STALE: versions.renderer_version manifest 1.13.4 != installed 1.13.5; re-capture with: bun run chain-evidence:capture
verify-stage framework:verify:cheap wall_time=14.5s exit_code=1
verify-stage framework:verify:core not_run
```

The version bump causes this red, so it is not a base failure and needs no retry/known-red waiver. The existing manifest must also be recaptured through the prescribed `bun run chain-evidence:capture` before the next merge verification. It was preserved from upstream during conflict resolution, not hand-edited. This is existing re-recording machinery, not a missing-runner blocker. A's check.fix must complete F2 and the re-capture, then run the narrow reproducer and required checks on the repaired head. No green merge receipt exists for this attempt. No source issue was closed and no broadcast was sent.

## 2026-10-29 check.review after A's check.fix

Base: `8c89b42d01df51938c496be6cd6f9f7867da6422`.
Prior merge handoff/rejected head: `09d5426e1d4b6cafbf7bedc16d1901b0195f9bc8`.
Reviewed repaired head: `ffc39bfa5ce0744fd394b4b5f9f35e5f1e62e9bf`.
Verdict: **ready**.

Reviewed only `09d5426e1d4b6cafbf7bedc16d1901b0195f9bc8..ffc39bfa5ce0744fd394b4b5f9f35e5f1e62e9bf`: two commits, two files. A did not refresh/rebase during check.fix; the handed-off head remains the merge base of that head and HEAD, so there is no additional branch-refresh range-diff to inspect. The earlier merge rebase/range-diff is already recorded above. No product source, frozen bundle, runner configuration, helper or other test changed in this repair.

- **C1. F2 resolved:** `8bec0e9167b49765453b9952fafc2c3bb725cc83` corrects the obsolete cross-version whole-dist expectation using brief C1/C3/C5 and the real differences captured on the rejected head. The case now renders the same package with and without nav_links under 1.13.5, checks identical file sets, and permits only the inserted nav element as an output difference. It also requires an actual insertion, so equality of two unchanged outputs cannot pass. The adjacent menu-list equality/no-script case and frozen pinning cases remain. This preserves the binding-isolation intent while allowing the required output-signature changes. No new defect was introduced by this correction.
- **C2. Capture failure resolved:** `ffc39bfa5ce0744fd394b4b5f9f35e5f1e62e9bf` updates only capture timestamps, renderer version, upgrade hash and derived evidence keys in the manifest. `check chain-capture-1135: 0 implementation/check-chain-capture-1135-1793302473716-3947854.log` records live capture of site-1, site-2 and site-2-repair through the existing writer. The post-repair configured fixture-network replay passes on this head, proving the new keys bind the actual inputs and recorded output. No recording payload was hand-edited.
- **C3. Proof and freshness:** read back `check repro-green: 1 implementation/check-repro-green-1793302483469-4031968.log`: the old test-name filter matches zero cases and is not passing evidence. Read back `check repro-green2: 0 implementation/check-repro-green2-1793302484064-4032060.log`: the complete package-freeze file runs all five cases, including the renamed/corrected case, with 5 pass and 38 assertions. This ad-hoc reproducer changed from the obsolete name filter to the whole existing file after the permitted expectation correction. It replaces no planned criterion command or configured check, retains the same Bun runner and includes the intended corrected case plus its four neighbors. The test commit is at epoch 1793302007, the final manifest commit at 1793302477, and the green file run at 1793302484, after both. All helpers and product inputs are unchanged since the prior evidence.
- **C4. Required checks:** A's `akrogon verify` is green on `ffc39bfa5ce0744fd394b4b5f9f35e5f1e62e9bf`. Read back `implementation/check-cheap-1793302504398-4032289.log`, which identifies that head and records successful fixture-network contract, boundary, negative and chain replay checks. Its checks ran after the test and manifest changes. No known-red waiver or unresolved red is retained. A new merge receipt remains the next merge attempt's responsibility, not this re-check's check set.

The implementation report carries the rejected command/error and base/head, the corrected reproducer/result and repaired head. Its preceding merge-handoff section records the full original attempt command and narrow reproducer. The base remains the recorded `8c89b42d01df51938c496be6cd6f9f7867da6422`. The full-file green run and configured fixture replay provide current evidence for both rejected outcomes. No product repair was made in check.fix, so no new product fail-before proof is required. Earlier F1 remains repaired, with its source and frozen code/test unchanged.

### Repair Test-Change trailers

Both changed files match `src/test-files.ts`; both final trailer blocks cite their real sources:

- `8bec0e9167`: `Test-Change: .claude/skills/dev-render-satellite/test/package-freeze.test.ts corrects the no-nav_links leg (check.fix F2, review-B): cross-version byte identity contradicts this leaf's output changes (banners, chrome 404, share tags — brief C1/C3/C5), so the check now renders stock vs {{{nav_links}}} under RENDERER_VERSION and asserts the only delta is the inserted <nav class="site-nav">; intent preserved: the binding adds nothing to a package that never uses it` — accepted against the brief and rejected-head emitted output.
- `ffc39bfa5c`: `Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/manifest.json re-captured by bun run chain-evidence:capture at renderer 1.13.5 (merge re-freeze under combined source): versions.renderer and evidence keys move to the new renderer; rejected merge attempt reported CHAIN_EVIDENCE_STALE 1.13.4 != 1.13.5` — accepted against the capture log and successful configured replay.

No documented product behavior changed in this test/fixture repair; the renderer skill and fixture-network README remain accurate. No AREA.md is in the repair diff. `check recheck-b-scope: 0 implementation/check-recheck-b-scope-1793302623416-4174265.log` confirms the exact two-file scope, unchanged renderer code/bundles, clean diff and clean worktree. No additional runs were needed after reading the current proof logs. No Fix, reusable Nit or operator action remains. No code or tests were edited or committed during this re-check.

