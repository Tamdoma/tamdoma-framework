# Review B

Date: 2026-10-21
Phase: check.review, initial blind review
Base: `152ea7a238e5d74030a37004d12947e836ae030e`
Reviewed head: `4bbd6c5183310f1e41f4d0c2d8b6e4b8ebf4d037`
Verdict: **fix**

## Fixes

### F1: Criterion 4's logo test never compares against the base

Location: `.claude/skills/dev-render-satellite/test/viewport-fit.test.ts:315-329`.

Criterion 4 requires each header variant's loaded logo to keep its base height at both viewports. The test compares the new renderer's mobile height only with its desktop height. A change to both heights passes, so no assertion catches the required base-height outcome failing. The recorded red run also checks only equality across viewports and records no baseline heights, so it does not fill the gap.

Concrete proof: in a temporary copy of the actual test, append `.site-logo { height: 3rem; }` to its generated stylesheet and run the existing logo case. This changes brand-left and brand-center from the base's `2rem` (32px) to 48px at both viewports. The test still passes all nine assertions. This is a criterion-specific verification defect, not a claim that the shipped CSS currently changes logo height.

Evidence, read back with `akrogon log`:

`check review-B-logo-deliberate-break: 0 implementation/check-review-B-logo-deliberate-break-1792580171113-1011812.log`

Result: `1 pass`, `0 fail`, `9 expect() calls` despite the deliberate height change. The run uses the existing renderPage, generated stylesheet, real image and headless Chromium boundary. No tracked files were changed, and temporary scripts were removed.

Required repair: record the base's actual loaded logo heights for all three header variants at both viewports, assert the new renderer equals those heights, and show a deliberate height change turns that assertion red. Rerun the planned viewport-fit command after the latest test change. This is a correction of a test expectation / missing baseline capture, so the check.repair split hands it to A rather than having B rewrite the expectation.

## Review and verification

- Reviewed the full diff, brief, locked design, plan and implementation report. Debate is off, so positions-B and rebuttal-B are absent as expected. No peer review was read.
- Product changes follow the planned image cap, wrapping flex row, native table wrapper and 1.8.7 freeze. D3's flex basis supports the required desktop shared row. No unrelated source changes, runner filtering, disabled planned tests, AREA.md changes or lesson removals occur in the diff.
- Opened `docs/reference-index.md` and the renderer's `SKILL.md`, and followed photo emission, hero markup, markdown token grouping and inline insertion. No documented behavior claim needs updating.
- The current head adds only an empty commit after the report's `f556677b1`; their tracked trees are identical. The viewport-fit test last changed in `b64822ed6`, before its recorded green run. Its source inputs have not changed since that run.
- Read back the recorded viewport-fit red and green logs: `check criterion-viewport-fit: 1 implementation/check-criterion-viewport-fit-1792579886262-919260.log` shows 10 failures / 2 passes before product changes. `check criterion-viewport-fit: 0 implementation/check-criterion-viewport-fit-1792579964646-930202.log` shows 12 passes / 124 assertions after the final test correction. Image fit, wrap and table failures correspond to the intended behavior changes.
- Read back `check freeze-renderer: 0 implementation/check-freeze-renderer-1792579975075-931617.log`, `check criterion-5-scope: 0 implementation/check-criterion-5-scope-1792580000601-934662.log`, and `check criterion-5-renderer-expectations: 0 implementation/check-criterion-5-renderer-expectations-1792579996251-932469.log`. Frozen closure/hash reproduction, current-source parity and both existing scenarios pass. The base's highest renderer is 1.8.4. Only new 1.8.7 paths are added, preserving all shipped versions and expectations.
- Read back `verify cheap: 0 implementation/check-cheap-1792580037672-935025.log`. No code changed during review, so the full configured check was not repeated.
- A targeted live Chromium probe using the existing fixture and helpers measured decoded hero-plain photos at 328x184.5 (360 viewport) and 536x301.5 (1440 viewport). Both preserve 16:9. The suspected flex stretch issue did not reproduce: `check review-B-geometry-live: 0 implementation/check-review-B-geometry-live-1792580139980-1010305.log` (read back).
- Final scope and unchanged-tree evidence: `check review-B-final-scope: 0 implementation/check-review-B-final-scope-1792580188695-1013223.log`.

## Test-Change trailers

Applied the path rule from `/home/ivan/Work/infra/akrogon/src/test-files.ts` to base..HEAD.

