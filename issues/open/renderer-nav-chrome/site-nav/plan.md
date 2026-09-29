# Plan: site-nav (synthesis, debate off)

Direct synthesis from brief + locked design. No positions or rebuttals exist
(`debate: no`). Design wins on conflict; none found.

Dependency `chrome-copy` is merged. `sectionRoots`, `parseChromeJson` and the
`chrome.json` contract are live in this checkout
(`_shared/libraries/chrome-copy.ts`, renderer `1.3.0`). No wait.

## Read-first list

- `.claude/skills/_shared/libraries/chrome-copy.ts` (D3 reuses `sectionRoots`)
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` (nav build, ctx)
- `.claude/skills/dev-render-satellite/scripts/render-page.ts` (headerModule ~119)
- `.claude/skills/dev-render-satellite/templates/context.ts` (PageContext)
- `.claude/skills/dev-render-satellite/templates/styles.ts` (nav wrap ~67, one query ~46)
- `.claude/skills/dev-render-satellite/scripts/variant-assignment.ts`
  (`assignNetworkPairs` precedent, never the chrome-plan source)
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts`
  (`RENDERER_VERSION`, version pinning)
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`
  (plan loop, `.plan-tmp` rename, peer pre-scan precedent)
- `.claude/skills/_shared/libraries/build-record.ts` + `build-record.schema.json`
- `.claude/skills/_shared/libraries/satellite-site-capture.ts` (widths, page set)
- `.claude/skills/_shared/libraries/page-measure.mjs` (openPage/evalOnPage/measureOnce)
- `.claude/skills/_shared/libraries/satellite-review-records.ts` + `site-review.schema.json`
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts`
  (merge ~D13, pair coverage)
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md`
- `.claude/skills/dev-render-satellite/test/chrome-copy-e2e.test.ts` and
  `chrome-copy-e2e-run.ts` (e2e child-runner pattern to reuse)
- `learnings/LESSONS.md` 2026-09-13 bun-test `./` prefix, 2026-09-22
  mkdtemp predictable-tmpfile, 2026-09-13 leaf-artifacts authoritative checkout

## Decisions

- D1: `03-ia/chrome-plan.json` is a per-site file written by the planner:
  `{_schema_version:"1.0.0", site_id, header_behaviour:"pinned"|"pinned-bar"|"static",
  mobile_menu:"drawer"|"overlay"|"sheet"}`. Contract doc is new
  `arch-plan-satellite-network/schemas/chrome-plan.schema.json`; enforcement is
  the new D2 parser (renderer) plus the planner writer. One file per site keeps
  the renderer read local (`<siteRoot>/03-ia/chrome-plan.json`) and the build
  hash per-site (D6).
- D2: allocation lives in a new pure module
  `arch-plan-satellite-network/scripts/chrome-plan.ts` (no ledger imports;
  unit-testable): `planChrome(networkId, configSiteIds, readPeerPlan)`
  returns a per-site map. N = full config site count (affected + read-only
  peers). Static quota: 0 when N < 3, else
  `min(max(1, round(N/5)), floor((N-1)/2))`. Remainder splits evenly pinned /
  pinned-bar; an odd remainder gives the extra seat to `pinned`. Menu quota:
  `floor(N/3)` each, remainder seats go `drawer`, then `overlay`, then `sheet`
  in that fixed order. Peers reserve first: every non-affected config site's
  recorded `chrome-plan.json` is read once up front in config order and charged
  against quotas; affected sites fill the remaining seats in config order,
  cycling the fixed menu order and alternating pinned/pinned-bar from pinned.
  Any peer set exceeding a quota halts `CHROME_MIX_IMPOSSIBLE` naming the
  behaviour or menu, the quota, and the offending peer site ids. No hash
  rotation: config order plus fixed remainder order is the determinism story,
  so a rerun on the same inputs writes byte-identical files.
- D3: renderer input: `site-dist.ts` loads `<siteRoot>/03-ia/chrome-plan.json`
  in `loadSiteInputs`, halts `CHROME_PLAN_MISSING` (absent) or
  `CHROME_PLAN_INVALID` (unparseable, shape-wrong, or `site_id` mismatch)
  naming the site, and populates new `PageContext.chromePlan`. Behaviour and
  menu are read only from this file, never from `variant-assignment.json`;
  `apply-review-repair.ts` keeps its assignment-slots-only lookup, so a review
  repair cannot change them. Old renderer versions never read the file.
- D4: header/nav markup in `render-page.ts`: every header variant
  (`brand-left`, `brand-center`, `nav-minimal`) renders the full nav list from
  D3 of chrome-copy (`sectionRoots` order, `chrome.json` labels, about last);
  `nav-minimal` keeps its compact padding and small logo but gains the nav.
  One `<details class="site-menu menu-<menu>">` wraps one labelled
  `<nav aria-label="Site">` (no `menu` role); `<summary>` carries
  `menu_label`. Above the D5 collapse width CSS hides the summary and forces
  the panel visible as the one-row desktop nav; below it the summary is the
  button and the panel is hidden until open, so a single nav serves both. Pinned
  renders `<header class="site-header" data-behaviour="pinned">` (sticky). Pinned-bar
  renders a sticky topbar as a direct child of `<body>`
  (`<div class="site-topbar">` with brand, strapline and the menu
  `<details>`) followed by a static `<header>` holding the desktop nav row: a
  sticky child inside a short static header cannot stay pinned (parent-box
  constraint), so the pinned element must sit under `<body>`. Static renders no
  sticky element. H2/H3 headings gain `id` slugs (same slug scheme as
  `parseBodyBlocks` section ids, deduped per page) so anchor arrivals have
  targets. One small inline `<script>` (~15 lines, beside the details) closes
  the open menu on Escape and returns focus to the summary; opening needs no
  JS (native details), so the review `js_off_visibility` check passes.
- D5: stylesheet (`templates/styles.ts`): desktop nav is
  `flex-wrap:nowrap` with `white-space:nowrap` (replaces the wrapping rule);
  collapse breakpoint is `70rem` (1120px): at 1024 the menu presentation shows,
  at 1440 the one-row nav shows, so the intermediate width switches to the menu
  before overlap. Pinned surfaces (`header[data-behaviour="pinned"]`,
  `.site-topbar`) get `position:sticky; top:0; z-index:50` plus the existing
  opaque `bg-surface-card` background. `h1,h2,h3,[id]` get
  `scroll-margin-top:var(--pinned-offset,6rem)` (6rem clears the tallest pinned
  header; static sets 0). Menu panels get `position:fixed`,
  `max-height:100dvh`, `overflow:auto`; drawer/overlay/sheet differ only in
  placement classes (left-anchored 22rem panel / full-viewport panel /
  top-anchored sheet). `@media (prefers-reduced-motion: reduce)` disables menu
  transitions. `.skip-link:focus` becomes visible (static position, padding,
  outline). No scroll listener anywhere; no truncation, shrinking or dropping.
- D6: build freshness mirrors chrome-copy D10: `input_hashes` gains
  `chrome_plan` (sha256 of `03-ia/chrome-plan.json` bytes, empty-hash when
  absent). `parseBuildRecord` defaults a missing `chrome_plan` key to the empty
  hash so existing recorded builds still validate (then read stale on that key,
  forcing one rebuild). Schema gains the optional property.
- D7: capture (`satellite-site-capture.ts`): per site, in addition to the
  existing page set, capture (a) home at 390x844 with the menu open, (b) the
  longest page at 1440 scrolled past the first screen, (c) an anchor arrival
  (`<long-page>#<first-h2-id>`) at 1440, (d) home header-fit at 1024 and 1440.
  `CaptureEntry` gains `state: "default"|"menu-open"|"scrolled"|"anchor"|"header"`
  plus `height` (default 800) and the measured JSON gains `menu_open`,
  `scrolled`, `anchor` and `header_fit` fields (D8 shapes). Filenames encode
  state (`home-390-menu-open.png`). The manifest binds all new entries by bytes
  as today; the stub path (`browser === null`) emits deterministic entries with
  the same shape so hash bindings behave identically.
