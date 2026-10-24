# Fork notes C: phone-chrome

Blind, main 042d4644d, 2026-10-21. Evidence tiers: T1 code read directly at main; T2 chart records (merged map, carries); T3 outside practice cited in the merged map or standard (WCAG, APG), not fetched by me this session.

## Q1. Phone menu open and close

Pick: 1a, keep native `<details>`, with one condition the fork must settle inside 1a: how the in-panel close works with JS off (pitfall 1 below).
- Reason: JS-off operation is a current measured invariant, not nostalgia: the review measures `js_off_visibility`, and the renderer contract is one sanctioned inline script with native opening (T1). `<details>` is also the frozen contract across every shipped renderer version, and the capture tooling clicks `details.site-menu > summary` directly (T1). Keeping it confines this leaf to styling, one close control, and capture changes.
- Cost: details/summary has known screen-reader variance (T3, via merged map), and there is no `aria-expanded` to announce state. Accepted because the toggle keeps a visible text label and native focus, and the alternative buys cleaner semantics at the price of JS-required navigation on static SEO pages.

Rejected:
- 1b button plus JS disclosure: navigation stops opening without JS, and its stated fallback (nav shown inline when JS is off) changes the phone layout contract for every no-JS visitor and every `js_off_visibility` measurement. It also rewrites the capture selectors, the one-script rule, and 25 frozen versions' shared pattern for a benefit (announced expanded state) that matters less than a menu that always opens. A stored XSS or script-blocking failure must never be able to remove a satellite's only navigation.

Evidence:
- T1 `scripts/render-page.ts:198-218`: `siteMenu()` emits `<details class="site-menu">` with the summary as label text and one Escape script that closes and refocuses the summary. No close element exists. Read 2026-10-21.
- T1 `templates/styles.ts:106-107,124-130`: summary gets only cursor and marker removal, no size or button styling; below 70rem the panel is fixed (drawer, overlay `inset: 0`, sheet), so the overlay paints over its own summary and touch users may have no reachable close. Read 2026-10-21.
- T1 `dev-render-satellite/SKILL.md:72`: opening is native details "so pages still work with JS disabled", one inline Escape script total. Read 2026-10-21 (prior exchange, unchanged at this main).
- T1 `_shared/libraries/page-measure.mjs:1050-1064`: `captureMenuOpen` clicks the summary, measures open, controls, and tabs to the last link. It never closes the menu, so close is unmeasured today; extending this same function is where 1a's proof belongs. Read 2026-10-21.
- T3 via merged map: W3C APG disclosure pattern fits site navigation and needs no menu roles; Cloud Four and Scott O'Hara document details-as-menu accessibility limits. Not fetched by me; the fork should not rest 1a on details being fully equivalent, only on it being sufficient with a visible labelled toggle.

Pitfalls:
- A `<button>` inside the panel cannot close a `<details>` without JS. Removed by choosing the mechanism in the fork, not the leaf: either the one sanctioned script gains the button handler and the summary is kept painted above the panel as the JS-off close, or the summary itself becomes the open-state close (stays on top, label shows a close affordance when open). Shipping a JS-only close button while claiming JS-off support is the failure to avoid.
- Non-modal plus full-screen overlay: with no focus trap, keyboard focus tabs from the last menu link into page content the overlay visually covers. Removed either by retiring the covering overlay kind for the menu-open state or by accepting disclosure semantics with a non-covering panel. Needs a fork answer; see unasked.
- Toggle height change (44px target) changes header heights, and pinned offsets are hand-measured per header variant (`templates/styles.ts:111-118`, T1). Removed by re-measuring offsets in the same leaf; the pinned-offset test already fails below height plus margin.
- A close button inside a scrolling panel scrolls away on short screens with long navs (panel is `max-height: 100dvh; overflow: auto`, T1). Removed by making the close control sticky at the panel top.
- Focus return must hold for every close path, not only Escape. Native summary toggle keeps focus naturally; a JS button close must refocus the summary explicitly, and `captureMenuOpen` should assert closed state and focus after using the close control.

