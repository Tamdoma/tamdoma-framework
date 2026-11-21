# Design: deferred-gtm-start

## Binding decisions, verbatim

### Signposts (forks/signposts.md; A's picks under full autopilot, not operator words)

Questions:
4. Where fixes sit. 4a fix the producer of the wrong state or the false check itself; no new acceptance path, gate or fallback unless a lock names it or nothing else catches the failure. 4b add an acceptance path per false positive. Steers #772, #762 and every checker leaf.
5. Proof and split. 5a recordings and synthetic fixtures; recorded evidence stays tied to the inputs it captured and changed behavior is proven separately; a paid re-record only when a leaf changes a model-facing input, under an operator-approved grant, one re-record leaf per recording family when several leaves change its inputs; deterministic work split from re-record work; one leaf per independently checkable outcome; blocked-by only on consumed output. 5b fresh live runs, one leaf per seed. Steers grants, the needs sheet and leaf split.
6. Consumers. 6a consumer repos are evidence, never edited; no migration of deployed sites; a producer that changes a field makes its consumer fail loud with no old-shape fallback, and a kit-file change's finding line names the re-copy. 6b leaves carry migrations. Steers every producer and kit leaf.
7. New capability seeds (#782 live-site DataForSEO audit, #745 ecommerce dataLayer events). 7a the smallest useful outcome inside existing machinery, no paid DataForSEO call at charting. 7b a full new blueprint. Steers live-site-audit and analytics-tags.

A's picks under full autopilot (signposts: A), 2026-11-20, not operator words:
- 4a. Reason: removing over adding; #772 and #762 both have a producer-side fix (D P4, C P4). Rejected 4b.
- 5a, with re-records batched per recording family behind the leaves that change its inputs (D Q2 O2, C Q8 8a), and recorded evidence tied to its captured inputs (B Q1 O1). Reason: price and speed; six earlier charts already wait on paid grants. Rejected 5b.
- 6a. Reason: consumer repos are outside the destination; migrations are unasked scope. Rejected 6b.
- 7a. Reason: smallest useful outcome; no paid call at charting (C, D). Standing dissent: B prefers 7b for #782.
Hard limits: no edit in any consumer repo; no live mutating outside call (Cloudflare, registrars, Lens, hosting ledger) without a grant on a throwaway target; no paid DataForSEO call; paid model runs only inside an operator-approved leaf grant; recordings are re-recorded, never hand-patched; no real client review text or reviewer names in fixtures.

### GTM loader policy (forks/loader-policy.md)

#### Taken

A's picks under full autopilot, 2026-11-21, not operator words.

- 1a. Reason: speed and price signposts; the operator's recorded practice on two sites; D's point that an election has no evidence at plan time. Rejected 1b (a field nobody can choose well; removing over adding). Rejected 1c (measured cost). The 1.5 s constant's source is the #786 measurement, written once in `gtm.md` with that source. Standing dissent: B holds 1b. Costs recorded, not removed: early leavers, first-tap native click conversions (unmeasured), late Conversion Linker on fast ad bounces (D R9), GA4 engagement shift on rebuild (D R10), project-authored thank-you pages.
- 2a. Reason: no measurement and the analytics-id gate reads the `src` literal (B, D).

Binding avoidance mechanisms: consent defaults inline before the start function; one idempotent start; timer from window load, never interaction only; the generated thank-you page's lead seed calls the start; immediate never bypasses consent; noscript iframe kept; offer-page install unchanged; `verify-script-execution.js` untouched; proof runs the snippet extracted from `gtm.md`, never a hand-written copy.

Chosen drawing (1a):

```text
head: dataLayer + consent
      start() defined
load ──1.5 s──> start()
tap/key/scroll ─> start()
thank-you page ─> start() now
```

Correction 2026-11-21, A (final-shape check, slots/final-shape-B.md, slots/final-shape-D.md):

- `start()` owns the `{'gtm.start', event: 'gtm.js'}` push and the script injection, so any push made before it (the thank-you lead) sits earlier in the queue than the `gtm.js` message (D X5).
- The generated thank-you lead seed (`kit/status-lead.js` `initStatusLead`) dispatches one document event right after its `gtm` branch push; the `gtm.md` head block listens for it and calls `start()`. No listener (offer installs, older layouts, ga4-direct, none) means nothing happens and nothing throws (D X6, B F3). Direct and repeat thank-you visits carry no lead and use the timer.
- Drop "after consent on deny-first": the kit emits no consent block on the loader; the binding rule is that the consent default call precedes `start()` (D X7, B F4).
- Idle proof uses a controlled browser clock: zero `gtm.js` requests just before load + 1500 ms, one at or after it (B F5).
- The lead-trigger `shared-gtm` project's hand-written `Analytics.astro` and its `defer_gtm` variant are replaced at test time by the blocks extracted in order from `gtm.md` "### 1. Create Analytics Component" (D X8, X9); the deleted `defer_gtm` spec's property (the lead lands with a late loader) is carried by the new thank-you criterion; the thank-you page is the generator's own output.
- Recorded cost: a start at load + 1.5 s can fall inside one Lighthouse trace and outside another, so `lighthouse-floor` scores may vary between runs (D X10, model-knowledge).
- These corrections change the contract, so the leaf review exchange checks them in the drafted brief and design.

Correction 2026-11-21, A (leaf review, slots/leaf-review-B.md, slots/leaf-review-D.md); replaces the seed-dispatch and `defer_gtm` lines of the earlier correction:

- No `status-lead.js` edit and no document event. The `gtm.md` head block calls `start()` on `DOMContentLoaded` when the URL carries the `form` query parameter that `initStatusLead` reads. The seed is `is:inline` in head (`scripts/generate-status-pages.mjs`), so its push precedes the `gtm.js` message. This covers generated pages the generator preserves on existing sites, new pages and project-authored pages with the seed (D Y5). Cost: `gtm.md` is a second reader of the parameter name; the thank-you criterion is the agreement check.
- The `defer_gtm` variant and `e2e/shared-gtm-deferred.spec.ts` stay unchanged: they carry the closed lock `issues/closed/form-status-pages/status-page-generation` DC4 (a lead under delayed consent is sent after consent) for older consent-blocked installs (B F6). The extracted `gtm.md` component is built as its own case.
- The harness fills the component's consent placeholder from `dev-build-astro/subroutines/analytics/consent-lifecycle.md` "### 2. Map Consent Defaults" before building, and runs `verify-consent-lifecycle.js`, `verify-analytics-id.js` and `verify-script-execution.js` (each takes `--dist-root` and `--analytics-config-path`) on that built dist (B F5, D Y7).
- Each named input (pointerdown, keydown, scroll, touchstart) gets its own controlled-clock case: one request, none added by the timer (B F7).
- The cost list sits in `gtm.md` Notes outside the fenced component; the component keeps only the constant's source comment (D Y8).

Excluded here: forks/event-contract.md (the implementation guide snippet copy and `container.load` are removed by `analytics-open-events/open-event-items`; nothing in arch-create-analytics-config is edited by this leaf).

/home/ivan/.akrogon/releases/63efc2d70ff02bd2d3229005cb103aee5741a459/skills/chart-issues/assets/standing-design.md

Interpretation: criteria 1 to 4 are new behavior on the real boundary, a browser over a built Astro page, using the existing lead-trigger Playwright harness and its `gtm.js` stub (existing machinery); the component under test is extracted from `gtm.md` and its consent placeholder filled from `consent-lifecycle.md`, following `test/ga4-click-binding/run.js` `extractHandlerSource`, never hand-copied. Criterion 1 is shown failing on main. Criterion 3 is also the agreement check between the `form` parameter `gtm.md` reads and the one `kit/status-lead.js` reads. The cost claim is structural work removed (no `gtm.js` request before load + 1.5 s on an ordinary page), not an LCP number; the #786 PSI table is evidence tied to its own inputs. Criterion 5 keeps the closed lock `issues/closed/form-status-pages/status-page-generation` DC4 (a lead under delayed consent is sent after consent) through the unchanged `defer_gtm` case. The cost list in `gtm.md` Notes is text read by the reviewing seat; it takes no test. No model or outside call. Recording: `.claude/hooks/tests/fixtures/internal-gate-function/recordings/pre-page` embeds the `gtm.md` body; its held re-record draft (extraction-lane) is blocked by this leaf under needs row N1; this leaf changes no recording.

## Held disagreements

- not a decision, the decision stands. Against loader-policy 1a: B (slots/map-B.md F4, slots/map-rebuttal-B.md F3) holds a per-site election with today's immediate install as the default. Fact: the reporter measured GTM against no GTM, not first-tap loss or the value of early traffic elsewhere. Consequence if built as written: a local-business visitor tapping a `tel:` link before load + 1.5 s is not counted as a phone conversion. State: unanswered (autopilot); recorded as a cost in `gtm.md` Notes.
- not a decision, the decision stands. D (slots/map-D.md R9): ad sites lose the ad click capture on fast bounces. State: recorded cost.

## Leaf architecture

- Owned: `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md` "### 1. Create Analytics Component" (loader script replaced by `start()`, the timer, the interaction listeners and the `form` parameter start; one comment naming the 1500 ms constant's source), its checklist and notes lines that say the container loads at parse or "must be early in <head>", and its Notes (the recorded costs: early leavers, first-tap native click conversions, late Conversion Linker on fast ad bounces, the GA4 engagement shift on rebuild, Lighthouse run-to-run variance); `.claude/skills/dev-build-astro/test/lead-trigger/` (`run.js` builds a case from the extracted component with the filled consent placeholder and runs the three gates on its dist; the new cases; `defer_gtm` and `e2e/shared-gtm-deferred.spec.ts` unchanged).
- Literal interfaces: `start()` is idempotent (a second call does nothing); the `form` query parameter name matches `kit/status-lead.js`.
- Consumers of the changed state: `verify-consent-lifecycle.js` (`DYNAMIC_LOADER_PATTERN` must still find the `gtm.js?id=` source assignment inside `start()`); `verify-script-execution.js` (`pollLoaderRequest` within `POLL_DEADLINE_MS` 10000 after navigate; a 1.5 s timer after load fits; not edited, overlap with `issues/open/consent-reject-pin/reject-literal-removal`); `verify-analytics-id.js` `extractLoaderIds` (finds the GTM ID through the noscript `ns.html?id=` iframe, kept); `scripts/generate-status-pages.mjs` (emits the `is:inline` head seed and preserves existing pages; not edited); `lighthouse-floor` (scores may vary run to run, recorded cost). Open for the plan: whether any SPA-mode (`spa_mode: true`) page-view push needs ordering against `start()`.
- Overlap: seed #795 (`issues/seeds/795-analytics-apply-arm-was-agent-run-curl.md`, uncharted 2026-11-21) edits `gtm.md` notes and the `kit/status-lead.js` comments and moves the GTM lead trigger to DOM Ready; file overlap only. Under this leaf the lead push already precedes the `gtm.js` message on a `?form=` page.
- Excluded: `kit/status-lead.js` (unchanged; no event dispatch); `ga4-direct.md` (fork 2a); the offer-page install (`gtm.md` ends itself when `offer_slug` is bound); a consent block on the loader (the kit emits none); `goal-to-gtm.md` and container triggers; arch-create-analytics-config files; consumer repos (signpost 6a; a site re-copies the kit to get the change).
