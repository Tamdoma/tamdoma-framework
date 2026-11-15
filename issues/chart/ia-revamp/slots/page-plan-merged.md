# Merged notes: page-plan

Sources: page-plan-A (A's own notes, in A's session), page-plan-B.md, page-plan-C.md, page-plan-D.md, 2026-11-14. Tags name the slots whose own notes state the point. D carries extra weight per operator.

## Q1. Form of the handoff

Options:
- 1a. YAML page plan is the one authored file; a script renders the five-column tree in the IA markdown from it; a check confirms the tree equals the render (A,D). Reason: the shared fields (route, type, keyword) are typed once, so drift cannot happen instead of being caught; the model stops drawing ASCII by hand (`arch-create-ia/subroutines/output/site-tree-diagram.md`) (A,D). Cost: render script plus check with fixtures; rewrite of site-tree-diagram, five template Page Hierarchy parts, targeted/apply-change and contracts (D). Risk: write-lane hooks may refuse a script writing into `deliverables/`; fallback is the script prints the block and the model writes it, equality check unchanged (D PF5, needs a fixture proof).
- 1b. YAML page plan beside the tree, both written by the model, a blocking check refuses drift (B,C; D second). Reason: cheaper to build; reuses the `check-keyword-duplicates.ts` exit-code contract and its `parseIaRows` import (C). Cost: every shared field typed twice, each mismatch a repair turn (D).
- Sixth tree column, rejected (A,B,C,D): cannot hold a lock list or a parent reference, so a second home is needed anyway; a column before the keyword breaks `parseIaRows` `fields[4]` (C,D).
- Role derived from TYPE, rejected as storage (A,B,C,D): HOME is `gbp_landing_page` for one location and `brand_homepage` for several; CUSTOM covers about, hub, locations, contact (C). C keeps the rule table inside the check as a validation of role vs TYPE.

Shared fields (A,B,C,D): second `produces` key (pattern: `arch-create-analytics-config/SKILL.md` produces yaml+json+md) (C,D); role a closed enum in `kit/contracts.md`; locks only on `gbp_landing_page`; upward link as parent route plus lock key, never a `#fragment` string (C,D); no separate scrape flag, the presence of one field marks the paid scrape (B,C,D): `target_query` (C) or `serp_location` paired with keyword (D); the plan written on every route, role optional outside local scope (C,D).

Evidence:
- Tree format: `arch-create-ia/kit/contracts.md` Site Tree Format Specification, five columns; no script enforces five columns (D E5).
- Only `parseIaRows` (`write-content/scripts/map-unit-types.ts`) and its importer `check-keyword-duplicates.ts` read columns; `iaRoutes` in check-candidate-bindings.js and check-extracted-entries.js only regex routes, and match nothing on a slash-free conformant row (C E3, D E4 run).
- YAML beside markdown read by a gate: wireframe `_section-source-map/<stem>.yaml`, `verify-section-traceability.ts` `readYaml` (B,C). Gate file pattern: `skills/<skill>/verification-gates.json` via `hooks/infrastructure/verification-gates.ts` (D, precedent design-create-design-system `token-contrast`). Two files from one model: design-bootstrap-image-slots (D).
- write-content requires `internal_links` "from IA" and no IA output writes one (D E11).
- Keyword cell may hold several ` / ` phrases (`keywordParts`) (C E4); tree keyword may be navigational on non-scrape pages (B).

Pitfalls and what removes each:
- Plan/tree drift: render (1a) or equality check (1b) (A,B,C,D).
- Template placeholder routes (`/locations/[slug]`) collapse as keys: plan keyed by expanded routes only, check fails on a leftover `[slug]` (C).
- A fourth page vocabulary (TYPE, pageType, unit_type, role): plan never restates the three, contracts say in one line what role decides and never decides (C).
- Dropped lock orphans the child's upward anchor: link uses the anchor only when the lock was emitted, else the parent route alone (B,C,D).
- Finished IA without a plan (Buffalo Exterminators): one import on the `targeted` route from `parseIaRows` (D); or readers tolerate absence, or rerun IA (C open question).
- Lock labels drift from the business record: check compares labels to the record, `check-purchase-facts.ts` pattern; needs machine-readable GBP record (D, business-facts fork).

## Q2. Sections or locks

Options:
- 2a. IA owns no sections, only named locks (A,B,C,D). A lock is id/section_key plus label on a page; wireframing must place it or record a SERP-evidenced omission (S1). Reason: the IA section claim is dead text: `process-local.md` checklist demands sections, no template of the five has a slot, no IA subroutine writes them, national/e-commerce never claim them (C,D); IA runs before SERP data exists (C,D).
- 2b. IA keeps section lists, rejected (A,B,C,D): duplicates wireframing, cannot express per-page locks on a shared template (C).

Evidence: `arch-wireframe/subroutines/extraction/ia-deliverable.md` reads `Sections:` blocks no template produces and writes `ia-sections.yaml` (C,D); `verify-section-traceability.ts` `sourceKeys` and `hasConsensusWaiver` (waivers consensus-only) (B,C,D); write-content extract-unit-specs Step 2.6 "Wireframes are the SINGLE authoritative source" (D).

Pitfalls:
- Lock lost in a per-template wireframe: lock keyed per page, checked per page; placement layer belongs to serp-wireframing M1 (B,C).
- Homepage has no wireframe today (`arch-create-wireframe/kit/contracts.md` Template-to-Wireframe Mapping), so a single-location homepage's locks have nowhere to land until serp-wireframing W8 (C,D).
- Reworded H2 breaks the child's anchor (anchors come from writer heading slugs, check-candidate-bindings.js): label used word for word (D lean).
- Trust items smuggled in as locks: lock kind decided only by trust-factors fork (C,D).

## Where slots differ

- D1. Authored source: render tree from plan (A,D) vs two authored files plus drift check (B,C).
- D2. Which tier dies: `ia_extraction` and `ia-sections.yaml` die; `ia_gap` is research-owned (`research.templates[t].ia_gaps`) and stays for the serp-wireframing tier fork W6 (C). D would delete both, inside serp-wireframing leaves. Merged map I1 wrongly said `ia_gap` (C).
- D3. Scrape marker field: `target_query` (C), `serp_location` with keyword (D), query presence with a separate navigational/SERP distinction (B).
- D4. Check wiring: model-run blocking step like the keyword check (C) vs `verification-gates.json` gate, with the keyword check moved in too (D).

## Open questions raised

- Lock label word for word as the H2 vs a topic the writer may reword (D Q2b).
- Role values for national and e-commerce (C Q-A, D PF8): optional role, added only when a fork shows behaviour needs one.
- Several ` / ` phrases in a keyword cell: which is the scrape query (C Q-B).
- City-less SERVICE pages in local scope (C Q-C): goes to locations fork.
- Navigation placement as a plan field (D Q1c): goes to support-hub fork.
- `serp_location` place name vs provider location code (D Q1e): serp-wireframing.
- H1 owner on a gbp landing page (D Q1f): serp-wireframing W13.
- Per-page paid scrape count shown at the IA checkpoint (D Q1b): serp-wireframing M1.
- Non-scrape pages' section source: wireframing fixed patterns (C Q-E, P8).
