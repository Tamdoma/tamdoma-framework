# Must every page link the client?

## Question
Q1 · Must every page on a satellite carry a client link?
- A No. Zero or one contextual client link per page where it helps the reader, and no site-wide footer client link.
- B Yes, keep one per page and vary its placement and anchor.

### Carries
- plan-script criterion 6: "Every page has exactly one primary-client referral". A reverses it.
- satellite-build: renderer owns footer markup (render-page.ts:168-184).

## Findings
- link-allocator.ts:83,216-250 makes a client link mandatory on every page. site-dist.ts:173-189 and render-page.ts:169 add one footer client link to every page site-wide. (A,B,C)
- All three slots recommend A. B: zero or one contextual link where useful. C: per-site rate with a ceiling. A: planned subset, body only.
- Pitfall: every count of "exactly one referral" (content-batch, verify) changes with criterion 6. Citations to the client domain count against the same budget. (B,C)
- Research: better-than-training · Google Search spam policies, accessed 2026-09-28 (B) · distributed footer links and links placed for ranking are named as link spam.

## Taken
