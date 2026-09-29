# Review A — worker 1: site-nav diff review (build record, capture, page-measure, review records)

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/site-nav
Base: e159f17eb62d5208b2faabed85d9dc70744f4c13
Scope: .claude/skills/_shared/libraries/{build-record.ts, build-record.schema.json,
build-record.test.ts, page-measure.mjs, page-measure.d.mts, page-measure.test.ts,
satellite-site-capture.ts, satellite-site-capture.test.ts, satellite-review-records.ts,
satellite-review-records.test.ts, site-review.schema.json}

## Test results

`bun test ./.claude/skills/_shared/libraries/build-record.test.ts
./.claude/skills/_shared/libraries/satellite-review-records.test.ts
./.claude/skills/_shared/libraries/satellite-site-capture.test.ts
./.claude/skills/_shared/libraries/page-measure.test.ts`

**42 pass, 0 fail** (133 expects, ~94s). node_modules already present; no install needed.
The nav-chrome fixture test ran against real Chromium (/usr/bin/chromium found):
captureMenuOpen/captureScrolled/captureAnchor/measureHeaderFit all exercised on a
synthetic page, not mocks.

## Defects

### D1 — failed_requests misses the page's own failures, and state captures inherit other pages' failures
satellite-site-capture.ts:420-456 (browser path)

`serverFailed` is computed from `server.requests` BEFORE the job's capture call
(capturePage at :428, state ops at :438-444). `server.requests` (static-http.mjs)
is cumulative across the whole captureSitePages run. Consequences:

