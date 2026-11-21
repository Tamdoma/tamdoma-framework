# Seed decision #776: Kit motion observer measures in-view before web fonts load, so first-paint flakes FIRST_PAINT_HIDDEN and font-shifted reveal items stay hidden until scroll

## Question

Tamdoma/tamdoma-framework#776, `## Operator decision (Ivan Juras, 2026-11-20)`

## Findings

Account check 2026-11-20T20:30Z, pull start 2026-11-20T18:17:13Z (recorded in issues/chart/verify-red-tests/CHART.md `## Autopilot`):
- author ivanjuras: `permission` admin; `lastEditedAt` null; `userContentEdits.totalCount` 0, so no body editor and no edit at or after the pull start.
- Commands: `gh api graphql -f query='query{repository(owner:"Tamdoma",name:"tamdoma-framework"){issue(number:776){author{login} lastEditedAt userContentEdits(first:50){totalCount nodes{editor{login} editedAt}}}}}'`, then `gh api repos/Tamdoma/tamdoma-framework/collaborators/ivanjuras/permission --jq .permission`. Mirror `issues/seeds/776-kit-motion-observer-measures-in-view.md` matches its INTAKE.md copy.

## Taken

## Operator decision (Ivan Juras, 2026-11-20)

The consulted fix below is the solution (AGY Neon and Claude Fable 5.2 high consulted, both agreed on D1 to D3).

- D1. The kit motion observer (`.claude/skills/dev-build-astro/kit/pattern-motion-observer.js`) arms only after web fonts settle. `initMotion()` keeps the reduced-motion branch synchronous, then runs the measure-and-arm loop (now `armMotion()`) in `document.fonts.ready.then(...)` and returns that promise. There is no synchronous fast path on `document.fonts.status`, because the status can read `loaded` before any layout has started the font loads. Until arming runs, every element stays visible, so arming only hides elements that are off-screen in the final layout.
- D2. A teardown cancels a pending arm. `teardownMotion()` increments an `initSeq` counter, and the deferred callback arms only when its counter still matches, so `pagehide` or a second init cannot arm a torn-down page.
- D3. The IntersectionObserver uses default options. The old `rootMargin: '0px 0px -10% 0px', threshold: 0.1` left an armed element in the bottom 10% of the viewport hidden until scroll, and never revealed an element taller than ten viewports.
- D4. The first-paint gate (`scripts/verify-first-paint.js`) is deterministic. Pass A holds font responses until the page's DOMContentLoaded, so page scripts always run before the font swap (the cold-cache order), then awaits `document.fonts.ready` before the read. An observer that measures before fonts settle now fails every run instead of only when fonts lose a race.
- D5. Copies follow the kit. The pinned copy `test/mpa-navigation/src/scripts/motion-observer.js` is byte-identical. The dev-build-astro `init-failure` runtime fixture awaits `initMotion()`, and the shared runner waits for its result. The `dev-create-pitch` kit is a separate file with no in-view check and is unchanged.

Verification:
- `validators:verify-motion-vocabulary-fixtures` PASS (66 corpus, 9 drift), so the kit shape check accepts the new code.
- `test:mpa-navigation` ok and `test:sb-hero-first-paint` 23 PASS.
- dev-build-astro and dev-create-pitch motion-runtime fixtures all PASS.
- `hooks:verify` exit 0 (5499 pass, 0 fail).
- On Buffalo Exterminators, the new gate against the old site copy failed 6 findings on `/locations`, `/commercial-pest-control/restaurants-hospitality` and `/commercial-pest-control/schools-public-facilities` (1440x900). The old gate found 1 finding on one run, and 0 on the next.
- After the site copy was updated through dev-build-astro apply-change (handoff ca6b3746), the rebuild (handoff 475d7179) passed all 19 gates, first-paint included, at 134 routes x 2 viewports.

Not in scope: older client sites keep their one-time copy of the observer (`libraries/motion-mount-guide.md:8`), and `verify-motion-coverage.js` checks the contract only, so their stale copies now fail first-paint until re-copied. There is no runtime fixture with a delayed web font yet. The gate change on a real site is the proof.

Done when: first-paint gives the same result on every run for the same build, and a reveal item that the font swap moves into the first viewport is visible at first paint.

seed decision from Tamdoma/tamdoma-framework#776, taken at import on 2026-11-20, not asked, decided by ivanjuras
