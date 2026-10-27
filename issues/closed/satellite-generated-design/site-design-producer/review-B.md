# Review B: site-design-producer

Date: 2026-10-26
Phase: check.review
Base: `9a1a71726e53a89bb27b356143702338fcde0011`
Reviewed head: `1143706d8692f9d265c6d0752f04515e528bbf72`
Verdict: **fix**

Initial blind review of the whole leaf diff. No peer review was opened or consulted. No product code was changed or committed.

## Fixes

### F1: The instructed directory output crashes outcome recording

Locations: `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md:121` and `subroutines/repairs/site-design-repair.md:73`.

**Real source:** A design or repair session follows the new Log example and writes `outputs: [<design dir path>]` after saving its package. These are the actual instructions injected into those sessions, not an invented input. The emitted handoff supplies `inputs.manifest_path`, so `skill-completion.ts:270` calls `evaluateAttempt` on that log.

**Consequence today:** `unit-outcomes.ts:506-517` combines the logged directory with the unit's manifest path. `artifactRevisionFor` then passes the directory to `fileBytes`, whose `readFileSync` at line 217 throws `EISDIR`. The completion hook records an evaluator failure instead of a completed unit. A valid saved package therefore cannot settle the design phase when the worker follows the published log format. The package's individual files are also absent from the declared output fingerprints.

**Contract hit:** Locked design B-package.8 requires package files to be declared as unit outputs, with `manifest.json` as the unit path. The leaf changes the latter but leaves both new package instructions declaring a directory as the output. This breaks the whole-site producer's completion boundary.

**Evidence:** Copied the committed hand-written `homepage-chain/site-packages/site-1` unchanged into scratch space, supplied the new manifest.json unit path and the exact instructed directory log shape, then called the real `evaluateAttempt`. It failed:

> EISDIR: illegal operation on a directory, read

`check review-directory-log-proof: 1 implementation/check-review-directory-log-proof-1793043915826-3205551.log`, read back with `akrogon log`. Source-to-hook trace is kept in `check review-final-trace: 0 implementation/check-review-final-trace-1793044125956-3289995.log`.

**Required repair:** Have both instructions log the package's individual declared files, including manifest.json, instead of the directory. Prove that an instructed log over the committed package completes through the existing outcome evaluator and that the package files enter its artifact revisions. Keep the existing file reader and manifest unit path.

### F2: The agreement check misses validator changes under existing rule IDs

Locations: `.claude/skills/_shared/libraries/site-design.ts:20-39`, `.claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts:51-72`, and `test/design-instructions.test.ts:46-55`.

**Criterion hit:** Brief criterion 3 explicitly requires the agreement test to fail when either the validator or the instructions changes alone. This named outcome is not implemented.

The rule statement is a second manually maintained description. The checker compares that description with its copies in the two instruction files. The test additionally checks that rule-ID strings occur in the description. Neither check connects an existing rule's executable conditions to its description. Changing a rule without renaming its ID leaves every check green. Removing a validator use of an ID is also hidden by that ID's occurrence in the description itself.

**Evidence:** In an isolated worktree at the reviewed head, changed only the contact validator's required field array from `['name', 'email', 'message']` to `['name', 'email', 'message', 'phone']`. Left SITE_PACKAGE_RULES and both instruction files unchanged. Ran the planned `bun test ./.claude/skills/design-satellite-homepage/test/design-instructions.test.ts`: **5 pass, 0 fail**. The mutated real validator rejected the committed site-1 package:

> SITE_PACKAGE_CONTACT_FORM: templates/contact.html: missing field phone

`check review-agreement-drift: 0 implementation/check-review-agreement-drift-1793043947939-3213723.log`, read back with `akrogon log`. Exit 0 records the successful reproduction of the missing detection, not satisfaction of criterion 3. The isolated worktree was removed.

**Required repair:** Connect the published rules to the executable rule definition so a change to an existing rule cannot silently leave the instructions behind. Prove the criterion with an existing-rule change as well as an instruction-side change. Rule-name presence and equality between duplicated prose do not prove validator agreement.

## Verification and report audit

- **E1:** Read the plan, design, brief, readiness, implementation report, changed files and affected documentation before judging. The report's tested head `4a04259986612dd13d9daa4c633257f3311fe6e5` and reviewed head have identical trees. No test, helper, fixture, runner configuration, package.json or lockfile changed afterward. No planned test was skipped, filtered or disabled by this diff.
- **E2:** Read back `check w1-tests: 0 implementation/check-w1-tests-1793043136226-3006460.log`: all 77 tests across the nine reported files ran. This includes the exact planned directions, design-instructions, design-prep, repair-regressions, allowance and replay tests. Read back `check agreement: 0 implementation/check-agreement-1793043138833-3009221.log`. These prove their present assertions, subject to F2.
- **E3:** Read back `check vendored-skill-test: 0 implementation/check-vendored-skill-test-1793042438878-2626948.log` (4 tests) and `check lane-spine: 0 implementation/check-lane-spine-1793043635093-3087810.log` (18 tests, including both planned spine files and legacy render behavior). The vendored skill and license also compare byte-for-byte with the locally installed official plugin: `check review-vendor-match: 0 implementation/check-review-vendor-match-1793043990017-3239325.log`; the skill SHA matches PROVENANCE.json.
- **E4:** Read back the configured cheap result at the identical tree: `verify cheap: 0 implementation/check-cheap-1793043669724-3088864.log`. No required checks are red. `akrogon verify --known-red` in this review returned exit 0 and reused receipt `833883fb-8d2a-42f0-9470-2941779a9846`, tree `88875c04cb9fa7e8277919222b495138bf3bb922`. This configured-check receipt does not replace the additional head/base comparisons below.
- **E5:** Reproduced F1 at the real outcome-evaluation boundary. F2's isolated deliberate validator change shows that the reported agreement proof does not prove criterion 3. Both scratch fixtures/worktrees were removed. The primary worktree remains clean.
- **E6:** No proof-command correction was recorded or needed for the planned criterion commands. N1's photo-gate path migration is required by the new prep consumer. N2/N3/N6 preserve the real spec/request contracts. N4/N5 remove legacy instruction checks that no longer express the package contract. None substitutes for the missing agreement outcome in F2.
- **E7:** Readiness has no grants, retained resources or env requirements. No paid model launch or external mutation was made. Dependency-using review proofs followed the configured locked install through `check review-setup: 0 implementation/check-review-setup-1793043881160-3181898.log`; base proofs used the same setup separately.

All cited logs were read back with `akrogon log`.

## Supplemental existing failures

These are not leaf Fixes. Each retry kept its own exit status, and the same complete command ran on a temporary checkout of base `9a1a71726e53a89bb27b356143702338fcde0011`. I read each head and base log for actual test names and causal fit.

