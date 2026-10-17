# Review A: storefront-capture

Base `723d146d8` (origin/main at review), reviewed head `d82a328e3`. Diff: `page-measure.mjs` evidence hooks + timings, `site-capture.ts` four in-page eval groups + probes + stub fields, `run-site-capture.ts` flag, fixture site, criteria tests, one doc line, two `.d.mts` updates.

Verification evidence (kept logs):
- `check sc-evidence-final: 0` — `implementation/check-sc-evidence-final-1792170449692-274934.log` (8/8 criteria tests on head `962f0c0e0`; the two trailer-only commits after it are message-only).
- `check sc-regress-stub: 0` — `check-sc-regress-stub-1792170074434-273321.log`; `check sc-replay: 0` — `check-sc-replay-1792170077485-273622.log`.
- `akrogon verify` green — `check-cheap-1792170496439-386433.log`.

## Fixes

- **F1 — consent dismiss click aborts the whole route capture.** `routeScrollEvidence` awaits `bcOk([...,'click',...])` unwrapped (site-capture.ts, probe between the two `EXPR_CONSENT_STATE` evals). Realistic source: a real build whose `simple_banner` re-renders or detaches the accept control between the overlay detect and the click (async CMP hydration, consent script re-render on consent-update) — the hit test identified the control, then `click` throws `action_failed` and the route capture throws, so `captureFinishedSite` aborts before the measured JSON is written. Consequence today: an overlay that *was* positively identified produces no measured file at all, where the brief requires a failed in-page measurement to be recorded as `incomplete` with its error (brief criterion 6; the design's "missing or failed capture is incomplete evidence"). Repair: wrap the click in the same incomplete-recording contract (record `consent.status: 'incomplete'`, the error, `clicked` naming the attempted selector, `measurements.dismissed: null`) and continue.
- **F2 — `image_flags` flags a remote `src` even when `srcset` supplies width descriptors.** `EXPR_IMAGES` pushes a flag for any remote `img.src` unconditionally. Realistic source: the pattern the sibling leaf teaches — `<img src="https://cdn/…" srcset="… 400w, … 800w" sizes="…">` — remote `src` paired with `w`-descriptor `srcset` is the standard bounded form; Chrome requests a `srcset` candidate, never the bare `src`. Consequence today: a correctly-bounded remote image is flagged "no-size-bound", so the review agent sees a flag contradicting the bound it already honors; criterion 3 calls for flagging only a URL that *requests* no bounded size. Repair: skip the `src` flag when the img's `srcset` carries `\d+w` descriptors (non-w `srcset` candidates still flag as today).
- **F3 — header comment on `site-capture.ts` is stale.** Lines ~1-9 still say the measured JSON "adds action_inventory and section_surfaces" and that the EXPRs "run on a second tab" — the new groups run in the screenshot visit. Consequence: the file's own contract comment misdescribes where the evidence comes from; implement-issue's doc-staleness rule covers module comments. One-line scope fix.
- **F4 — price candidates record only the first match per text node.** `CUR.exec` is non-global: a text node holding two prices ("Was £59.00, now £49.00" or a range "£10 – £20") yields one candidate. Criterion 1 requires the bounds of *every* visible price candidate. Repair: iterate `matchAll` (or loop `exec` with `/g`) and emit each match keyed by (el, number, rect).

## Nits

- **N1 — dead `const interactive = '…'`** inside `EXPR_CARDS` (unused; the `other` query spells the selector out). Concern: cruft. Deferred: zero behavioral consequence; evidence to promote: none plausible.
- **N2 — page-level containers can enter `items` when a page holds a lone card shape.** `/product`'s `<main>` is recorded as a card (it wraps img + text + button and contains no inner card candidate). Concern: noise items on sparse pages. Deferred: the judgment owns interpretation and the item is honest measurement of a card-shaped subtree; promotion evidence: a fixture or real page where a container-level item produces a wrong review reading.
- **N3 — `other_controls` omits secondary anchors** (only `button/[role=button]/input/select/textarea` are listed; a second destination link inside the card isn't in `other_controls` though its hit is still recorded at photo/title points). Concern: design scope names cards with a second destination as reviewable for photo/title standing. Deferred: hits at the measured points carry `owning_anchor` so the evidence for the named cases exists; promotion evidence: a card variant whose secondary link needs enumeration apart from the point hits.
- **N4 — `overlay.bounds.left` omits `scrollX`** (top adds `scrollY`, left doesn't). Concern: asymmetric coordinates. Deferred: scroll-0 capture means scrollX is 0 in practice at this hook; promotion evidence: a capture where a covering overlay is measured after a horizontal scroll.

## Tests

The eight committed tests map to criteria 1-8 one-to-one and run the real CLI at the real boundary (headless Chrome over the fixture dist). The two `Test-Change` corrections (link-keyed card lookup, host:port `request_hosts`) cite real output. No assertion was weakened to pass. Criterion 8 is covered by the `timings` shape test plus the recorded table in report.md — the brief asks for a measurement record, which is present.

## Docs

`finished-site-review.md` Step 1 names the new fields — consistent with the diff. F3 is the remaining doc defect. No `AREA.md` in the diff.

## Verdict

**fix** — F1 (a reachable capture abort on an identified banner) plus F2/F4 (measurement-contract defects against criterion 3 and 1) and F3.

Last operation: review-A.md written; `akrogon phase storefront-capture` pending verdict call
Next: `akrogon phase storefront-capture check.repair --slot A --verdict fix` — routes to B's repair seat