- `b64822ed63495141250851f36416b48e3f0880e8`: `Test-Change: .claude/skills/dev-render-satellite/test/viewport-fit.test.ts filler paragraphs 9->20; criterion-3 table must start below the 1440x900 first viewport (real output: top 652 then 860)`. Accepted: criterion 3 explicitly requires the table below the first viewport. This changes fixture placement without relaxing the assertions, and the green run follows the correction.
- `4bbd6c5183310f1e41f4d0c2d8b6e4b8ebf4d037`: `Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.7.json generated by scripts/freeze-renderer.ts --record for frozen renderer 1.8.7 (design release fork: generated, never hand-edited)`. Accepted: the locked release design authorizes this generated new expectation file, and the retained freeze and reproduction logs support it. The commit itself has no tree change.

No existing base test or expectation was removed or weakened. No proof-command correction was made. No operator actions or deferred Nits remain.

## check.repair — 2026-10-21

Read both initial reviews, the brief, locked design, plan, implementation report and current check-issue instructions. Head remains `4bbd6c5183310f1e41f4d0c2d8b6e4b8ebf4d037`, with no tracked or untracked worktree changes. Both Fixes require test expectation corrections, which the check.repair rules explicitly assign to A. No product repair, missing proof machinery or operator action remains for B in this pass.

Evidence read back with `akrogon log`:

- `check repair-B-handoff-scope: 0 implementation/check-repair-B-handoff-scope-1792580237246-1017779.log`: unchanged reviewed head and clean worktree; favicon fixture still pins 1.8.4, and the logo assertion still compares only the two new-renderer viewport heights.
- `check render-satellite-suite: 1 implementation/check-render-satellite-suite-1792580115690-981636.log`: A's recorded run has 173 passes and one failure, the named exhausted-upgrade case expecting `FAVICON_MARKS_EXHAUSTED` but receiving `VARIANT_SPREAD_EXHAUSTED`. The renderer version bump is a plausible direct cause, so this is not an unrelated-red retry or known-red case.

### Handed to A

- Review A F1: correct `favicon-e2e.test.ts`'s exhausted-upgrade `to_version` from 1.8.4 to 1.8.7, preserving the expected favicon-exhaustion result and no-write assertions. Exception: correction of an existing test fixture/expectation. Cite the renderer bump in its `Test-Change:` trailer, and rerun the reproducing suite after the change.
- Review B F1: complete criterion 4's base-logo proof using the existing Playwright runner, `launchTestBrowser`, `renderPage` and generated stylesheet. Capture decoded base logo heights for every header variant at 360x800 and 1440x900, compare the current renderer against them, demonstrate a deliberate height change fails, and rerun the planned viewport-fit command. Exceptions: correction of a test expectation and missing baseline capture supported by existing machinery.

No code changes or commits were made in check.repair. Tests were not repeated because all required changes are handed to A; current proof and configured verification must follow A's repairs. Requested next phase: `check.fix`.

## Re-check after check.fix — 2026-10-21

Prior reviewed base: `152ea7a238e5d74030a37004d12947e836ae030e`
Prior reviewed head: `4bbd6c5183310f1e41f4d0c2d8b6e4b8ebf4d037`
Handed-off base: `152ea7a238e5d74030a37004d12947e836ae030e`
Reviewed repaired head: `ada0cca4ae072fdca29ed08de9f83f35d4248d2d`
Verdict: **ready**

Computed `git range-diff` between the recorded old and handed-off ranges. All five prior commits are unchanged; only `82b85b9e1` and `ada0cca4a` were added. Reviewed those two repair commits only. Worktree is clean. Evidence: `check review-B-repair-diff: 0 implementation/check-review-B-repair-diff-1792580450443-1234889.log`, read back with `akrogon log`.

- Review A F1 resolved: `82b85b9e1` changes only the exhausted-upgrade fixture's target from 1.8.4 to 1.8.7. Favicon-exhaustion and artifact/ledger preservation assertions remain intact. Read-back evidence: `check render-satellite-suite: 0 implementation/check-render-satellite-suite-1792580319930-1075395.log` shows the formerly failing named case passing, 174 passes and zero failures. That run follows the favicon test's last change. The later logo assertion change is independently covered by the final viewport run below.
- Review B F1 resolved: `ada0cca4a` adds base heights of 32px for brand-left/brand-center and 20px for nav-minimal. Existing viewport equality remains, and the new assertion compares against the base, proving both viewports match it. The report records the base Chromium measurements at both viewports. Independently checked the base stylesheet's 2rem and 1.25rem declarations and confirmed renderer source and frozen outputs are unchanged by repair: `check review-B-repair-baseline: 0 implementation/check-review-B-repair-baseline-1792580472889-1239051.log`, read back.
- Read-back deliberate-break evidence: `check logo-deliberate-break: 1 implementation/check-logo-deliberate-break-1792580362100-1176236.log` fails the new assertion with actual 48px versus base 32px. This expected red is the planned proof, not a failed configured check.
- Read-back final planned proof: `check criterion-viewport-fit: 0 implementation/check-criterion-viewport-fit-1792580369145-1180961.log` has 12 passes, zero failures and 127 assertions after the final test edit. It exercises all viewport criteria, including the corrected logo assertion. The report's earlier carry-forward paragraph is superseded by its check.fix evidence for this changed test.
- Read-back configured verification on repaired head: `verify cheap: 0 implementation/check-cheap-1792580407346-1187955.log`. All configured commands complete. No runner, helper, fixture dependency, lockfile or product source changed after these proofs. Existing frozen-renderer reproduction evidence remains applicable. No unnecessary repeat checks or merge checks were run.