1. **K1: recorder palette fixtures.** Reported head failure: `check record-chain-lane: 1 implementation/check-record-chain-lane-1793043615505-3085211.log`. Same-command retry: `check review-record-chain-retry: 1 implementation/check-review-record-chain-retry-1793044008717-3248725.log`. Base: `check review-record-chain-base: 1 implementation/check-review-record-chain-base-1793044068876-3274296.log`. Command: `bun test ./.claude/workflow/scripts/test/record-homepage-chain.test.ts`. Both run 27 tests with the same 25 passes and two named `palettePairFindings` failures, because the s3-site-1-design recording is absent on base too. The diff does not alter the failing tests or delete that recording. Judgment: known base failure, unrelated to the facts-module import move.
2. **K2: old renderer runtime pin.** Earlier implementation run: `check photo-gate-full: 1 implementation/check-photo-gate-full-1793043155560-3009335.log` also had the F4 stamp-path failure, repaired by `4b12091f1` and proven green in the later F4-only log. Current complete-command retry: `check review-photo-gate-retry: 1 implementation/check-review-photo-gate-retry-1793044029427-3248726.log`. Base: `check review-photo-gate-base: 1 implementation/check-review-photo-gate-base-1793044080653-3274669.log`. Command: `bun test ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts`. Both run 23 tests with 22 passes and the same named `photo gate favicon pins > a recordless site pinned to 1.9.1...` failure: renderer 1.9.1 declares Bun 1.4.3 expectations, while this host runs 1.4.4. F4's changed photo-repair completion case passes on the head. Judgment: known base failure outside this diff's stamp-path change.

The known-red command exited 0, and the retained head/base logs support that causal judgment. These failures do not excuse F1 or F2.

## Documentation and scope

Opened the configured reference index, linked skills/workflow area entries, the design skill and its routed units/repair, the satellite blueprint's design lane, satellite README and fixture README. The documented behavior changes from homepage design to whole-site packages. F1 is a concrete error in those session instructions. No AREA.md is added, changed or deleted in this diff, so there is no changed AREA path listing to perform. No lesson line changes are in the diff, and no reusable Nit is held.

The design-facts extraction preserves the old implementation and class identity, with legacy renderer checks green. The package renderer cutover and all-kind review routing remain excluded sibling work as the locked design and plan require.

## Operator actions

None.

## Nits

None.

## Test-Change trailer audit

The path rule was read from `/home/ivan/Work/infra/akrogon/src/test-files.ts`: test/fixture/spec path segments and matching test/spec basenames count, including files under the fixture-network tree.

Judgment of the listed trailers:
- **T1:** `10c877d41` has an initial wrapped multi-file trailer. `3e7b55add` supplies the exact paths and individual citations. Those cited criteria authorize the package fixtures/spec expectations (criteria 3–5), widened directions (criterion 2), and fixture spine expectation (criterion 6). Existing regression cases remain or migrate to their new contract. F2 challenges the new proof's sufficiency, not the authorization to change the old binding-rule expectation.
- **T2:** `1143706d8` supplies the exact fixture/recording/runner paths. Its D11 citations map to brief criterion 6 and locked B-spine: replace the plan recording with a hand-written widened fixture and delete obsolete homepage-stage recordings. Each recorded path belongs to the removed s2 or r4 tree. The README and runner changes describe/wire that same change. No past regression assertion is deleted without that outcome.
- **T3:** All changed old files matched by the path rule have an exact-path trailer in the reviewed range after the citation-only commits. The new vendored-skill test and new directions fixture need no old-file change citation. Full trailer text follows.

### 10c877d41

```text
Test-Change: design-prep.test.ts, repair-regressions.test.ts,
homepage-directions.test.ts, design-instructions.test.ts rewritten for
the manifest v2 package model; photo-gate.test.ts F4 fixture moves to
05-design-system/site-design; verify-rendered-review.test.ts gains the
allowance=1 hold/spend split; replay-no-design.test.ts gains the
homepage-only probe case; homepage-chain-spine.test.ts expects the
fixture mode and deleted s2/r4 recordings.
```

### 3e7b55add

```text
Test-Change: .claude/skills/design-satellite-homepage/test/design-instructions.test.ts rewritten for the SITE_PACKAGE_RULES agreement over site-design.ts (criterion 3)
Test-Change: .claude/skills/design-satellite-homepage/test/design-prep.test.ts rewritten for the manifest v2 package model and cycle emission (criteria 4, 5)
Test-Change: .claude/skills/design-satellite-homepage/test/homepage-directions.test.ts rewritten for the widened kinds-per-site directions shape and 3-arg check (criterion 2)
Test-Change: .claude/skills/design-satellite-homepage/test/repair-regressions.test.ts rewritten for site-design package fixtures and cycle-bound repairs (criterion 4)
Test-Change: .claude/skills/design-satellite-homepage/test/replay-no-design.test.ts gains the homepage-only probe case (criterion 5)
Test-Change: .claude/skills/dev-render-satellite/test/photo-gate.test.ts F4 fixture moves to 05-design-system/site-design with manifest v2 fields (criterion 5)
Test-Change: .claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts gains the allowance=1 hold/spend split (criterion 4)
Test-Change: .claude/workspaces/seo/satellite-network/test/homepage-chain-spine.test.ts expects the fixture mode, widened fixture and deleted s2/r4 recordings (criterion 6)
```

### 1143706d8

