# Territory map C: composition-finalize-findings (#557)

## System view (lock 1a)
- Stocks: the candidate bindings plus `buildInventory` units/relations; the accepted-residue record in hook state.
- Flows: `deriveRelations` invents relations, `resolveRefTargets`/`resolvePropValue` turn refs into claims and values, `checkActionSection` judges actions, the CLI fragment map judges `#frag` refs, `record-residue-acceptance.ts` drains findings the operator accepts.
- Broken loop: over-broad derivations print 446 findings on a valid set, so residue acceptance becomes the normal drain and can carry real findings with it. Fix the derivations, not the drain. No change to the residue script is in scope: its record decides, it never widens what passes (3a), and its evidence-revision guard already leaves changed problems open.
- Four mechanisms, four forks, four leaves (6a). K1 is judged against the Shopify lock separately from K2 to K4.

## K1. What is `action=shopify-cart-add`, if anything, to this framework?
- O1 Add it to `PROVIDER_MARKERS`. Reject. Reason: that set means a deferred form endpoint. `checkBinding` exempts a marker only with a bound submit prop, and `checkActionSection` then demands a forms.yaml provider entry plus a ready receipt, so it would still fail, or pass as an unverified form endpoint it is not. Later: certifies a cart action no code implements and invites one marker per provider.
- O2 A new non-form named-handler action kind, exempt from route and form checks, recorded not proven. Correct shape only if a real build consumer interprets the value. Cost: needs that consumer and its data contract named first. Later: every future handler name needs the same proof, or the kind becomes a bypass word.
- O3 No framework leaf in this chart. Pick, until Q1 answers otherwise. Reason: operator lock, no framework leaf for headless Shopify, a future extension gets its own chart. Cost: ecommerce sets with this action keep one residue item per member, but after K2 to K4 it is a single readable mechanism, not a flood.
- Note: I found no `shopify-cart-add` consumer and no headless-Shopify blueprint in this repo. Only `ecommerce-website` names this finalize phase. Whether Korvat ran that blueprint with Shopify behind it is fog, not a license to build the integration here.

## K2. What makes a table cell a price?
- O1 Tighten `PRICE_CELL` so a priced cell needs a digit and a currency mark or code. Pick. Reason: deletes the over-broad derivation at its source (1a) and matches the original contract wording, digits plus currency. It also fixes extraction, which builds the same inventory. Cost: real prices written as bare numbers stop splitting, so crossed service and price pairs in those tables lose their `price-of` check.
- O2 Keep the split and relax the crossing rule for unnumbered props. Reject. The fake `.service` and `.price` units stay in the stock, extraction still matches on them, and real crossed pricing pairs pass.
- O3 Decide from the table header text. Reject for now. The parser keeps no header-to-row link, and a multilingual price-word list is a new fragile stock. Revisit only if Q2 finds bare-number price tables.
- Later risk for O1: an existing composition that refs a `.price` part id on a non-price row would go dangling on rerun, against 7a. Q3 must answer before handoff. Refs to the row itself are safe, parts are auto-claimed from the row.

## K3. How does a ref claim a heading alone?
- Mechanism: a heading-frag ref claims the heading plus its contained units, and the resolved value joins all their text. A `heading` prop therefore also claims and carries the steps, and two unnumbered props claiming the same ordered steps trip `broken-relation`.
- O1 A heading-only ref form in the shared resolver. Pick. Reason: one fix in `resolveRefTargets` makes Gate 12 claims, resolved values, and downstream coverage through `resolvePropValues` agree. Cost: a new ref form that composition authors and the n1 heading-slice checks must learn.
- O2 Change the default so a heading ref claims the heading only. Reject. Heading-as-slice is the standing contract, children would go unbound across existing sets.
- O3 Relax only the step rule in `checkBinding`. Reject per lock. The gate would pass while the shipped heading value still duplicates the steps text, because the resolver is shared with extraction.
- Open inside O1: ref-string form versus a prop-binding field. A ref-string form stays inside `parseRef` and `resolveRefTargets`. A binding field changes every producer of bindings. I lean to the ref-string form, syntax is fog (see below).

