# Review A — package-chrome-measure

Base: `8d960a461`. Reviewed head: `265832d48` (branch: test commit + fixture repair + two worker picks). Evidence: report's run-check receipts (all `0`), `akrogon verify` green at `265832d48`, plus review-time probes below.

## Findings

### Fixes

**F1 — `EXPR_HEADER_FIT` silently zeroes the desktop nav row on pooled two-bar sites (topbar + site-header).**

The leaf scopes the `.site-*` row search to the chrome root: `headerRoot.querySelectorAll('nav ul')`. The old code searched `.site-header nav ul, .site-topbar nav ul` document-wide. On a pooled page where `.site-topbar` wins the root lookup but the rendered nav lives in the sibling `.site-header`, the new code finds no `ul` inside the topbar and returns `{rows:0, overflow_px:0}` — the menu-mode shape — where the old code measured the real row (`rows:1`).

- Realistic source: any pooled (1.11.x pinned-bar) site whose visible topbar carries no `nav` while `.site-header` holds the nav — the leaf's own `topbar.html` fixture models exactly this markup and the pooled stylesheet keeps it visible at desktop widths.
- Consequence today (live evidence): `akrogon run-check --name topbar-fit-probe` (check `check-topbar-fit-probe-1793134833739-1700653.log`) on this head: `topbar.html` at 1440x800 → `{"rows":0,"overflow_px":0}`. Same page under the pre-leaf selector measured the `.site-header` nav row. A real multi-row/overflowing nav on such a site now reports a clean `{rows:0}` and `measuredStateFailures` never fires — a false pass, and a criterion-4 violation ("measures the same values as before the change") the parity cases miss because `topbar.html` is only measured in the phone shape.
- Criterion: done-criterion 4; consumer gap: `measuredStateFailures`/`rows` check on the 1024/1440 header entries of two-bar pooled sites.
- Repair direction (B's call): for `.site-*` roots restore the document-scope nav row set (`header nav ul` across `.site-header`/`.site-topbar`, then `details.site-menu ul` under the root); the package-root path (`details.site-menu ul` under the root) is correct as is. No test change needed — this is product code; the topbar parity case can gain a desktop `measureHeaderFit` assert if B judges it needed, but the fix alone restores criterion 4.

**F2 — a menuless page still aborts capture instead of recording the menu-open failure entry.**

`captureMenuOpen`'s new `summaryPoint === null` early return exits before the `pngPath` screenshot. `captureSitePages` (:530) then runs `sha256Bytes(await readFile(pngPath))` → `ENOENT` → `captureSite` throws → prep aborts mid-capture. Old code threw inside the click with the same abort, so this is not a regression of the crash, but the leaf's own lock — "an unidentified chrome target is a reported failure, never a zero or clean pass" — makes the menuless-home path a *report*, and the report never lands.

- Realistic source: a rendered site whose home emits no `details.site-menu > summary` (a mis-rendered or menuless package page — exactly the defect class this leaf exists to catch) gets a `menu-open` capture job on every prep (`stateCaptureJobs` pushes it unconditionally).
- Consequence today: the capture pipeline throws `ENOENT` at the png hash instead of writing the all-false measured entry, so verify never sees the failure fields and the site's prep halts uncaptured. The nomenu test asserts the measurement-layer shape but passes `pngPath: null`, so the crash is invisible to the suite.
- Criterion: done-criterion 3's missing-chrome family and the Q1 lock's "reported failure"; the measurement layer does report, the capture layer cannot store the report.
- Repair direction: take the screenshot before the early return (or write it in the failure path) so the manifest entry lands.

### Nits

- **N1 — `brand_text`/geometry include non-brand header text.** The package rule unions every rendered text node outside the menu, so the utility CTA counts as brand: artifacts show `brand_text: "Call now Mesa Verde"` on the pass page (`pkg-header-390.json`). The lock's wording ("every rendered text node") is followed literally and its reason covers text-only brands, but a clipped CTA yields `brand_clipped` for a defect the brand does not have, and the field stops meaning "brand text". Deferred: the lock is verbatim, no real page has been shown where a CTA clips, and narrowing the set needs a design re-read (e.g., exclude `a` elements other than the brand link or `class="utility"`). Promote: a real package page whose utility link clips inside the header → false P1.
- **N2 — package overflow bound widened to `headerRoot`.** `EXPR_HEADER_FIT` fell back `ul.closest('.container') || ul` before; the leaf uses `|| headerRoot`. On `.site-*` roots `.container` always catches, so parity holds; on package roots the menu `ul` now bounds against the whole header, measuring header-chrome overflow rather than the ul's own box. Plausibly correct (header is the container) but it is a semantic change with no criterion forcing it and no baseline. Promote: a package page whose menu `ul` is narrower than the header with content overflowing the ul but not the header (old shape would flag, new does not) — or the reverse.
- **N3 — `EXPR_MENU_CLOSED_FOCUS` kept the descendant `summary` selector.** The plan's literal rewire lists `details.site-menu > summary` everywhere including this expression; the diff left `menu.querySelector('summary')`. On valid markup the site summary is the details' first child, so `querySelector` returns the same node; divergence needs a nested `details` inside the menu ahead of the real summary, which `packageMenuHtml` never emits. Promote: a renderer menu containing a leading nested `details`.
- **N4 — C3 unasserted surface.** The plan's C3 lists `captureAnchor`/`captureScrolled` on the no-header page (`covered:false`/`pinned_visible:false`); the committed case asserts only the phone/fit/menu-open fields. The outcomes are correct by the same root-lookup path the asserts exercise (`.chrome` is a sticky `div`, never a `<header>`, root null → not pinned), and every named shape is covered — coverage nit only.

## Verification evidence

- Report receipts (all exit 0 on head `265832d48`): `page-measure-pkg`, `page-measure-defects`, `page-measure-pooled` (29 pass), `site-capture` (6 pass), `measurement-source-recapture`, `measurement-hash`, `no-contract-version`; `akrogon verify` green.
- Review probes: `check topbar-fit-probe: 0` (F1 evidence, quoted above). Artifact JSONs under `implementation/artifacts/` (38 files) match the asserted fields.
- Docs: `rendered-satellite-review.md` header bullet and `rendered-review-prep.md` fingerprint clause updated to match the shipped behavior; `measuredStateFailures` fails null `rows`/`overflow_px` and the phone/menu failure fields — one rule, no doc gap. No `AREA.md` in the diff; no `reference-index` pointers affected. No documented behavior changed beyond the two named docs.

## Verdict: fix

F1 is a criterion-4 parity break with live evidence; F2 is a lock violation reachable on real menuless renders.