```text
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/README.md plan D11: fixture README step table and homepage-chain section updated for the design-plan stage
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/r4-site-2-repair/design-review-request.json plan D11: deleted with the homepage-design stage they recorded (s2 directions recording replaced by the committed design-plan fixture, r4 repair copy leg removed)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/r4-site-2-repair/dispatch-1/posttool-toolu_01RCXJ53sGA72GaHYddKK86y.json plan D11: deleted with the homepage-design stage they recorded (s2 directions recording replaced by the committed design-plan fixture, r4 repair copy leg removed)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/r4-site-2-repair/dispatch-1/pretool-toolu_01RCXJ53sGA72GaHYddKK86y.json plan D11: deleted with the homepage-design stage they recorded (s2 directions recording replaced by the committed design-plan fixture, r4 repair copy leg removed)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/r4-site-2-repair/dispatch-1/session.json plan D11: deleted with the homepage-design stage they recorded (s2 directions recording replaced by the committed design-plan fixture, r4 repair copy leg removed)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/r4-site-2-repair/dispatch-1/subagentstop-aa660ce593427ed0f.json plan D11: deleted with the homepage-design stage they recorded (s2 directions recording replaced by the committed design-plan fixture, r4 repair copy leg removed)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/r4-site-2-repair/dispatch-1/transcript.jsonl plan D11: deleted with the homepage-design stage they recorded (s2 directions recording replaced by the committed design-plan fixture, r4 repair copy leg removed)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/r4-site-2-repair/homepage-design/fonts/barlow-condensed/.fontsource.json plan D11: deleted with the homepage-design stage they recorded (s2 directions recording replaced by the committed design-plan fixture, r4 repair copy leg removed)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/r4-site-2-repair/homepage-design/fonts/barlow-condensed/LICENSE plan D11: deleted with the homepage-design stage they recorded (s2 directions recording replaced by the committed design-plan fixture, r4 repair copy leg removed)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/r4-site-2-repair/homepage-design/fonts/barlow-condensed/barlow-condensed-latin-100-italic.woff2 plan D11: deleted with the homepage-design stage they recorded (s2 directions recording replaced by the committed design-plan fixture, r4 repair copy leg removed)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/r4-site-2-repair/homepage-design/fonts/barlow-condensed/barlow-condensed-latin-100-normal.woff2 plan D11: deleted with the homepage-design stage they recorded (s2 directions recording replaced by the committed design-plan fixture, r4 repair copy leg removed)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/r4-site-2-repair/homepage-design/fonts/barlow-condensed/barlow-condensed-latin-200-italic.woff2 plan D11: deleted with the homepage-design stage they recorded (s2 directions recording replaced by the committed design-plan fixture, r4 repair copy leg removed)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/r4-site-2-repair/homepage-design/fonts/barlow-condensed/barlow-condensed-latin-200-normal.woff2 plan D11: deleted with the homepage-design stage they recorded (s2 directions recording replaced by the committed design-plan fixture, r4 repair copy leg removed)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/r4-site-2-repair/homepage-design/fonts/barlow-condensed/barlow-condensed-latin-300-italic.woff2 plan D11: deleted with the homepage-design stage they recorded (s2 directions recording replaced by the committed design-plan fixture, r4 repair copy leg removed)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/r4-site-2-repair/homepage-design/fonts/barlow-condensed/barlow-condensed-latin-300-normal.woff2 plan D11: deleted with the homepage-design stage they recorded (s2 directions recording replaced by the committed design-plan fixture, r4 repair copy leg removed)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/r4-site-2-repair/homepage-design/fonts/barlow-condensed/barlow-condensed-latin-400-italic.woff2 plan D11: deleted with the homepage-design stage they recorded (s2 directions recording replaced by the committed design-plan fixture, r4 repair copy leg removed)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/r4-site-2-repair/homepage-design/fonts/barlow-condensed/barlow-condensed-latin-400-normal.woff2 plan D11: deleted with the homepage-design stage they recorded (s2 directions recording replaced by the committed design-plan fixture, r4 repair copy leg removed)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/r4-site-2-repair/homepage-design/fonts/barlow-condensed/barlow-condensed-latin-500-italic.woff2 plan D11: deleted with the homepage-design stage they recorded (s2 directions recording replaced by the committed design-plan fixture, r4 repair copy leg removed)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/r4-site-2-repair/homepage-design/fonts/barlow-condensed/barlow-condensed-latin-500-normal.woff2 plan D11: deleted with the homepage-design stage they recorded (s2 directions recording replaced by the committed design-plan fixture, r4 repair copy leg removed)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/r4-site-2-repair/homepage-design/fonts/barlow-condensed/barlow-condensed-latin-600-italic.woff2 plan D11: deleted with the homepage-design stage they recorded (s2 directions recording replaced by the committed design-plan fixture, r4 repair copy leg removed)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/r4-site-2-repair/homepage-design/fonts/barlow-condensed/barlow-condensed-latin-600-normal.woff2 plan D11: deleted with the homepage-design stage they recorded (s2 directions recording replaced by the committed design-plan fixture, r4 repair copy leg removed)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/r4-site-2-repair/homepage-design/fonts/barlow-condensed/barlow-condensed-latin-700-italic.woff2 plan D11: deleted with the homepage-design stage they recorded (s2 directions recording replaced by the committed design-plan fixture, r4 repair copy leg removed)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/r4-site-2-repair/homepage-design/fonts/barlow-condensed/barlow-condensed-latin-700-normal.woff2 plan D11: deleted with the homepage-design stage they recorded (s2 directions recording replaced by the committed design-plan fixture, r4 repair copy leg removed)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/r4-site-2-repair/homepage-design/fonts/barlow-condensed/barlow-condensed-latin-800-italic.woff2 plan D11: deleted with the homepage-design stage they recorded (s2 directions recording replaced by the committed design-plan fixture, r4 repair copy leg removed)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/r4-site-2-repair/homepage-design/fonts/barlow-condensed/barlow-condensed-latin-800-normal.woff2 plan D11: deleted with the homepage-design stage they recorded (s2 directions recording replaced by the committed design-plan fixture, r4 repair copy leg removed)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/r4-site-2-repair/homepage-design/fonts/barlow-condensed/barlow-condensed-latin-900-italic.woff2 plan D11: deleted with the homepage-design stage they recorded (s2 directions recording replaced by the committed design-plan fixture, r4 repair copy leg removed)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/r4-site-2-repair/homepage-design/fonts/barlow-condensed/barlow-condensed-latin-900-normal.woff2 plan D11: deleted with the homepage-design stage they recorded (s2 directions recording replaced by the committed design-plan fixture, r4 repair copy leg removed)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/r4-site-2-repair/homepage-design/fonts/ibm-plex-sans/.fontsource.json plan D11: deleted with the homepage-design stage they recorded (s2 directions recording replaced by the committed design-plan fixture, r4 repair copy leg removed)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/r4-site-2-repair/homepage-design/fonts/ibm-plex-sans/LICENSE plan D11: deleted with the homepage-design stage they recorded (s2 directions recording replaced by the committed design-plan fixture, r4 repair copy leg removed)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/r4-site-2-repair/homepage-design/fonts/ibm-plex-sans/ibm-plex-sans-latin-100-italic.woff2 plan D11: deleted with the homepage-design stage they recorded (s2 directions recording replaced by the committed design-plan fixture, r4 repair copy leg removed)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/r4-site-2-repair/homepage-design/fonts/ibm-plex-sans/ibm-plex-sans-latin-100-normal.woff2 plan D11: deleted with the homepage-design stage they recorded (s2 directions recording replaced by the committed design-plan fixture, r4 repair copy leg removed)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/r4-site-2-repair/homepage-design/fonts/ibm-plex-sans/ibm-plex-sans-latin-200-italic.woff2 plan D11: deleted with the homepage-design stage they recorded (s2 directions recording replaced by the committed design-plan fixture, r4 repair copy leg removed)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/r4-site-2-repair/homepage-design/fonts/ibm-plex-sans/ibm-plex-sans-latin-200-normal.woff2 plan D11: deleted with the homepage-design stage they recorded (s2 directions recording replaced by the committed design-plan fixture, r4 repair copy leg removed)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/r4-site-2-repair/homepage-design/fonts/ibm-plex-sans/ibm-plex-sans-latin-300-italic.woff2 plan D11: deleted with the homepage-design stage they recorded (s2 directions recording replaced by the committed design-plan fixture, r4 repair copy leg removed)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/r4-site-2-repair/homepage-design/fonts/ibm-plex-sans/ibm-plex-sans-latin-300-normal.woff2 plan D11: deleted with the homepage-design stage they recorded (s2 directions recording replaced by the committed design-plan fixture, r4 repair copy leg removed)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/r4-site-2-repair/homepage-design/fonts/ibm-plex-sans/ibm-plex-sans-latin-400-italic.woff2 plan D11: deleted with the homepage-design stage they recorded (s2 directions recording replaced by the committed design-plan fixture, r4 repair copy leg removed)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/r4-site-2-repair/homepage-design/fonts/ibm-plex-sans/ibm-plex-sans-latin-400-normal.woff2 plan D11: deleted with the homepage-design stage they recorded (s2 directions recording replaced by the committed design-plan fixture, r4 repair copy leg removed)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/r4-site-2-repair/homepage-design/fonts/ibm-plex-sans/ibm-plex-sans-latin-500-italic.woff2 plan D11: deleted with the homepage-design stage they recorded (s2 directions recording replaced by the committed design-plan fixture, r4 repair copy leg removed)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/r4-site-2-repair/homepage-design/fonts/ibm-plex-sans/ibm-plex-sans-latin-500-normal.woff2 plan D11: deleted with the homepage-design stage they recorded (s2 directions recording replaced by the committed design-plan fixture, r4 repair copy leg removed)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/r4-site-2-repair/homepage-design/fonts/ibm-plex-sans/ibm-plex-sans-latin-600-italic.woff2 plan D11: deleted with the homepage-design stage they recorded (s2 directions recording replaced by the committed design-plan fixture, r4 repair copy leg removed)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/r4-site-2-repair/homepage-design/fonts/ibm-plex-sans/ibm-plex-sans-latin-600-normal.woff2 plan D11: deleted with the homepage-design stage they recorded (s2 directions recording replaced by the committed design-plan fixture, r4 repair copy leg removed)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/r4-site-2-repair/homepage-design/fonts/ibm-plex-sans/ibm-plex-sans-latin-700-italic.woff2 plan D11: deleted with the homepage-design stage they recorded (s2 directions recording replaced by the committed design-plan fixture, r4 repair copy leg removed)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/r4-site-2-repair/homepage-design/fonts/ibm-plex-sans/ibm-plex-sans-latin-700-normal.woff2 plan D11: deleted with the homepage-design stage they recorded (s2 directions recording replaced by the committed design-plan fixture, r4 repair copy leg removed)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/r4-site-2-repair/homepage-design/home.css plan D11: deleted with the homepage-design stage they recorded (s2 directions recording replaced by the committed design-plan fixture, r4 repair copy leg removed)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/r4-site-2-repair/homepage-design/home.html plan D11: deleted with the homepage-design stage they recorded (s2 directions recording replaced by the committed design-plan fixture, r4 repair copy leg removed)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/r4-site-2-repair/homepage-design/manifest.json plan D11: deleted with the homepage-design stage they recorded (s2 directions recording replaced by the committed design-plan fixture, r4 repair copy leg removed)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/r4-site-2-repair/meta.json plan D11: deleted with the homepage-design stage they recorded (s2 directions recording replaced by the committed design-plan fixture, r4 repair copy leg removed)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s2-network-design-plan/dispatch-1/posttool-toolu_014gcb4rHjk4zwXsVnXLSJjD.json plan D11: deleted with the homepage-design stage they recorded (s2 directions recording replaced by the committed design-plan fixture, r4 repair copy leg removed)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s2-network-design-plan/dispatch-1/pretool-toolu_014gcb4rHjk4zwXsVnXLSJjD.json plan D11: deleted with the homepage-design stage they recorded (s2 directions recording replaced by the committed design-plan fixture, r4 repair copy leg removed)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s2-network-design-plan/dispatch-1/session.json plan D11: deleted with the homepage-design stage they recorded (s2 directions recording replaced by the committed design-plan fixture, r4 repair copy leg removed)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s2-network-design-plan/dispatch-1/subagentstop-a82ec2990aa09795e.json plan D11: deleted with the homepage-design stage they recorded (s2 directions recording replaced by the committed design-plan fixture, r4 repair copy leg removed)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s2-network-design-plan/dispatch-1/transcript.jsonl plan D11: deleted with the homepage-design stage they recorded (s2 directions recording replaced by the committed design-plan fixture, r4 repair copy leg removed)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s2-network-design-plan/homepage-directions.json plan D11: deleted with the homepage-design stage they recorded (s2 directions recording replaced by the committed design-plan fixture, r4 repair copy leg removed)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s2-network-design-plan/meta.json plan D11: deleted with the homepage-design stage they recorded (s2 directions recording replaced by the committed design-plan fixture, r4 repair copy leg removed)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s2-network-design-plan/renderer-upgrade.json plan D11: deleted with the homepage-design stage they recorded (s2 directions recording replaced by the committed design-plan fixture, r4 repair copy leg removed)
Test-Change: .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts plan D11: chain-network-design-plan becomes fixture mode and execChainVarietyReview drops the r4 leg
```

