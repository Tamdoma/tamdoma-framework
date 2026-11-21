# Design: lighthouse-family-sample

## Binding decisions, verbatim

### Signposts (forks/signposts.md; A's picks under full autopilot, not operator words)

Questions:
2. Operator decisions (12 locks proven on Buffalo Exterminators). 2a land as decided; the consumer diff is evidence ported per mechanism after inspection on main, adapting mechanics to main's newer contracts; stale hunks dropped; a mistake found is fixed by A as a dated correction under the operator's 2026-11-20 words. 2b port consumer diffs whole. Steers every lock leaf.
3. "Decisions (lead agent, delegated)" headings (#748 to #754, #757, #760, #764). 3a ordinary forks with the lead agent's pick as the starting recommendation, kept unless main, a lock or question 4 contradicts it. 3b treat them as locks. Steers extraction, composition, assembly and browser-gate charts.
4. Where fixes sit. 4a fix the producer of the wrong state or the false check itself; no new acceptance path, gate or fallback unless a lock names it or nothing else catches the failure. 4b add an acceptance path per false positive. Steers #772, #762 and every checker leaf.
5. Proof and split. 5a recordings and synthetic fixtures; recorded evidence stays tied to the inputs it captured and changed behavior is proven separately; a paid re-record only when a leaf changes a model-facing input, under an operator-approved grant, one re-record leaf per recording family when several leaves change its inputs; deterministic work split from re-record work; one leaf per independently checkable outcome; blocked-by only on consumed output. 5b fresh live runs, one leaf per seed. Steers grants, the needs sheet and leaf split.
6. Consumers. 6a consumer repos are evidence, never edited; no migration of deployed sites; a producer that changes a field makes its consumer fail loud with no old-shape fallback, and a kit-file change's finding line names the re-copy. 6b leaves carry migrations. Steers every producer and kit leaf.

A's picks under full autopilot (signposts: A), 2026-11-20, not operator words:
- 2a, adapting mechanics to main's contracts (C Q9 9a), and where the map finds a site shape a lock's proof did not cover that breaks on main or the consumer copy, the leaf carries that case as a done-criterion with one right answer and A records the fix as a dated correction (D Q1 O2, narrowed to found breaks). Reason: the consumer diff is two "add issues" commits over 208 files and carries hunks already on main (D P2); the operator asked for anticipated breakages. Rejected 2b, a live Korvat run (D O3).
- 3a, bounded by 4a: a lead-agent pick that adds a check is kept only when nothing else catches that failure (D Q3 O2). Reason: removing over adding. Rejected 3b.
- 4a. Reason: removing over adding; #772 and #762 both have a producer-side fix (D P4, C P4). Rejected 4b.
- 5a, with re-records batched per recording family behind the leaves that change its inputs (D Q2 O2, C Q8 8a), and recorded evidence tied to its captured inputs (B Q1 O1). Reason: price and speed; six earlier charts already wait on paid grants. Rejected 5b.
- 6a. Reason: consumer repos are outside the destination; migrations are unasked scope. Rejected 6b.
Hard limits: no edit in any consumer repo; no live mutating outside call (Cloudflare, registrars, Lens, hosting ledger) without a grant on a throwaway target; no paid DataForSEO call; paid model runs only inside an operator-approved leaf grant; recordings are re-recorded, never hand-patched; no real client review text or reviewer names in fixtures.

Excluded here: signposts 1 (chart order) and 7 (new capabilities).

### Seed #759 Expected behavior (operator report, no decision)

The sample covers the site's page types, for example one route per template family or archetype, so a slow product template cannot pass unmeasured.

### Taken: lighthouse-sample.md (A)

A's pick under full autopilot, 2026-11-20, not operator words: 4a. Sample home, then the first route by path of every page file that renders two or more routes, then single-route pages (rows with one route or empty `sources`) by path until five pages; 404 stays excluded; the ok line states pages sampled, total routes and page files covered; a missing or invalid `.page-map.json` fails with one line naming the `page-map` gate, no first-five fallback; lighthouse-floor `timeout_ms` becomes 600000 with the same Bash-maximum source; `post-build-gate.md` and the gate description state the rule. Rejected 4b (A,B map): about 655 s worst case on Buffalo. Rejected composition families (not a gate input) and first-five with new wording (product template unmeasured). Cost: a heavy single-route page can miss the sample on a site with five or more templates (B rebuttal). Standing dissent: B prefers every page file uncapped.

Correction 2026-11-20 (slots/final-check-B.md F2): a valid page-map row whose `sources` name no page file, or more than one, joins the single-route pool; families count distinct eligible built routes per resolved page file; home counts once.

Correction 2026-11-20 (slots/final-check-B.md F1): the selection input `.page-map.json` sits outside dist and lighthouse-floor declares `artifacts: []`, so a map-only change keeps an old receipt for a different sample. The lighthouse-floor registry entry lists `${project_path}/.page-map.json` in its existing `artifacts` field; a map-only change invalidates the receipt. No runner change.

Correction 2026-11-20 (slots/final-check-D.md DF4): one page file can serve several composition families (`composition-checks.js`), so the Done when reads "one route of each multi-route page file".

### Taken: leaf-split.md (A)

A's pick under full autopilot, 2026-11-20, not operator words: 6a. Five standalone issues in framework:
- `motion-font-arming` (#776): leaf `motion-arms-after-fonts`.
- `first-paint-budget` (#757): leaf `first-paint-parallel-pairs`, blocked by `motion-arms-after-fonts`.
- `lighthouse-family-sample` (#759): leaf `lighthouse-family-sample`.
- `route-pass-reuse` (#793): leaves `first-paint-reuse` (helper plus first-paint), `lighthouse-reuse`, `contrast-reuse`, `capture-review-reuse`, the last three blocked by `first-paint-reuse`.
- `site-review-rerecord` (no source): leaf `site-review-rerecord`, blocked by `capture-review-reuse`, `page-unit-from-page-map`, `upstream-findings-to-operator`; its handoff waits on N1.
Rejected 6b: every report would wait on the paid grant.

/home/ivan/.akrogon/releases/ceb444fa08d15c8f39ccbbe1bcf5edea0bae2b40/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: own tests at the script boundary, as `test:lighthouse-floor` does: committed LHRs for selection and `evaluatePage`, and the suite's two real local Lighthouse launches kept as they are; no outside call, because the selection is mechanical and the scoring is already covered. The `artifacts` entry is checked at the runner's input boundary. No model or outside stage, no machinery.

## Held disagreements

- not a decision, the decision stands: B prefers every page file, uncapped (forks/lighthouse-sample.md, rejected 4b); cost about 655 s worst case on Buffalo. Stated limit: a heavy single-route page can miss the sample on a site with five or more multi-route page files.

## Leaf architecture

Owned surfaces: `selectPages` and the ok line in `scripts/verify-lighthouse-floor.js`; lighthouse-floor entry (`artifacts`, `timeout_ms`, description) in `verification-gates.json`; `subroutines/phases/post-build-gate.md` sample line; `test/lighthouse-floor.test.ts` cases.

Interfaces: `routeFileFor(entry)` returns the page source or a finding for zero or several; this leaf treats the finding as single-route pool, never as an invalid map. The `page-map` gate runs before lighthouse-floor in the registry.

State the change alters and its consumers: the sampled set is read by `lighthouse-reuse` (reuse on sampled routes only).

Exclusions: composition families as an input; every-page-file sampling; reuse (`lighthouse-reuse`). Recorded only (CHART.md Off route): `captureSlug` collisions, `priorPass` reviewed-dir carry, per-route store saves, capture kill-resume, worker Bash timeout guidance.

Dependencies: none.
