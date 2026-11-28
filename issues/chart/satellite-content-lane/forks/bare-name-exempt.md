# Bare business name counted as a repeated sentence (#878)

## Question

1. Which text counts as a business name rather than a repeated sentence?
   - 1a (recommended) A text unit (cell, sentence or lead-in) whose whole normalized text equals the client name or a recorded provider name is exempt, on every page kind, in the network-text collector; the rule doc gains one line; the dead `CollectedPage.sentences` path in verify-network.ts is deleted.
   - 1b The same plus #561's `dossierRowForms` (name + city, name based in city) everywhere.
   - 1c Exempt all cells, or change the splitter.

### Carries

- Signposts and operator words as in forks/required-facts-landable.md `### Carries`.
- Related closed: #561 (issues/chart/dossier-row-repeat/forks/dossier-row-data.md, ranked rows on `topn_list` only).

## Findings

Map and rebuttal sources as in forks/required-facts-landable.md. Main bc8ea67550, 2026-11-25.

Research (tier better-than-training, inspected code this repository, 2026-11-25):
- The floor is `_shared/libraries/network-text/index.ts` `collectSite`: `exempt: unit.kind !== 'cell' && (exemptNorms.has(norm) || isDossierRow(...))`, so cells are never exempt (B,C; A's first map placed it in verify-network, corrected).
- `rankedDataRows`/`isDossierRow` apply only to the ranked `<ol>` on `topn_list` (#561) (A,B,C).
- Plan-owned labels (`client_link.anchor_text`, sitemap providers) pair with writer units, so one site's bare-name cell can collide with another site's plan label (B).
- `gate.ts` reuses the collector for render, design and build gates, so one fix covers them (B).
- `verify-network.ts collectPageCopy` feeds copy-evidence.json and never serializes `CollectedPage.sentences`; that field and its `isDossierRow` filter are dead (B rebuttal).
- `cross-site-copy-rule.md` § Exempt matches has no bare-name line (A).
- #561 deliberately kept "<Provider> based in <City>" to ranked rows (B rebuttal, #561 `## Taken`).
- `ProvidersDossier` carries `client.name` and `geographies` for no-geography sites too, answering C Q7 (B rebuttal).

## Taken

A's pick under full autopilot, not operator words: 1a.

- Reason: the report's expected behavior is "a bare business name"; whole-unit exact match exempts exactly that and hides no prose repeat. #561's recorded choice is re-decided only on new evidence (signpost 1a), and none contradicts it. One collector serves every gate (4a); the dead evidence-side filter is deleted (3a). Rejected: 1b, exempts a repeated prose pattern #561 kept checked; 1c, hides real repeats.
- Standing dissent (C): 1b is one rule with fewer special cases.

Binding mechanisms carried into the leaf:
- Exempt norms gain the normalized client name and every recorded provider name from the dossier, for every unit kind including cells.
- A sentence that contains the name among other words still counts.
- `cross-site-copy-rule.md` § Exempt matches gains one line for a unit that is only a recorded business name.
- `CollectedPage.sentences` and its filter in verify-network.ts are deleted.

Correction 2026-11-25 (A's, after slots/leaves-review-B.md R2-bare): bare names go in their own set applied to every unit kind; the `unit.kind !== 'cell'` guard stays on the existing `exemptNorms`, so headings, titles and bindings in cells are not newly exempt. The `rankedDataRows` re-export in verify-network.ts stays.
