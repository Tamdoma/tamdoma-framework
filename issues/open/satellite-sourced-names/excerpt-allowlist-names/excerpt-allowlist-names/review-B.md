# Slot B review

Verdict `fix`. Reviewed `650f863be5dbc7eea683a231a2edb2ded989a0a1..ed4d95e468572ae9764d892118123e9aa4647b9f`. The implementation report names the earlier base `70c01326cb`. The installed tool and Git agree on `650f863be5`, 15 main commits later. The intervening changes are in deployment and Lens files, outside the satellite proof inputs.

## Fixes

- **F1. The sentence-opener skip fails after ordinary sentence punctuation.** `content-weaver-contract.ts:1454–1482` takes `excerpt[first.at - 1]`. At the start of a whitespace token after `. `, `! ` or `? `, that character is a space. The title-case token enters the allowlist. The recorded pilot build for `site-4/why-is-there-water-under-my-kitchen-sink` cites the Creators Syndicate capture `133338eca0e797a5b765a885b8c8d1a7adbfe15e9cad1e2aadd39e7efc25fc2b.json`. Its real, contiguous text places “The first is the hot and cold water supply lines or fittings” immediately after the preceding sentence about three typical sources of dampness. `topic-facts.ts:461–470` accepts a verbatim span from that usable capture and forwards the excerpt into the brief. Selecting both sentences adds `The`, so the shared scan erases it from the unsourced name “The Authority.” Assembly and verify both lose the unknown-noun finding for that name. This violates C2 and the design's `. ! ?` skip rule, with a downstream false negative in C3. Add a fail-first case using the later opener and make the shared extraction recognize the sentence boundary across whitespace. The current cases exercise only excerpt-start openers.
- **F2. The replacement build-refresh proof is missing its failing control.** D5's `renderSites` route requires network control data absent from the checked-in fixture. The four-site `refresh-07-build.ts check` replay is a suitable replacement, and the kept replay matches all written outputs. The correction record gives only a green check-mode run. The earlier write-mode failure was a legacy `built_at` schema refusal. The renderer expectation failure is a separate command comparing per-version snapshots. Keep the same four-site check running against a deliberately stale `07-build` record or dist and record its rejection, then keep the clean result. This is D5/C4 proof evidence required by the plan.synthesis equivalence guard.

## Verification

| Scope | Kept evidence |
| --- | --- |
| F1 | `implementation/check-b-sentence-opener-1795913207936-3869567.log` used the recorded one-sentence fact as a control. It flagged “The Authority.” Extending that fact to two contiguous sentences from the same capture added `The` and returned `null`. |
| C1–C2 | `implementation/check-c1-c2-excerpt-nouns-1795912477478-3660817.log`, 88 passed. Planning's natural red reached the old interface type error. Its skip, mark-strip, and individual-token violating runs each exercised their intended behavior. The green proof misses F1. |
| C3 | `implementation/check-c3-assembly-verify-1795912485727-3661001.log`, 341 passed. `implementation/check-c3-live-plan-1795912487771-3662580.log`, 2 passed. Planning's focused assembly and verify cases failed on the missing excerpt allowlist before the product change. |
| C4 | `implementation/check-c4-baseline-byte-1795912491927-3663250.log`, 64 passed. `implementation/check-c4-spine-1795912507708-3663705.log`, 198 passed. `implementation/check-c4-fixture-network-1795912472173-3650917.log` passed. `implementation/check-c4-homepage-chain-1795912448083-3649853.log`, 9 passed. |
| Rendered fixtures | `implementation/check-u3-refresh-recheck-1795911657388-3099459.log` reproduced all four sites, with zero dist or input-hash drift. `implementation/check-u3-expectations-pre-1795911697874-3100804.log` showed stale historical snapshots after recording, and `implementation/check-u3-expectations-post-1795912423718-3614324.log` passed after their refresh. |
| Configured leaf check | `akrogon verify` exited 0 and reused receipt `4b26dfd0-0212-4267-99b6-3b2844924fad` for tree `f733227bbec5bd3acd16a742177be3ef1fd8da63`. The pre-rewrite SHA `9281f5ba0b` and the reviewed head have identical trees. Setup and `cheap` were green in that receipt. |

The report's C1–C4 command paths match the plan. The green runs exercised the changed tests and fixtures after their last content changes. The commit-message rewrite did not change their content. The diff adds cases and passes whole fact records into the two existing assertions. The runner kept its planned scope, including both byte baselines.

