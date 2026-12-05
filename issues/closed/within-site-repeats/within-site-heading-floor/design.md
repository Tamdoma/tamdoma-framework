# Design: within-site-heading-floor

## Binding decisions, verbatim

Copied from the chart `issues/chart/satellite-content-gaps/`. A's picks are A's under the operator's Full autopilot words (2026-12-03), never operator words.

### Signposts (forks/signposts.md, Taken, with the picked options verbatim)

A's picks under Full autopilot (signposts: A), 2026-12-03. Not operator words. 1a 2a 3a 4a 5a 6a 7a.

- 1a (recommended) Fix the earliest producer so it stops emitting what the page may not say. Add a downstream check only as a deterministic floor over evidence verify already records (#1007). Never add a new model veto layer or a growing list of prompt clauses. Steers: #1004, #1006, #1007, #1008, #1009.
- 3a (recommended) Keep one implementation where the job and the input shape are the same, and make both callers use it. Keep them apart only where the input shape truly differs (satellite copy-evidence.json vs website markdown). Steers: #1002, #1005, #1007 and every leaf that touches a shared library.
- 5a (recommended) No migration layer. Fixes apply on the next run or rewrite. A fix supersedes the consumer's local edit in function so framework:update can overwrite it. Existing persona ids and shipped windows are not invalidated. Steers: #1002, #1004, #1006, #1008.
- 7a (recommended) Carry 1a (chart a report only when current destination source still has the defect, since every report cites an installed consumer copy at an older release), 2a (narrow blocking to deterministic invariants), 5a (fix in the owning repo, no wrapper), 6a (delete legacy surfaces with no live caller) and 7a (#795, #809-#811, #848, #855, #856, #858 stay on N5-N9). Drop 3 and 4 as spent. Steers: which reports close on inspection and chart count.

Exclusions: 2a, 4a and 6a do not apply to this leaf.

### Content gaps (forks/content-gaps.md, Taken)

A's picks under Full autopilot, 2026-12-03. Not operator words.

#### Q3 · 3a

1. Floor: a new function in `_shared/libraries/network-text` reads the same collected entries and normalizer and groups exact normalized `heading` entries of content-lane pages by site across two or more distinct pages. `repeatGroups` and `gate.ts` code stay unchanged. Keeper: a non-carrier (read-only) page if present, else the first entry in collection (manifest) order. Each other carrier page gets one `within_site_heading_repeat` finding (kind `paragraphs`, remedy: rename the heading from this page's own subject, naming the kept page), added to `finding-records.ts`, listed in `repair-paragraphs.md`, emitted by `verify-network.ts`. Heading exemptions: section-root titles plus bare business names (`network-text/index.ts:854` gains `bareNameNorms`). No exemption by page kind. The "A markdown heading or" exempt clause stays.
2. Judge: `cross-site-copy-rule.md` Rule reads "another page, on this site or another network site"; `verify.md` Purpose and Judge step follow. Finding code `cross_site_copy_review` kept.
3. Producer: the single writer bullet of `cross-site-copy-rule.md` Rule also states that a section intent or required fact is a move to make, never wording to reuse as a heading or opening. Not copied into prep.md.
4. The leaf states which gate reruns after a copy-review edit, and that floor repairs fall under the shared round bound, never a per-page limit.

Reason: exact repeats go on the floor (LESSONS cross-site-repeat-fix-layer, signpost 1a); two pages is the existing definition of a repeat; shapes stay the judge's call; the consumer files show the intents and required facts are the producers. Rejected: 3b exact body sentences (no reported case, table and fact cells may block walks, signpost 7a); 3c judge only; a floor at three; a prefix or similarity floor; prefix summary; sharing #729's code. Dissent standing: C on body sentences and on keeper order by URL depth then slug.

Exclusions: the other two questions of forks/content-gaps.md belong to their own leaves (brief-direction-kinds, identity-text-truth, within-site-heading-floor) and do not apply here.

### Standing design

Installed path: /home/ivan/.akrogon/releases/dbd2bc02cb7c63076db2b6d55967f0fe078765b5/skills/chart-issues/assets/standing-design.md

Interpretation: the floor is mechanical (exact normalized text on two distinct pages, the cross-site floor's own definition of a repeat), so it is proven by fixture cases at the verify boundary in the existing suite (`bun run test:satellite-content`): criterion 1 is the red-first reproduction (no finding on the base), criteria 2 and 3 the keeper and exemptions, criterion 4 the unchanged render gate through its existing tests (`bun test --isolate ./.claude/skills/dev-render-satellite/test/text-gate.test.ts`, which `test:satellite-content` does not run) (A,C). Criterion 5's rule text is held by the existing agreement test `cross-site-copy-rule.test.ts` (A,B,C). Which framing repeat is a defect stays the judge's model choice; only the rule text and its existing agreement test are checked (criterion 5). No browser, live or paid run, no new machinery.

## Leaf architecture

Owned surfaces (all under `.claude/skills/`):
- `_shared/libraries/network-text/index.ts`: the new within-site grouping function (name chosen by the plan), reading the collected entries and `norm`; counts distinct `(siteId, page)` so a heading repeated inside one page alone never groups (C final check); keeper rule as in What. Heading entries' `exempt` gains `bareNameNorms` (`collectSite`, heading emission), which also stops cross-site findings for bare-name headings, consistent with `cross-site-copy-rule.md` Exempt matches (B final check). `repeatGroups`, `isCarrier`, `hasPair` unchanged.
- `write-satellite-content/scripts/verify-network.ts` `networkTextFindings`: emits the new finding per non-kept writable carrier.
- `write-satellite-content/scripts/finding-records.ts`: `within_site_heading_repeat`, kind `paragraphs`.
- `write-satellite-content/subroutines/targeted/repair-paragraphs.md`: lists the code.
- `write-satellite-content/subroutines/shared/cross-site-copy-rule.md`: Rule widened; the producer sentence folded into the single writer bullet (`cross-site-copy-rule.test.ts` pins one writer bullet, C final check); the "A markdown heading or" Exempt-matches clause stays, since `pageMarks` exempts body sentences equal to a page heading (B final check).
- `write-satellite-content/subroutines/phases/verify.md`: Purpose and Judge step (floor list gains the within-site code; judge covers within-site framing).
- Tests: `_shared/libraries/network-text/network-text.test.ts`, `write-satellite-content/test/verify-network.test.ts` (the case asserting `'## House style'` repeated across site-2's own pages emits nothing becomes a false expectation, C final check), `write-satellite-content/test/cross-site-copy-rule.test.ts`.

Changed state and its consumers:
- Floor findings enter the content-verify buckets. Consumers: `verify-network.ts` `ITEM_KIND`, `repairBrief`, `remediesFor` and the `repairs.json` emission, then the paragraphs repair lane (`repair-paragraphs.md`); `_shared/scripts/gate-repairs.ts` already allows kind `paragraphs` for `content-verify`, so nothing is added there (A,B,C).
- Widened judge findings stay `cross_site_copy_review`. Consumers: `routeCopyVerdict` and `addCopyRepairs`, which read `copy-verdict.json` per `(site_id, slug)` and route to `paragraphs` (C).
- Rerun and bound: `verify.md` names the `verify-network.ts` rerun after `write-review-copy`, which runs `networkTextFindings` before the copy-review check, so the floor reruns there; the leaf states this and the shared HALT Protocol round bound for floor repairs in `verify.md`, never a per-page limit (`cross-site-copy-rule.test.ts` forbids reintroducing `VERIFY_COPY_REPAIR_LIMIT`) (A,C).
- Bare-name heading exemption. Consumers: `repeatGroups` (cross-site floor) and `gate.ts` printers. Open for the plan: find any test pinning a cross-site bare-name heading finding (near the bare-name cases in `verify-network.test.ts`) and treat it as a false expectation under the rule file's bare-name line.

Exclusions: no floor for body sentences, openings by prefix, or any count or similarity bound; no exemption by page kind; no change to `repeatGroups` or the render gate's code; no copy-evidence summary field; no code shared with the website repeated-passage check (`test-verify/scripts/find-repeated-passages.ts`, signpost 3a); finding code `cross_site_copy_review` not renamed.
