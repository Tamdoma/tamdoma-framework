# Merged notes, forks review-unit, findings-and-exit, inline-html, 2026-11-22

Sources: map-A.md, map-B.md, map-C.md, written blind against the same questions; used as each fork's blind notes. Tags name the seats that wrote the line. Spot-checked by A on main: `SITE_REVIEW_WIDTHS` [360, 1440] with one first-screen screenshot each (`site-capture.ts`); `page-measure.mjs` settle finishes finite animations only; `priorPass` refuses a route with any finding on it; `sanctions.md` "hand-written only", `matchSanction` exact `rule_id` plus exact `scope` or `*`; HALT Protocol bound in `_shared/common-boilerplate.md`.

## State on main (A, B, C)

- #804: the look exists only as the render-verify census, first screen only (B); no section-versus-binding check (A, B, C); `product-first-screen` product pages only though `first_screen` is measured on every route (A, B, C). The walk's 1,381 images came from site-local tile and census scripts (B).
- #827: the landed `capture-review-reuse` key is the cause (A, B, C); tests assert a shared CSS change reruns every route (B, C); `png_sha256` only checks file integrity (B); 0 reused routes in all 9 Buffalo manifests (B).
- #828: per-route findings, operator findings listed every run (A, B, C); `priorPass` refuses carry on any route with a finding, operator ones included, so open decisions are re-judged every round (B, C); `upstream-findings-to-operator` raised operator volume (B, C).
- #829: Repair Lane names exits by cause, none for "only small items remain" (B, C); the HALT Protocol 2-round bound exists and Repair Lane does not point at it (A, B); a mini-blueprint phase loops through the real Repair Lane (B).
- #815: data side keeps tags and entities, rendered side parses (A, B, C); word-stream fallback also fails (A, B, C); no fixture covers it (A, B, C).

## review-unit

Q1 sample
- a first member per page file, 21 looks on Buffalo (A as base, C a). Cost: misses section variants, the Kenmore/Getzville double grid (B, C).
- b smallest set showing every section shape per page file from measured `structure_signature`, plus custom and status pages, plus members whose existing measurements are outliers (`overflow_x_px`, `first_screen.actions` below the first screen) (B K1b + P2, C c). Buffalo 24 looks, 36 if adjacent pairs count (B). A script picking what gets looked at is a coverage rule, not a verdict (B; A agrees).
- c one per distinct section order, 61 looks (B). Static HTML clustering without a browser (C b) misses CSS-only wraps (C).
- Family definition: page file with 2 or more routes from `.page-map.json`, the repair unit and the `selectPages` grouping; one grouping, not a third copy (B, C).
- Evidence: Buffalo 21 page files, 10 families with 123 routes, 11 custom, 61 section orders (B, computed from capture JSON).

Q2 look placement
- a existing finished-site review, sampled, full-page scrolled tiles, `first-screen` judgment widened to every page with a main action over existing `first_screen` evidence (A, B, C). Removes the site-local tile and census scripts a walk would rebuild (B).
- b build-verify script gate (A c, B K2b, C b partly): needs a render contract that does not exist and adds a check against the sibling locks (A, B). C b's literal positional-`images[i]` check in `verify-astro-architecture.js` is a separate contract check (C).
- c assembly worker look: no per-unit build exists (B); builder grades own work (C).
- "Hero action inside 360x800 on service/location pages" is reporter text, not operator words: a model checklist row, not a script bound (A, B, C).

Q3 reuse
- b key on rendered capture plus judging inputs, drop `site-capture`'s `route-verdicts` use, `capture_ids` pairs and `prior_review` copy (B K3b, C b, A a). Needs deterministic capture: Buffalo 1440 PNGs differ on 134 of 134 routes between captures, the whole difference on unchanged pages is a looping animation at bottom right; pause looping animations at a fixed time before the screenshot (B P1); canonical measured JSON without `timings` (C).
- a two-tier (input key then render hash) (C a). Keeps the coupling.
- c dependency graph fails: one shared CSS chunk renames every route's `<link>` (B, C).
- d no carry, sample is small (A c). Cost: re-judging unchanged pages raises new nits each round, which is what drove the six rounds (B K6a reasoning).
- Not this chart: the same key in first-paint, lighthouse-floor, contrast (A, B, C).

