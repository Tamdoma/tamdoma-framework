# Brief: directions-variety-axes

## What

Each site's entry in `00-network/homepage-directions.json` declares two fields: brand lockup (`integrated`: the site name is part of the logo artwork, or `separate`: a mark beside a text wordmark) and header pinning (`sticky` or `static`). One rule, stated in design-satellite-homepage's network-plan unit and enforced by `check-homepage-directions.ts`: for a network of 3 or more sites each field takes at least two values and no value covers more than two thirds of the sites; a missing or unknown value is refused, and repair mode rewrites only the named entries. An existing network whose directions lack the fields enters plan repair on its next design prep, which adds them. `design-prep.ts` passes each site's declared values into that site's designer spec (first design and repair), and `check-site-design.ts` refuses a package whose header pinning does not match the value in its site's spec.

## Why

In a 10-site network (MDConsultingNY/see-beyond-beauty, sbb-greenwich-ct-2026-11) every logo was an icon plus a separate wordmark and no header was sticky; network-plan required variety only in idea text and nav treatment, so each designer defaulted to the same choice and review passed it (Tamdoma/tamdoma-framework#536, items 1 and 2).

## Done-criteria

1. `check-homepage-directions.ts` refuses a 10-site directions file where every site declares `separate`, refuses one where 7 of 10 declare `static`, refuses an entry missing either field or carrying another value, and accepts one with 5 `integrated` / 5 `separate` and 6 `sticky` / 4 `static`; a 2-site network is not held to the spread rule.
2. `design-prep.ts` writes each site's declared lockup and pinning into that site's designer spec for a first design and for a site-design repair, and `check-design-instructions.ts` accepts the spec with those keys; a directions file without the fields sends design prep into plan repair naming each site, and a repaired file that adds only the fields lets prep continue.
3. `check-design-instructions.ts` refuses a network-plan unit whose spread-rule text differs from the rule `check-homepage-directions.ts` enforces, and a site-design unit or repair rule block whose pinning rule differs from the shared per-site definition; the committed hand-written homepage-chain design-plan fixture declares both fields and passes the real gate in the satellite fixture spine.
4. `check-site-design.ts` refuses a package whose spec declares `sticky` and whose chrome header (the first `header` element, `.site-header` or `.site-topbar`) has no CSS rule setting `position: sticky` or `fixed`, and one whose spec declares `static` and whose header has such a rule; a site root whose spec declares no pinning is not checked for it; the hand-written homepage-chain site packages pass with their declared values.
