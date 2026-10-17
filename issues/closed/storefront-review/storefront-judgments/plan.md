# Plan: storefront-judgments

Leaf debate: `debate: no` — direct synthesis from brief + design. Dependencies merged: storefront-capture (evidence fields live in `site-capture.ts`), remote-image-pattern (`pattern-optimized-image-template.astro` remote/local srcset forms live).

## Read first

- `.claude/skills/test-verify/subroutines/verify/finished-site-review.md` — judgment table, producer dispatch, site-review.json schema, verdict rules.
- `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts` — evidence fields the judgments read: `first_screen` (actions with `bounds`, `positioning`; `price_candidates` with `visible_first_screen`), `consent` (`overlay.found/identified`, `measurements.first_visit/dismissed`, `clicked`, `hidden_by_capture`), `images.items` (`natural_width`, `rendered_width`, `oversized_pointer`, `loaded`, `state`, `bytes`, `srcset`, `sizes`, `dpr`), `image_flags`, `cards.items` (`photo_point`/`title_point` `owning_anchor`, `other_controls`, `anchors_with_interactive_descendants`), `timings`; group `status: complete|incomplete`.
- `.claude/skills/test-verify/test/storefront-evidence.test.ts` — what each evidence field measures; card variant shapes.
- `.claude/skills/test-verify/kit/fixtures/storefront-capture/dist/` — proven storefront fixture markup to reuse (product variants, `cards.html`, `assets/*.png`).
- `.claude/hooks/tests/fixtures/finished-site-review/scripts/capture.ts` — `SLUGS`, `WRITER_UNITS`, compositions, manifests, `SEEDED` table.
- `.claude/hooks/tests/finished-site-review.test.ts` — `ROUTES`, seeded-findings assertions, replay blocks.
- `.claude/skills/test-verify/kit/fixtures/finished-site-review/{acceptable,unacceptable}/` — fixture dist HTML + `.build-origin.json` (build_id = sha256 of sorted routes joined by newlines) and `project/.build-published.json` (must carry identical build_id).
- `.claude/hooks/tests/fixtures/finished-site-review/README.md` — recording layout; re-record rule.
- `.claude/skills/arch-create-ia/libraries/product-page-guide.md` §3 Price + §5 Add-to-Cart — rewrite to first-screen outcome.
- `.claude/skills/design-create-components/subroutines/build/component-construction.md` — card rule goes here (Tailwind utilities, no empty scoped `::after`; see `design-create-components/libraries/tailwind-rule.md` allowed-list).
- `.claude/skills/design-create-components/kit/contracts.md` — one pointer line to the card rule.
- `.claude/skills/dev-build-astro/libraries/islands-patterns.md` — ProductCard example (~line 129) gets the title link per the rule.
- `.claude/skills/dev-build-astro/kit/pattern-optimized-image-template.astro` — the kit image pattern `image-delivery` names (Shopify width-sized srcset; non-Shopify remote bare src with dimensions; local width candidates).
- `learnings/LESSONS.md` — none binding; history files only document past mechanisms.

## Interfaces (no new code contracts)

- Measured JSON fields listed above are read verbatim; a group `status !== "complete"` is incomplete evidence (never pass, never fail) for the judgments that read it.
- Findings keep `{route, judgment, producer, evidence, summary}`; `evidence` cites the PNG, the measured-JSON field paths, and design artifacts.
- Judgment names appended to the open checklist table: `product-first-screen`, `image-delivery`, `card-navigation`.

## Decisions

