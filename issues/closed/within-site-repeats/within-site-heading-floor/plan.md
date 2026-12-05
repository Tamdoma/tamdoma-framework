# Plan: within-site-heading-floor

Slot A synthesis, 2026-12-03. Sources: `brief.md`, `design.md` (same folder), live checkout at base `a565da8da1`.

## Read-first paths

- `.claude/skills/_shared/libraries/network-text/index.ts` — collector, `repeatGroups`, `isCarrier`, heading emission (~line 880), `bareNameNorms` (~line 854)
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — `networkTextFindings` (line 1481), `emit`/`seen` dedupe, call site (line 2650)
- `.claude/skills/write-satellite-content/scripts/finding-records.ts` — `FINDING_RECORDS`, `ITEM_KIND`, `remediesFor`
- `.claude/skills/write-satellite-content/subroutines/shared/cross-site-copy-rule.md`, `subroutines/phases/verify.md`, `subroutines/targeted/repair-paragraphs.md`
- `.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts` — the agreement pins (one writer bullet, no verbatim restatement in verify.md)
- `.claude/skills/write-satellite-content/test/verify-network.test.ts` — fixture helpers `headingSite`/`writeWeaveManifest`/`writeLedger`/`cycleSite`/`pendingIdea`/`runVerify`/`readRepairs`
- `docs/reference-index.md`; `learnings/LESSONS.md` + `learnings/history/2026-10-29-cross-site-repeat-fix-layer.md` (exact repeats belong on the deterministic floor)

## Decisions

- **D1** — New exported function `withinSiteHeadingRepeats(collected: CollectedNetworkText): WithinSiteHeadingGroup[]` in `network-text/index.ts`, reading `collected.entries` and `isCarrier` exactly like `repeatGroups`. It groups entries with `field === 'heading'`, `lane === 'content'`, non-null `page`, `exempt === false` by `(siteId, norm)`; a group forms only when the entries span two or more distinct pages. `repeatGroups`, `isCarrier`, `hasPair`, `pairQualifies` unchanged.
- **D2** — Keeper per group: the first page in collection order among pages whose entry is not a carrier (`isCarrier` false — a read-only page, e.g. a non-cycle page of a live site); if none, the first page in collection order (manifest order, since collection iterates the manifest). `flagged` is the distinct writable-carrier pages in first-appearance order minus the keeper. Result shape:
  ```ts
  interface WithinSiteHeadingGroup {
    siteId: string; norm: string; text: string;
    pages: string[];    // distinct carrier pages in collection order
    keeper: string;
    flagged: string[];  // writable carrier pages except keeper
  }
  ```
