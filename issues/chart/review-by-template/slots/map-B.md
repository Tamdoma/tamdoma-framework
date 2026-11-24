# Map B: review-by-template

Slot B, 2026-11-22, main at 154753429c. Written blind. `S/` = `.claude/skills/`. Buffalo = the read-only site repo; `T/` = its `.spec/workspaces/website/logs/testing/test-verify/`. Code facts were gathered by readers and the lines this map depends on were re-read by B. Items marked (low) are low confidence.

## 1. What main does now, per seed

- **#804: unchanged.**
  - Build-verify has 19 blocking gates (`S/dev-build-astro/verification-gates.json`). Three open a browser: `script-execution` (one page), `first-paint` (every route), `lighthouse-floor` (home plus the first route of every page file with 2 or more routes, `selectPages` in `verify-lighthouse-floor.js`). None looks at layout.
  - Variant parity loads the mockup and dist `/` only (`verify-variant-parity.ts`, `variantUrl`, `distUrl`). It is prose in `post-build-gate.md` Gate 3 and is not in `verification-gates.json`.
  - `page-assembly.md` "Mockup Fidelity Gate" compares section inventory only. "Build-time completeness audit" reports only sections that resolve to null. Both are prose with no script.
  - The finished-site review judges every route (`finished-site-review.md` Step 2), but its PNGs are the first 800 px only: 360x800 and 1440x800 (`SITE_REVIEW_WIDTHS` in `site-capture.ts`; one unflagged `screenshot` op in `page-measure.mjs` `measureOnce`; Buffalo `privacy-1440.png` is 1440x800). Below the fold the reviewer has only measured JSON.
  - New finding: the walk's 1,381 images were not framework output. They are scroll tiles from a site-local script, `c2-tile-capture.ts`, next to the site-local `c1-dom-census.ts` (Buffalo `.spec/workspaces/website/deliverables/testing/render-verify/buffalo-exterminators/`). The framework review cannot see a card section, so the walk built its own capture.
  - `product-first-screen` covers product pages only, though `first_screen` evidence is collected on every route (`routeScrollEvidence` in `site-capture.ts`).
  - Landed and related: `page-unit-from-page-map` joins a finding's route to its assembly unit through `.page-map.json` (Step 4). The unit exists for repairs, not for capture or judging. `lighthouse-family-sample` is the precedent for sampling by page file.
- **#827: unchanged. The landed leaf is the mechanism the seed reports.**
  - `capture-review-reuse` (594a0c43cb) keys a route on `sharedOutputsHash` (every non-HTML dist file) + `dependsOnHash` + settings + the route's HTML bytes (`openRouteVerdicts` in `S/_shared/libraries/route-verdicts/index.cjs`).
  - `png_sha256` is used only to check stored files are intact (`priorPass`) and inside `capture_id`. No code compares a new render with an old one.
  - All 9 Buffalo manifests show `reused: true` on 0 routes.
  - `first-paint`, `lighthouse-floor` and text contrast share the same base key. They are script-only, so they cost time, not model spend.
- **#828: unchanged, and one landed leaf raised the volume.**
  - A finding is `{route, judgment, producer, evidence, summary}` (Step 3). It has no id, cause or severity.
  - "Operator findings stay listed" on every run (Step 4).
  - `priorPass` refuses reuse for any route that has a finding, operator findings included. So a route with an open decision is re-judged every round and the decision is raised again. This is the mechanical cause.
  - `upstream-findings-to-operator` turned every `write-batch` and `design-compose-batch` finding into an operator row. Buffalo operator rows went 68, 83, 105, 151.
  - `gate-repairs.ts` `mapFindings` does no grouping. `batch-lane.ts repair` already merges repairs by producer, unit and kind. Only findings and dispositions are per route.
  - `sanctions.yaml` exists (`S/_shared/schemas/sanctions.md`, `matchSanction` in `sanctions-register/index.js`). It matches on exact `rule_id` (the subroutine id) plus one exact scope string, turns a finding into WARN without removing it, and is hand-written by the operator only. Buffalo has no sanctions file. Its three answers live only as prose in handoff objectives and `review-brief.md`.