## check.repair — 2026-10-26, slot B

Reviewed repair input: `1143706d8692f9d265c6d0752f04515e528bbf72`.
Repaired head: `0f670f3479621c6b6fcdbb6eda1ca0c40a7ebf8a`.
Both initial reviews were read. A has no Fixes. B's F1 is repaired. B's F2 remains open and is handed to A below. No operator action is open.

### F1 repaired

- Test commit: `7b7d4a3d8`, adding the one reproduction test in `.claude/skills/design-satellite-homepage/test/package-log.test.ts`. Its Test-Change trailer cites F1's real source: design/repair sessions follow the routed directory-valued Log example.
- Fix commit: `0f670f347`, changing both routed Log examples to enumerate manifest.json and every manifest-declared file individually. Their instructions explicitly include templates, chrome, stylesheet, logo, mark, font files and licences. The evaluator and manifest unit path are unchanged.
- Before: `outputs: [<design dir path>]`. After: `outputs` lists `<design dir path>/manifest.json` and expands `<design dir path>/<declared file path>` once per file.
- Searched every subroutine for the directory-valued example. The two affected paths were the design and repair units, and both are fixed. This is the initial repair of F1, not a repeated failed repair.
- The reproduction reads both committed Log templates, substitutes package paths from the committed hand-written site-1 package, and calls the real `evaluateAttempt`. It asserts completion and the complete per-file artifact revision set. It failed before the docs fix and passes after it. No existing test expectation was changed, and no other test was added.
- No plan addition is needed: D8 already requires the package files as declared outputs, matching locked B-package.8.

### Repair evidence

All cited logs were read back with `akrogon log`.

| Ref | Command / evidence | Result |
|---|---|---|
| P1 | Configured locked setup through `flock`: `check repair-setup: 0 implementation/check-repair-setup-1793044451534-3499222.log` | No dependency changes |
| P2 | `bun test ./.claude/skills/design-satellite-homepage/test/package-log.test.ts` before the fix: `check repair-F1-red: 1 implementation/check-repair-F1-red-1793044464066-3505300.log` | EISDIR at the real file reader |
| P3 | Same command after the fix: `check repair-F1-green: 0 implementation/check-repair-F1-green-1793044480396-3511418.log` | 1 test, both routed templates complete, all package files fingerprinted |
| P4 | Planned proof B did not write: `bun test ./.claude/skills/design-satellite-homepage/test/vendored-skill.test.ts`, `check repair-vendored-skill: 0 implementation/check-repair-vendored-skill-1793044505309-3520389.log` | 4/4 pass |
| P5 | Planned proof B did not write: `bun test ./.claude/skills/design-satellite-homepage/test/design-instructions.test.ts`, `check repair-design-instructions: 0 implementation/check-repair-design-instructions-1793044505398-3520391.log` | 5/5 pass, subject to open F2 |
| P6 | Planned agreement command: `bun .claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts --check-subroutines`, `check repair-agreement: 0 implementation/check-repair-agreement-1793044505330-3520390.log` | Both rule blocks and skill references remain valid |
| P7 | Before/after diff, both-instance search and whitespace check: `check repair-F1-diff: 0 implementation/check-repair-F1-diff-1793044512143-3523250.log` | Only the two Log contracts changed |
| P8 | `akrogon verify` on committed head `0f670f3479621c6b6fcdbb6eda1ca0c40a7ebf8a`: `verify cheap: 0 implementation/check-cheap-1793044536148-3524643.log` | `verify leaf 0f670f3479621c6b6fcdbb6eda1ca0c40a7ebf8a: green` |

