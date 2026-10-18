# EmDash form

## Question
Q-emdash (#269): how does an EmDash site take leads?

## Findings
No form role (`kit/emdash/block-map.json`), conversion refuses declared forms (`convert-fit.ts:563`), add-offer declares none (`add-offer.ts:958`), and the fixture form is a CTA (A,B).

## Taken
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../slots/forks-merged.md) and [B's rebuttal](../slots/forks-rebuttal-B.md).

1. A fixed form component outside CMS editing, bound by route and form key to the same declaration and ready receipt as static builds, with POST action, Botpoison, status routes and CSP, carried through build, conversion and add-offer. Unsupported forms and upload forms stay refused before writes (A,B).
2. Held: the runtime claim needs one real browser submit through Formspark and Botpoison in Playwright, and the submission grant is the operator's (G2 in [B's map](../slots/forks-map-B.md)).
3. Rejected: a CMS form builder (A,B), keeping the refusal (A,B).