- **#829: partly fixed.**
  - `repair-gate-exits` named an exit per cause in `parallel.md` "Repair Lane". No exit covers "only small items remain".
  - A review whose findings are all operator rows passes and closes (`finished-site-review.md` Step 4; `checkGateRule` in `advance-phase.ts`).
  - The loop driver is that any unsanctioned `dev-assemble-batch` finding fails the review, whatever its size.
  - An existing bound, "At most 2 repair rounds per check per artifact ... a returning identical finding ends the rounds early", sits in `S/_shared/common-boilerplate.md` (halt protocol). Repair Lane does not point at it.
  - The mini-blueprint plan has no exit field and lists "No new schema field" as a non-goal (`mini-blueprint-plan.md`). A plan phase is a repairs gate only through a real blueprint phase name (`admin-design-mini-blueprint/SKILL.md`), so the loop is the Repair Lane.
- **#815: unchanged.**
  - Data side: `stripHtmlComments` and `stripInlineMarkdown` in `render-paragraph-coverage/scripts/lib/data-extractor.ts`. No tag strip, no entity decode.
  - Rendered side: `extractMockupCorpus` (`mockup-paragraph-coverage/scripts/lib/mockup-extractor.ts`) uses `node-html-parser` `structuredText` plus `decodeHtml`.
  - Both sides then share `normalizeText`. #771 (`render-coverage-shapes`) added `matchParagraph` and `wordStream` in `coverage-core.ts`. They keep tag names and attribute values, so the miss stays.
  - None of the 28 fixtures under `render-paragraph-coverage/kit/fixtures/` has an inline tag or entity.

## 2. Open forks

**K1. What is the unit, and which members get looked at?** Lock 2a fixes the unit. It does not say which member. Buffalo numbers, computed by B from `T/site-review/capture/*.json` `structure_signature` and `website/.page-map.json`: 21 page files (10 families with 123 routes, 11 custom pages) and 61 distinct section orders.
- K1a: first member by path, the `selectPages` rule. 21 looks. Removes the most cost. Misses any section variant the first member lacks. The Kenmore and Getzville double grid is exactly that case.
- K1b (recommended): per page file, the smallest member set that shows every rendered section and layout shape, picked by script from `structure_signature` (already measured per route by `EXPR_STRUCTURE` in `page-measure.mjs`). Custom pages are always looked at. Buffalo: 24 looks, or 36 if every adjacent section pair must also be seen, which the `rhythm` judgment needs. Removes about 75% of looks. A defect with no structural trace on an unsampled member is missed (P2).
- K1c: one member per distinct section order. 61 looks. Safest, saves about half.
- All options: capture and measurement still run on every route by script. That is the site-wide pass.
- Family definition: main has two. Composition `templates/<stem>.json` (`resolveFamilies` in `S/_shared/scripts/family-membership.ts`) and page file with 2 or more routes (`selectPages`). The repair unit is the page file, so use that one and export one grouping helper instead of writing a third copy.

**K2. Where does the #804 look live?**
- K2a (recommended): in the existing finished-site review. Give sampled members and custom pages scrolled tiles, so the reviewer sees the whole page. No new step, no new gate. Removes the site-local tile and census scripts every walk would otherwise rebuild. Could invite a later ask to move the look before build-verify closes.
- K2b: a 20th build-verify gate, a script that compares rendered section content to its binding. It needs a per-component render contract that does not exist, and it adds a check against the sibling locks. Text payloads are already covered on every route by render coverage.
- K2c: each assembly worker opens its own template in a browser. Earliest catch. No per-unit build exists at that phase, so it needs a dev server per batch.
- Sub-question for A: #804 "Expected behavior" asks for the hero's main action inside the first 360x800 screen on service and location pages. That text is the reporter's, not the `## Operator decision` section. Without the operator's words it is a checklist row for the model, widening `product-first-screen` over `first_screen` evidence that already exists. It is not a script bound (Q2).