Only criteria 1 and 3 have changed proof inputs (the two subroutines), so their planned commands were rerun. Criteria 2, 4, 5 and 6 retain the earlier green evidence: their tests, scripts, fixtures, helpers and configuration are unchanged by this repair. No merge_checks command was run. The supplemental K1/K2 causes are unchanged, and no new unexplained red occurred. The reproduction's scratch fixture is removed in finally on success and failure. No paid model launch or external mutation was made.

### Handed to A

- **F2, criterion 3:** Correction of the existing literal-coverage agreement test's expectation/proof is reserved for A. The existing `bun test ./.claude/skills/design-satellite-homepage/test/design-instructions.test.ts` runner, real `site-design.ts` validator and committed `homepage-chain/site-packages/site-1` fixture already support the missing case: changing an existing validator rule alone must fail agreement. A must correct that proof and implement the rule/statement connection it requires, preserving an instruction-side drift case. The review's isolated phone-field mutation and kept log show the current missing detection.

Routing basis: [check-issue SKILL.md](/home/ivan/.codex/skills/check-issue/SKILL.md), check.repair: “B repairs every Fix except … any correction of a test expectation” and “A criterion whose proof lacks only a case, capture or recording that the existing runner and helpers can run goes under Handed to A.” This handoff requires no new runner, fixture factory, permission or paid action.

### Disposition

F1 repaired and verified. F2 remains a blocking finding for A's check.fix. No reusable Nit is held, and no operator action is open. Request `check.fix --slot B`.

## check.review re-check — 2026-10-26, slot B

Prior reviewed base: `9a1a71726e53a89bb27b356143702338fcde0011`.
Prior reviewed head: `1143706d8692f9d265c6d0752f04515e528bbf72`.
B repair handoff head: `0f670f3479621c6b6fcdbb6eda1ca0c40a7ebf8a`.
Current base: `9a1a71726e53a89bb27b356143702338fcde0011`.
Reviewed head: `02f5edfeef9a4219798654894cd111aa32a2ef15`.
Verdict: **fix**.

Reviewed only `1143706d8..02f5edfee`: B's two F1 commits and A's two F2 commits. The prior commits remain direct ancestors, and the merge-base remains 9a1a71726. No main commits enter this repair diff, and no rebase/conflict changes require a range-diff. Evidence: `check recheck-range-final: 0 implementation/check-recheck-range-final-1793045687832-4091614.log`. The worktree is clean. No code was edited or committed during this re-check.

### Earlier findings

- **F1 closed:** Both Log examples enumerate manifest.json and the declared files. The current real-evaluator reproduction passes and fingerprints all package files.
- **F2 closed for the demonstrated validator-side drift:** CONTACT_FIELDS is now shared by the real contact validator and generated rule statement. In an isolated worktree at the reviewed head, changing only that actual constant to require phone makes the unchanged instruction blocks fail the real agreement CLI with exit 1. This confirms the original contact-rule scenario now detects drift. The current agreement and instruction-side drift tests pass. The isolated worktree was removed.

### F3: The new rule generator publishes malformed HTML bindings

Location: `.claude/skills/_shared/libraries/site-design.ts:117-118`, copied into `subroutines/units/site-design.md:42` and `subroutines/repairs/site-design-repair.md:38`. Introduced by A's `02f5edfee`.

**Real source:** The routed design and repair instructions now enumerate their allowed bindings using bindingSetLabel. Its last HTML entry has only two closing braces. The actual published home example is `{{{body}}`, and the list and chrome examples end with similarly malformed `{{{items}}` and `{{{body}}`.

**Consequence today:** A design session following the newly published example writes a template that the real save validator rejects for stray braces. The exact-string agreement check stays green because both the generated statement and its instruction copies carry the same invalid example. This is a functional error in executable template syntax, not a prose wording concern.

**Criterion hit:** Brief criterion 3 requires the instructions to state the actual validator rules. These examples contradict the triple-brace binding grammar. It also breaks the save-check contract for a session that uses the documented bindings.

**Evidence:** Read the home HTML binding directly from the current published SITE_PACKAGE_BINDING line. Copied the committed hand-written site-1 package unchanged into scratch space and ran the real `check-site-design.ts`: exit 0. Replaced only its home template's valid body binding with that documented token and ran the same CLI: exit 1.

> SITE_PACKAGE_BINDING: templates/home.html: stray braces {{{
> SITE_PACKAGE_BINDING: templates/home.html: stray braces }}

`check recheck-documented-binding: 1 implementation/check-recheck-documented-binding-1793045476204-3969899.log`, read back with `akrogon log`. Scratch files were removed. The source and line trace is kept in `check recheck-report-and-lines: 0 implementation/check-recheck-report-and-lines-1793045513259-3993941.log`.

**Required repair:** Fix the shared binding formatter so every emitted HTML binding has three closing braces, regenerate both instruction blocks, and add one reproduction at the real binding-validation boundary using the published examples. Check generic, list and chrome output from that same formatter. Preserve F1's corrected file outputs and F2's shared rule facts.

### Verification and proof audit

- **E8:** Current focused run: `bun test ./.claude/skills/design-satellite-homepage/test/design-instructions.test.ts ./.claude/skills/design-satellite-homepage/test/package-log.test.ts` → `check recheck-current-proofs: 0 implementation/check-recheck-current-proofs-1793045503145-3986907.log`, 7 tests pass. It confirms F1 and the existing agreement assertions, while F3 demonstrates the missing functional check.
- **E9:** Actual validator-only contact edit, instructions unchanged: `check recheck-F2-contact: 0 implementation/check-recheck-F2-contact-1793045539001-4005415.log`. Wrapper exit 0 confirms the expected agreement refusal, with both design and repair blocks named. This uses the real CLI and actual CONTACT_FIELDS constant, supplementing the added test's staged-rule-facts case.
- **E10:** Read A's current validator/chain/token/promotion log: `check fix2-validator: 0 implementation/check-fix2-validator-1793045261252-3856933.log`, 33 tests pass. Read A's spine/output-accounting log: `check fix2-spine: 0 implementation/check-fix2-spine-1793045264233-3857630.log`, 12 tests pass. No existing acceptance case or runner was disabled by the repair.
- **E11:** Read the latest configured cheap log, `verify cheap: 0 implementation/check-cheap-1793045311248-3862559.log`. `akrogon verify --known-red` in this re-check returned exit 0 and reused receipt `4fdc374d-536d-4937-af3b-087c3309c269`, tree `38d994ea5618d7c2676a3af1131c585830917004`. No required check is red, and no merge_checks command was run.
- **E12:** A's first supplementary lane command ran no tests because its hidden paths omitted `./`: `implementation/check-fix2-lane-1793045228144-3852343.log` is not proof. Its corrected command ran 77 tests with only the known K2 runtime failure: `check fix2-lane: 1 implementation/check-fix2-lane-1793045249612-3852685.log`. I retried that complete command unchanged: `bun test ./.claude/skills/design-satellite-homepage/test ./.claude/skills/dev-render-satellite/test/design-render.test.ts ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts` → `check recheck-lane-retry: 1 implementation/check-recheck-lane-retry-1793045654847-4070148.log`, 76 pass and the same one named favicon-pins test fails with RENDERER_RUNTIME_UNTESTED (Bun 1.4.4 versus the 1.9.1 bundle's 1.4.3 expectations). I read the retry and retained base log `check review-photo-gate-base: 1 implementation/check-review-photo-gate-base-1793044080653-3274669.log`: that exact test fails on base for the same reason. The repair has no plausible cause for the runtime pin failure. The known-red exit 0 agrees with this judgment. F3 is caused by the repair and is not excused by K2.
- **E13:** The implementation report has not gained a check.fix entry and still names the initial head. This re-check supplies the actual repair SHAs and current proof mapping above from git, retained logs and fresh boundary runs. Its missing summary does not conceal an unverified result here. The earlier red for the added test was an absent-export error (`check-fix2-test-red-1793045030054-3814205.log`), not a deliberate rule mutation. E9 supplies the missing actual validator-mutation proof on the reviewed head. The next repair report should record its before/after SHAs and current command results explicitly.
- **E14:** Locked dependency setup preceded dependency-using probes: `check recheck-setup: 0 implementation/check-recheck-setup-1793045422192-3947705.log`. No env value, paid model launch, external mutation or grant was needed. All cited logs were read back with `akrogon log`.

