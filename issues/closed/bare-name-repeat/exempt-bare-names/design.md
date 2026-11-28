# Design: exempt-bare-names

## Binding decisions, verbatim

### Bare business name counted as a repeated sentence (#878) (/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-content-lane/forks/bare-name-exempt.md)

Question:

1. Which text counts as a business name rather than a repeated sentence?
   - 1a (recommended) A text unit (cell, sentence or lead-in) whose whole normalized text equals the client name or a recorded provider name is exempt, on every page kind, in the network-text collector; the rule doc gains one line; the dead `CollectedPage.sentences` path in verify-network.ts is deleted.
   - 1b The same plus #561's `dossierRowForms` (name + city, name based in city) everywhere.
   - 1c Exempt all cells, or change the splitter.

Taken:

A's pick under full autopilot, not operator words: 1a.

- Reason: the report's expected behavior is "a bare business name"; whole-unit exact match exempts exactly that and hides no prose repeat. #561's recorded choice is re-decided only on new evidence (signpost 1a), and none contradicts it. One collector serves every gate (4a); the dead evidence-side filter is deleted (3a). Rejected: 1b, exempts a repeated prose pattern #561 kept checked; 1c, hides real repeats.
- Standing dissent (C): 1b is one rule with fewer special cases.

Binding mechanisms carried into the leaf:
- Exempt norms gain the normalized client name and every recorded provider name from the dossier, for every unit kind including cells.
- A sentence that contains the name among other words still counts.
- `cross-site-copy-rule.md` § Exempt matches gains one line for a unit that is only a recorded business name.
- `CollectedPage.sentences` and its filter in verify-network.ts are deleted.

Correction 2026-11-25 (A's, after slots/leaves-review-B.md R2-bare): bare names go in their own set applied to every unit kind; the `unit.kind !== 'cell'` guard stays on the existing `exemptNorms`, so headings, titles and bindings in cells are not newly exempt. The `rankedDataRows` re-export in verify-network.ts stays.

Signposts carried (A's picks under full autopilot, /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-content-lane/forks/signposts.md `## Taken`): 1a one home per fact, one executable contract every side imports, a test only as a done-criterion's proof, new walks only with no migration code; 3a fix the earliest point and delete what it makes redundant; 4a fix once at the shared layer; 5a a fact a script computes lives where only the script writes it; 6a deterministic test at the real boundary over fixtures and recorded output. Operator words 2026-11-25: "Most elegant simple solutions always lean towards reducing the redundancy by removing redundant code and testing that everything works after. Only if new functionality is absolutely needed, add on to it. Stick to the core principles. Simplicity, clarity, elegance. Function over form. No flaky tests."

Standing design: /home/ivan/.akrogon/releases/4325f9ce566c5d8588f84b7a214422e1dffe62a0/skills/chart-issues/assets/standing-design.md. Here: no live or paid call; hand-written two-site fixtures drive the real collector; the rule doc and the collector share one rule, stated in the doc; no new test machinery.

## Leaf architecture

Owned surfaces:
- `.claude/skills/_shared/libraries/network-text/index.ts` `collectSite`: a separate bare-name set (normalized `dossier.client.name` and every `dossier.geographies[].providers[].name`) exempts a unit of any kind (`bareNameNorms.has(norm) || (unit.kind !== 'cell' && ...)`); the `unit.kind !== 'cell'` guard stays on the existing `exemptNorms`, so headings, titles and bindings in cells are not newly exempt.
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` `collectPageCopy`: delete `CollectedPage.sentences` and its `isDossierRow` filter; the `rankedDataRows` re-export stays.
- `.claude/skills/write-satellite-content/subroutines/shared/cross-site-copy-rule.md` § Exempt matches.

Consumers relying on the change: `gate.ts` reuses the collector for render, design and build gates, so they inherit it. Plan-owned labels (`client_link.anchor_text`, sitemap providers) pair with writer units; Open for the plan: confirm the exemption applies on both sides of a pair.

Exclusions: #561 forms (name + city, name based in city) stay limited to ranked rows (A's pick, C's dissent recorded); no splitter change; no migration.
