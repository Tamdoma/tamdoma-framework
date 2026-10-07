# Brief: offer-prep-route

## What
dev-build-astro gets a new route, `offer-data-extraction-prep`. It is today's `data-extraction-prep` list with `prep/offer-reservation` in its current position. `data-extraction-prep` drops `prep/offer-reservation` (`SKILL.md:255-265`).

The callers switch:
- `advertising-landing-page.md:99-103` selects the new route.
- Every direct offer caller selects it too.

Handoff validation rejects a bound `offer_slug` on the plain route.

`offer-reservation.md` also gets plain repairs:
- its frontmatter and body agree on `workspace` (`:10-14,55`)
- `offer_slug` and `slug` are reconciled (`:49,56,63`)
- a bound reservation receives the resolved workspace, project, form and variant facts that `reserve-offer.ts:104-109` needs

The union validator (`validate-handoff-schema.ts:1197-1215`) is unchanged.

Outcome: non-offer website builds pass extraction prep, and offer builds reserve their offer.

This leaf produces the final dev-build-astro route name `offer-data-extraction-prep`. split-phase-gates/gate-route-binding binds its gate list to it.

## Why
#143: `data-extraction-prep` always includes `offer-reservation`. Handoff validation checks every route entry's required inputs, so every non-offer website build is refused at `development-data-extraction-prep` with missing `workspace`, `slug`, `form_intake_path`, `variants` and an unresolved `[workspace]`. Each route should ask only for what it runs.

## Done-criteria
1. A non-offer `data-extraction-prep` handoff with no offer facts passes handoff validation, runs, and writes no `offers` entry. The test fails at HEAD.
2. An `offer-data-extraction-prep` handoff with valid offer facts passes validation, and `reserve-offer.ts` writes the reservation from the resolved facts.
3. A bound `offer_slug` on `data-extraction-prep` is refused, and the refusal names the offer route. A bound offer missing one fact is refused, and the refusal names the fact. A real route collision (an offer slug already reserved) is still refused.
4. `advertising-landing-page` and every direct offer caller name `offer-data-extraction-prep`. No caller sends a bound offer to the plain route (`git grep` across `.claude/`). `bun run contracts:verify` exits 0.
5. One real model run of the reconciled `offer-reservation` subroutine on a fixture offer handoff writes the reservation through `reserve-offer.ts`. It uses `launchSkillSession` with `skipPermissions: false` in the trusted consumer `.temp/proof-34b/consumer` rebuilt from the leaf commit, with the subroutine's child on Sonnet 5.5, the launch mode proven in the 2.1.292 launcher proof (verifier-boundaries chart) (B). The report records the model, date, capture command and output.