### Documentation and trailer audit

The affected docs are the two routed instruction files. Their new executable binding examples are F3. No AREA.md or lesson file is changed by the repair.

**T4 — accepted**, source F1's routed directory-output example, new reproduction committed before the docs fix:

```text
Test-Change: .claude/skills/design-satellite-homepage/test/package-log.test.ts review-B F1: design and repair sessions follow the directory-valued outputs example, causing EISDIR during outcome recording
```

**T5 — accepted**, source F2 and criterion 3 authorize the missing drift case and excluding the statement from its own validator-literal sweep. Prior cases remain, and E9 independently proves the original real-validator scenario:

```text
Test-Change: .claude/skills/design-satellite-homepage/test/design-instructions.test.ts review-B F2, criterion 3: add the missing validator-side case (mutated rule facts must break the subroutine agreement), preserve an instruction-side drift case, and exclude the marked rule-statement region from the literal sweep
```

The initial-range trailer list and judgments remain above. These are the only two added Test-Change trailers since that reviewed head.

### Disposition

Only **F3** is open for the next repair. F1 and F2 are confirmed repaired. No Nit or operator action is held. Request `check.repair --slot B --verdict fix`.

## check.repair F3 — 2026-10-26, slot B

Input head: `02f5edfeef9a4219798654894cd111aa32a2ef15`.
Repaired head: `5a765f148bee9fc5c254e43645324c2fdbd9ccf7`.
Base remains `9a1a71726e53a89bb27b356143702338fcde0011`.

**F3 repaired.** The shared formatter now maps each binding to a complete token before joining. Both routed rule blocks were regenerated. Generic body, list items and chrome body examples now all have three closing braces. F1's file-output instructions and F2's shared rule facts are unchanged.

Test commit: `b7614d398`. Fix commit: `5a765f148`. This is the first F3 repair. The earlier agreement-only check missed the defect because the statement and its copies shared the same malformed syntax. Search found the one shared formatter and both routed copies, so the repair covers every affected context.

The one new reproduction copies the actually published tokens into the committed sample package and runs the real save CLI for generic, list and chrome contexts. Before: `check repair3-red-confirm: 1 implementation/check-repair3-red-confirm-1793045932322-4154.log`, with SITE_PACKAGE_BINDING stray-brace errors. After: `check repair3-green: 0 implementation/check-repair3-green-1793045951944-15534.log`, 7 tests pass, including the reproduction. No existing expectation was corrected, and no second reproduction was added.

Current proof details and commands are recorded under the new `check.repair F3` entry in implementation/report.md. Planned proofs B did not write pass: `check repair3-vendor: 0 implementation/check-repair3-vendor-1793046006929-42918.log` (4 tests) and `check repair3-agreement: 0 implementation/check-repair3-agreement-1793046006963-42920.log`. Prep/repair/replay/allowance proofs pass (52), spine proofs pass (9), and package/font/output-accounting checks pass (21). Together with the 7 instruction tests, all 93 targeted tests are green. The unchanged criterion 2 proof is retained.

`akrogon verify` on the committed head returned green: `verify cheap: 0 implementation/check-cheap-1793046076134-67283.log`. All cited logs were read back with `akrogon log`. No merge_checks command ran.

The existing D2/D8/D9 plan already requires correct published validator rules, so no missing implementation step or plan correction was needed. No locked design, dependency or live grant changed. Scratch fixtures are removed in finally. No reusable Nit is held.

### Test-Change trailer

```text
Test-Change: .claude/skills/design-satellite-homepage/test/design-instructions.test.ts review-B F3: design and repair sessions copy the generated binding examples, whose missing closing brace makes the real save check reject their package; add one reproduction without changing existing expectations
```

### Disposition

F1, F2 and F3 are closed. No Handed to A item or Operator action remains. Request `merge --slot B`.

## Merge wake=red — 2026-10-26, slot B

Attempt: `70ce7d84-7cb8-4e0b-83f7-c279b57090a9`.
Applied top / rejected head: `66429889fa894496dc3d4734d4c9dc0beab6852f`.
Rebase target: `92702840eeb64e09b7a9e495794c41f131d338ed`.
Prior reviewed holder: base `9a1a71726e53a89bb27b356143702338fcde0011`, head `5a765f148bee9fc5c254e43645324c2fdbd9ccf7`.

The command applied the rebase. I did not fetch or rebase. My `git range-diff 9a1a71726..5a765f148 92702840..66429889` shows all 13 commits unchanged in patch content. Evidence: `check merge-top-summary: 0 implementation/check-merge-top-summary-1793046890095-474301.log`.

### Original red run

Run `7bef6c27-50a8-44b5-95f2-78d6682d0880`, merge scope, tested top 66429889. Actual configured command: `bun run framework:verify`, exit 1, from 20:26:32 to 20:33:38 UTC. Kept log: `implementation/check-verify-1793046817687-202841.log`, read with `akrogon log`. Two child checks failed:

- **M1, leaf-caused schema conflict:** `hooks:selftest` runs `bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate --parallel=8 --timings=.claude/hooks/selftest-timings.json --path-ignore-patterns=.claude/hooks/tests/backlink-audit-spine.test.ts ./.claude/hooks/tests`. Named failure: `input-manifest-vocabulary > live subroutine manifests carry no unlisted required-vs-optional conflicts`. Output: `design-satellite-homepage/units/network-plan:network_root`. The leaf added an optional SKILL declaration for a key the network-plan receiving manifest requires.
- **M2, separate deploy check:** `test:cf-workers-deploy` runs `bun test --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/access-gate.test.ts ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts ./.claude/skills/dev-cf-workers-deploy/test/emdash-build-site.test.ts ./.claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts ./.claude/skills/dev-cf-workers-deploy/test/media-checker.test.ts ./.claude/skills/dev-cf-workers-deploy/test/media-range.test.ts ./.claude/skills/dev-cf-workers-deploy/test/media-range-live-harness.test.ts ./.claude/skills/dev-cf-workers-deploy/test/upload-review-rejection.test.ts ./.claude/skills/dev-cf-workers-deploy/test/upload-worker.test.ts ./.claude/skills/dev-cf-workers-deploy/test/wrangler-replay.test.ts ./.claude/skills/dev-cf-workers-deploy/test/wrangler-spawn-scan.test.ts`. Named failure: `join prep reads the branch head as live commit when none is recorded`. Output: `UNCHANGED_OUTPUT_FAILED: candidate build changed running-offer output beyond the declared additions`, phase `validation/unchanged-output`, `diffs: 2`, at deploy-core.test.ts:8087. No deploy-test, deploy implementation or package/lockfile change exists in this leaf's diff. No cause from the leaf has been found for M2.