### Repair Test-Change trailers

- `82b85b9e1`: `.claude/skills/dev-render-satellite/test/favicon-e2e.test.ts to_version 1.8.4 -> 1.8.7; the exhausted-upgrade pin tracks the current default renderer (same repin as b487df369 for 1.8.0), the leaf's version bump made 1.8.4 a real cross-version upgrade halting VARIANT_SPREAD_EXHAUSTED`. Accepted against review A F1 and the actual renderer bump. It restores the original test scenario without weakening its result assertions.
- `ada0cca4a`: `.claude/skills/dev-render-satellite/test/viewport-fit.test.ts adds BASE_LOGO_HEIGHT_PX (32px brand-left/brand-center, 20px nav-minimal, measured on base 152ea7a23 in headless Chromium); review-B F1: viewport-only equality could not catch a uniform logo height change, deliberate 3rem break turns it red (check logo-deliberate-break: 1)`. Accepted against brief criterion 4, recorded base measurements, independently inspected base rules and the retained red/green proof.

No new defects introduced by repair, open Fixes, operator actions or reusable Nits held by B. No documented behavior changed in this repair. No proof-command corrections or merge-failure handoff apply. Requested next phase: `merge`.

## Merge attempt d996871a-8547-4e43-a596-488b70211709 — 2026-10-21

Prior reviewed base/head: `152ea7a238e5d74030a37004d12947e836ae030e` / `ada0cca4ae072fdca29ed08de9f83f35d4248d2d`.
Applied rebase target: `f666599e0fe100e9dd9739be80b88aa78318d244`.
Rebased and tested head: `4be8cb1b60d7142bb02df31d3e5dce5cbef07f53`.

The command applied the rebase. B fetched nothing, rebased nothing, and changed no code. Computed `git range-diff` from the prior range onto target..top: all seven commits are equivalent, with no conflict resolutions or extra changes. Worktree clean. Evidence read back: `check merge-B-red-context: 0 implementation/check-merge-B-red-context-1792580945757-1595498.log`.

### Red run and unchanged retry

The command's run `a4b4e3b3-829f-4de8-8237-5c00e0bb61ea` was red. Retained command log: `implementation/check-verify-1792580919794-1409964.log`, read using `akrogon log`.

Configured failing command, including its arguments:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

The actual red is `hooks:selftest`, `.claude/hooks/tests/phase-capture.test.ts:62`: scratch-consumer `bun install --frozen-lockfile` fails in ffmpeg-static's install script with `invalid distance code`, `Z_DATA_ERROR`, exit 1. The aggregate `framework:verify:core` and `framework:verify` exit 1. There is no changed hook test, Astro source, dependency manifest, lockfile or verification runner in the leaf's diff, and no plausible cause in its renderer-only changes.

B ran the required unchanged-head retry: `akrogon verify --attempt d996871a-8547-4e43-a596-488b70211709`. It returned exit 0 and `verify merge 4be8cb1b60d7142bb02df31d3e5dce5cbef07f53: green`. Read-back evidence: `verify verify: 0 implementation/check-verify-1792581156322-1596420.log`. Cheap and core stages both exit 0. The phase-capture cases pass, hooks report 4486 passes / zero failures, and the satellite suite reports 174 passes / zero failures. Disposition: **inconsistent**, permitted to proceed under the unchanged green retry rule.

The remote-image log's `[FAIL] no network attempts during build: CONNECT cdn.shopify.com:443` is expected negative-control output, not the red cause: `proxy-control.js` deliberately injects a fetch, asserts the child exits 1, prints `attempted fetch rejected`, and then the ordinary remote-image run passes. B initially misread this output, checked its caller, and corrected the judgment before any phase or code change. An unnecessary `akrogon verify --attempt d996871a-8547-4e43-a596-488b70211709 --known-red` returned the existing green receipt `485f1893-06f1-4378-942c-1d0dd6d3118a` for tree `e26a5f6fae7db7e2cf4e745ca9bb65be76386bc0`; it did not run a base proof and is not cited as one. The known-red route is unnecessary because the actual failure cleared on the unchanged retry.

No mechanical repairs, test expectation changes or operator actions were needed. Completion owner context gathered from `issues/open/satellite-page-fit/ISSUE.md` and its sole leaf brief. Already-built consumer sites still require an explicit renderer upgrade.
