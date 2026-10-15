# Catalog

## Question
Q5. Must a site's favicon follow its own logo family, and which fields make a mark distinct (shape, accent, first letter)?
Q4. When two live sites already share a mark, or the catalog runs out, may a repair change a live site's mark, and does exhaustion halt or ask for new artwork?

## Findings
- The reference ties favicon shape and font to the logo family and hashes `family|accent|monogram` (robert-b-payne `favicon-model.mjs:11-38` at `901adf18`), giving about 8 marks per first letter (B, C X5).
- Shape-only identity would treat different letters on the same shape as the same mark, which shrinks the catalog further (C X5).
- No silent recolour or reseed to dodge the Q1 rule (B Q4).
- Round 2, 2026-10-13: [round2-merged](../slots/round2-merged.md) from [round2-B](../slots/round2-B.md), [round2-C](../slots/round2-C.md), rebuttals [B](../slots/round2-rebuttal-B.md), [C](../slots/round2-rebuttal-C.md).
- Capacity per first letter: tied 8, untied shape+accent+letter 24, shape-only 6 per network. Largest real network 10 sites, letters S2 V2 F2 K1 C1 N1 B1 (robert-b-payne b1211db7). Package sizes 5, 10, 15 (`satellite-network-config.schema.json:67-73`) (B,C).
- `handed_off` sites stay online and still take drip publishing (`runbook.md:37`, `:41`). Teardown ends in `archived` (`:38-39`) (A).

## Taken
Operator 2026-10-13: "5a | 4a | 8a".
- Q5 5a: favicon container category and accent are allocated independently of the logo family. Identity is container category + accent (ring, dot, bar, tick) + first letter. Colours and font come from the site. Radius and chamfer variants and no-accent are not distinct marks. The first letter keeps today's rule (`persona.business_name`, `logo-model.mjs:15`) and is frozen once recorded. 24 marks per letter. Reason: only untied allocation lets Q2 2a always assign an unused mark.
- Q4 4a: a live site's mark changes only when the operator names it in a repair. The run lists duplicate groups and may suggest the later-deployed site. Every other assignment stays. With no unused mark left, the run halts before writing and reports blocked sites and remaining capacity. New artwork is a separate decision. No recolour, reseed or logo change to dodge Q1. Recorded 0.3.0 networks are out of scope for detection and repair (`runbook.md:91`). Reason: matches Q2 2a, live marks change only by operator decision.
- Q8 8a: every site that is online or coming online holds its mark: live, handed off, building, halted, tearing down. Only `archived` sites release theirs. Reason: a shared mark only matters while both sites are online.
