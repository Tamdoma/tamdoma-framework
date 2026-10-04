# Brief: contact-pairs

## What
Add 5 contact field profiles to `CONTACT_FIELD_PROFILES` in `.claude/workspaces/seo/satellite-network/lib/satellite-vocabulary.ts`, for 8 profiles × 2 layouts = 16 pairs, covering the 15-site package. Each new profile differs from every other by its field set, not only labels. Add a check that fails when the largest package `size` in `satellite-network-config.schema.json` exceeds the contact pair count or the editorial identity count. Return the site-nav e2e fixture network to 10 sites. Package sizes 5, 10, 15 and no-replacement allocation stay.

## Why
#115 row 6: the schema accepts 10- and 15-site packages that the planner always refuses with `CONTACT_PAIRS_EXHAUSTED`, and the red-step fix shrank the test instead of the cap.

## Done-criteria
1. A test this leaf adds plans a 15-site network with the real pair and identity pools and gets 15 distinct contact pairs. The same plan with a pool one smaller than the site count halts `CONTACT_PAIRS_EXHAUSTED`.
2. A test this leaf adds fails when the schema's largest `package.size` exceeds `contactPairs().length` or the `editorial-identities.json` record count, and passes on the shipped data.
3. A test this leaf adds renders a contact page for each new profile and finds its fields.
4. `bun run test:render-satellite` passes with the site-nav e2e network at 10 sites, and `bun run test:satellite-vocabulary-enums` passes.
5. `bun run contracts:verify` and `bun run hooks:parity` pass.
