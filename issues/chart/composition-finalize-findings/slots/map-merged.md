# Merged map: composition-finalize-findings (#557)

Sources: A's reading, slots/map-B.md, map-C.md, map-D.md. Read 2026-11-05.

## Stock, flows, loop (B,C,D)

- Stocks: candidate bindings and the `buildInventory` units and relations; the accepted residue record. Flows: `deriveRelations`, shared ref resolution (`resolveRefTargets`, `resolvePropValue`), `checkBinding` and `checkActionSection`, the CLI fragment map, `record-residue-acceptance.ts`.
- Broken loop: over-broad derivations flood Gates 12/13, residue acceptance becomes the normal drain, and real defects ride along. Fix the derivations; the residue script stays unchanged (its revision guard already leaves changed problems open) (B,C,D).
- (B A2) local probe: `buildInventory` makes `price-of` relations from `20,5 cm`, `1.4116`, `B5S`; a heading-plus-two-steps binding resolves the heading to `Checkout\nChoose\nPay` and emits two step findings.
- (B,C,D) the resolver is shared with extraction (`section-contract.js`, `check-extracted-entries.js`), so a checker-only relaxation still ships duplicated text.

## K1 shopify-cart-add (agree)

- (B,C,D) no framework leaf here under the 2026-10-03 lock; no marker added (`PROVIDER_MARKERS` means a deferred form endpoint, and `checkActionSection` would then demand form provenance). No consumer of `shopify-cart-add` exists in the repo (C). Carried to the future Shopify extension chart; residue for it stays honest.

## K2 price cells (agree on direction)

- (B,C,D) delete bare-digit price inference; a price cell needs positive monetary evidence. (C,D) a currency symbol or a currency code with digits. (D) also skip `cells[0]`, so a model code in the label cell never pairs with itself. (B) settle the existing monetary contract first; a currency named only in the column header with amount-only cells is a case to decide. (C) an existing composition that refs a `.price` part id on a non-price row would dangle (C Q3).
- Rejected: exception lists (B), relaxing the crossing rule (C,D), header-word lists (C,D).

## K3 heading alone (differ)

- (B O3b) the shared resolver distinguishes exact heading consumption from container consumption; backward-compatible form is open; no prop-name guessing.
- (C O1) a new heading-only ref-string form inside `parseRef`/`resolveRefTargets`. (D) new syntax fails 7a, since existing compositions fail on rerun.
- (D 3A) no new syntax: when a prop binds a heading fragment and a sibling prop of the same binding claims units from the same source, the heading ref claims only the heading, and a bare-source sibling ref excludes units its siblings claim explicitly. `role: 'label'` heading expansion and single-prop H3 slice expansion stay. `extract-template-family.ts` projects `entry.heading` for `process-steps`.
- Rejected: changing the default (C), checker-only relaxation (B,C,D).

## K4 template anchors (agree on scope, differ on record)

- (B O4b, D 4A) ids come from the components actually mounted by the template's sections and chrome, read from `_component-library.html` comp blocks (excluding the `comp-*` wrapper ids) with no new CLI flag, and joined to every member route. (C O1) library HTML bound explicitly like `--mockup`; (C O2) literal ids in component source.
- (B,C) ids of unused components or specimens must not approve anything. (C) conditional sections differ per member.
- Rejected: accept every fragment on templates (B,C,D); scrape all ids globally (D).

## Where slots differ

- K2 header-currency case (B). K3 implicit sibling partition (D) versus explicit form (C) versus open (B). K4 record: library comp blocks of mounted components (B,D) versus an explicit flag (C).