The call sites in prep, assembly and verify pass the whole facts. Home display passes the same empty fact list as planned. The skill's evidence paragraph and fixture README cover the changed behavior. The reference index points to the live fixture README. No `AREA.md` paths changed.

The D4 command and `grants[0]` match the six units in the fixture metadata. `implementation/check-u2-record-units-1795911073253-2196590.log` records one launch, eight sessions of a 16-session budget and four gate rounds. Both site records describe the same cycle, including the two copy-judgment sessions, about $3.45 in total, 745 seconds in the kept log, and the scratch and trust cleanup. There is no minute flag. The metadata names U1 at `f95e66cbc2`, before the rebase. The full tree differs from `2bbce1f639` only in unrelated main changes, and the satellite inputs match. The recorder copies the regenerated briefs from the prep output. No paid operation ran during review.

## Test-Change trailers

All 71 paths covered by the installed `src/test-files.ts` rule have a trailer in the commit that changed them.

- `6311e3c26f` has four trailers. C1–C3 and D3 support the added cases and the interface rewrite. The earlier publisher expectations keep the same meaning.
- `6512586b1d` has 22 trailers. C4, the scoped recorder log, and the shared cycle in the site metadata support the output changes.
- `403df5f06f` has ten trailers. D5, the four-site render replay and the changed recorded content support the refreshed build outputs. The replacement proof still needs F2's failing control.
- `f630a3c873` has 34 trailers. The pre/post renderer suite shows the stale snapshot failures and the refreshed outcomes for the moved versions.
- `ed4d95e468` has one trailer. The README's six units match the C4 recorder run.

~~~text
6311e3c26f test(excerpt-allowlist-names): red-first cases for excerpt-sourced proper nouns
.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts — criteria 1/2 unit cases for excerpt-sourced names and the sentence-opener skip; the publisher test rewritten to fact records, expectation meanings unchanged (leaf brief criteria 1-2).
.claude/skills/write-satellite-content/test/assemble-page.test.ts — criterion 3 assembly cases: a body repeating its excerpt brands assembles clean, an unsourced two-word name still refuses (leaf brief criterion 3).
.claude/skills/write-satellite-content/test/verify-network.test.ts — criterion 3 verify cases: no unknown_proper_noun finding for excerpt brands, finding kept for an unsourced name (leaf brief criterion 3).
.claude/skills/write-satellite-content/test/prepare-briefs-live-plan.test.ts — the D6c recomputation rewritten to pass whole fact records per the locked design (leaf brief criterion 3).

2bbce1f639 feat(excerpt-allowlist-names): source page proper nouns from fact excerpts

6512586b1d fixture(excerpt-allowlist-names): re-record six weave units for the excerpt allowlist
.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/04-content/briefs/roto-rooter-jingle-turns-67.json re-recorded under the 2026-11-11 operator grant per brief criterion 4
.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/04-content/evidence/roto-rooter-jingle-turns-67.json re-recorded under the 2026-11-11 operator grant per brief criterion 4
.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/04-content/pages/roto-rooter-jingle-turns-67.md re-recorded under the 2026-11-11 operator grant per brief criterion 4
.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/04-content/recording-meta.json re-recorded under the 2026-11-11 operator grant per brief criterion 4
.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/04-content/weave-manifest.json re-recorded under the 2026-11-11 operator grant per brief criterion 4
.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/briefs/bosque-farms.json re-recorded under the 2026-11-11 operator grant per brief criterion 4
.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/briefs/corrales.json re-recorded under the 2026-11-11 operator grant per brief criterion 4
.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/briefs/how-do-i-prevent-a-smelly-kitchen-sink.json re-recorded under the 2026-11-11 operator grant per brief criterion 4
.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/briefs/torrance-county.json re-recorded under the 2026-11-11 operator grant per brief criterion 4
.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/briefs/what-to-do-if-kitchen-sink-is-leaking-from-the-faucet-base.json re-recorded under the 2026-11-11 operator grant per brief criterion 4
.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/evidence/bosque-farms.json re-recorded under the 2026-11-11 operator grant per brief criterion 4
.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/evidence/corrales.json re-recorded under the 2026-11-11 operator grant per brief criterion 4
.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/evidence/how-do-i-prevent-a-smelly-kitchen-sink.json re-recorded under the 2026-11-11 operator grant per brief criterion 4
.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/evidence/torrance-county.json re-recorded under the 2026-11-11 operator grant per brief criterion 4
.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/evidence/what-to-do-if-kitchen-sink-is-leaking-from-the-faucet-base.json re-recorded under the 2026-11-11 operator grant per brief criterion 4
.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/pages/bosque-farms.md re-recorded under the 2026-11-11 operator grant per brief criterion 4
.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/pages/corrales.md re-recorded under the 2026-11-11 operator grant per brief criterion 4
.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/pages/how-do-i-prevent-a-smelly-kitchen-sink.md re-recorded under the 2026-11-11 operator grant per brief criterion 4
.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/pages/torrance-county.md re-recorded under the 2026-11-11 operator grant per brief criterion 4
.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/pages/what-to-do-if-kitchen-sink-is-leaking-from-the-faucet-base.md re-recorded under the 2026-11-11 operator grant per brief criterion 4
.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/recording-meta.json re-recorded under the 2026-11-11 operator grant per brief criterion 4
.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/weave-manifest.json re-recorded under the 2026-11-11 operator grant per brief criterion 4

