# Leaf review, slot B

Read 2026-11-23 at HEAD `cd021adb3d`. `FW/` = `.claude/skills/`, `LIB/` = `FW/_shared/libraries/`.

## header-fit-at-save

- H1. `state.yaml` `sources: #863` is wrong. Taken 4c says "#863 stays open for that part" (site 4). `chart-issues/assets/shapes.md` (the paragraphs before `## Preflight and validation`) says a leaf's `sources` identity is closed by completion, and "A partial match stays open and is shown with its uncovered part". Consequence: completing the leaf closes #863 and the site 4 defect loses its record. Fix: `sources: []`, with #863 shown as a partial match.

- H2. The brief says the measure runs "last, only when every other rule passed" and inside `pinnedRendererViolations`. At HEAD `check-site-design.ts` awaits `pinnedRendererViolations(siteRoot)` before `validateSitePackage`. Only its violations are pushed last. The function has no knowledge of the other rules. Consequence: built as written, the browser launches on a package the static rules refuse. The design's Open line covers the scratch delete and the file name only. Fix: an `Open for the plan:` on how the pinned pass learns the live rules passed (the call moves, or it takes the result).

- H3. The design gives the width list "a new `_shared/libraries/` home", imported by the capture library. `MEASUREMENT_SOURCE_FILES` in `LIB/satellite-site-capture.ts` hashes three files: `page-measure.mjs`, `satellite-site-capture.ts` and `prepare-rendered-review.ts`. Consequence: a later width edit in the new file changes what is captured and leaves `measurement_hash` equal, so stored captures read as current. Fix: export the list from `satellite-site-capture.ts`, or add the new file to the hashed list. The second form also touches `FW/test-audit-satellite-network/test/run-fixtures.ts`, which copies the hashed sources through `SATELLITE_MEASUREMENT_SOURCE_DIR`. Neither is named.

- H4. A browser-launch refusal reaches a design session that cannot fix it. `site-design.md` and `site-design-repair.md` `## Final gate` both say "fix every printed violation until exit 0". No satellite walk step installs Chromium. `attemptLaunch` in `LIB/page-measure.mjs` throws `BrowserUnavailableError` with "run `bun playwright install chromium`". Consequence: on a host without a browser, up to 5 paid design sessions each meet a refusal they cannot resolve. Criterion 5 passes while this happens. Fix: an `Open for the plan:` on what the session does with this refusal and whether `design-prep.ts` checks for the browser before it emits units. Both `## Final gate` texts describe what the run does and are missing from owned surfaces.

- H5. Criterion 4's clause "`record-homepage-chain.ts` runs its design check without the stub" is true at HEAD. `recordAttempt` deletes the stub at its start and calls `npmInstallChromium` before the design session. The recorder has no design check of its own (grep for `check-site-design`, 0 hits). The check runs in the session's Final gate. Consequence: the clause proves nothing and the owned surface invites an edit to a paid recorder. Fix: drop the clause and the file, or state "no edit".

- H6. The stub list names spawn helpers only. `check-site-design.test.ts` calls `pinnedRendererViolations(siteRoot, skillDir)` in process. Consequence: with the measure inside that function, this call launches a browser in the 70 s lane unless the test sets the stub in its own env. Fix: add in-process callers to the Open line.

- H7. Owned surfaces miss `FW/test-audit-satellite-network/test/verify-rendered-review.test.ts`. It imports `measuredStateFailures` by name from the script the function leaves. Consequence: the move breaks that file outside ownership.

## photos-render-as-supplied

- P1. Criterion 3 says "`opacity` is untouched. Proof: own tests". The rule never names `opacity`, so the case passes before the leaf. Under 5a it is a test that proves nothing. Fix: drop the clause. Criterion 8 already states `opacity` as a gap.

- P2. The brief makes one source list serve two rules. `checkPackageCssContent` reports an unparseable source as `SITE_PACKAGE_CSS_CONTENT: ... CSS cannot be parsed` inside its own loop. Consequence: with a second walk over the same list, one broken stylesheet is either reported twice under two rule names or skipped silently by the photo rule. Fix: an `Open for the plan:` saying the parse happens once and which rule reports the failure.

- P3. The design's Open line lets the plan decide how `initial`, `unset` and `revert` are judged. Taken 2a already decides: `filter` "passes only `none` or a list of `drop-shadow()`". Consequence: a plan that passes them drifts from Taken. Fix: remove them from the Open line, or state they refuse.