**K3. Reuse key.**
- K3a: keep the input-bytes key. Nothing changes and #827 stays.
- K3b (recommended): key on the rendered capture, per unit. Capture every route each round by script. A unit is judged again only when a sampled member's tile hashes differ from the ones the last review judged, or a judging input changed (design inputs, checklist). Removes `sharedOutputsHash` and HTML bytes from this checker's reuse decision, and with them the `route-verdicts` store for `site-capture`, the two-id `capture_ids` carry and the `prior_review` copy. The previous manifest and `site-review.json` become the only state. Risk: capture is not deterministic today (P1), so reuse would silently never apply. That fails safe but saves nothing.
- K3c: dependency graph per route. Does not work. A renamed shared CSS chunk changes the `<link>` in every route's HTML, so every route still looks changed unless bundler names are normalized, which is new machinery.
- Not this chart: the same key in `first-paint`, `lighthouse-floor` and contrast (lock #793). Record only.

**K4. Where does an answered decision live?**
- K4a (recommended): two cases, no new file. A "change it" answer is a repair in the owning source. The render then matches its approved input and the finding does not come back. A "keep it" answer is a sanction in the existing `sanctions.yaml`, scoped to the finding's cause id (K5) instead of an artifact path. A finding that carries a recorded decision stops blocking reuse of its unit. Removes the listed-forever rule. Could break other sanction consumers if the scope meaning changes for them (`verify-composition-coverage.js`, `test-audit-design-impeccable`), so keep the change inside the rendered review's resolver. The hand-written rule makes the operator edit YAML per answer (Q1).
- K4b: a new per-workspace decisions file that the orchestrator writes from the operator's words. Easier to write. It is a second home next to sanctions and lets an agent record its own approval.
- K4c: `residue_acceptances` in hook state (`residue-triage.ts`). Rejected: it is keyed to an evidence revision, so every rebuild voids it.
- Either way, matching a new finding to an old decision is a similarity call, so the reviewer makes it and records the id. A script only checks that the id resolves.

**K5. Findings by cause.**
- K5a (recommended): one finding per cause: `{cause, judgment, producer, summary, routes[], evidence}`. The reviewer gets the previous round's cause list as input and reuses an id or mints one. `mapFindings` fans a cause out to repair units by script through `.page-map.json`. Removes per-route rows. Breaks `priorPass` (reads `finding.route`), the `site-review:<route>:<judgment>` token, and the recorded fixtures' assertions. All three sit inside this chart.
- K5b: keep per-route rows, add a `cause` field, group in the report. The model still writes every row.
- Evidence the model cannot keep causes stable unaided: Buffalo review `53d91305` has 68 summary strings for about 15 causes, and the `judgment` vocabulary changed across the 9 reviews (hero, library-match, copy, operator-decision). Close the judgment list: drop "The checklist is open" in Step 2, or have a script check names against the table.

**K6. The walk's stop rule.**
- K6a (recommended): let K3b and K4a end the loop, then name the existing bound. Buffalo's "new nits every round" came from re-judging all 134 unchanged pages fresh. With carry by render, a round can raise findings only on units a repair changed. Repair Lane then points at the existing 2-round rule and its residue-triage exit for those units. No new number, no severity field.
- K6b: the reviewer records blocking or minor per finding, and the lane exits to the operator when only minor and operator items remain. This matches #829's expected behavior word for word. It is a model choice, recorded, so it is allowed. Risk: it drifts toward all-minor or all-blocking, and Buffalo already shows `confidence` and `severity` appearing and vanishing between reviews.
- K6c: a spend guard or a new round cap. Needs the operator's figure (Q3).
- The rule belongs in `parallel.md` Repair Lane. It then covers full and mini walks, and the mini-blueprint plan needs no new field.

**K7. #815 fix site.**
- K7a (recommended): on the data side, turn each data string into text with the same parser path as the rendered side. Export one string-level function from `mockup-extractor.ts` and call it where `stripHtmlComments` is called. One rule for both sides. It also fixes entities (`&amp;`, `&nbsp;`), which the seed does not name. Risk: a data string with a literal `<`, such as "< 5 minutes", may be parsed as a tag (low). Make it a done-criterion case.
- K7b: a regex tag strip in `data-extractor.ts`. Smaller diff. It is a second, weaker rule and leaves entities broken.
- K7c: strip tags inside shared `normalizeText`. Changes the mockup gate and the writer side, which #771 required to stay byte-identical.

## 3. Removals

- R1: `site-capture`'s use of `openRouteVerdicts`, `sharedOutputsHash` and the HTML-bytes key; the store file `node_modules/.cache/route-verdicts/v1/site-capture.json`; `capture_ids` pairs; `priorPass`'s stored-file check. Evidence: only `site-capture.ts` calls `verdicts.key()`. The other three checkers keep the helper.
- R2: `finished-site-review.md` Step 2 "For every `reused: false` route ... read both PNG widths", replaced by sampled units.
- R3: per-route finding rows; "operator findings stay listed" for answered causes; the `site-review:<route>:<judgment>` token.
- R4: "The checklist is open" in Step 2, if A closes the list (K5).
- R5: the waiting `site-review-rerecord` draft in `issues/chart/browser-gate-cost/slots/leaf-drafts/`. Its criterion 1 proves `reused`, `prior_review` and the HTML-only carry, which K3b deletes. Replace it with this chart's re-record (section 4).
- R6, outside the framework: the walk's `c2-tile-capture.ts`, `c1-dom-census.ts` and the `review-brief.md` "already decided" lists become unneeded. Lock 6a means Buffalo is not touched.
- Not removable: the capture of every route at 360 and 1440. It is the script pass and the source of the hashes.

## 4. Proof

Script-only, from committed fixtures, no model cost:
- Unit and sample selection: Buffalo `.page-map.json` plus the `structure_signature` objects cut from the 268 measured JSON files give a real-size input with known answers (21 files, 10 families, 24 or 36 looks by rule).
- Reuse by render: the 9 Buffalo manifests (about 95 KB each, `png_sha256` on all 268 captures) replay "which units changed" at real size. They are also the red-first case: today no consecutive pair has a route with both widths equal, apart from 1 route in one pair.
- Deterministic capture: a browser test with no model. A fixture page with a looping animation, captured twice, must give equal hashes. `storefront-evidence.test.ts` already asserts equal 360 hashes across two runs.
- Cause fan-out and decision match: hand-written findings at the `gate-repairs.ts emit` boundary, as `upstream-findings-to-operator` did.
- #815: one new fixture directory, run by `validators:verify-render-coverage-fixtures`, red before the change. Take the strings from Buffalo `src/data/_approved/pages/homepage.json`.

Needs a model stage: that the reviewer judges only sampled units from tiles, writes cause-keyed findings, reuses prior cause ids, honors decisions and carries unchanged units.
- The recordings under `.claude/hooks/tests/fixtures/finished-site-review/recordings/` are tied to `finished-site-review.md` (fixture README). They are already stale: recorded 2026-10-16, and the doc changed on 2026-11-20 and 2026-11-21. Neither recording contains `capture_id` or `reused`.
- Any Step 2 or Step 3 edit is a model-facing input change, so one paid re-record is unavoidable. Cut it into its own leaf (5a), run it once after every doc-changing leaf lands, and let it replace browser-gate-cost's waiting re-record: same directory, same driver (`scripts/capture.ts`), one grant. Paying for the waiting leaf first buys recordings this chart makes stale.
- Buffalo artifacts cannot stand in as recordings. Their findings use site-local tiles and a schema that changed between reviews. Use them only as script inputs.

## 5. Pitfalls

- P1 capture stability. Measured on Buffalo: the 1440 PNG differs on 134 of 134 routes between consecutive captures, while 360 matches on 45 to 122. On unchanged pages (`privacy`, `terms`) the whole difference is one 106x106 region at x 1319, y 694, a fixed bottom-right element with a looping animation. `settlePage` in `page-measure.mjs` finishes finite animations only and leaves looping ones at their current frame. Removal: set looping animations to a fixed time and pause them before the screenshot. Video, canvas, embeds and clock-based content can still vary. Those units are just judged again, which is the safe direction.
- P2 sampling misses a broken member. Structural breaks are covered by K1b. Data-length breaks on a member with the same structure (Buffalo: `/bees` hero button at y 917, the schools page button past 360 px) show in measurements taken on every route: `overflow_x_px` and `first_screen.actions`. Removal: the script adds any member whose measurement is the outlier to the looked-at set, and the model still judges. A script that picks what gets looked at is a coverage rule, not a quality call. A should confirm that reading of the standing line.
- P3 a decision going stale. `sanctions.yaml` has no expiry. Removal: a sanction names a cause id; when the unit's judged render changes, the reviewer gets the sanction as input and records whether it still applies. A sanction no finding refers to is printed as unused, never silently kept.
- P4 cause ids drifting between rounds. Removal: K5's prior cause list as input, plus a closed judgment list.
- P5 two family definitions. Removal: one exported grouping helper used by the review and by `selectPages`. K1 (page-data-by-script) may change `.page-map.json`, so the helper reads the map and nothing else.
- P6 re-record staleness inside this chart. Each leaf that edits `finished-site-review.md` stales the recordings. Removal: the leaves prove their script parts only, and the one re-record leaf runs last.
- P7 the previous review's location. Capture writes to `<log_dir>/site-review/capture`. Buffalo renamed the old folder by hand each round, and `priorPass` reads only the review beside the stored capture dir (browser-gate-cost Off route, X8). If a walk's log dir changes per round, carry is lost without a message. Removal: capture reads the previous manifest and review from one stated path and prints the carried count (low on how mini-blueprint handoffs set `log_path`).
- P8 sampling without tiles. If K1 lands and K2a does not, the look sees 24 hero screens and nothing else. They ship together or tiles go first.

## 6. Leaf split

- L1 `render-coverage-inline-html` (#815): data text through the rendered side's parser. No dependency.
- L2 `capture-by-unit`: deterministic capture, scrolled tiles, units and sample in the manifest, carry by render hash (K1, K2a, K3b, R1). Script and browser only. No dependency.
- L3 `findings-by-cause`: finding shape, `mapFindings` fan-out, decision resolver, Step 2 to Step 4 text (K4, K5, R2 to R4). Depends on L2 for units and carry.
- L4 `repair-lane-exit`: the Repair Lane stop text (K6). Depends on L3 only if K6b is taken. Under K6a it is independent text.
- L5 `site-review-rerecord` (paid): re-record both sessions on the final doc, with the carry round and a two-member family. Depends on L2 and L3. Replaces the waiting browser-gate-cost leaf (R5).
- L2 and L3 could be one leaf. They are split because L2 is fully script-proven and worth landing while L3's model behavior waits for L5.

## 7. Operator-only needs not in signposts `## Needs`

- Q1: may an agent write a sanction from the operator's quoted answer? `sanctions.md` says hand-written only. Under K4a the operator otherwise edits YAML for every "keep it" answer.
- Q2: is "main action inside the first 360x800 screen on service and location pages" the operator's bound? If yes it becomes a script check on every route. If no it stays a model judgment row.
- Q3: only if A takes K6c: the cap or spend figure.
- Q4: the N2 grant for L5 should state that it replaces browser-gate-cost's N1 (at most 5 capture sessions, 10 model launches), so one re-record is paid, not two.
