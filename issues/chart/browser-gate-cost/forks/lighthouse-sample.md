# Lighthouse sample by page file (#759)

## Question

Q4 Which routes does lighthouse-floor score?

### Carries

Seed #759 Expected behavior; signpost 4a.

## Findings

- `selectPages` in `verify-lighthouse-floor.js` sorts dist paths and takes home plus four (`PAGE_LIMIT = 5`) (A,B,D).
- `.page-map.json` (written by `kit/pattern-page-map-writer.cjs`, guarded by the `page-map` gate that runs before lighthouse) gives each route its `src/pages/` source; `routeFileFor` in `scripts/lib/architecture/composition-page-map-resolver.js` returns it; `template` is the shared layout (A,B,D). Rows may hold empty `sources` (`assertEntryShape`, `page-map/index.ts` `checkEntry`) (B rebuttal).
- Buffalo: 134 routes, 21 page files, 10 multi-route (A, D X5). At about 10 s per run and up to three runs per passing page, option a reaches 343 s and option b 655 s against `timeout_ms` 300000 (D X5).

## Taken

A's pick under full autopilot, 2026-11-20, not operator words: 4a. Sample home, then the first route by path of every page file that renders two or more routes, then single-route pages (rows with one route or empty `sources`) by path until five pages; 404 stays excluded; the ok line states pages sampled, total routes and page files covered; a missing or invalid `.page-map.json` fails with one line naming the `page-map` gate, no first-five fallback; lighthouse-floor `timeout_ms` becomes 600000 with the same Bash-maximum source; `post-build-gate.md` and the gate description state the rule. Rejected 4b (A,B map): about 655 s worst case on Buffalo. Rejected composition families (not a gate input) and first-five with new wording (product template unmeasured). Cost: a heavy single-route page can miss the sample on a site with five or more templates (B rebuttal). Standing dissent: B prefers every page file uncapped.

Correction 2026-11-20 (slots/final-check-B.md F2): a valid page-map row whose `sources` name no page file, or more than one, joins the single-route pool; families count distinct eligible built routes per resolved page file; home counts once.

Correction 2026-11-20 (slots/final-check-B.md F1): the selection input `.page-map.json` sits outside dist and lighthouse-floor declares `artifacts: []`, so a map-only change keeps an old receipt for a different sample. The lighthouse-floor registry entry lists `${project_path}/.page-map.json` in its existing `artifacts` field; a map-only change invalidates the receipt. No runner change.

Correction 2026-11-20 (slots/final-check-D.md DF4): one page file can serve several composition families (`composition-checks.js`), so the Done when reads "one route of each multi-route page file".