## findings-and-exit

Q1 finding shape
- a one finding per cause with `routes[]`, prior cause list as reviewer input, closed judgment list (B K5a, C a, A F5). Evidence the model drifts unaided: 68 summaries for about 15 causes in review 53d91305, judgment names changed across 9 reviews (B). Breaks `priorPass`, the `site-review:<route>:<judgment>` token and recorded fixtures, all in this chart (B, C). C adds `severity` to the shape (see Q3).
- b per-route rows plus `cause` (B, C b): the model still writes every row.

Q2 decision home
- a change-it is a source repair; keep-it is a `sanctions.yaml` entry scoped to the cause; reviewer reads sanctions before judging; sanctioned and operator findings stop blocking carry (A, B, C). Matching a new finding to an old decision is the reviewer's call, recorded by cause id; a script checks the id resolves (B). Keep the scope change inside the rendered review's resolver so other sanction consumers do not change (B).
- Open: may an agent write a sanction from the operator's quoted words? `sanctions.md` says hand-written only (B Q1, C).
- Stale decisions: a sanction no finding refers to is printed as unused (B P3); bind to cause and date (C).
- b new decisions file: second home (A, B, C). c hook state: voided by every rebuild (B).

Q3 stop rule
- a carry by render ends re-raising on unchanged pages; Repair Lane points at the existing 2-round bound and its `HALT: INCOMPLETE` exit; no new number or field (B K6a, A F6a text part).
- b reviewer marks blocking or advisory, gate passes on advisory only (C a, B K6b). Matches #829's expected-behavior words (B). Risk: drift, Buffalo `severity`/`confidence` appeared and vanished between reviews (B).
- b+ repeat-cause non-convergence exit (C b): the existing bound already says "a returning identical finding ends the rounds early" (A).
- c operator cap or spend guard: needs the operator's figure (A, B, C).
- d `batch-lane.ts repair` refuses round 3 (A F6a script part): the round number is caller-supplied, so the refusal adds a check without new evidence (A on reflection).

## inline-html

- a data strings through the rendered side's parser path, one exported function (A, B, C a). Fixes entities too (B, C). Case: a literal `<` such as "< 5 minutes" stays text (B).
- b regex strip: second weaker rule (A, B). c in `normalizeText`: changes mockup and writer sides that #771 kept byte-identical (B).

## Removals (A, B, C)

`site-capture` `route-verdicts` use and store file, `capture_ids` pairs, `prior_review` copy (B, C); per-route judging of every route (A, B, C); per-route finding rows and "operator findings stay listed" for answered causes (A, B, C); `product-first-screen` product-only scope (A, C); "The checklist is open" (B); browser-gate-cost's waiting `site-review-rerecord` draft, whose criterion proves the carry this chart deletes (B, C).

## Proof (A, B, C)

Script-only from committed Buffalo copies: sample selection (`.page-map.json` plus `structure_signature`), carry by render (the 9 manifests), cause fan-out and decision match at `gate-repairs.ts emit`, #815 fixture. One browser test without a model: a page with a looping animation captured twice gives equal hashes (B). Model stage: one paid re-record of `.claude/hooks/tests/fixtures/finished-site-review/recordings/` after every doc-changing leaf, replacing browser-gate-cost's waiting re-record (A, B, C); recordings are already stale (B).

## Leaf split

- inline-html leaf, no dependency (A, B, C).
- capture-by-unit: sample, tiles, deterministic capture, carry by render (B L2, C 2, A L1/L2).
- findings-by-cause: review Steps 2 to 4, `mapFindings` fan-out, sanctions read, first-screen widening, Repair Lane text; blocked by capture-by-unit (B L3, C 3). B keeps Repair Lane text separate (L4) when independent.
- paid re-record, blocked by both, waits on N2 (A, B, C).

## Where slots differ

1. Q1 sample: first member (A, C a) vs structure set plus outliers (B, C c).
2. Q3 reuse: none (A) vs render key (B, C).
3. Stop rule: severity field (C) vs existing bound (A, B).
4. Positional `images[i]` literal check (C) in or out of this chart.
5. Who writes a keep-it sanction (B Q1).