403df5f06f test(excerpt-allowlist-names): re-render fixture 07-build over the re-recorded content
.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/build-record.json re-rendered from the re-recorded weave content per brief criterion 4
.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/dist/roto-rooter-jingle-turns-67/index.html re-rendered from the re-recorded weave content per brief criterion 4
.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/build-record.json re-rendered from the re-recorded weave content per brief criterion 4
.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/build-record.json re-rendered from the re-recorded weave content per brief criterion 4
.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/build-record.json re-rendered from the re-recorded weave content per brief criterion 4
.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/bosque-farms/index.html re-rendered from the re-recorded weave content per brief criterion 4
.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/corrales/index.html re-rendered from the re-recorded weave content per brief criterion 4
.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/kitchen-plumbing/how-do-i-prevent-a-smelly-kitchen-sink/index.html re-rendered from the re-recorded weave content per brief criterion 4
.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/kitchen-plumbing/what-to-do-if-kitchen-sink-is-leaking-from-the-faucet-base/index.html re-rendered from the re-recorded weave content per brief criterion 4
.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/torrance-county/index.html re-rendered from the re-recorded weave content per brief criterion 4

f630a3c873 test(excerpt-allowlist-names): re-record 34 renderer expectations over the moved content
.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.0.0.json re-recorded over the re-rendered fixture content per brief criterion 4
.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.0.1.json re-recorded over the re-rendered fixture content per brief criterion 4
.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.1.0.json re-recorded over the re-rendered fixture content per brief criterion 4
.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.1.1.json re-recorded over the re-rendered fixture content per brief criterion 4
.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.10.0.json re-recorded over the re-rendered fixture content per brief criterion 4
.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.10.1.json re-recorded over the re-rendered fixture content per brief criterion 4
.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.10.2.json re-recorded over the re-rendered fixture content per brief criterion 4
.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.10.3.json re-recorded over the re-rendered fixture content per brief criterion 4
.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.11.0.json re-recorded over the re-rendered fixture content per brief criterion 4
.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.11.1.json re-recorded over the re-rendered fixture content per brief criterion 4
.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.11.2.json re-recorded over the re-rendered fixture content per brief criterion 4
.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.11.3.json re-recorded over the re-rendered fixture content per brief criterion 4
.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.2.0.json re-recorded over the re-rendered fixture content per brief criterion 4
.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.3.0.json re-recorded over the re-rendered fixture content per brief criterion 4
.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.4.0.json re-recorded over the re-rendered fixture content per brief criterion 4
.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.5.0.json re-recorded over the re-rendered fixture content per brief criterion 4
.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.6.0.json re-recorded over the re-rendered fixture content per brief criterion 4
.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.6.1.json re-recorded over the re-rendered fixture content per brief criterion 4
.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.6.2.json re-recorded over the re-rendered fixture content per brief criterion 4
.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.6.3.json re-recorded over the re-rendered fixture content per brief criterion 4
.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.7.0.json re-recorded over the re-rendered fixture content per brief criterion 4
.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.7.1.json re-recorded over the re-rendered fixture content per brief criterion 4
.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.7.2.json re-recorded over the re-rendered fixture content per brief criterion 4
.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.7.3.json re-recorded over the re-rendered fixture content per brief criterion 4
.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.0.json re-recorded over the re-rendered fixture content per brief criterion 4
.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.1.json re-recorded over the re-rendered fixture content per brief criterion 4
.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.2.json re-recorded over the re-rendered fixture content per brief criterion 4
.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.3.json re-recorded over the re-rendered fixture content per brief criterion 4
.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.4.json re-recorded over the re-rendered fixture content per brief criterion 4
.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.7.json re-recorded over the re-rendered fixture content per brief criterion 4
.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.8.json re-recorded over the re-rendered fixture content per brief criterion 4
.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.9.0.json re-recorded over the re-rendered fixture content per brief criterion 4
.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.9.1.json re-recorded over the re-rendered fixture content per brief criterion 4
.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.9.2.json re-recorded over the re-rendered fixture content per brief criterion 4

