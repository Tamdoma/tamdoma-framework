# Review B — headers-cache-region

Date: 2026-11-18. Phase: check.review (initial, blind).
Base: `e5f8edf389f225d0588e51449fb39f9e35b9945c`.
Reviewed head: `8f4d68aa0ead85eb8fcdb52c58af702f9c1fb5d9`.
Verdict: **fix**.

## Fixes

### F1 — Foreign path repetition incorrectly blocks adoption

Location: `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts:688-693`.

Source and trace: a site owner keeps independent cache and robots rules for images in an unmarked `public/_headers`, as allowed by the foreign-rule preservation contract. The writer's pre-build command reads these blocks and applies `seenPaths` to every path, rather than the design's second `/*` or workers.dev rule restriction. Cloudflare supports accumulating headers from matching rules ([headers contract](https://developers.cloudflare.com/workers/static-assets/headers/)).

Reproduction input:
```text
/images/*
  Cache-Control: public, max-age=604800

/images/*
  X-Robots-Tag: noindex
```

Observed: writer exits 1, naming a second `/images/*` at line 4. Both blocks are disjoint from assets and neither is a legacy signature. Consequence today: a valid foreign-only file cannot receive its region, blocking the documented pre-build step. Hits brief criterion 2 (foreign-only head insertion, bytes kept) and design Q3's restricted duplicate refusals. Restrict duplicate refusal to the owned legacy paths and preserve these foreign blocks. Add a CLI regression.

### F2 — Comments inside a complete legacy signature strand its headers

Location: `write-policy.ts:511-524,695,716-718`.

Source and trace: the brief explicitly adopts an old writer's complete signature with hand comments. A site owner adds a comment between its CSP and baseline headers. Parsing still records those headers in the legacy block, but the comment permanently ends `spanEnd` updates. Adoption drops only the path and CSP, leaving baseline headers without their path.

Reproduction input:
```text
/*
  Content-Security-Policy: default-src 'self'
# keep this comment
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  X-Frame-Options: DENY
```

Observed: writer exits 1 with a spurious header-before-path error for X-Content-Type-Options. This is the complete three-name released signature, not a partial signature. Consequence today: an eligible commented legacy file cannot be adopted. Hits brief criterion 2 and design Q3's shape-based adoption plus byte-exact comment preservation. Remove all owned path/header lines while preserving comment and blank lines, including comments interleaved with headers. Add a CLI regression. Installed Wrangler's actual parser at `node_modules/wrangler/wrangler-dist/cli.js:46515` skips comment/blank lines without ending the active rule, matching the existing effective-policy reader.

### F3 — Removing the region before collision checks changes header ownership

Locations: `write-policy.ts:679-680,602`; `.claude/skills/dev-build-astro/scripts/verify-csp-freshness.ts:288`.

Source and trace: adoption can legitimately put the region after a preceding foreign `/images/*` block. A site owner appends an indented `Cache-Control: no-store` after the end-marker comment. In the shipped file, the most recent path is the region's `/_assets/*`, so that line changes asset caching. Both callers instead concatenate `before + after`, making the shared check associate the line with the earlier, disjoint `/images/*`.

Reproduction: fresh writer output R, with these surrounding bytes:
```text
/images/*
  Cache-Control: public, max-age=604800

<R, including its end marker and final newline>
  Cache-Control: no-store
```

Ship the same text to `dist/_headers` with the writer policy's header/fingerprint in `dist/.build-origin.json`. Observed: **writer exits 0 and verifier exits 0**. Installed Wrangler's parser keeps the `/_assets/*` rule active across the marker comment and comma-joins the extra Cache-Control value. [Cloudflare documents the conflicting-cache consequence](https://developers.cloudflare.com/workers/static-assets/headers/). Thus this is an actual asset-rule collision, not merely unusual marker formatting.

Consequence today: a foreign line defeats the immutable asset policy while the build gate reports freshness. Hits brief criterion 3's shared set/detach collision refusal. Preserve the original rule context when checking foreign lines, and preserve original line numbers in refusal diagnostics. Add writer and verifier CLI regressions that require refusal before either output changes.

### F4 — Criterion 3 lacks proof of the shared marked-file header refusals

Location: `.claude/hooks/tests/csp-headers-region.test.ts:254-290,359-443`.

The three writer set/detach/header-collision cases all use unmarked files on legacy paths. They exit inside legacy classification before `checkHeadersRegion`. No test exercises a marked file's foreign `/*` region-header collision in either CLI. The verifier's only foreign-header collision case is a Cache-Control set, with no detach case. Consequently deleting the shared `block.path === '/*'` refusal leaves all planned suites green, and the report's claim that those suites prove the shared refusal is unsupported.

This is a brief criterion 3 proof gap, which blocks by that named outcome. The existing CLI harness can run the missing cases. Add marked-file positive/negative cases for foreign `/*` set/detach and colliding Cache-Control detach, asserting both CLIs reject the colliding cases and the writer preserves both existing outputs. This needs cases in the existing proof, not new machinery or a changed criterion. Under the check.repair split, hand this missing-case item to A.

## Verification evidence

Read back through `akrogon log`:
- `check proof-criteria-1234: 0 implementation/check-proof-criteria-1234-1795022892267-1138053.log`: 22 pass, 0 fail on reviewed head.
- `check proof-criterion-5: 0 implementation/check-proof-criterion-5-1795022896793-1143110.log`: 51 pass, 0 fail, including the real Astro build and both stage-5 prep cases.
- `check cheap: 0 implementation/check-cheap-1795022926586-1147637.log`: configured check green. The completed leaf receipt `9e231188-22c0-407c-98bf-267ed6a20239` in `issues/verify-runs.jsonl` records this exact head, successful setup and exit 0.
- `check u1-emdash-profile: 0 implementation/check-u1-emdash-profile-1795021840023-540483.log`: 55 pass. Source inspection confirms `mergeSecurityHeaders` unchanged and Cache-Control reservation confined to `renderHeaders`.
- `check criterion-tests-red: 1 implementation/check-criterion-tests-red-1795020682423-69705.log`: planned pre-implementation red evidence. The two later test corrections below were followed by the current head's green proofs.
- `check b-review-setup: 0 implementation/check-b-review-setup-1795023040147-1218221.log`: locked configured setup before the dependency-using review proof.
- `check b-adoption-and-boundary: 1 implementation/check-b-adoption-and-boundary-1795023068008-1225841.log`: F1/F2 writer exits 1 instead of 0, F3 writer/verifier exit 0 instead of 1. This red is caused by the reviewed diff, so unrelated-red retry/known-red rules do not apply. Temporary fixture roots were removed in all cases.

All paths above are relative to this leaf unless explicitly naming the registered checkout. No code changed during review. No required proof was rerun without cause. Planned commands, cases and runner configuration were not skipped or filtered. The head proofs postdate the latest test/helper changes. No proof-command substitution was recorded or needed.

## Test-Change trailers

Path classification checked against installed akrogon's `src/test-files.ts`. All modified existing test files have trailers. The new test file needs none in its creation commit.

| Commit | Exact changed test path | Cited source and judgment |
|---|---|---|
| db920023c3 | .claude/hooks/tests/csp-headers-freshness.test.ts | Brief criteria 3–4 replace whole-file comparisons with region drift/preservation. Valid. The HSTS deletion regression remains. |
| 18ee438dbb | .claude/hooks/tests/csp-headers-region.test.ts | Brief criteria 1–2 require three owned wildcard paths plus foreign /images. Substring counting counted all of them. Whole-line counting corrects that impossible expectation. Valid. |
| 7d11c40b9f | .claude/hooks/tests/csp-headers-region.test.ts | Verifier build-origin contract: ship() must read a materialized csp-policy.json. Seeding it fixes fixture setup without weakening the stale assertion. Valid. |
| b0d9393ffd | .claude/hooks/tests/csp-spine.test.ts | Design signpost 4a and criterion 5 replace the whole-file opening pin with the marked region property. Valid. |
| 8f4d68aa0e | .claude/hooks/tests/csp-compiler.test.ts | Design signpost 4a and criteria 1/5 require the marked region's three owned rules. Existing baseline/security assertions remain. Valid. |

## Docs, scope and other judgments

Opened `docs/reference-index.md`, the skills area index, the CSP security guide and affected setup/post-build instructions, plus the unchanged build-verify page and affected consumers. Changed documentation describes region ownership and freshness correctly. No AREA.md changed, so no changed-area path listing applies. No lesson removal changed.

The fixture finalizer is byte-identical to the kit at this head; the named stage-5 proof passes. Leaving it unchanged satisfies the observable criterion. The named build-verify line is the unrelated dropped-source restore rule, so leaving it unchanged is justified. The documented workers.dev limitation is explicitly retained by the design and opens no Fix.

No paid or live covered operation was launched. No unexplained covered activity, incomplete capture pair, or operator action was found. No Nits retained.

## check.repair — 2026-11-18

Started at reviewed head `8f4d68aa0ead85eb8fcdb52c58af702f9c1fb5d9`; repaired head `56f97f3d64`. Read both initial reviews. References below use A-F/B-F to distinguish their finding numbers. No brief or design changes, live operations, paid operations, or operator actions.

### Repairs and commits

| Finding | Reproduction test commit | Repair commit | Result |
|---|---|---|---|
| B-F1, overlapping duplicate-path part of A-F1 | `5341129c13` | `b2ad53ccf8` | Duplicate refusals apply only to `/*` and the workers.dev legacy path. Repeated disjoint image rules survive byte-exact. |
| Remaining global-header part of A-F1 | `fd1ded652a` | `7c69039591` | A nonempty `/*` block without CSP remains foreign and reaches the shared collision check. Noncolliding headers survive, colliding region headers still refuse. The required preservation step is recorded in the plan's dated Implementation notes. |
| B-F2 | `7b035b256a` | `677d8b4979` | Adoption removes the signature's actual path/header line indexes instead of a contiguous span. Interleaved comments and blanks survive, including a CRLF comment. The single reproduction covers security, preview and asset signature blocks. |
| B-F3 | `1d07140ce7` | `8f1b49c3f1` | Both callers pass the complete marked file. The shared parser tags owned header lines and skips those during collision checks while retaining the active path and original line numbers. Removed the destructive foreign-text representation. The reproduction checks both CLIs and unchanged existing outputs. |
| A-F2 | none, documentation correction | `56f97f3d64` | Both setup.md and csp-security-guide.md enumerate Cache-Control as reserved for static security.headers. |

Every reproduction is new, with no existing assertion or expected result changed. Each test commit carries its own Test-Change trailer naming the finding's site-owner input and brief/design outcome. Each product repair has its own commit. The overlapping duplicate-path finding is one repair, not two unrelated changes in one commit.

### Fail-before/pass-after evidence

Each command below is `akrogon run-check --name <label> -- bun test ./.claude/hooks/tests/csp-headers-region.test.ts --test-name-pattern '<pattern>'`. Each red log shows the actual product failure, not a fixture or runner error. Each green run passes the same unchanged reproduction. Logs were read back using `akrogon log`.

| Finding | Pattern | Red check line | Green check line |
|---|---|---|---|
| B-F1 / A-F1 duplicate paths | repeated foreign image rules | `check b-f1-red: 1 implementation/check-b-f1-red-1795023279216-1280299.log` | `check b-f1-green: 0 implementation/check-b-f1-green-1795023292414-1283419.log` |
| A-F1 global rule | noncolliding foreign global security rule | `check a-f1-global-red: 1 implementation/check-a-f1-global-red-1795023317951-1290126.log` | `check a-f1-global-green: 0 implementation/check-a-f1-global-green-1795023318247-1290274.log` |
| B-F2 | comments interleaved with legacy headers | `check b-f2-red: 1 implementation/check-b-f2-red-1795023366651-1299142.log` | `check b-f2-green: 0 implementation/check-b-f2-green-1795023366952-1299390.log` |
| B-F3 | foreign cache header after the region | `check b-f3-red: 1 implementation/check-b-f3-red-1795023390289-1304459.log` | `check b-f3-green: 0 implementation/check-b-f3-green-1795023456586-1313843.log` |

For A-F2, before both documents listed only Content-Security-Policy, Content-Security-Policy-Report-Only and X-Robots-Tag as refused. After, both enumerate those names plus Cache-Control. The two-line word diff confirms only that enumeration changed. No test was added for prose wording.

### Current proof on repaired head

- `check b-repair-setup: 0 implementation/check-b-repair-setup-1795023279029-1280232.log`: configured locked frozen install before dependency-using proofs, no dependency changes.
- `check b-repair-region: 0 implementation/check-b-repair-region-1795023502322-1335793.log`: planned `bun test ./.claude/hooks/tests/csp-headers-region.test.ts`, 22 pass, 0 fail. Includes all 18 original A-written cases unchanged plus the four new reproductions.
- `check b-repair-criterion-5: 0 implementation/check-b-repair-criterion-5-1795023503772-1335794.log`: exact planned three-suite command, 51 pass, 0 fail. Covers region/foreign freshness, compiler behavior, the real Astro build, both stage-5 prep cases and the EmDash worker response. B changed none of these tests.
- `check b-repair-typecheck: 0 implementation/check-b-repair-typecheck-1795023510355-1335791.log`: `bun run hooks:typecheck`, green.
- `check b-repair-materialization: 0 implementation/check-b-repair-materialization-1795023501898-1335792.log`: affected documentation/materialization suite, 15 pass, 0 fail.
- `check b-repair-emdash-consumer: 0 implementation/check-b-repair-emdash-consumer-1795023586259-1411496.log`: extra consumer check, `bun test ./.claude/skills/dev-build-emdash/test/write-profile.test.ts --test-name-pattern 'happy path converts the fixture|security.headers entries merge'`, 2 pass, 53 filtered out, 0 fail. The profile CLI and Worker-header merge remain working. This is a narrow consumer check, not a claim that the entire 55-case suite ran again.

The above completed logs were read back. All changed writer/verifier inputs have current planned proof; no planned test or runner configuration was filtered, disabled or changed. Narrow test-name patterns above are extra red/green reproductions, not substitutes for those full planned runs. No unrelated red, incomplete capture, or cleanup remainder occurred. No temporary file was added to the worktree. The code diff passes `git diff --check` and the worktree is clean. Configured checks and merge_checks were not run in this check.fix handoff, as required by the repair workflow.

### Handed to A

- B-F4: criterion 3 lacks remaining marked-file foreign `/*` set/detach and colliding Cache-Control detach proof cases in the existing `csp-headers-region.test.ts` CLI harness. This is the check.repair exception for a criterion lacking only cases the existing runner/helpers can run. Preserve both existing writer outputs on refusal and show the relevant deliberate break fails. The A-F1 repair now lets the existing unmarked global-header refusal reach the shared checker, but does not supply the remaining cases. No proof machinery, criterion, expectation, or live-action change is needed.

Disposition: code and documentation Fixes repaired, B-F4 remains for A. Request `check.fix`.

## check.review re-check — 2026-11-18

Verdict: **ready**. All earlier Fixes are resolved. No new Fixes or Nits in the repair diff.

Prior reviewed base/head: `e5f8edf389f225d0588e51449fb39f9e35b9945c` / `8f4d68aa0ead85eb8fcdb52c58af702f9c1fb5d9`.
Handed-off base/head: `e5f8edf389f225d0588e51449fb39f9e35b9945c` / `4ea5c2c3538c86260a66821af869371515b58018`.

The check.fix report records a branch refresh with unchanged origin/main. B independently computed `git range-diff <prior base>..<prior head> <handed-off base>..<handed-off head>` through run-check: `check b-recheck-range-diff: 0 implementation/check-b-recheck-range-diff-1795023810234-1638566.log`. Read back using akrogon log. All seven original commits are unchanged; ten repair commits were added, with no conflict resolutions or main commits to review. Review scope is those repairs, including B's earlier code/doc changes and A's new proof cases.

### Earlier findings

- B-F1 and A-F1: duplicate foreign image paths and noncolliding global security headers are preserved. The shared checker still refuses colliding global headers. Both regressions pass on the handed-off head.
- B-F2: adoption removes owned path/header lines individually, retaining interleaved comments and blanks. The regression covers all three legacy block types and byte preservation.
- B-F3: the shared checker receives the complete marked file and skips owned header lines without discarding path context. The regression confirms both CLIs reject the trailing asset Cache-Control collision with original line numbers and unchanged outputs.
- A-F2: reopened setup.md and csp-security-guide.md; both now list Cache-Control in the reserved static security.headers names. The repair changes only that enumeration and agrees with renderHeaders.
- B-F4: commit `4ea5c2c353` adds marked-file global header set/detach, colliding Cache-Control detach, and noncolliding foreign-rule cases on the existing real CLI harness. Both CLIs run, and the refusal cases verify both existing writer outputs remain byte-identical. No existing expectation, fixture, helper or runner was weakened.

### Current evidence

All cited logs below were read back with akrogon log.

| Check line | Judgment |
|---|---|
| `check a-f4-star-break: 1 implementation/check-a-f4-star-break-1795023722386-1588321.log` | Deliberately disabling the global-header collision refusal makes both new set/detach cases fail because the writer incorrectly exits 0. The prior unmarked set regression also fails. Valid deliberate-break evidence. |
| `check a-f4-detach-break: 1 implementation/check-a-f4-detach-break-1795023729460-1590466.log` | Deliberately disabling Cache-Control detach refusal makes the new detach case fail on the incorrect exit 0. Valid deliberate-break evidence. |
| `check proof-criteria-1234: 0 implementation/check-proof-criteria-1234-1795023746883-1599683.log` | Current region/freshness suites: 30 pass, 0 fail, including every added collision case and earlier reproduction. |
| `check proof-criterion-5: 0 implementation/check-proof-criterion-5-1795023749311-1600436.log` | Exact planned three-suite command: 51 pass, 0 fail, including the Astro build and both stage-5 prep outcomes. |
| `check cheap: 0 implementation/check-cheap-1795023778508-1602816.log` | Configured check green on the exact handed-off head, including hooks/skills typechecking. |

Completed leaf verify receipt `9f8878d5-0b31-4c82-8896-963d69fbabb6` in the registered checkout's issues/verify-runs.jsonl records head `4ea5c2c3538c86260a66821af869371515b58018`, successful setup, cheap exit 0, and completion at 2026-11-18T17:42:58.514Z. Proofs postdate the final test/helper changes and the deliberate breaks were reverted: production code is unchanged from B's repaired head `56f97f3d64`. No proof-command correction, skipped planned case, known-red judgment, blocked check, or additional proof run was needed for this re-check.

### Test-Change audit and scope

The five repair test commits all change `.claude/hooks/tests/csp-headers-region.test.ts`, matching installed src/test-files.ts, and all have Test-Change trailers. `5341129c13`, `fd1ded652a`, `7b035b256a`, and `1d07140ce7` cite the respective site-owner input and brief/design outcome for their reproduction; accepted as recorded in the repair entry. `4ea5c2c353` cites criterion 3 and B-F4 for new marked-file collision cases; accepted. All five add cases without changing an existing expectation. Original-range trailer judgments remain unchanged.

No AREA.md, index pointer, lesson removal, dependency or runner configuration changed in the repair. Documentation corrections are accurate; no further documented behavior changed. The worktree is clean, the reviewed head is unchanged, and `git diff --check 8f4d68aa0e..HEAD` passes. No covered paid/live operation or operator action arose. No reusable Nit is retained, so no lesson write is needed.

Disposition: request merge with verdict ready.

## Merge attempt af1bbd83-c722-4237-82e8-1f6e3410b797 — 2026-11-18

Applied rebase target: `82c1f45eb96adec73a52523114df2b6bd350be82`.
Prior reviewed head: `4ea5c2c3538c86260a66821af869371515b58018`.
Tested/rebased top: `47712a18d437733d99fb2caf78622875512dc68f`.
Worktree clean; no fetch, rebase or code change by this merge seat.

`check b-merge-range-diff: 0 implementation/check-b-merge-range-diff-1795026449821-2870366.log`: independent range-diff of the old reviewed range against the applied range shows all 17 commits patch-identical, with no new conflict resolutions or fixups. Read back using akrogon log.

### Initial red and causal judgment

The command's merge verify run `73842cfb-6708-4843-8216-517903df4de7` ran `bun run framework:verify` on the tested top. Setup passed; the command exited 1 by its own runner summary. Log read through akrogon log: `implementation/check-verify-1795026389908-2538702.log`.

Both failing titles are in `.claude/skills/test-verify/test/storefront-evidence.test.ts`:

- `image evidence records size, srcset choice, lazy state, bytes and remote flags`: line 173 reports `srcset image not recorded`, received undefined.
- `scroll-0 evidence is identical with and without card measurement`: line 266 reports unequal image evidence from two captures. The runner reports 71 pass / 2 fail for that 73-case, 10-file suite, followed by framework:verify:core/framework:verify exit 1.

The tests run the real run-site-capture.ts CLI against the committed storefront fixture dist and read browser measurement JSON. The rebased leaf diff changes only the CSP writer/verifier, their tests and CSP instructions. It changes no storefront capture code, fixture, browser helper, package script, lockfile or runner configuration, and those captures do not call the CSP writer. No plausible causal path from this leaf was found. This is an unrelated red requiring one unchanged-head retry under lifecycle-rules.md, not a product repair or an expectation correction.

Retry requested: `akrogon verify --attempt af1bbd83-c722-4237-82e8-1f6e3410b797`, same head, args and full configured merge scope. No paid/live grant applies to these local fixture checks.

### Retry result

The one unchanged-head retry exited 0: `verify verify: 0 implementation/check-verify-1795027123393-2870836.log`, `verify merge 47712a18d437733d99fb2caf78622875512dc68f: green`. Log read back using akrogon log. Both previously failing browser-capture titles pass, their suite reports 0 fail, and the complete configured command finishes successfully. No code, expectation, fixture, command, or scope changed between the runs.

Disposition: initial red is **inconsistent**, with original run `73842cfb-6708-4843-8216-517903df4de7` and retry run `d725591d-27cd-4a07-ba9e-fd140564f0ce` on the same top. Per lifecycle rules, no known-red/base run or base-red filing is warranted for a green retry. Continue to merged --check under attempt `af1bbd83-c722-4237-82e8-1f6e3410b797`.

`akrogon phase headers-cache-region merged --slot B --check --attempt af1bbd83-c722-4237-82e8-1f6e3410b797` returned `ok`, recording tested head `47712a18d437733d99fb2caf78622875512dc68f`. The standalone completion owner's brief is the headers-cache-region brief linked from its ISSUE.md and read for this pass. Proceed to command-owned fast-forward push and completion.

