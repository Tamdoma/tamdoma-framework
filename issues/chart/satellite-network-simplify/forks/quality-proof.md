# Quality proof and site variety

## Question

### Q10 · Who reviews the rendered sites: one network-level session that sees all sites side by side, or one session per site?

### Q11 · What authority does the new near-similarity metric get: advisory until labelled pairs prove it, or none (review only)?

### Carries
- layout-plan-fate.md:13: the audit's byte-identical check (dom_structural_similarity, audit-core.ts:1299) "stays as is"; variance gate gone "until something replaces it".
- #63: 10 sites with byte-identical chrome pass at 0.04.
- Operator 2026-09-23: "Simplicity, clarity, elegance ... cheaper, faster".

## Findings
Full round: slots/quality-*.md.
Research: practitioner · Anthropic, "Demystifying evals for AI agents" (https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents, read 2026-09-25) · model graders handle pairwise judgments but need calibration against human labels (B).
Research: primary · Manning, Raghavan, Schütze, Introduction to Information Retrieval, "Near-duplicates and shingling" (https://nlp.stanford.edu/IR-book/html/htmledition/near-duplicates-and-shingling-1.html, read 2026-09-25) · fingerprints miss near-duplicates; shingle overlap measures them (B, F).
Research: practitioner · Agirre, Jerico, Castaño, Venturi, Zola, "A Tree-Structured Approach for Phishing Template and Attacker Attribution Analysis" (https://arxiv.org/html/2608.16158, Aug 2026, read 2026-09-25) · structural DOM features alone identify shared templates (A).
- Agreed (all): seeded structural variants in the renderer (header/nav, hero, hierarchy, columns, footer) make variety; a rendered review proves it. Both impeccable audits leave the new route with wiring (satellite-network.md:32-33,47-48,135-140,150-152); the shared skill stays for others; its applicable rules carry into the review.
- Q10 positions: (A, F) one network session per up to 10 sites: script captures home, one page per emitted kind incl. depth-2 and error pages, desktop and mobile; per-site verdicts go to the status report and the human gate; failed sites get targeted repair. ~1 session per network plus repairs. (B) one session per site with a peer contact sheet: N sessions plus rechecks.
- Fact: the kept "byte-identical check" is audit-core.ts:642-645,1299-1302, whole-page tag-sequence hash Jaccard; one extra tag defeats a match.
- Agreed (all): add a near-similarity metric over normalized DOM tag shingles per like page kind, chrome reported separately from main; exact check unchanged. Jaccard vs containment and shingle size are calibration choices (B D2).
- Q11 (after B D3, A moved): calibration on seeds-on output is circular. Blocking needs labelled similar/different pairs independent of seed/config, split calibration vs held-out template families, with false positives/negatives reported. Fixture controls explicit variant assignments; no production renderer flag. (F) preferred an in-repo midpoint threshold that blocks immediately.

## Taken
- Q10 (2026-09-26, operator "10a"): one rendered review session per up to 10 sites; script captures home, one page per emitted kind incl. depth-2 and error pages, desktop and mobile; per-site verdicts in the status report for the human gate; failed sites get targeted repair.
- Q11 (2026-09-26, operator "11a"): add the near-similarity metric beside the unchanged exact check; advisory, feeding the review, until tested on operator-labelled similar/different pairs with error rates reported; blocking is a later decision. Human prerequisite: operator labels ~20-30 site pairs; owner operator; not required before launch.
