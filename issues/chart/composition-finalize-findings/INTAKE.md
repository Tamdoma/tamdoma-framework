# Intake: composition-finalize-findings

## Scope

#557 (composition-maps-finalize Gates 12/13 print 446 false findings on a valid ecommerce composition set: Shopify cart action, digit-only price cells, heading-plus-children refs, template fragment anchors).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#557
- Operator: door pane t3k (herdr-app session infra), 2026-11-05

## Source: Tamdoma/tamdoma-framework#557

# composition-maps-finalize Gates 12/13 report 446 findings on a valid ecommerce composition set: Shopify cart action, digit-only "price" cells, heading-plus-children refs and template fragment anchors (suspected checker limits)

Source: Tamdoma/tamdoma-framework#557
URL: https://github.com/Tamdoma/tamdoma-framework/issues/557

Origin repo: Tamdoma/korvat

Unverified intake.

## Observation

On the Korvat ecommerce walk, `composition-maps-finalize` (design-create-compositions, route `finalize`) halted twice on Gates 12 and 13 (candidate bindings and action function). After the composition-side repairs (writer manifest, mockup paths, FUNCTIONAL chrome, action prop rename), Gates 0 to 11 pass and Gates 12/13 still print 446 identical findings, in four groups:

1. `unresolved-ref action=shopify-cart-add` on all 84 PRODUCT template members. The add-to-cart action is a Shopify cart add with no page route. The only passing value would be a fake route such as `/kosarica/`.
2. 332 `broken-relation *#table-row-N.price` findings (290 product-specs, 23 listing-grid, 19 buying-advice). All 332 flagged cells were checked and none contains a currency sign or `EUR`. They are values like `20,5 cm`, `1.4116`, `B5S` and product names.
3. 8 `broken-relation *#ordered-step-N` findings (blagajna checkout-steps 3, pracenje-narudzbe delivery-timeline 5). A section with a `heading` prop and a `steps` prop cannot bind the heading alone, so both props claim the steps.
4. 22 `unresolved-ref ctaHref=#proizvodi` findings on every CATEGORY and COLLECTION member. The id exists on the product grid section in `_component-library.html` (line 2038).

The operator accepted the residue through `record-residue-acceptance.ts` on 2026-11-04 to advance.

## Location

- `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js`
- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js`
- `.claude/skills/_shared/libraries/binding-resolution/index.js`
- Blueprint `ecommerce-website`, phase `composition-maps-finalize`
- Run log in the consumer repo: `.spec/workspaces/website/logs/design/design-create-compositions/2026-11-04-korvat-composition-maps-finalize-r2.md`, full finding list in `.spec/workspaces/website/deliverables/design/compositions/korvat/_composition-notes.md`

## Reproduction

Run `composition-maps-finalize` on an ecommerce composition set whose PRODUCT template has a cart-add action and a spec table with numeric values, whose CATEGORY template has a `#<id>` CTA pointing at a component-owned section id, and whose checkout page has a heading-plus-steps section. Reproduced on two consecutive finalize runs.

## Expected behavior

Not provided.

## Urgency

Blocks `composition-maps-finalize` on any ecommerce project with Shopify cart actions and numeric spec tables. Workaround: operator accepts the residue via `record-residue-acceptance.ts`. Binding around the checker (literal headings, fake routes) would cut bindings from writer copy and was refused.

## Suspected cause

Agent's view, from the files read:
1. `candidate-binding.js:118` `PROVIDER_MARKERS = new Set(['formspark'])` is the only non-route form action accepted, so a commerce cart action has no valid value.
2. `candidate-binding.js:112` `PRICE_CELL = /(?:\d|[$€£])/` matches any digit, so `candidate-binding.js:311` splits every numeric table row into `.service`/`.price` parts. With two unnumbered props binding the same source, every price-of pair crosses.
3. `binding-resolution/index.js:36-41`: a ref whose fragment matches a heading also claims every unit contained by that heading. There is no form that claims the heading alone.
4. `check-candidate-bindings.js:330` halts `--mockup` on template compositions, and template fragment anchors come only from writer heading slugs (`check-candidate-bindings.js:400-412`), so component-owned ids never resolve on template members.

Files read: the three files above (consumer-repo vendored copies installed by framework updates, not the destination source; provenance not verified). Not inspected: the destination source of these files, and whether an intended contract exists for commerce actions or template anchors.

Related reports: Tamdoma/tamdoma-framework#248 (closed, added the forms-provision marker; group 1 is the same mechanism for a non-form provider), Tamdoma/tamdoma-framework#278 (closed, mockup anchor ids for single pages; group 4 is the template case). Searched Tamdoma/tamdoma-framework, all states: own reports since 2026-11-02 (limit 30), "candidate-binding PRICE_CELL" (limit 10), "check-candidate-bindings" (limit 10).

## Source: operator door pane t3k 2026-11-05

Ok, there's a new set of issues that was just pulled in. Take them, consolidate them. Use slot b (codex), slot c (pi) and slot d (agy) as consultants. Full autopilot mode (autopilot signposts). Make sure to think about these issues from a systems thinking perspective. See if the stock and flow and reinforcing and balancing loops are wrong in their core somewhere, and fix them on a systemic issue without messing up with functionality. See if something's redundant, rather than just stacking more and more code.

## Agent findings

none yet