### Mechanical schema repair

Committed `6ab49f82f66af7f49b8e8c27806f83feb0d608de`: removed the redundant three-line optional network_root declaration from SKILL.md. The network-plan subroutine retains its required path declaration. This is a schema metadata repair, with no test expectation, locked decision, live action or proof command changed.

Before/after command: `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts --test-name-pattern 'live subroutine manifests carry no unlisted required-vs-optional conflicts'`.
Red: `check merge-schema-red: 1 implementation/check-merge-schema-red-1793047044966-491060.log`.
Green: `check merge-schema-green: 0 implementation/check-merge-schema-green-1793047054345-491764.log`.

Live routing/gate proof: `check merge-schema-route-proof: 0 implementation/check-merge-schema-route-proof-1793047054669-491894.log`. The actual type loader still returns path for network_root, the actual network-plan receiving manifest still requires it, and the actual site receiving manifest does not require it. The gate loader reads all subroutine declarations, so removing the contradictory duplicate does not remove gate binding. All cited logs were read back.

The completion owner's five available leaf briefs have been gathered (`check merge-receipt-and-briefs: 0 implementation/check-merge-receipt-and-briefs-1793047094771-507662.log`). Full merge verification is running on 6ab49f82f through `akrogon verify --attempt 70ce7d84-7cb8-4e0b-83f7-c279b57090a9`; no push or phase completion has been attempted.

### Merge verification after schema repair — red, 2026-10-26

Attempt: `70ce7d84-7cb8-4e0b-83f7-c279b57090a9`.
Rebase target: `92702840eeb64e09b7a9e495794c41f131d338ed`.
Rejected tested head: `6ab49f82f66af7f49b8e8c27806f83feb0d608de`.
Run: `9b286167-87ce-43cc-84c1-2f5ed5e333cc`.
Invocation: `akrogon verify --attempt 70ce7d84-7cb8-4e0b-83f7-c279b57090a9`.
Failing configured command, exactly: `bun run framework:verify`, exit 1.
Kept log: `implementation/check-verify-1793047360858-493548.log`, read with `akrogon log`.
Run time: 20:37:48.338–20:42:41.422 UTC (4 min 53 s).

**M1 is repaired:** The full `hooks:selftest` run passes all 4,573 tests, including the required-vs-optional manifest check. The schema repair is committed as 6ab49f82f.

**M2 did not recur:** The previously failing join-prep test passes on this repaired head; its deploy suite passes all 567 tests. The only source change between the two runs is the SKILL declaration deletion, with no deploy-test input changed. This is recorded as a non-recurrence, not a base-red judgment or proof of an unchanged-head retry.

The second full run has two remaining failures:

- **M3, generated coverage drift:** The exact child command is `bun .claude/hooks/tests/scan-context-loading.ts --check` (alias hooks:verify-libraries, under framework:verify:rest-d). Output: `FAIL [coverage-drift] .claude/hooks/tests/context-loading-coverage.md -> regenerate with bun .claude/hooks/tests/scan-context-loading.ts`, then `Found 1 context-loading failures` and exit 1. The mechanical manifest repair changed the scanned inputs and the generated coverage artifact was not refreshed. Narrow reproduction: `akrogon run-check --name merge-coverage-red -- bun .claude/hooks/tests/scan-context-loading.ts --check`. The generator identifies its regeneration command above. Updating this existing test-path artifact needs a Test-Change trailer citing the changed live manifest, rather than weakening the scanner.
- **M4, remote-image network assertion:** The exact child command is `node .claude/skills/dev-build-astro/test/remote-image/proxy-control.js && node .claude/skills/dev-build-astro/test/remote-image/run.js` (alias test:remote-image, under framework:verify:rest-c). Output: `[FAIL] no network attempts during build: CONNECT cdn.shopify.com:443`, then `remote-image: 1 assertion(s) failed`. The assertion is at remote-image/run.js:93. No remote-image fixture, build implementation, proxy runner, package.json or lockfile is changed by this leaf. No cause from the leaf is established. Narrow runner preserving the configured child command: `akrogon run-check --name merge-remote-image-red -- bun run test:remote-image`. It must be reproduced/classified on the rejected head, without turning the zero-network expectation into success.

This is the second red on the same configured command after B's allowed mechanical repair. [merge-issue SKILL.md](/home/ivan/.codex/skills/merge-issue/SKILL.md) requires: “A second red on the same command or unit ends with” `check.fix`. I made no second repair and ran no third full suite. Since the full run includes the leaf-caused M3, it is not an unexplained red run eligible for an unchanged-head retry or known-red waiver at this point.

### Required check.fix recovery

Only M3 and M4 above are open merge failures. Keep M1's route-owned required declaration and the already closed F1/F2/F3 fixes. Run the two narrow reproducing commands on the rejected head, repair/classify their causes under the check.fix rules, retain their red and green results, then run the required current proofs and checks. Do not run the whole merge suite through run-check.

For the next re-check, the merge-recorded baseline is base `92702840eeb64e09b7a9e495794c41f131d338ed`, head `6ab49f82f66af7f49b8e8c27806f83feb0d608de`. If A refreshes again, report the old/new bases and heads and any conflict resolutions for B's range-diff. The earlier reviewed branch was 5a765f148 on 9a1a71726; its 13 rebased patches are unchanged, as the range-diff above proves.

No operator-only action is open. No pushed range, merged --check or push was attempted. The worktree is clean. Request `akrogon phase site-design-producer check.fix --slot B --attempt 70ce7d84-7cb8-4e0b-83f7-c279b57090a9`.


## check.review after merge recovery — 2026-10-26, slot B

Prior merge-reviewed/rejected base: `92702840eeb64e09b7a9e495794c41f131d338ed`.
Prior merge-reviewed/rejected head: `6ab49f82f66af7f49b8e8c27806f83feb0d608de`.
Current base: `92702840eeb64e09b7a9e495794c41f131d338ed`.
Reviewed head: `2b0267848469bfb36f844179a52787d5b369d87e`.
Verdict: **fix**, report recovery record only.

### Repair scope

The only repair commit, 2b0267848, adds the generated frontend-design row to .claude/hooks/tests/context-loading-coverage.md. It is a direct descendant of the rejected head. No refresh, conflict resolution, implementation, AREA.md, proof command, runner or test suppression changed. F1/F2/F3 and M1 remain repaired. No documented product behavior changed. The generated page states the current scanner inventory.

M3 is repaired. The scanner recursively discovers SKILL.md files, including the vendored frontend-design file, and emits this row for its absent required-library list. The row was missing because of the vendored skill addition, not the optional network_root declaration deletion as my merge entry inferred. A's red scanner log contains the original coverage-drift error and A's green log passes. My exact current-head scanner run independently passes.

