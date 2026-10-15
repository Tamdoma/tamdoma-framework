# Brief: nav-proof

## What
The navigation and chrome e2e runs in dev-render-satellite check navigation behavior with focused browser measurements instead of a full production page audit of every site, and render each fixture site once instead of twice.

- `site-nav-e2e-run.ts` stage 6 runs `captureSite` on all ten sites (`site-nav-e2e-run.ts:550-560`). Each default capture also computes fonts, up to 20 Tab steps, contrast, motion, structure, reduced-motion and JS-off data (`.claude/skills/_shared/libraries/page-measure.mjs:653-697`), and every page-measure operation spawns a `blepsis` process (`page-measure.mjs:313-328`). The stage then reads only five facts: menu open at 390 px, header fit at 1440 and 1024 px, pinned header after scroll, anchor clearance, home overflow at 1440 px (`site-nav-e2e-run.ts:585-614`).
- `site-nav-e2e-run.ts:479,527`, `chrome-copy-e2e-run.ts:455,503` and `contact-page-e2e.test.ts:275,291` render the network or the affected sites twice.

## Why
`test:render-satellite` is the largest CPU lane: 662 CPU-s in 79 s wall on an idle host (8 cores busy). `site-nav-e2e.test.ts` alone uses 544 of those CPU-s. Three concurrent verifies made this lane alone want about 25 cores.

## Done-criteria
1. The site-nav run still turns red for each navigation property it checks today (menu opens at 390 px, header fits on one row at 1440 px and collapses at 1024 px, pinned header visible after scroll only when the plan says pinned, pinned header never covers an anchor target, no horizontal overflow on the home page at 1440 px, the JS and no-JS Playwright interactions), shown by one deliberate break per property in the rendered fixture, reverted after.
2. Every header variant value the fixture plan assigns (`header_nav`, `header_behaviour`, `mobile_menu`) is still measured in a real browser at least once.
3. Target selection, untouched-peer byte stability and rerender stability still fail on their break: rendering a site outside the requested set, rewriting an untouched peer, or a rerender of an unchanged site producing different bytes.
4. Each fixture site is rendered once per run, plus only the rerenders criterion 3 needs.
5. `site-nav-e2e.test.ts`, `chrome-copy-e2e.test.ts` and `contact-page-e2e.test.ts` together use at most 200 CPU-s (baseline 567 CPU-s), measured with bash `time`.