- D8: new exported ops in `page-measure.mjs` reusing
  `openPage`/`setViewport`/`evalOnPage` (existing `capturePage`/`measureOnce`
  untouched): `captureMenuOpen` (click summary via CDP, screenshot, record
  `menu_open:{open, controls:count, last_link_visible}` plus a Tab-walk from
  the summary proving the last link is reachable), `captureScrolled` (scroll to
  1.5 viewports, screenshot, record `scrolled:{scroll_y, pinned_visible,
  anchor_covered:false}`), `captureAnchor` (navigate to `#id`, record
  `anchor:{target_visible, covered_by_pinned:false}`), `measureHeaderFit`
  (record `header_fit:{rows, overflow_px}` from nav item offsets at width).
  Focus-cover is an eval comparing the focused element's rect against the
  pinned rect; with the menu closed no anchor target or focused control may
  intersect it, while an open menu may cover page content.
- D9: review records + schema + gate: `P1Result` gains
  `state: "default"|"menu-open"|"scrolled"|"anchor"|"header"` (default
  `"default"` for old records) and `width` gains `390` and `1024`;
  `site-review.schema.json` admits the same. `verify-rendered-review.ts`
  requires every affected site's review to hold at least one `menu-open` P1
  entry, else halts `REVIEW_MENU_EVIDENCE_MISSING` naming the site (a fail
  entry still needs evidence per the existing rule). P2 needs no schema change:
  `rendered-satellite-review.md` step 3 compares the `menu-open` captures
  across peers for the `chrome` region and cites the menu-open PNG in evidence.
  Hash bindings are unchanged (manifest bytes cover the new entries).