M4 is withdrawn as a mistaken merge finding, not classified as inconsistent or known-red. The original merge log contains "remote-image proxy control: attempted fetch rejected", "remote-image: all assertions passed", "test:remote-image ... Done in 2.97s" and successful rest-c completion. proxy-control.js deliberately injects a fetch and asserts that its child exits 1, then exits successfully. Its printed [FAIL] is expected negative-control output. The real subsequent runner passes. A's narrow log has both successful stages and my exact current-head retry exits 0. My earlier M4 classification was wrong. No remote-image repair or changed expectation is needed.

### Evidence

Paths below are relative to this leaf. Logs were read with akrogon log.

- `check recheck-state: 0 implementation/check-recheck-state-1793047894229-975112.log` and `check recheck-repair-diff: 0 implementation/check-recheck-repair-diff-1793047901468-975799.log`: clean current head, one-line repair diff and trailer.
- A's red scanner output: implementation/check-merge-coverage-red-1793047721738-915350.log. A's green scanner output: implementation/check-merge-coverage-green-1793047835274-961081.log, PASS: 99 skills classified. A's missing report does not bind their invocations and heads.
- A's narrow remote-image output: implementation/check-merge-remote-image-1793047730244-919890.log. Original merge output: implementation/check-verify-1793047360858-493548.log. Both contain a successful negative control and real image test. The original actual failure is coverage-drift.
- `check recheck-proxy-control: 0 implementation/check-recheck-proxy-control-1793047971874-983129.log`: actual negative-control implementation, current SHA and unchanged report metadata.
- `check recheck-setup: 0 implementation/check-recheck-setup-1793047953630-981005.log`: locked configured setup before my dependency-using proof.
- `check recheck-remote-image: 0 implementation/check-recheck-remote-image-1793047956066-981088.log`: `bun run test:remote-image` on current head, both proxy control and real build pass.
- `check recheck-coverage: 0 implementation/check-recheck-coverage-1793047995057-1001665.log`: `bun .claude/hooks/tests/scan-context-loading.ts --check` on current head, 99 skills classified.
- Current committed-head akrogon verify receipt ad8e300f-5d7b-41f0-81d0-e692ff639988, SHA 2b0267848469bfb36f844179a52787d5b369d87e, tree 9f8de281838b90ec7a6d7a27bc7cc0ad515ac9f9, setup 0 and cheap 0: implementation/check-cheap-1793047855571-962084.log. Captured in `check recheck-evidence-index: 0 implementation/check-recheck-evidence-index-1793047910945-976377.log`. Required checks are green. Only generated inventory changed, so retained criterion proofs' executable inputs are unchanged.

### Additional Test-Change trailer

```text
Test-Change: .claude/hooks/tests/context-loading-coverage.md regenerated per scan-context-loading.ts for the leaf's new vendored frontend-design skill row (merge M3)
```

Accepted: the existing path matches src/test-files.ts through its tests segment. The real source is the newly vendored frontend-design SKILL.md, which the live scanner discovers. The change adds a generated row without changing an assertion. Earlier target..HEAD trailers retain their prior judgments. This is the only added trailer since the merge-recorded reviewed head.

### F4 — missing merge-recovery report and stale open-failure claim

Actual source: A's check.fix handoff at current head 2b0267848. implementation/report.md:85–93 still ends at B's rejected-merge handoff, states M3 and M4 remain open, and contains no entry for 2b0267848 or A's recovery invocations, tested heads and results. `check recheck-artifact-paths: 0 implementation/check-recheck-artifact-paths-1793047979956-987963.log` lists its complete unchanged tail. The report mtime predates the repair commit and verification. This is the only new blocking finding.

Consequence today: the completion artifact incorrectly reports open failures and does not establish which rejected/current heads and exact reproducing commands the successful recovery covered. This hits check-issue's explicit red-merge re-check requirement that implementation/report.md carry the rejected command/output/base/head and rerun command/arguments/base/head/result. Existing output logs and the cheap receipt do not supply that provenance in the required recovery report.

Required repair: append the scoped recovery record to authoritative implementation/report.md. Bind A's scanner red/green logs to their actual commands and heads. Record rejected base 92702840/rejected head 6ab49f82f and handed-off base 92702840/current head 2b0267848. Record the current green verification receipt, close M3 and correct my M4 misclassification using the actual negative-control implementation and original merge output. My exact current-head green scanner and remote-image runs above are reusable evidence. No product change, new test, weakened expectation or full merge suite is requested. If a historic invocation/head cannot be established, state that accurately and supply the missing scoped proof rather than inventing provenance. Verify the report actually saved before moving phase.

No reusable Nit or operator action is held. F1/F2/F3 and M1 remain closed, M3 is functionally closed and M4 is withdrawn. Request check.repair for F4 only.


## check.repair F4 — 2026-10-26, slot B

Input and completed code head: `2b0267848469bfb36f844179a52787d5b369d87e`.
Base: `92702840eeb64e09b7a9e495794c41f131d338ed`.

**F4 repaired.** Replaced the stale final merge-handoff section in authoritative implementation/report.md with the actual recovery record. It now gives the rejected invocation, failing child command/output, rejected base/head, exact red and green reproductions with their tested heads, repair commit 2b0267848, successful current-head receipt and the M4 negative-control correction. Earlier report sections are retained. No product, test, plan, design or code documentation changed. This is a lifecycle-artifact repair outside the code worktree, so the existing committed head stays unchanged and no empty commit is created.

Before evidence: `check recheck-artifact-paths: 0 implementation/check-recheck-artifact-paths-1793047979956-987963.log`, whose report tail ends at the rejected handoff with M3/M4 open. After save: `check repair4-save-report: 0 implementation/check-repair4-save-report-1793048193250-1179306.log`. The recovery provenance was recovered from A's retained transcript, timing ledger actual exits and Git reflog, not inferred from successful reporting pipelines: `check repair4-historical-commands: 0 implementation/check-repair4-historical-commands-1793048146625-1162486.log`, `check repair4-timing-source: 0 implementation/check-repair4-timing-source-1793048126695-1156941.log`, and `check repair4-reflog: 0 implementation/check-repair4-reflog-1793048139948-1161154.log`. A's narrow red ran on rejected 6ab49f82f, its scanner green ran after commit 2b0267848. Report repair needed no missing proof case or proof-command correction and has no Handed to A exception.

Planned acceptance proof B did not write: `bun test ./.claude/skills/design-satellite-homepage/test/vendored-skill.test.ts`, 4 pass, `check repair4-planned-proof: 0 implementation/check-repair4-planned-proof-1793048193762-1179530.log`, after locked configured setup `check repair4-setup: 0 implementation/check-repair4-setup-1793048193516-1179415.log`. Other done-criterion proofs retain their previous green evidence because this repair changes no executable proof input. The exact current-head scanner/image proof from re-check also remains valid.

`akrogon verify` returned exit 0 and reused receipt ad8e300f-5d7b-41f0-81d0-e692ff639988, tree 9f8de281838b90ec7a6d7a27bc7cc0ad515ac9f9. No merge_checks command ran. Cited logs were read using akrogon log.

F1/F2/F3/F4 and M1 are closed, M3 is repaired and M4 is withdrawn. No Nit, operator action, new Test-Change trailer or Handed to A item remains. Request merge.
