# Satellite size cap

## Question
Q1: Do supported satellite package sizes shrink to fit 6 contact pairs, or does contact allocation grow to cover 10 and 15 sites?

### Carries
- No-replacement allocation locked (issues/closed/publisher-identity-contact/contact-page/design.md:8).
- Split answer 1a: this is a leaf under #115.

## Findings
See INTAKE.md Agent findings.

### Research 2026-10-03 (A, single slot)
- better-than-training · `.claude/workspaces/seo/satellite-network/lib/satellite-vocabulary.ts:36-75` · 3 field profiles (minimal, standard, detailed) × 2 layouts (stacked, two-column) = 6 contact pairs. `schemas/satellite-network-config.schema.json` package `size` enum is 5, 10, 15, and foundation-init requires `sites.length` to equal it. `arch-plan-satellite-network/scripts/network-plan.ts:703-705` halts `CONTACT_PAIRS_EXHAUSTED` when sites exceed pairs. So every 10- and 15-site package halts at planning.
- better-than-training · `arch-define-entity/data/editorial-identities.json` · 20 identities, so the identity pool already covers 15.
- better-than-training · `dev-render-satellite/scripts/render-page.ts:406-430` · the renderer draws any field profile generically from data. Layouts are hard-coded branches (`two-column` vs single). Changed: a new field profile is a data change, a new layout is renderer and CSS work.
- better-than-training · MDConsultingNY consumer `.spec/workspaces/seo` configs (2026-10-03) · only fixture configs exist, all size 5. No real network uses 10 or 15 yet, so nothing live is broken.
- Carry: no-replacement allocation locked (contact-page design.md:8). The #115 red-step fix shrank the site-nav e2e network from 7 to 6 sites instead of fixing the cap.

## Taken
Operator 2026-10-03, verbatim: "1a |" (after a simpler restatement on request, "eli, keep response structure")

- Q1 1a: add 5 contact field profiles to `CONTACT_FIELD_PROFILES`, for 8 profiles × 2 layouts = 16 pairs, covering the 15-site package. Each new profile differs in its field set, not only labels. A check fails when the largest package `size` exceeds the contact pair count or the editorial identity count. The site-nav e2e network returns to a real package size (10). Package sizes stay 5, 10, 15, and no-replacement allocation stays. Reason: profiles are data the renderer already draws. Foreclosed: 1b drop 10 and 15, 1c reuse pairs.