- D10: ship in a new frozen renderer version: bump `RENDERER_VERSION` (next
  minor at implement time; no number promised, later leaves rebase per issue),
  run `freeze-renderer.ts`, keep released versions and recorded build versions
  untouched. Must precede the e2e freeze-dependent steps.
- D11: e2e at `.claude/skills/dev-render-satellite/test/site-nav-e2e.test.ts`
  follows the chrome-copy child-runner pattern (`site-nav-e2e-run.ts` + spawned
  `bun`, `mkdtempSync` under `os.tmpdir()`, `result.json` checks): fixture
  network of six affected sites (covering all three header variants x both
  pinned behaviours at least once, longest-label navs) plus one read-only peer
  (static + sheet, recorded chrome-plan + chrome.json + content, excluded from
  the affected set). N=7 quotas: static 1 (the peer), pinned 3, pinned-bar 3;
  menus drawer 3 / overlay 2 / sheet 2 with the peer holding sheet. The runner
  uses the real planner (D2), real frozen D10 bundle, real capture (D7/D8 with
  Playwright-controlled Chromium for the interaction asserts) and the real
  review gate (D9). Negatives, each with its named error: a peer set exceeding
  quota halts `CHROME_MIX_IMPOSSIBLE`; a gate run whose review lacks the
  menu-open P1 entry halts `REVIEW_MENU_EVIDENCE_MISSING`.

Open limitation: the review cannot repair `header_behaviour` or `mobile_menu`
(the envelope stays `assignment|chrome` only); a P2 chrome fail rooted in menu
presentation is remediated by replan + rebuild + re-review, currently manual.

Credentials: none named by brief or design. No env check.

## Needed interfaces

- `ChromePlan { _schema_version:"1.0.0", site_id, header_behaviour, mobile_menu }`,
  `planChrome(networkId, configSiteIds, readPeerPlan): Map<siteId, ChromePlan>`,
  `parseChromePlan(value, siteId): ChromePlan`
- Planner halt: `CHROME_MIX_IMPOSSIBLE`; renderer halts: `CHROME_PLAN_MISSING`,
  `CHROME_PLAN_INVALID`; gate halt: `REVIEW_MENU_EVIDENCE_MISSING`
- `PageContext.chromePlan = { headerBehaviour, mobileMenu }`
- `CaptureEntry { width, height, state, png, measured_json, png_sha256 }`;
  measured `menu_open:{open, controls, last_link_visible}`,
  `scrolled:{scroll_y, pinned_visible, anchor_covered}`,
  `anchor:{target_visible, covered_by_pinned}`, `header_fit:{rows, overflow_px}`
- `P1Result { url_path, width: 360|390|1024|1440, state, result, evidence }`
- `BuildInputHashes` gains `chrome_plan: string`

## Acceptance criteria (brief order; tests derive from these, not vice versa)

1. Every header variant's dist HTML holds the section-root nav with
   `chrome.json` labels and about last.
2. At 1024 the menu presentation shows; at 1440 the desktop nav is one row
   (`header_fit.rows === 1`, `overflow_px === 0`) on the longest-label fixture.
3. Six affected sites + static peer allocate pinned 3 / pinned-bar 3 / static 1
   (peer) with menus 3/2/2; rerun byte-identical; renderer reads chrome-plan
   only; chrome-plan-only edit yields stale `chrome_plan`.
4. Scrolled + anchor captures show no covered target or focused control with
   the menu closed.
5. Below 70rem the summary opens the panel with JS disabled; Escape closes and
   refocuses; panel is fixed, internally scrolling, labelled nav, no menu role;
   reduced-motion kills transitions; skip link focuses visible.
6. Manifest holds menu-open, scrolled, anchor and header captures per site;
   gate requires menu-open evidence on affected sites; P2 cites menu-open PNGs.
7. New frozen renderer version; old versions and recorded build versions
   untouched.
8. E2e command green plus both named negatives; run output under OS temp dir,
   report records command, exit result and path.
9. `checks` commands from `issues/config.yaml` pass.

## Ordered checklist

1. D1+D2 new `arch-plan-satellite-network/schemas/chrome-plan.schema.json` and
   `scripts/chrome-plan.ts` + unit test (allocation, peer reservation, halt,
   rerun-identical) (criteria 3, 8).
