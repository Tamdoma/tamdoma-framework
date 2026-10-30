# Map rebuttal, slot C (disagreements only)

## X1. #478 is not an open A/B/C difference. B is right and my map was wrong.

Merged leaves #478 as "(B,C differ)". Source resolves it: `generate-sitemap.ts:492` states update cycles take the recorded slug through `input.contact_slug`, `:652` uses it, and the `:672` `titleize` fallback then titles a recorded `contactus` as "Contactus" (tier: HEAD source read, 2026-10-29). So the exact reported case is still live on the update path for existing networks, not fixed.

Write instead: #478 live. My D12 pick (reject hyphenless slugs at pool build) is also insufficient on its own, because recorded slugs never pass pool build again. The leaf needs both: pool-build rejection for new slugs, and refusing the `titleize` fallback for a hyphenless compound slug so a recorded slug demands an explicit title instead of inventing one.

## X2. The #495 "red after the commit" note is not recurrence evidence.

Merged records A's point that a flaky log shows a red at 01:07Z after `8f093c9246`'s author time. That commit's author time is 2026-10-29T01:54:58+01:00 (00:54Z) and its committer time is 01:08:13Z (tier: `git show` on HEAD, 2026-10-29). A red at 01:07Z precedes the commit landing, so it cannot show the landed fix failing.

Write instead: no post-landing recurrence is evidenced in the merged map. Keep only "loaded full-verify recurrence unproven".

## X3. Composition checks 16 and 18 are not duplicates of coverage, so A's delete-them fork loses real invariants.

Merged lists A's pick: delete checks 16/18 in favour of one route-aware coverage. The file headers state different jobs: check 16 verifies section order and coverage parity against the composition map, check 18 verifies every CUSTOM composition has a dedicated `.astro` page file and is not served by a dynamic `[slug]` route, named a hard architectural invariant (tier: HEAD source read, `composition-checks.js` check 16 and check 18 headers, 2026-10-29). A route-aware coverage check states neither the order rule nor the no-dynamic-route rule.

Write instead: keep 16, 17 and 18, and fix only how they resolve a composition to its page, through the composition's declared fields (B and C's pick). Deleting the checks is not removing duplication. It is removing coverage.

## X4. "Bounded design judgment" for #475 keeps the sensor that already failed.

Merged lists B's pick: bounded design judgment, no deterministic uniqueness for short chrome labels. That is the current state, and it produced the report: five sites labelled "About" were caught by an operator reviewing finished sites, not by any writer-time check (tier: seed #475, unverified intake, operator review of sbb-scarsdale-ny-2026-q4). A per-site writer cannot judge cross-site sameness it cannot see. No new machinery is needed either: `dedupe-chrome.ts:21` already performs the deterministic cross-site comparison and only the under-4-words exemption excludes labels.

Write instead: extend that existing comparison to `nav_labels` and `menu_label` values regardless of word count (C's pick), with an explicit allowlist only if the operator names one.

## X5. Run-environment evidence alone does not break the #482 loop.

Merged lists B's pick: compressed serving plus run-environment evidence, no load threshold. The seed's measured spread is one build scoring 52, 71 and 81 in a blocking gate against 85 on a quiet machine (tier: seed #482, unverified intake with named gate runs, about 2026-10-28). Attaching load evidence to a score that still blocks leaves the false block and the retry loop exactly as they are. It only documents them.

Write instead: compressed serving, plus an invalid-environment verdict that is not a score and does not block as a site defect. The threshold value is a leaf detail. Refusing to have one is the part that keeps the defect.

## X6. #494 does not earn its own chart, and the listed order puts it ahead of work that blocks consumers.

Merged makes test-reliability chart 4 of 7, ordered before satellite-package-seams. #494 is a one-line `cwd` fix already proven in scratch (tier: B probe recorded in the merged map, 2026-10-29: four-file invocation 20 pass/1 fail, 21/0 with the fix), and the standard suite is green without it (tier: seed #494, `bun run test:render-satellite` 196/196). Chart 5's freeze leaf must run that same renderer release suite as its proof, so a separate chart pays full lifecycle cost and duplicate proof for one line in the same skill's test directory. Ordering it fourth also ranks it above #480, which halts every fresh 1.12.1 site at photo-gate (tier: seed #480).

Write instead: six charts. Fold #494 into satellite-package-seams as a criterion of the freeze leaf, keep #495 recorded there or in hook-budget's records, and order satellite-package-seams immediately after phase-validity.
