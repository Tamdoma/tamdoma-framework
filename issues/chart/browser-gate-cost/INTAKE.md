# Intake: browser-gate-cost

## Scope

Chart 5 of 14 in the 2026-11-20 full-autopilot session (signposts Taken 1 in forks/signposts.md, original in issues/chart/verify-red-tests). Seeds #757, #759, #776, #793: browser-gate cost (first-paint gate timeout, lighthouse floor sampling, kit motion observer, first-paint reruns per repair round). Carried from repair-loop-closure (door record, not operator words): this chart owns one re-record leaf for `.claude/hooks/tests/fixtures/finished-site-review/recordings/`, blocked by framework leaves `page-unit-from-page-map` and `upstream-findings-to-operator` and its own #793 leaf (issues/chart/repair-loop-closure/forks/rerecord-placement.md, Off route). Seed-decision forks (#776 and #793 mirrors hold `## Operator decision` headings) are written by fresh A at import after the account check.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#757
- GitHub: Tamdoma/tamdoma-framework#759
- GitHub: Tamdoma/tamdoma-framework#776
- GitHub: Tamdoma/tamdoma-framework#793
- Operator: door message 2026-11-20 (A's terminal t1xr, /chart-issues args)

## Source: Tamdoma/tamdoma-framework#757

# first-paint gate is killed by its fixed 110 s timeout and recorded FAIL on a 195-route site, while the direct run passes in 795 s

Source: Tamdoma/tamdoma-framework#757
URL: https://github.com/Tamdoma/tamdoma-framework/issues/757

Origin repo: Tamdoma/korvat

Unverified intake.

## Decisions (lead agent, delegated by Ivan Juras, 2026-11-20)

Seen again on Buffalo Exterminators (134 routes): page-assembly finalize recorded first-paint as FAIL twice, while a direct run passed in 10m10s. Applied locally there and verified:

1. **Run pairs in parallel, not only a larger budget.** `dev-build-astro/scripts/verify-first-paint.js` now checks route x viewport pairs 4 at a time (`PARALLEL_PAIRS = 4`) in the one browser. Each pair already used its own isolated contexts, so pairs are independent. A sentinel failure stops new pairs from starting. On the same 134-route dist the run went from 10m10s to 2m34s with the same result (`ok (134 routes x 2 viewports)`). All 23 `test/hero-first-paint/run.js` cases pass.
2. **The timeout becomes a hang guard.** The first-paint `timeout_ms` in `verification-gates.json` is now 600000 (10 minutes), the longest a single agent Bash call can wait. At about 2.3 s per pair and 4 at a time, that covers roughly 2,000 routes.
3. Rejected: sampling routes, because a hidden hero on an unsampled page would ship. Also rejected: scaling the timeout per route in the gate runner, because it adds a runner feature for one gate and still runs serially.

Not in scope: other gates' timeouts.

Done when: first-paint on a 195-route site finishes inside the gate runner and records PASS.

## Observation

The `first-paint` gate is recorded as FAIL with no output by `run-verification-gates.ts` and by the completion hook on a 195-route site. Run directly with the same arguments, `verify-first-paint.js` passes: `first-paint: ok (195 routes x 2 viewports)` after 795 s. Korvat, 2026-11-20, Linux. The gate's budget is a fixed 110 s, and the verifier checks every built HTML route at 2 viewports. So the timeout fires on any site above roughly 25 to 30 routes on this machine.

## Location

- `.claude/skills/dev-build-astro/verification-gates.json:330`: `"timeout_ms": 110000` for the first-paint gate.
- `.claude/hooks/infrastructure/verification-gates.ts:789-790`: a fixed per-gate timeout passed to `spawnSync`, with no scaling.
- `.claude/skills/dev-build-astro/scripts/verify-first-paint.js:32-33` (2 viewports) and around `:307` (`listHtmlFiles(distRoot)`, every route).

## Reproduction

Run `bun .claude/hooks/scripts/run-verification-gates.ts --handoff <page-assembly-finalize handoff>` on a site with about 200 built routes. first-paint is killed at 110 s. Running `node verify-first-paint.js <dist>` directly passes.

## Expected behavior

The gate's time budget covers its route count, for example scaled per route or with routes sampled, so a passing site is not recorded as failed.

## Urgency

Every ecommerce site with a full catalogue fails the blocking gate at finalize. Workaround: run it directly and have the operator accept the runner result as residue.

## Suspected cause

Agent view. The fixed `timeout_ms` assumes a small site. The verifier's work grows linearly with routes times viewports (two passes each).
Files read: the installed copies listed above in the consumer repo (not the destination source), and the consumer log `.spec/workspaces/website/logs/development/dev-build-astro/2026-11-20-korvat-development-page-assembly-finalize-r2.md` (Hook gate runner section).
Not inspected: per-route timing breakdown.
Related reports: Tamdoma/tamdoma-framework#488 (closed). That one was gates killed by the 8 s SubagentStop hook timeout, a different limit. Search: "first-paint timeout_ms", all states, limit 8.

## Source: Tamdoma/tamdoma-framework#759

# lighthouse-floor scores home plus the first four routes in alphabetical order, so product and category pages on an ecommerce site are never measured

Source: Tamdoma/tamdoma-framework#759
URL: https://github.com/Tamdoma/tamdoma-framework/issues/759

Origin repo: Tamdoma/korvat

Unverified intake.

## Observation

`lighthouse-floor` scores the home page plus the first four other routes in POSIX sort order. On an ecommerce site with 195 routes, those are `/blog/` and three `/brendovi/<brand>/` pages. Scores recorded: / 90, /blog/ 97, /brendovi/due-cigni/ 96, /brendovi/fox/ 96, /brendovi/hezhen/ 96 (Korvat, 2026-11-20, Linux). Product pages (`/proizvodi/…`, 150 routes) and category and shop pages sort later, so they are never measured. These are the heaviest pages on a shop (gallery, buy box, cart runtime).

## Location

- `.claude/skills/dev-build-astro/scripts/verify-lighthouse-floor.js:49-60`: `selectPages` sorts by relative path and takes `slice(0, PAGE_LIMIT - 1)`, with `PAGE_LIMIT = 5` (`:24-26`).
- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md:113`: "the home page plus up to four other built HTML routes". The selection rule is not stated.

## Reproduction

Run the gate on any site whose alphabetically first directories are light pages (blog, brands). Deterministic.

## Expected behavior

The sample covers the site's page types, for example one route per template family or archetype, so a slow product template cannot pass unmeasured.

## Urgency

This is a silent coverage gap, not a false failure: the gate passes while the product template is never scored. No workaround inside the gate. The operator has to run Lighthouse on a product page by hand.

## Suspected cause

Agent view. The selection is chosen by file name order, with no relation to page type, so the measured set depends on directory naming.
Files read: the installed copies above in the consumer repo (not the destination source), and the consumer log `.spec/workspaces/website/logs/development/dev-build-astro/2026-11-20-korvat-development-page-assembly-finalize-r2.md` (G12 row).
Not inspected: whether page-map or archetype data is available to the gate at run time.
Related reports: none found (Tamdoma/tamdoma-framework, "lighthouse-floor selectPages", all states, limit 8).

## Source: Tamdoma/tamdoma-framework#776

# Kit motion observer measures in-view before web fonts load, so first-paint flakes FIRST_PAINT_HIDDEN and font-shifted reveal items stay hidden until scroll

Source: Tamdoma/tamdoma-framework#776
URL: https://github.com/Tamdoma/tamdoma-framework/issues/776

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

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

## Observation

On Buffalo Exterminators (2026-11-20), the first-paint gate passed at build-verify (handoff 43d35f32). On the next rebuild (handoff 016a7701) it failed with `FIRST_PAINT_HIDDEN:/commercial-pest-control/schools-public-facilities:1440x900:...SECTION.band.bg-surface-mist > DIV.wrap > DIV.head-center > P:opacity:0 rule`. Run alone right after on the same build, it passed. The `<p data-animate>` sits at 832 to 891px in a 900px viewport once fonts load. A probe with font responses delayed 0, 300 or 800 ms left it armed at opacity 0 every time.

## Location

`.claude/skills/dev-build-astro/kit/pattern-motion-observer.js` (copied to each site's `src/scripts/motion-observer.js` and called from `BaseLayout.astro` at DOMContentLoaded), checked by `.claude/skills/dev-build-astro/scripts/verify-first-paint.js`.

## Reproduction

Build a site whose first band below the hero ends near the fold, then run first-paint several times. It fails when the fonts land after DOMContentLoaded. It fails every time when font responses are delayed.

## Expected behavior

Elements visible in the settled first viewport are never armed, and the gate gives the same verdict on every run.

## Urgency

Real visitors on a cold cache see an empty gap at the bottom of the first screen until they scroll, and the gate blocks build-verify at random. Workaround: rerun the gate.

## Suspected cause

Supported hypothesis (agent and both consultants): the kit decided "in view" once, at DOMContentLoaded, on the fallback-font layout. The font swap then moved armed elements into view, and the -10% bottom rootMargin kept the observer from revealing them. The gate read after `load`, and with 4 route/viewport pairs in parallel the font timing varied, so the same build passed or failed by chance.

Files read: `kit/pattern-motion-observer.js`, `kit/pattern-motion-styles.css`, `website/src/layouts/BaseLayout.astro`, `verify-first-paint.js`, `motion-runtime-fixtures.js`, `kit/fixtures/motion-runtime/init-failure.html`, `_shared/libraries/motion-vocabulary/index.js` and `scripts/verify-fixtures.ts`, `test/hero-first-paint/run.js`, `test/mpa-navigation/run.js`.

Related reports: none found. Searched Tamdoma/tamdoma-framework, all states, "first-paint flaky", "motion-observer fonts" and "FIRST_PAINT_HIDDEN" limit 6, and author @me since 2026-11-18 limit 30.

## Source: Tamdoma/tamdoma-framework#793

# Every repair round reruns first-paint, lighthouse-floor, text-contrast and site capture on all routes, so a one-page fix costs about 10 min of browser time and a full re-judgment

Source: Tamdoma/tamdoma-framework#793
URL: https://github.com/Tamdoma/tamdoma-framework/issues/793

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-20)

The four browser checks verify only the pages a change touched. Every other page reuses its stored pass. This is the operator's signed solution, built with both consultants (AGY Neon and Claude Fable 5.2) and proven on Buffalo Exterminators (134 routes). Astro `experimental.incrementalBuild` is rejected: the full build takes 2.5 s, and it is not the cost.

### What ships

1. Shared helper `.claude/skills/_shared/libraries/route-verdicts/index.cjs` (with `index.d.cts` and `route-verdicts.test.ts`).
   - Store: `<project>/node_modules/.cache/route-verdicts/v<STORE_VERSION>/<checker>.json`. Gate input hashing skips `node_modules`, so writing the store voids no gate run. A format change bumps `STORE_VERSION`, which is part of the path.
   - Key per route: sha256 over the route's HTML bytes, a hash of every non-HTML dist file (minus `.build-origin.json`, which carries `built_at`), a hash of `dependsOn` files and directories (the checker's code, the helper itself and design inputs), and the checker's settings (viewports, tool versions, schemes, stub flag).
   - The key is read once before the route is measured, so a page rebuilt mid-run reruns next time.
   - Only passes are stored. `save()` keeps only routes reused or passed in this run. Failed, unmeasured and deleted routes leave the store.
   - No change detection, no `build-origin.cjs` change and no `--routes` flag. A route reruns when its bytes or anything it depends on change.
2. `dev-build-astro/scripts/verify-first-paint.js` and `verify-lighthouse-floor.js` measure only non-reused routes and print `ran <n>, reused <n>` in the ok line. Exit codes and finding lines are unchanged. The Playwright version is resolved inside the existing `FIRST_PAINT_PLAYWRIGHT_MISSING` guard.
3. `test-verify/scripts/measure-text-contrast.ts` stores each passing route's element count and non-failing findings and merges them back, so the report still covers every route. It adds `ran_routes` and `reused_routes`. Composition attribution is part of the key.
4. Site capture (`_shared/libraries/finished-site-review/site-capture.ts`, `test-verify/scripts/run-site-capture.ts`):
   - The manifest gains `capture_id`, a sha over `build_id` and every capture's PNG and JSON hash. Each route gets `reused` and, when reused, `prior_review`.
   - A route is reused only when all of these hold:
     - Its key matches. The key includes the handoff's design inputs and `finished-site-review.md` itself.
     - The `site-review.json` beside the capture dir carries one of the route's stored capture ids.
     - That review lists the route `pass` with no finding on it, operator findings included.
     - The stored PNG and JSON still match their hashes on disk.
   - A carried route keeps both the reviewed id and the new one, so a reviewer that dies mid-round loses no reuse.
5. `test-verify/subroutines/verify/finished-site-review.md`:
   - Judge only `reused: false` routes.
   - Copy each `prior_review` entry into `site-review.json` as it is.
   - Write `capture_id` into `site-review.json`.
   - `coverage_basis` stays `scope=census` and adds `reused=<n>`.
6. `verification-gates.json` first-paint and lighthouse-floor descriptions state the reuse rule.

Not in scope:
- The other 17 dev-build-astro gates, render coverage and image coverage. Together they take under 12 s and still run whole.
- `advance-phase.ts`, `run-verification-gates.ts`, gate receipts and close rules. None change.

Done when:
- A rebuild with no change runs 0 routes in all four checks.
- A one-page change runs only that page.
- A shared asset, checker code, settings, design input or checklist change runs every page.
- A route never keeps a pass it failed or that its review did not judge clean.

Verified here: `hooks:verify` 5503 pass, 0 fail. `test:meta-content-coverage` 74 pass. `test:lighthouse-floor` 10 pass. `test:sb-hero-first-paint` and the text-contrast `--self-test` pass. The helper has 9 tests. The capture reuse test covers these cases: a stale capture_id, a dead reviewer, a second review round, an operator finding, a design input change and a tampered PNG. Live, on a copy of the 134-route site with final code:

| case | first-paint | lighthouse | contrast | capture |
|---|---|---|---|---|
| cold | ran 134, 174 s | ran 5, 52 s | ran 134, 58 s | ran 134, 280 s |
| rebuild, no change | ran 0, 0 s | ran 0, 0 s | ran 0, 1 s | ran 0, 0 s |
| one page's data edited | ran 1, 2 s | ran 0 (page not sampled) | ran 1, 2 s | ran 1, 3 s (only that page judged) |
| shared CSS edited (pre-fix build of the same logic) | ran 134 | ran 5 | ran 134 | ran 134 |

## Observation

Every repair round of development-build-verify and development-render-verify re-ran the browser checks on all 134 routes, even when a repair touched one page. Measured per round:
- Gates took 261 s: first-paint 199 s (134 routes × 2 viewports) and lighthouse-floor 52 s.
- Render-verify took about 6 min, of which text-contrast plus site capture (268 captures) took about 4.5 min.
- The agent then re-judged every route's screenshots.

## Location

`dev-build-astro` gates `first-paint` and `lighthouse-floor` (`verification-gates.json`), `test-verify` text-contrast-measurement and finished-site-review, in the local-business-website blueprint's development-build-verify and development-render-verify phases.

## Reproduction

Run a render-verify repair round that changes one page's data, rebuild, and rerun the gates and render-verify. Every route is measured, captured and judged again. Seen on every repair round on Buffalo Exterminators, 2026-11-20.

## Expected behavior

Only the pages whose built bytes, or whose inputs, changed are measured and judged again.

## Urgency

High cost, no correctness impact. Each repair round spent about 10 min of browser time plus a full-site agent re-judgment. Workaround before the fix: none, short of skipping checks.

## Suspected cause

Supported (agent and both consultants). Each browser checker iterated every route in dist and had no memory of earlier passes. `verify-first-paint.js` walked all HTML files, `measure-text-contrast.ts` all build-origin routes and `site-capture.ts` all routes, and `finished-site-review.md` Step 2 judged every route. No content key tied a pass to the bytes it measured.

Notes from implementation:
- Pre-existing, not fixed here: text-contrast reads pages while fade-in animations run, so the opacity values in `unresolved` findings vary between two cold runs (7784 vs 7813 findings, same pass verdict).
- Tests that point `project_path` at in-repo fixtures (`test-verify/kit/fixtures/finished-site-review/acceptable/project`, `storefront-capture/project`) leave a gitignored `node_modules/.cache/route-verdicts/` there. fixture-install skips `node_modules`.
- `verify-lighthouse-floor.js` cannot run under plain `node`, because `static-http.mjs` imports a `.ts` file. The gate runner uses bun, so this is pre-existing and harmless.

Files read: the four checkers, `site-capture.ts`, `run-site-capture.ts`, `finished-site-review.md`, `verification-gates.json`, `residue-triage.ts` (gate input hash skips node_modules), `fixture-install/index.mjs`.

Not inspected: other blueprints' phases that run these checkers. The change is in the shared scripts, so it applies to them too.

Related reports: #792 (same repair-round loop, close rule), #776 (first-paint flake). Neither covers this.

## Source: operator door message 2026-11-20 (A's terminal t1xr, /chart-issues args)

I need you to take a look at all the pulled issues.I need you to consolidate them and categorize them into their own charts. You will use the following consultants to resolve them: codex astra 6.2 high, agy neon high and claude code fable 5.2 high  You and the consultants will take a look at every issue from the systems perspective. Figure out how to resolve every problem without adding additional complexity by making everything elegant and smooth. Look at all the stock and flow analysis flows, all of the reinforcing and balancing loops in the system, and see where something is stuck. Anticipate potential breakages so nothing breaks. Full autopilot mode Even the signposts. The solutions that I marked as complete in the consumer repos should go like that, unless you find a mistake. Then you can fix it yourself in the chart. When you're done with every individual chart, nudge the w-framework to start the new "akrogon next".

## Source: operator door message 2026-11-24 (changed list, switch-on)

"yeah, so we need to chart all of that" (after A listed: browser-gate-cost site-review-rerecord, humanizer-occurrence-count, seeds #873, #874, #875), then to A's round: "1a | 2a | 3a - you have it in the .env | 4a" (1a full autopilot, 2a four charts, 3a needs row N4 supplied, 4a order). Recorded in issues/chart/satellite-batch-state/forks/signposts.md "Changed list 2026-11-24".
