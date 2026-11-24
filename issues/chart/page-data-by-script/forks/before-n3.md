# What is handed before N3

## Question

Q1. The 2026-11-24 recheck (slots/leaves-recheck-B.md, -C.md) shows that the three leaves planned for handoff before N3 cannot land as drafted. Derived typed-prop data with no `blocks[]` fails the blocking `composition-coverage` gate, reads empty through the kit reader and breaks Selected-page rewrite and the extraction phase (B F1, F2, F4, F5; C 1, 2). page-data-derivation alone turns `hooks:selftest` red, because four tests feed its output to `verify-composition-coverage.js` and `check-extracted-entries.js`, which require `blocks[]` (B F6, C 5). What is handed before the operator's N3 verification?

- (a) Nothing. The chart waits on N3 with the findings recorded, and all six drafts are reworked together against main when N3 clears.
- (b) page-data-derivation only, widened to own the readers its output feeds (`verify-composition-coverage.js`, `check-extracted-entries.js`, the four selftests) so it lands green. No walk calls it until the rest lands.
- (c) page-data-derivation and custom-and-status-page-data, widened as in (b).

### Carries

- Locks: forks/seed-806.md (the walk's reader becomes canonical after N3), seed-826.md and seed-834.md and seed-835.md ("removing or simplifying a step rather than adding another check"), seed-837.md, forks/page-data-design.md `## Taken` and its corrections.
- Signposts: forks/signposts-2026-11-23.md (1a one home, 3a one executable contract, 5a test outflow).
- N3 pending since 2026-11-22 (forks/signposts-2026-11-23.md `## Needs`).

## Findings

Merged from the recheck returns, which B and C wrote without A's view (slots/leaves-recheck-B.md, -C.md, 2026-11-24, main cd021adb3d):

- Do not hand page-data-build-entry before the reader and guidance switch (B D1; C 1, "keeps page-data-build-entry behind the reader + guidance switch").
- page-data-derivation cannot pass verify alone. Either it takes the two readers in or it states an output they accept (B D2; C 5).
- Drafts need rework the implementer cannot do alone: snapshot members (`family-membership.ts check` exits 1 with `WIREFRAME_PATH_INVALID` on Buffalo unless the compositions `manifest.yaml` is left out, B F7, C 6), source of each prop's kind (B F8), source of the #837 body rule (B F9, C 9), `parseRef` already lives in `_shared/libraries/binding-resolution` (B F10), status pages are in no member set and "planned" has no source (B F12, C 8), `STATUS_COPY` narrowing strands form sites before build-entry (B F13), `rewriteDataFiles` also rewrites `shared/site-chrome.json` (B F14, C 3), `media-asset-integration` and `team-data-integration` also write page data (B F15, C 4), deploy and handover build stored data (B F16), the satellite adapter needs image-prop-wiring Step 5 (C 4), check-review-edit.ts changed under review-edit-guards (B F11, C 7), and 5a deletions per leaf (B T1-T5, C 10).
- A: (a). Option (b) makes coverage and the extracted-entry checker accept two data shapes for as long as N3 waits, and adds a script that no walk runs. That is a second path and stored work with no outflow, which signposts 1a, 3a and 5a remove. Main moved 251 commits in two days, so rework done now would need another recheck at N3. The real constraint is N3, an operator action. Cost: thin-and-geo-templates' canonical-list-binding and one-home-per-fact's h1-from-seo-plan keep waiting.

Rebuttals (slots/before-n3-rebuttal-B.md, -C.md): both agree that no code is handed before N3 and that (b) and (c) are worse.
- B R1, correction to the question: F5 reports zero units and unobserved zero-batch behaviour, not an observed break. Only the template lane of `verify-composition-coverage.js` is shown to require `blocks[]`; `check-extracted-entries.js` on data without `blocks` is unobserved.
- C 1, correction: five selftests break, not four (`extract-template-family-spine`, `heading-only-extraction`, `reader-consistency`, `template-shared-source`, `media-intake-spine`). Three fail on their own: two byte compares against `blocks[]`-shape goldens, and `media-intake-spine` runs the extractor on sections with no binding or shape. `check-extracted-entries.js` imports `splitTitleDescription`.
- C 2, rework items the merged notes dropped: the offer `--landing-census` / `--offer-slug` interface (the derivation takes `--writer-manifest <file>`, landing copy has none on disk); `StatusPanel.astro` reads `meta`, `hero`, `block` and `home`, and `generate-status-pages.mjs` skips the page (`STATUS_PROP_UNSATISFIED`) when `meta` is absent; `phases/rebuild.md` takes `project_path` alone, so redirect-only rebuilds cannot derive; `build-verify.md` and `whole-skill-default.md` build calls; the snapshot page list (Q7 omits `contact`, `services`, `locations`, `commercial-pest-control`, `terms`) and the Buffalo working-tree path (`/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators`).
- B R2: the design questions F8, F9, F10, F12, F14 and F15 have no answer in the taken design and do not depend on N3; `git rev-list --count 154753429c..HEAD` is 0 for every file they rest on. Churn sits in `family-membership.ts`, `check-review-edit.ts` and `parallel.md`. The walk's reader can be read today at Buffalo `website/src/utils/section-content.ts`. Settle them now and recheck only the churned files at N3.
- B R3: `h1-from-seo-plan` waits under every option; only `canonical-list-binding` differs.

## Taken

A's pick under autopilot, 2026-11-24: (a) for code, with B's R2. No leaf is handed before N3. The open design questions are settled in this chart now, as forks/derivation-inputs.md, and the drafts are reworked against them, so the handoff follows N3 with a recheck of the churned files (`family-membership.ts`, `check-review-edit.ts`, `parallel.md`) only.

Reason (signposts 1a, 3a, 5a and the constraint view of 9a): option (b) or (c) keeps two data shapes accepted by the gate for as long as N3 waits and adds a script no walk runs, a second path and a stock with no outflow. N3 is the constraint, so work that shortens the path after it (settling forks now) is done now, and work that would need redoing after it (code) waits.

Rejected: (b) and (c), for the reason above and C 1's wider red scope. Dissent: none standing. B's R1 and C's corrections are recorded above.

Gives up: canonical-list-binding (thin-and-geo-templates) keeps waiting on page-data-derivation.