1. A failing subresource of the current page is never recorded in that page's own
   measured JSON — it only leaks into the NEXT job's JSON. For state captures
   (menu-open/scrolled/anchor/header) the situation is worse: the page-measure
   ops return no browser-observed failed_requests (they don't run EXPR_PAGE_DATA),
   so serverFailed is the sole source and it is always stale by one job.
2. The pre-existing filter `request.path !== urlPath` compounds this for the
   anchor job: it shares `url_path` with the scrolled job on the longest page,
   so a 404 on the longest page's own HTML request is attributed to neither the
   scrolled capture nor the anchor capture.
3. Failures from earlier pages pollute later pages' entries (this part already
   existed, but combined with the ordering shift every entry now records only
   other pages' failures).

Base code computed the snapshot after `capturePage`, so the page's own failures
were included. Fix is mechanical: move the serverFailed computation below the
capture call (or snapshot requests.length before capture and diff).

Spec link: measured JSON carries failed_requests for every entry; this records
incorrect data on any capture whose load produced a >=400 subresource.

### D2 — cover check is a center-point hit-test, weaker than the specified rect-vs-rect comparison
page-measure.mjs:131-142 (JS_PINNED_COVER)

D8/plan text: "Focus-cover is an eval comparing the focused element's rect
against the pinned rect; ... no anchor target or focused control may intersect
it." The implementation clamps the element's in-viewport center and calls
document.elementFromPoint, returning covered only when the pinned surface owns
the hit at that single point.

Consequences vs the spec:

- Partial occlusion passes: a heading whose top 60% sits under a sticky header
  but whose center clears it reports covered_by_pinned:false / no
  anchor_covered contribution. A rect-intersection check (as specified) fails it.
- Fully-covered-off-center passes too: any pinned overlap away from the element
  center is invisible to the check.
- A stale (bigger) problem: if ANY other element (not pinned) hit-tests at the
  center, covered returns false — correct per intent, but it means the check
  only ever measures the center column of the element.

The comment argues rect-intersection flags "transit under a sticky header,"
which the no-cover rule does not forbid; that reasoning is plausible but the
shipped check misses genuine partial cover, which reviewers reading
"rect vs pinned rect" would expect to fail. Confirm intent; if partial cover
should fail, intersect rects (plus a hit-test for the rect midpoint) instead.

Also at page-measure.mjs:134 `const p = pinned.getBoundingClientRect();` is
dead — the rect is computed and never used inside `covered`.

## Verified correct (no action)

D6 build-record.ts / schema / tests:
- chrome_plan = sha256 of 03-ia/chrome-plan.json bytes via hashFileBytes
  (EMPTY_SHA256 when absent) — build-record.ts:92, EMPTY_SHA256 reuse correct.
- parseBuildRecord defaults missing chrome AND chrome_plan keys to EMPTY_SHA256
  (build-record.ts:149); non-string chrome_plan halts BUILD_RECORD_INVALID
  naming input_hashes.chrome_plan.
- Schema adds optional chrome_plan; not in required (backward compatible).
- staleBuildInputs compares all keys, so adding/editing chrome-plan.json marks
  "chrome_plan" stale — test covers exactly this and the post-rebuild clean
  state (AC3).
- Tests are real-file assertions, not mocks.

D7 satellite-site-capture.ts:
- Job construction matches spec: home (pages[0] — the capturePageSet home pick)
  menu-open 390x844; longest page by post-frontmatter markdown bytes scrolled +
  anchor at 1440x800; home header-fit at 1024 and 1440.
- longestSitemapPage reuses site-dist's FM_RE and unquoted/quoted url_path
  handling consistently with parseFrontmatter; sitemap-only filter and
  nonexistent-pages-dir -> null are correct.
- firstHeadingId reads the emitted dist h2 id (render-page.ts always emits
  h2/h3 ids from headingSlug; hero <h2> without id is correctly skipped by the
  regex because it requires an id attribute — slight semantic difference from
  "first h2" but matches "first h2 id" as specified).
- captureStem keeps <slug>-<width> for default (byte-stable) and appends state
  otherwise: home-390-menu-open.png, b-1440-scrolled.png, b-1440-anchor.png,
  home-1024-header.png, home-1440-header.png — asserted by the new test.
- Manifest binds new entries via png_sha256 of written bytes (sha256File); stub
  path emits identical CaptureEntry shape with deterministic STUB_PNG and
  pass-shaped STUB_STATE_MEASURE per state — AC6 satisfied.
- Stub/browser parity holds on shape: both write url_path, width, height,
  state, <state-field>, failed_requests; stub adds stub:true as before.
- pageDistFile now maps /404 -> 404.html uniformly; dist existence precheck
  covers extra-job paths too (halts SITEMAP_PAGE_MISSING before browser work).

D8 page-measure.mjs ops:
- Reuse openPage/setViewport/evalOnPage; pngPath null skips screenshot; every
  op closes its tab in finally. bcOk propagation means a missing
  details.site-menu summary fails the click op and halts the run — deliberate
  fail-loud behavior, consistent with the file's error style.
- captureMenuOpen: click via browser-core 'click' (CDP daemon op — in-page
  el.click(), acceptable "via CDP"), menu_open = {open, controls,
  last_link_visible}, Tab-walk (40 presses) from focused summary proves last
  link focusable; last_link_visible requires reached AND in-viewport visible.
- captureScrolled: scrolls Math.round(innerHeight*1.5) via 'scroll <t> 0 <px>'
  (verified: buildCommandArgs maps 2 args to {x,y}, scrollBy delta correct);
  scrolled = {scroll_y, pinned_visible, anchor_covered} where anchor_covered
  scans all h2[id]/h3[id] plus the focused element (AC4's "covered target or
  focused control"); menu is closed in a fresh tab.
- captureAnchor: initial navigation carries '#'+anchorId — a real anchor
  arrival so scroll-margin-top applies; anchor = {target_visible,
  covered_by_pinned}.
- measureHeaderFit (EXPR_HEADER_FIT): picks the first ul with at least one
  rendered li (checkVisibility checkVisibilityCSS) across .site-header/.site-
  topbar nav uls — skips the topbar's display:none menu ul on desktop
  pinned-bar, finds zero rendered items in menu mode -> rows 0 (correct at
  1024 below the 70rem breakpoint, asserted by the fixture test). rows =
  distinct li offsetTop; overflow_px = max link rect protrusion past
  ul.closest('.container') — matches the emitted markup
  (header.site-header > .container > navList in render-page.ts) and the plan's
  link-rect-vs-container refinement. Verified sound against styles.ts.

D9 satellite-review-records.ts + site-review.schema.json:
- P1Result.width admits 360|390|1024|1440; state defaults to "default" when
  absent (old records validate) and halts SITE_REVIEW_INVALID on unknown
  states and bad widths. Schema: state added as optional enum, width enum
  extended, required unchanged, additionalProperties:false intact — backward
  compatible.
- Tests cover old-record parse, state roundtrip at all four states/widths,
  unknown-state halt, bad-width halt, and the existing fail-requires-evidence
  rule on a menu-open entry.

## Test-quality check

- satellite-site-capture.test.ts: real filesystem fixture site, real manifest
  parse, asserts filenames/order/heights, PNG bytes on disk matching
  png_sha256, measured JSON fields for all three new state keys, and
  byte-identical rerun. Not a mock of the unit under test.
- page-measure.test.ts: real Chromium over real serveStatic; asserts
  menu.open/controls=4/last_link_visible, scroll_y>800 + pinned_visible +
  anchor_covered=false (AC4), target_visible + covered_by_pinned=false,
  header_fit rows 1 @1440 / rows 0 @1024 / overflow_px>0 on a 12-link wide nav.
- build-record.test.ts additions assert pre-chrome_plan records parse to the
  empty hash, non-string halts, and chrome_plan staleness after a plan-only
  edit (AC3).
- satellite-review-records.test.ts additions assert state default, roundtrip,
  and halts.

## Coverage gaps (observations, not defects)

- No test exercises the browser path of captureSitePages (state ops through
  captureSite with a live browser) — D1's failed_requests ordering is
  untested. The stub path can't see it because the stub never consults
  server.requests.
- scrolled.scroll_y:0 in the stub is pass-shaped but semantically odd ("no
  scroll occurred"); only cosmetic since stub:true marks it.
- D1 mechanism aside, the cumulative-serverFailed pollution across pages
  predates this diff.