2. D2 `network-plan.ts` integration: peer pre-scan, per-site write through
   `.plan-tmp` rename, output-hash coverage (criterion 3).
3. D3+D4 renderer: `templates/context.ts` (`chromePlan`), `scripts/site-dist.ts`
   load, `scripts/render-page.ts` header/nav/details/ids/script; update every
   `PageContext` constructor found by grep (tests, fixtures) (criteria 1-5).
4. D5 `templates/styles.ts` (criteria 2, 4, 5).
5. D6 `build-record.ts` + `build-record.schema.json` + test: old record
   without `chrome_plan` validates, then reads stale (criterion 3B).
6. D8 `page-measure.mjs` new ops (criteria 2, 4, 5, 6).
7. D7 `satellite-site-capture.ts` new states + stub parity + test (criterion 6).
8. D9 `satellite-review-records.ts` + test, `site-review.schema.json`,
   `verify-rendered-review.ts` evidence gate + test (criterion 6B).
9. D9 `rendered-satellite-review.md` P1 menu checks + P2 menu-open comparison
   (criterion 6).
10. D10 bump `RENDERER_VERSION`, run `freeze-renderer.ts` (criterion 7). Must
    precede step 11.
11. D11 e2e test + fixtures + runner (criterion 8).
12. Grep human and agent docs for stale header/nav/menu/sticky/zero-JS claims
    and fix each hit; grep renderer for remaining nav-less variants.
13. Criterion 9 checks.

Docs affected, one line each:

- `arch-plan-satellite-network/SKILL.md`: chrome-plan allocation, quotas, peer
  reservation and `CHROME_MIX_IMPOSSIBLE` in the plan route.
- `dev-render-satellite/SKILL.md`: header behaviours, details menu and the
  one-inline-script exception to zero-JS.
- `dev-render-satellite/kit/quickref.md`: chrome-plan input and new capture
  states if the kit enumerates inputs.
- `test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md`:
  P1 menu-open/scrolled/anchor/header checks and P2 menu-open comparison.
- `test-audit-satellite-network/subroutines/phases/rendered-review-verify.md`:
  `menu-open` state, widths 390/1024 and `REVIEW_MENU_EVIDENCE_MISSING`.
- Human docs under `docs/`: fix only lines the step-12 grep proves stale; no
  proactive rewrite.

## Concrete verification

From the repo root, in order:

```bash
bun run hooks:parity && bun run contracts:verify
bun test ./.claude/skills/arch-plan-satellite-network/test/chrome-plan.test.ts
bun test ./.claude/skills/_shared/libraries/build-record.test.ts
bun test ./.claude/skills/_shared/libraries/satellite-review-records.test.ts
bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts
bun test ./.claude/skills/dev-render-satellite/test/site-nav-e2e.test.ts
```

Note the `./` prefix: bare `bun test <path>` matches nothing and exits green
(2026-09-13 lesson). Criterion 8 names the path without `./`; run it with `./`
and record the exact command, exit result and temp path in the implementation
report.

E2e pass contract: all D11 asserts green; negatives fail with
`CHROME_MIX_IMPOSSIBLE` and `REVIEW_MENU_EVIDENCE_MISSING`; rerun
byte-identical dists; chrome-plan-only edit yields `staleBuildInputs`
containing `chrome_plan`.

## Implementation notes (2026-09-29)

- Pinned-bar renders two nav markups from the same section-root data (refines
  D4): the menu `<details>` nav lives in the sticky topbar for the collapsed
  presentation, and a second nav row lives in the static header for the
  desktop row. CSS shows exactly one (`display:none` removes the other from
  tab order). A single details-nav cannot serve pinned-bar because a panel
  forced visible inside the sticky topbar would pin the desktop nav too,
  collapsing pinned-bar into pinned. Pinned and static keep the single
  details-nav D4 describes.
- Per-variant `--pinned-offset` replaces the flat 6rem (refines D5): a flat
  offset cannot clear brand-center (126px structural) while 6rem suffices
  for nav-minimal, so the body carries `data-header-variant` and the offset
  is 3.5rem nav-minimal / 5.5rem brand-left / 9rem brand-center / 4rem
  pinned-bar / 0 static. Brand, strapline and nav items are nowrap +
  no-shrink so over-wide headers overflow honestly (caught by the metric and
  audit P1) instead of wrapping tall and silently covering anchors.
- `header_fit.overflow_px` compares link content rects against the header
  container rect (refines D8): `scrollWidth` on an `overflow:visible` flex
  row is always zero, the row itself grows freely with its content, and
  shrunken flex items overlap text at rows==1, so earlier forms of the
  metric were blind; inline link rects span full text either way.