- **D3** — Item detail format (open choice the brief leaves to the plan): `within_site_heading_repeat: "<heading text>" repeated on <page1, page2, …>, kept on <keeper>`. One item per flagged page per group; dedupe key `<siteId>\n<page>\nwithin\n<norm>` reusing `networkTextFindings`' `emit`/`seen`, so two identical headings on one page emit one item.
- **D4** — `finding-records.ts` gains `within_site_heading_repeat: { kind: 'paragraphs', remedy: "rename the heading from this page's own subject so it no longer repeats the heading kept on the page the item names." }`. No change to `gate-repairs.ts` (kind `paragraphs` already allowed for `content-verify`).
- **D5** — Heading exemption in `collectSite`: `exempt: sectionRootNorms.has(norm) || bareNameNorms.has(norm)`, reusing the existing `bareNameNorms` set already computed for body units. This silences bare-business-name headings on both floors (the rule file's bare-name exempt bullet already licenses it). `pageMarks`' "A markdown heading or" clause stays; the rule file's matching exempt bullet stays.
- **D6** — Emission point: `networkTextFindings` in `verify-network.ts`, after the cross-site group loop, iterating `withinSiteHeadingRepeats(compared)` and emitting per flagged page into the page bucket when `sitesById` holds the site. Cycle-pages sites flag only cycle-written pages; read-only sites flag nothing. Findings are floor items: they emit regardless of verdict state, exactly like `cross_site_heading_repeat`.
- **D7** — `cross-site-copy-rule.md` Rule first bullet widened to "another page, on this site or another network site" with the producer sentence folded into the same single bullet ("a section intent or required fact … is a move to make, never wording to reuse as a heading or opening"); the bullet must not contain the string `cross_site_copy_review` (the agreement test's writer-bullet filter). The two `cross_site_copy_review` bullets and every exempt bullet stay verbatim. `verify.md` Purpose and Judge step follow (floor list gains `within_site_heading_repeat`; judgment covers repeated framing within and across sites) and the post-`write-review-copy` rerun text states it rechecks the within-site floor under the shared HALT Protocol round bound with no separate per-page limit — written without the literal string `per-page` (the agreement test pins its absence). `repair-paragraphs.md` lists the new code. `prep.md` is not touched (design Q3.3).
- **D8** — Open-for-the-plan answer (design leaf architecture): no existing test pins a cross-site finding for a bare-name heading. The bare-name tests (`verify-network.test.ts` ~line 2623) cover table cells and bullet lead-ins only; the inventory suite's shared headings (`North Reach Field Notes` etc.) are not business names. Nothing to retire; criterion 3's new test carries the pin.

## Brief/design conflicts

None found. The brief's keeper words ("a read-only page if one carries it, else the first entry in collection order") and the design's ("a non-carrier page if present, else the first entry") are the same rule for writer-owned content-lane headings, the only entries the function groups. The dissent on keeper order by URL depth (standing, C) is not adopted: the locked keeper rule is manifest order.

## Model-choice reading

Criterion 5's judge-side result (which within-site framing repeat the judge flags) is a model choice: no test or count judges what the model chooses. What is pinned: the rule file's text, `verify.md`'s naming of the floor and round bound, and the existing agreement test. The copy judge's verdicts stay unproven as before; the reviewing seat reads the rule file and `verify.md` diff.

## Units and waves

Implement mode: `subagents`. Wave 1 holds two independent units; no serial-solo.

### Wave 1

**U1 — within-site floor implementation** (worker)
- Owns: `.claude/skills/_shared/libraries/network-text/index.ts`, `.claude/skills/write-satellite-content/scripts/verify-network.ts`, `.claude/skills/write-satellite-content/scripts/finding-records.ts`
- Work: D1, D2, D3, D4, D5, D6.
- Shared test resource: none (all fixtures are tmp-dir, in-process).
- Depends on: nothing.
- Targeted proof while landing: `bun test --isolate ./.claude/skills/_shared/libraries/network-text/network-text.test.ts` and `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts` — note the two pre-existing false expectations (FE1, FE2 below) stay red in the worker's tree until A's correction commit; the worker returns them as expected-known, not mismatches. A performs FE1/FE2 itself in its own commit (test-file edits are never worker work).

**U2 — rule and verify docs** (worker)
- Owns: `.claude/skills/write-satellite-content/subroutines/shared/cross-site-copy-rule.md`, `.claude/skills/write-satellite-content/subroutines/phases/verify.md`, `.claude/skills/write-satellite-content/subroutines/targeted/repair-paragraphs.md`
- Work: D7.
- Shared test resource: none.
- Depends on: nothing (the doc texts are locked by the design; the agreement test does not read product code).
- Targeted proof while landing: `bun test --isolate ./.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts`

### A's own false-expectation corrections (own commit each or one commit, after U1 lands)

- **FE1** — `verify-network.test.ts` `cross-site heading floor criteria 1/2`: site-2 carries `## House style` on page-01 and page-02, a genuine within-site repeat. The test's comment already says it "never repeats whatever its page count" — false under brief criterion 1. Correction: units list gains `site-2/page-02`; assert its `within_site_heading_repeat` item naming `House style` kept on page-01; rewrite the stale comment. Cites brief criterion 1.
- **FE2** — `verify-network.test.ts` `body_h1 finding`: incidental `## a section` appears on page-02 and page-03, so the exact-envelope assertions (`repairs` `toEqual([])` after repair) contradict brief criterion 1. Correction preserving the test's h1 intent: differentiate the incidental heading per page (page-03's copy becomes `## a closing section` in its cleanBody variant) so the floor stays silent and every h1 assertion stands unchanged. Cites brief criterion 1.
- Blast-radius evidence that FE1/FE2 are the complete set: the planning-stage violating edit (no keeper, no exemptions — a strict superset of the real emission) failed exactly these two pre-existing tests in the full file run `check ws-floor-violating-red` (implementation/check-ws-floor-violating-red-1796303409059-3418190.log). Emission monotonicity (real ⊆ violating) means everything else stays green.

## Criterion proofs

Each proof runs through `akrogon run-check --name <label> -- <cmd>`; labels below. No paid, live or browser run; no new proof machinery.

### Criterion 1 — within-site floor emits on non-kept writable carriers, nothing on base

- Boundary: real content-verify run in-process over a tmp fixture network (`runVerify`), findings observed in `repairs.json` and the written repair briefs.
- Test: `verify-network.test.ts` `within-site heading floor > criterion 1` — three writable pages of site-1 carry `## Questions readers bring`; before: no within-site emission exists; after: `site-1/page-02` and `site-1/page-03` carry one `within_site_heading_repeat` item each, kind `paragraphs`, naming `Questions readers bring` and `kept on page-01`; `site-1/page-01` has no repair entry; the repair brief's `remedies` carry the code.
- Product failure it catches: missing floor, wrong keeper fallback, wrong routing kind, missing finding record.
- Red on base: `check ws-floor-final-red` (implementation/check-ws-floor-final-red-1796303427653-3419213.log) — `error: within-site carrier units — Expected ["site-1/page-02","site-1/page-03"], Received []`.
- Command: `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts` — seconds (~5 s). Rerun trigger: any edit to network-text/index.ts, verify-network.ts, finding-records.ts or the fixture helpers.
- Condition checks traced for the emission decision:
  - distinct-pages grouping — can a violating implementation emit for a heading inside one page? A reachability trace shows no: the group key is `(siteId, norm)` and emission requires `pages.length >= 2` over distinct slugs; a single-page norm structurally never emits, so no case can break it. Recorded here as the traced reason.
  - keeper spares the keeper page — violation shown red: temporary edit emitting on every carrier page fails the keeper expectations in `check ws-floor-violating-red` (implementation/check-ws-floor-violating-red-1796303409059-3418190.log).
  - one item per page per repeat — the dedupe key includes the norm; the temporary edit emitted duplicates only because the fixture carried two distinct norms; D3's key design plus the `items.length === 1` assertion cover it.

### Criterion 2 — read-only carrier page is the keeper

- Boundary: same verify boundary; site-1 is `live` inside an open cycle whose refresh ideas cover only page-01 and page-03, leaving page-02 read-only, and page-02 is NOT first in manifest order so a fallback-only implementation flags page-01 wrongly.
- Test: `criterion 2` case — before: no emission; after: `site-1/page-01` and `site-1/page-03` each carry one item matching `kept on page-02`; page-02 carries no within-site item.
- Product failure it catches: keeper preference inverted or missing, carrier detection wrong for cycle pages.
- Red on base: same `check ws-floor-final-red` log (`expected items.length 1, received 0`).
- Deliberate-break red at planning: the temporary violating edit (no keeper at all) fails `the read-only page is the keeper — expected /kept on page-02\b/` in `check ws-floor-violating-red`; earlier fixture shape (read-only page first in manifest order) could not discriminate and was corrected before committing — recorded here as the condition-check trace.
- Command/size/trigger: same as criterion 1.

### Criterion 3 — negative cases never emit; cross-site floor unchanged except bare names

- Boundary: same verify boundary. Fixture: a heading repeated twice inside page-01 alone; `## Topics` (the default sitemap's section-root title) on two pages; `## Rosewood Garden Surgery Center` (dossier provider name) on two pages of site-1 and one page of site-2.
- Test: `criterion 3` case — after: zero `within_site_heading_repeat` items anywhere; zero `cross_site_heading_repeat` items naming the provider.
- Product failure it catches: missing exempt filter in the grouping, missing `bareNameNorms` in the collector heading emission.
- Red on base: `check ws-floor-final-red` — the cross-site bare-name assertion fails on base (`cross_site_heading_repeat: "Rosewood Garden Surgery Center" also on site-2` present), proving the base emits the cross-site finding the exemption must silence.
- Deliberate-break red at planning: `check ws-floor-neg-red`/`ws-floor-violating-red` — temporary edit without exemptions emits `within_site_heading_repeat` for both `Topics` and the provider name, failing `no within-site items`. The one-page-repeat negative is unbreakable by construction (traced reason recorded under criterion 1), so no violation case exists for it.
- The "cross-site heading still emits as before" positive control is the existing `cross-site heading floor` suite (criteria 1/2 and the #530 network-scale test) in the same file, rerun by the same command.
- Command/size/trigger: same as criterion 1. Grouping-function unit pins additionally: `bun test --isolate ./.claude/skills/_shared/libraries/network-text/network-text.test.ts` (seconds; red on base `check ws-group-fn-red` — `Export named 'withinSiteHeadingRepeats' not found`).

### Criterion 4 — render gate output unchanged

- Boundary: the real render-text gate over the 10-site staged network in `dev-render-satellite/test/text-gate.test.ts` — the gate's existing cases, which the design confirms `test:satellite-content` does not run.
- Before/after: identical pass set; the fixture's sites are single-page (no within-site group can form) and carry no bare-name headings (audited: `text-gate-fixture.ts` headings are `Header for <site> only`/`REPEAT_HEADER`, dossier names absent), so the collector diff cannot reach its output.
- Product failure it catches: accidental change to `repeatGroups`, `isCarrier`, or the collector surface the gate consumes.
- Command: `bun test --isolate ./.claude/skills/dev-render-satellite/test/text-gate.test.ts` — seconds (6.3 s on base per readiness proof). Rerun trigger: any edit to network-text/index.ts or gate.ts. No new test; criterion proven by the existing suite passing on the leaf head. Red-first does not apply (no behavior change is wanted; the proof is absence of change).
- Risk if red: re-audit fixture headings against dossier business names; none found at planning.

### Criterion 5 — rule file, verify.md and repair listing text

- Boundary: the agreement test reads the three docs and the injected writer context directly.
- Tests: `cross-site-copy-rule.test.ts` `the rule covers another page on this site…` and `the within-site floor is named with its round bound…` — before: rule bullet silent on same-site pages, no producer sentence, verify.md names no within-site floor, repair-paragraphs lists no code; after: all present, plus the existing pins (one writer bullet, no verbatim restatement in verify.md, HALT Protocol named, no `VERIFY_COPY_REPAIR_LIMIT`).
- Product failure it catches: rule text not widened, producer sentence dropped or split into a second writer bullet, verify.md missing the floor/rerun/bound statement, repair doc missing the code.
- Red on base: `check ws-rule-final-red` (implementation/check-ws-rule-final-red-1796303427800-3419830.log) — both new tests fail.
- Command: `bun test --isolate ./.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts` — seconds. Rerun trigger: any edit to the three docs.
- Model-choice note: what the judge flags as within-site framing takes no case (see Model-choice reading above); the pinned surface is the rule text and the docs.

## Docs affected

- `.claude/skills/write-satellite-content/subroutines/shared/cross-site-copy-rule.md` — agent doc, widened Rule bullet (D7).
- `.claude/skills/write-satellite-content/subroutines/phases/verify.md` — agent doc, floor list + rerun/bound statement (D7).
- `.claude/skills/write-satellite-content/subroutines/targeted/repair-paragraphs.md` — agent doc, new code listed (D7).
- `.claude/skills/write-satellite-content/SKILL.md` and `kit/quickref.md` — audited, both only point at the rule file without restating it; no edit needed.
- No human doc affected (`docs/`, `README.md` carry no copy-rule or finding-code text).

## Restart boundaries

Not a slow-run leaf: every proof completes in seconds; no restart boundaries needed.

## Implementation notes

- 2026-12-03: planning-stage temporary edits (violating emission in verify-network.ts plus a temporary finding record, both reverted before the test commits) were used solely for the deliberate-break reds recorded above; they are not part of the leaf diff. Red-first test commits: `676e398f43` (boundary + rule text) and `2d5b4084ed` (grouping unit cases).
- 2026-12-03 implement: model-choice reading — which within-site framing repeat the copy judge flags is the judge's model choice (criterion 5); the leaf pins only the rule text, the verify.md statements and the existing agreement test. Criteria 1–4 are mechanical behavior at the verify boundary, proven by the red-first fixtures. No other constraint missing from the plan was found.
- 2026-12-03 implement refresh: prior base a565da8da13ad2248cb2fedc4c9f981f94279c8b head 2d5b4084edcb3f752bc35cd97d96bb8ef6d8ab98; new base 563656203535d191cc6be1de5fcbcb320706c4ba head e95cb0ece3. No drift on leaf surfaces.