## K4. Which already-bound artifact proves a template fragment anchor?
- Mechanism: the fragment map holds writer heading slugs per route only. `--mockup` halts on templates, so component-owned ids never join, and a known route with a missing slug fails in `refValueResolves`.
- O1 Read ids from the component library HTML, explicitly bound to the CLI like `--mockup`. Mirrors the #278 rule: bound artifact, never guessed. Risk: library specimen ids could approve an anchor whose section is absent on some member.
- O2 Read literal `id=` values from the matched components of the template's own sections, under the already-bound component root. Narrower, no new flag. Risk: ids set from props are not literal in source, and source is not rendered output (3a cuts against it).
- O3 Treat template fragments as unprovable and pass. Reject. It widens what passes, certifies ids nobody verifies, and real broken template anchors would pass forever.
- Pick: O1 versus O2 turns on Q5, which artifact at finalize time authoritatively carries the id for every member. Either way the ids must join every member route in the map, since same-page `#frag` resolves on the member's own route, and conditional sections differ per member, so a blanket join can over-approve.

## Practitioner questions
- Q1 Who consumes `shopify-cart-add` at build, with what product or variant data, and which blueprint produced the Korvat set?
- Q2 Do real writer price tables use bare numbers with no currency mark or code, in which languages and currency codes?
- Q3 Does any existing composition ref a `.service` or `.price` part id directly, rather than the row?
- Q4 Does the cart binding carry a submit prop, and is a forms config passed at finalize? Both change which K1 failure fires.
- Q5 For `#proizvodi`, is the product-grid section present on every CATEGORY and COLLECTION member, and is the library HTML or the component source the record of its id?
- Q6 Is the found-in-library id also the id the built page renders, or can the component rename it?

## External operations
- K2 to K4 call nothing external. K1 O2 would claim a working cart add: that needs a real proof call against a test store (a cart add request returning the added line) before handoff. No such call exists or was made. The checker itself must make no provider call, matching `checkActionSection` today.

## Evidence (all read 2026-11-05)
- E1 operator: delivery-owner lock, section Answer, `issues/chart/headless-shopify-search/forks/delivery-owner.md`. No framework leaf for headless Shopify.
- E2 operator via intake: residue accepted 2026-11-04, fake routes and literal headings refused, `INTAKE.md` sections Observation and Urgency. The 446 counts are unverified intake from vendored copies; I confirmed each suspected mechanism in destination source below.
- E3 better-than-training, inspected code: `PRICE_CELL`, `PROVIDER_MARKERS`, `deriveRelations`, `refValueResolves`, `checkBinding` in `candidate-binding.js`; `resolveRefTargets`, `resolvePropValue` in `_shared/libraries/binding-resolution/index.js`; mockup halt and fragment map build in `check-candidate-bindings.js` (`main`); `checkActionSection` in `action-check.js`; same-inventory use in `check-extracted-entries.js` and `shownFieldErrors` in `section-contract.js`; `parseAnswers` and revision guard in `record-residue-acceptance.ts`; blueprint phase 4g in `ecommerce-website.md`.
- E4 practitioner, project records: #248 marker terms, section Form action, deferred-form-action design; #278 bound-artifact rule, section Anchor source, gate-anchors-labels design; digits-plus-currency wording, candidate-binding-check implementation brief-1.
- E5 model-knowledge: a Shopify cart add is an API or ajax call needing a variant id, not a page route. Treat as unproven until Q1 and a proof call exist.
- Signposts section Taken is A's autopilot picks, not operator words, per its own header.

## Fog
- G1 The Korvat artifacts are client `.spec` and out of reach (4a), so no rerun proof exists here. Each leaf needs a synthetic fixture per group, and 7a can only be shown on fixtures plus any in-repo composition set.
- G2 Whether one template composition file holds one template type or several. It changes how anchor ids join member routes in K4.
- G3 The heading-only syntax in K3 O1, and its interplay with the unique-H3 n1 test, which matches the raw frag against heading slugs.
- G4 Whether per-member repetition of one template defect should print once. It inflates counts and triage load but does not change pass or fail. Not asked in intake, do not widen into it, but it may be its own mechanism later.