ed4d95e468 docs(excerpt-allowlist-names): fixture-network README names this leaf's re-record set
.claude/workspaces/seo/satellite-network/test/fixture-network/README.md updated for the leaf's re-record set per brief criterion 4
~~~

## 2026-11-29 check.repair

### Repaired by B

- F2 repaired with kept evidence on `ed4d95e468`. The original D5 `renderSites` route requires network control data absent from the fixture. The replacement ran the existing `bun implementation/proofs/refresh-07-build.ts <worktree> check <runRoot>` over site-1 through site-4 at renderer `1.11.3`, with the same input staging and checks in both runs.
- `check b-f2-refresh-stale: 1 implementation/check-b-f2-refresh-stale-1795913834627-78970.log`. For the failing control, I temporarily replaced the site-1 Roto-Rooter page HTML with its pre-refresh version from `6512586b1d` (blob `62f42c423a` in place of `485d9796cf`). All four sites ran. Only the replaced HTML differed, and the check exited 1.
- `check b-f2-refresh-clean: 0 implementation/check-b-f2-refresh-clean-1795913845360-505780.log`. After restoring the checked-in HTML, the same check passed on all four sites. The dist bytes, dist hashes and input hashes matched. The worktree is clean at the reviewed head. This resolves F2 through the negative and positive controls for the replacement proof, with no branch commit.

### Handed to A

- F1 in both reviews is one defect. The current proof cases cover excerpt-start openers, and the captured-source probe reports its observations without asserting a result. The sentence-boundary code change and a fail-first regression must go together. The brief's C2 and the design's `. ! ?` rule still apply. The capture and the unsourced-name consequence are recorded above. Check the prep bytes for the recorded fixture set before deciding whether the writer recordings need a refresh.

## 2026-11-29 check.review after check.fix

Verdict `ready`. I ran `git range-diff 650f863be5dbc7eea683a231a2edb2ded989a0a1..ed4d95e468572ae9764d892118123e9aa4647b9f 39324d9017e5ce5a30095fbf1f84085257421823..c3924a9e4c0699aa685a9cac8276a26774c49283`. All six earlier patches match after the rebase. The repair adds the test in `e6436e8768` and the boundary fix in `c3924a9e4c`.

- **F1 resolved.** The new C2 test failed before the fix with `After`, `The` and `Why` in the allowlist (`implementation/check-f1-repro-red-1795913963864-542888.log`). All 89 contract tests passed on the repair (`implementation/check-f1-fix-green-1795914034050-583597.log`). The `Test-Change:` trailer for `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` cites the captured Creators Syndicate source that demonstrates the shape. The new case adds coverage to the existing suite. The code reads the last non-whitespace character before the run while preserving the plain-opener rule.
- **Independent F1 replay.** `check b-recheck-sentence-and-render: 0 implementation/check-b-recheck-sentence-and-render-1795914672243-781341.log` extended the recorded fact with the exact contiguous sentence from its capture. The allowlist contained only the publisher and the scan flagged “The Authority.” The probe also checked plain and internal-capital openers after an exclamation mark. None of the 45 recorder fixture excerpts has a spacing shape affected by the repair. The recorded inputs remain valid.
- **F2 remains resolved.** The stale-output run above rejected the changed HTML in one site. I reran the same check at `c3924a9e4c` in `b-recheck-sentence-and-render`. All four sites matched the checked-in bytes, dist hashes and input hashes.
- **C3 and C4.** I read the reruns on the repaired head. Assembly and verify passed 341 tests, live-plan passed 2, the prep byte baseline suite passed 64, and the client-voice spine passed 198. The fixture-network suite passed with zero recorded-output mismatches, and the homepage chain passed 9. The rebase preserved the existing fixture patches, and the repair only touches the shared contract and its test.
- **Configured check.** `akrogon verify` accepted receipt `4f57d3fa-9d1a-4821-95db-7ede2fb704cd` for the repaired tree `ae2156694ff28a7e6ab0399f8d45cace5ccd9d7c`. Setup and `cheap` exited 0. The worktree is clean.