- D1 — Producer dispatch: all three judgments produce page-level defects; the dispatch table gains one row per judgment naming `dev-assemble-batch` (rendered-page/assembly defect, same bucket as `colors`/`rhythm`). A `card-navigation` finding whose dead destination is absent from the approved composition goes `design-compose-batch`; anything unbindable stays `operator` per the existing fallback. Fixtures seed only the `dev-assemble-batch` branch.
- D2 — Judgment wording in `finished-site-review.md`: three rows added to the Step-2 table, each carrying the evidence inputs it reads and its valid variations stated beside it (per binding verbatim lists). `product-first-screen`: price and buy action in the first 800 CSS px of the 360x800 capture; sticky buy bar at load, price only in that bar, "Choose options" step, pre-order/sold-out states, taller gallery with title+price fitting are valid; a dismissible consent overlay's dismissed state decides, first-visit coverage is its own named finding, undismissed covering is a defect. `image-delivery`: `oversized_pointer` is a pointer only; verdict needs judgment context (high-density rendition, zoom/lightbox original, full-width hero, `object-fit: cover` crop); rule of comparison is the kit image pattern; `bytes` unavailable/zero never establishes cost; `state: unobserved` is reported unobserved; group `status`/`loaded` failures are unknown. `card-navigation`: decides from `photo_point`/`title_point` `owning_anchor` + composition which elements stand for the destination; dead photo/title tap or a secondary control swallowed by an overlay is a finding; second-destination cards not redesigned; informational cards and cart lines out.
- D3 — Page set per fixture case: one new route `/products/drain-jetter` (Acme Drains-branded product page) added to each case's dist, `project/.build-published.json`, producer tree (assembly unit `products-drain-jetter`, compose custom unit `products-drain-jetter`, writer unit `drain-jetter` of `product-page` unit_type), `capture.ts` `SEEDED`, replay `ROUTES`. One new route per case is the smallest set covering all three judgments.
- D4 — Unacceptable seeds (one defect per judgment, all on `/products/drain-jetter`): price + "Add to basket" below 800 CSS px (long spec block above them); product image `natural_width` far above rendered; related-products card whose `photo_point`/`title_point` `owning_anchor` is null with only a small CTA link.
- D5 — Acceptable variations on `/products/drain-jetter`: sticky bottom buy bar holding price + "Buy now" visible at load; `object-fit: cover` crop image flagged by `oversized_pointer`; related-products grid with a stretched-title-link card, a whole-card anchor, and a card with sibling "Add to basket" button keeping both actions.
- D6 — Consent states: the acceptable case does not seed a consent banner (decision answering the design's open question). Consent evidence behavior is already proven by storefront-capture's `product-consent`/`product-overlay` routes; `site-review.json` `unproven` gains a consent line. Rationale: re-recording runs over every route and a banner route would exercise the click-dispatch path; the judgment's consent branch stays documented but unproven at fixture level.
- D7 — `.build-origin.json` / `.build-published.json`: `routes` gain `/products/drain-jetter`; `build_id` recomputed as sha256 of sorted routes joined by newlines (same algorithm both cases use today) in both files per case; `built_at` may bump.
- D8 — New PNG assets live in each case's `dist/assets/`; generate programmatically (script of run only, not committed) with correct pixel dimensions matching the seeded claims; no binary editing by hand.
- D9 — Re-recording: `SITE_REVIEW_CASE=acceptable` then `SITE_REVIEW_CASE=unacceptable`, one after the other (shared consumer session lease); both run from this worktree HEAD per `capture.ts`. New `meta.json` keeps the sonnet-5-5-medium parent / opus-5-5-medium child pins.
- D10 — Review-step duration for criterion 6: measure per recording the span from the `run-site-capture` tool call's completion to the `site-review.json` write in `transcript-child.jsonl` timestamps; compare with the same span in the 2026-10-08 recordings (acceptable 03:55:15→03:56:02 ≈ 47 s class); record both spans plus each session's dispatched_at→stopped_at total in `implementation/report.md` beside what stays unproven (consent states at fixture level, real handsets, live storefronts, second CDN providers).

## Waves

Wave 1 (parallel, disjoint paths):
- U1 — Writer docs: `product-page-guide.md`, `component-construction.md`, `kit/contracts.md`, `islands-patterns.md`. Owns those four files.
- U2 — Judgment doc: `finished-site-review.md` judgment table + producer dispatch rows. Owns that file.

Wave 2 (parallel):
- U3 — Unacceptable fixture: `dist/products/drain-jetter.html`, `dist/assets/` images, `.build-origin.json`, `.build-published.json`. Owns `kit/fixtures/finished-site-review/unacceptable/`.
- U4 — Acceptable fixture: same shape under `acceptable/` with D5 variations. Owns `kit/fixtures/finished-site-review/acceptable/`.

Wave 3 (single — prerequisite: fixtures + doc landed; shared test resource is the leased consumer, so serial with nothing else):
- U5 — `capture.ts` producer tree + `SEEDED`; run both recordings serially; verify seeded findings land per case.

Wave 4 (single — needs recordings):
- U6 — `implementation/report.md`: added-review-time spans (D10), session totals, unproven list.

## Criteria → observations

- C1 (unacceptable findings w/ producer + fail): replay test `finished-site-review.test.ts` unacceptable block asserts seeded `{product-first-screen,image-delivery,card-navigation}` on `/products/drain-jetter` with `producer: dev-assemble-batch`, `kind: rendered_review`, verdict `fail`, plus measured-JSON evidence on the recorded capture. Proof cmd: `bun test ./.claude/hooks/tests/finished-site-review.test.ts`. Size: minutes (spawns emit + batch-lane per-producer in tmp). Rerun trigger: any change to recordings, emit/batch-lane CLIs, or fixture inputs.
- C2 (acceptable variations pass): same file, acceptable block: empty findings, `pass`, plus recorded `products-drain-jetter-360.json` assertions (sticky action bounds <800; `oversized_pointer` image present; card `owning_anchor`s non-null incl. sibling control). Proof cmd: same test file. Size: seconds. Rerun trigger: acceptable recording re-recorded.
- C3 (variations stated; incomplete≠pass/fail; bytes/unobserved rules): doc text assertions reading `finished-site-review.md` (judgment names + key rules present) plus recorded site-review `unproven` coverage; the recorded acceptable run's unexercised consent/unobserved-image evidence demonstrates the no-false-pass path. Same test file. Size: seconds. Rerun: doc edits.
- C4 (writer docs consistent): same doc assertions extended to the four writer files (first-screen outcome, card rule + stretched-link teaching, contracts pointer, ProductCard link). Same test file. Size: seconds. Rerun: doc edits.
- C5 (serial re-recording reproduces seeds + acceptable pass): C1+C2 assertions over freshly committed recordings; `meta.json` assertions pin capture_command + model; seriality is procedural (run one then the other), evidenced by `session.json` timestamps + `captured_at`. Same test file. Size: minutes. Rerun: any fixture/doc change requiring re-record.
- C6 (report records added review time): `implementation/report.md` content — leaf artifact, asserted by review, not by committed test (leaf dir is outside the repo). Observation: report contains per-case review spans beside 2026-10-08 spans, session totals, unproven list. Command: `cat` the report. Size: seconds. Rerun: report edits.

## Tests written at plan.synthesis (red until implementation lands)

Extended `.claude/hooks/tests/finished-site-review.test.ts`: `ROUTES += '/products/drain-jetter'`; unacceptable seeded entries for the three judgments; unacceptable measured-JSON evidence test; acceptable measured-JSON variation test; stub PNG count 10→12; writer/judgment doc presence test. Committed on the leaf branch with `Test-Change` trailer.

Intended red, recorded 2026-10-16: `check fsr-replay: 1 implementation/check-fsr-replay-1792173735809-1082583.log` — 12 fail / 14 pass. Every failure is an intended red: routes list, seeded findings, product-route capture JSON, doc presence, fixture route enumeration, stub count; replay emit and batch-lane blocks stay green on the old recordings. Criterion map: C1 → unacceptable seeded + measured-JSON tests; C2 → acceptable pass + variations tests; C3 → doc-judgment test + acceptable unobserved/pointer assertions; C4 → writer-doc test; C5 → C1+C2 assertions after re-record; C6 → report content (leaf artifact, no repo test).

Docs affected (agent + human): `.claude/skills/test-verify/subroutines/verify/finished-site-review.md`, `.claude/skills/arch-create-ia/libraries/product-page-guide.md`, `.claude/skills/design-create-components/subroutines/build/component-construction.md`, `.claude/skills/design-create-components/kit/contracts.md`, `.claude/skills/dev-build-astro/libraries/islands-patterns.md`, `.claude/hooks/tests/fixtures/finished-site-review/README.md` (route counts/seeded list line updates only).
