# Merged round-2 notes: satellite-favicon catalog (A, B, C)

Sources: [round2-B](round2-B.md), [round2-C](round2-C.md). Taken: Q1 1a, Q2 2a.

## Findings
- N1. This repo has 8 logo families (`logo-templates/index.mjs:10-19`) and no favicon library. The reference at robert-b-payne `901adf18` has 6 container shapes, 4 accents (ring, dot, bar, tick), and maps each logo family to one fixed shape+accent pair (`family-styles.mjs:12-130` there). (A,B,C)
- N2. Tied to the logo family, a site has exactly one possible mark. A newcomer can take it when it is unused, but a collision cannot be resolved by choosing another mark without changing its logo. (B,C; condition per B rebuttal F2)
- N3. Capacity per first letter: tied 8, untied shape+accent+letter 24, shape-only 6 per whole network. Counting radius/chamfer variants as separate shapes gives 16/44/11. (B,C)
- N4. The first letter comes from `persona.business_name` (`build-image-model.mjs:15-18`, `logo-model.mjs:15`), not the working title or domain. (B,C)
- N5. Real spread: Fredericksburg consumer network, 10 sites, letters S2 V2 F2 K1 C1 N1 B1 (robert-b-payne `satellite-content-weave` b1211db7, `site-*/01-persona/persona.json:4`). Supported package sizes 5, 10, 15 (`satellite-network-config.schema.json:67-73`). Shape-only (6) is exhausted by every 10- or 15-site network. Untied 24-per-letter fits 15 sites sharing one letter. (B,C)
- N6. Live duplicates cannot be verified: no committed production network has its tokens, logos or ledger (fixtures do). Unknown until the first recording pass. (B,C) Conditional model only: if each same-letter pair drew uniformly from 8 tied marks, the 10-site network would have about a 1-in-3 chance of a duplicate (C).
- N7. Recorded 0.3.0 networks stay shutdown-only (`runbook.md:91`). Repair permission does not override that. (B)

## Q5 merged
Untied: the favicon's shape and accent are allocated freely, identity is shape category + accent + first letter, and colours and font still come from the site. Radius and chamfer variants do not count as new marks (A,B; C silent, C rebuttal X1). The first letter keeps today's rule from `business_name` (`logo-model.mjs:15`) and is frozen once recorded, so it is an operator-visible part of Q5 (C X4).

## Q4 merged
A live site's mark changes only when the operator names that site in a repair. Every other assignment stays. When no unused mark is left, the run halts before writing, reports blocked sites and remaining capacity, and new artwork is a separate decision. No recolour, reseed or logo change to dodge the rule. (A,B,C). The door may suggest the later-deployed site in each duplicate pair, but only the operator's named list authorises a change (C proposal, B rebuttal F3). Recorded 0.3.0 networks are out of scope for both detection and repair, since audit and republish refuse them (`runbook.md:91`) (C X3).

## New operator question
- Q8. Which sites hold a mark: live and not-yet-live sites only, or also archived, aborted and handed-off ones? (B Q9, C Q12)

## Implementer details, not operator questions
- Accent set is the 4 named accents (ring, dot, bar, tick). No-accent is not an allocatable mark, so capacity stays 24 per letter (A; C rebuttal X2 raised it).
- Library growth does not change recorded marks: assign-once from Q2 covers it (C Q11).
- A site whose brand is renamed keeps its recorded mark until an operator repair (C Q10, follows Q2 2a).
- Sites built by an old renderer with no record: migration fork Q3 (C Q13).