Unasked:
- Should the overlay menu kind survive a non-modal decision? Drawer and sheet leave page visible and reachable; overlay covers everything while promising non-modal behaviour. The fork keeps all three kinds by silence.
- Menu labels vary per site by design (chrome.json `menu_label`, used for distinctness). What is the longest label the 44px toggle must fit at 320px without wrapping into the brand?
- 44px is the Apple HIG and WCAG AAA (2.5.5) size; WCAG AA 2.5.8 minimum is 24px (T3). The fork should say 44 is chosen deliberately, since it costs header height on every phone page.

## Q2. Phone header fit

Pick: 2a, brand wraps instead of clipping, `header` state capture adds 360 and 390 with phone rules, focused renderer test at 320.
- Reason: the clipped text is the business name, the one string a satellite exists to show. Ellipsis on it is information loss that no current check can see, because `header_fit` runs only at desktop widths (T1). Wrapping costs header height, which is honest and measurable; clipping costs identity, invisibly.
- Cost: header height varies by name length, so pinned offsets must be re-measured and two-line brands change first-screen layout on every page. The review rule becomes width-aware (one row on desktop, no clipped brand and toggle on-screen at phone widths), which touches the capture plan, the rubric, and fixtures in one leaf.

Rejected:
- 2b keep ellipsis with the desktop one-row rule at phone widths: forces long business names to clip or shrink at exactly the widths the operator reported broken. A pass under 2b would certify a header whose brand reads "Scarsdale Advance…" as fitted. It measures geometry while losing the content the geometry exists for.

Evidence:
- T1 `templates/styles.ts:88`: the brand anchor is `white-space: nowrap; overflow: hidden; text-overflow: ellipsis`, so long names clip at phone widths by design today. Read 2026-10-21.
- T1 `_shared/libraries/satellite-site-capture.ts:286-325`: state captures are menu-open at 390, scrolled and anchor at 1440, header-fit at 1024 and 1440 only. Adding 360 and 390 to the header state is a change in this one plan plus the rubric; default captures already cover 360 for page overflow. Read 2026-10-21.
- T1 `templates/styles.ts:75-95`: the wrap, shrink, and ellipsis rules already in the file are a history of phone-header squeezes fixed per-incident. A phone `header_fit` is what stops the next one shipping. Read 2026-10-21.
- T2 carries: default 360 and 390 captures already fail on page overflow, so 2a adds brand clipping and toggle position, not a duplicate overflow check.
- T3 via merged map: WCAG 1.4.10 reflow at 320 CSS px. A focused renderer test at 320 is cheap insurance below the capture widths; I did not fetch the source this session.

Pitfalls:
- "Clipped" must be measurable, not eyeballed from PNGs. Removed by a measured field in the header capture (brand element scrollWidth versus clientWidth, or computed text-overflow state), so the fail is a number, same discipline as `overflow_px`.
- Brand-center is excepted from the current wrap rule (`styles.ts:79-83` comment, T1) because wrap-mode broke its centered nav; a blanket wrap change can regress it. Removed by per-variant header fixtures at 360 and 320 in the renderer tests, including brand-center and pinned-bar.
- Strapline plus wrapped brand plus 44px toggle stack height on pinned variants eats phone first screen and invalidates pinned offsets. Removed by re-measured offsets (Q1 pitfall) and a fixture with strapline on, longest name, pinned on.
- Two-line brand beside a fixed-height 2rem logo image can misalign the lockup. Removed by aligning the logo to the first line in the same CSS change, checked in the brand fixtures; the logo-favicon fork may later change what sits there, but alignment must not depend on it.

Unasked:
- Maximum brand lines: does a three-line wrap at 320 pass, or is two the cap with smaller type below that? Unbounded wrap can push the toggle below the fold of a pinned header.
- The `header` capture runs on home only. Long names are site-wide, but pinned-bar duplicates the brand into a topbar with its own container; is home-only still the right coverage once phone widths are added?
