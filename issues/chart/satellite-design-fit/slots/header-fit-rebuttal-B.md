# header-fit rebuttal, slot B

Read 2026-11-23 at HEAD `cd021adb3d`. `FW/` = `.claude/skills/`.

## Corrections

- R1. My own note was wrong. I wrote that `run-fixture-network.ts` already sets the stub. It sets `SATELLITE_REVIEW_CAPTURE_STUB` only around `prepareRenderedReview`. Its two `CHECK_SITE_DESIGN` spawns pass a separate `childEnv`. Consequence if built as merged: the fixture-network lane launches a browser per site check inside `cheap`, under the 75 s limit C names. Fix: every CLI spawn helper sets the stub.
- R2. The merge's Q2 says "from one exported list (A,B,C)". C's position is a list in the new module while the capture library keeps its own literals. That is two lists, so the line should read (A,B).
- R3. Recapture cost, which I left unchecked. A recapture rewrites the capture manifest. `FW/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md` step 3 calls a review fresh only when its recorded capture manifest hash matches the bytes on disk. So a recapture makes the site's review stale (`SITE_REVIEW_STALE`, `PEER_REVIEW_STALE` in `verify-rendered-review.ts`), and the re-review is a paid session. My Q2 pick costs paid re-reviews for any network that re-enters review.

## Where slots differ

### 1. Width list home: I hold one home now

Reason: C's shape is two lists with no leaf that owns joining them. The phone or desktop split already exists twice (`job.width < 1024` in `captureSitePages`, `width >= 1024` in `measuredStateFailures`). A new module makes a third.

Consequence if built as C: the review gains or moves a width, the save keeps the old set, and "fits at save" stops meaning "fits at review".

On R3's cost: it is not extra in practice. The three measurement sources changed in 34 commits in 30 days, so any consumer update already carries a hash change. If the door wants zero recapture, the form is a stated exclusion with a named owner leaf.

### 2. Seam name: I hold the existing stub

Reason: one switch for one fact, "this process has no browser". With a second name, every harness that runs both paths sets two, and one missed name either launches browsers in the suite or measures at save while the review is stubbed.

Against `--no-browser` specifically: the flag would sit in the CLI usage text a design session reads. A session whose header fails can add it and pass. An env name is not in the Final gate command.

### 3. Proof location: I change my position

C is right that a CLI run without the stub is needed. Under the stub every CLI test skips the measure, so my library-level case cannot see a CLI that never calls it. This is past merge mistake 2.

Final position: one unstubbed CLI run on the #863-shaped package, asserting exit 1 and a `SITE_PACKAGE_HEADER_FIT` line at 360. One launch.

- Drop my `package-desktop-nav.test.ts` case. That file runs in `test:render-satellite` with a 30 s limit, too tight for a frozen bundle spawn plus a browser launch (past merge mistake 1).
- Drop C's library cases on a shared browser. The pass side is already proven by the judge cases on measured JSON (`test/verify-rendered-review.test.ts`, "measuredStateFailures returns the rubric's failure per shared case") and by A's probe.
- It belongs in the 70 s lane (`test:homepage-design`, which runs `check-site-design.test.ts`).

Consequence if built as merged from my note: the CLI wiring is unproven and a later refactor can drop the call with every test green.

### 4. Site 4: I hold the measure-field leaf. I reject the renderer CSS removal

Evidence against the removal:

- `FW/dev-render-satellite/templates/styles.ts` gives `overflow-wrap: anywhere` to the whole `.text-role-heading` and `.text-role-body` roles. Removing it from the role makes every long heading word overflow at 360 instead of breaking.
- The renderer has no brand hook to narrow it. Chrome-side `{{site.name}}` prints plain text (`expandPackageBindings`), and the measure defines the brand as every header text node outside the menu.
- It is renderer CSS, so it needs a new renderer version and frozen bundle and reaches only sites pinned to it.
- A package can set `word-break` itself. Site 4's cause is unknown, because the consumer repo is not on this host.

Consequence if built: a break becomes an overflow on some sites, others still break, and no sensor is added.

## Q4, final position

Own leaf: a brand word-split count in `page-measure.mjs` through the existing `labelLines` walk, judged in the shared function. It makes the 84 committed phone measures stale and needs a paid re-record, so it is cut under N5. Until it lands, the `header-fit-at-save` leaf states that a mid-word brand break is unproven at save and stays with the review. Reason: only a measure tells a break from a wrap.

## C's `menu-open` question

No. `captureMenuOpen` needs clicks and a JS-off context. It stays review-only and stated as unproven at save.
