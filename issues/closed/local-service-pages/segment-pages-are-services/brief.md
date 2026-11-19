# Brief: segment-pages-are-services

## What

The two locked edits from seed decision #703. `check-page-plan.ts` refuses a tree row whose TYPE the writer's `classify()` cannot map in the plan's scope, using `UNMAPPED_IA_PAGE`. `contracts.md` says SERVICE includes a service sold to one customer segment.

## Why

Buffalo's 8 facility pages were typed INDUSTRY, passed every check and failed four phases later at write-content prep (Tamdoma/tamdoma-framework#703).

## Done-criteria

1. Seed decision #703 done test:
   - A local plan with an INDUSTRY row fails `check-page-plan.ts` with `UNMAPPED_IA_PAGE`.
   - A national plan with INDUSTRY passes.
   - Local segment rows typed SERVICE map to `service-page`.
   - Proven on hand plans, with one deliberate break.
2. check-page-plan reads e-commerce from `facts/market.yaml` `ecommerce_model` presence, and `extract-unit-specs.md` Step 4 passes `--has-ecommerce` from the same key, so the IA and the writer read one source. The recorded e-commerce, national and Buffalo plans still pass.
3. `contracts.md` SERVICE reads "Service page, including a service sold to one customer segment", with `page_role: service`. Read by the reviewing seat.
