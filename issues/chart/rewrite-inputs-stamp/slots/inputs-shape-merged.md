# Merged notes: inputs-shape (fork forks/inputs-shape.md)

Merged by A on 2026-11-20 from slots/map-A.md, map-B.md and map-C.md. Tags name the slots whose own map holds the line.

## Agreed facts

- B1–B4 are real (A,B,C). B3 also holds for the shared IA: `ia-tree.ts` `parseIaRows` refuses a flat `## Page Inventory` (A,B,C).
- B4 is wider: `rewrite/meta-mapping.md`'s `| Route | SEO Title |` header makes `parseMetaMapping` return no rows at all; the file needs the Quick Reference layout with H1, not just an H1 column (B,C).
- B5 (new): the shared wireframes list no stem for `/services/pelvic-floor/` and `/services/post-surgical-rehab/`, so Step 5c halts `ROUTE_STEM_MISSING` after B1–B4 are fixed (A,B,C). Widening the service stem alone points those routes' briefs at `services/sports-injury.md`; each service route needs its own page brief citing its own record (A,B,C).
- Cases on the shared plan that reach Step 4 today: happy, neutral, no-voc-approved, rewrite. stop and no-voc halt earlier by design; refine and repair run no prep and restore the happy recording (B,C). A's map said refine and repair halt too: corrected.
- A stamped shared plan reproduces the recorded happy specs: Step 5c over a copy of them is byte-identical (A,B,C).
- `map-unit-types.test.ts` reads `website/inputs/ia/ia.md` as `- ` lines and must move to the tree in the same leaf (B,C).
- `prepHandoff` should root `page_plan_path` at `iaRoot` like `ia_path` and `meta_mapping_path`; `rewritePrepHandoff` and `capture-local.ts` inherit it (A,B,C).
- Stamps come from the real `stampPlan(ia, plan, [])` (no borrowing roles, so no phrases), never typed by hand, with a check that re-stamping the committed plan from the committed IA changes nothing (A,B,C).
- No re-record of happy, neutral, no-voc-approved, refine or repair: no recorded output moves; the rewrite case is re-recorded by repeats-move-to-verify under N8 (A,B,C).
- ecommerce (`ecommercePrepHandoff` sends no `page_plan_path`, flat IA, old meta-mapping and wireframes) and `capture-local.ts` local/sab inputs are stranded the same way, outside the operator's named scope (A,B,C).

## Options where slots differ

### Q1 Where do the rewrite wireframes live?

- 1a rewrite-owned `website/inputs/rewrite/wireframes/` (home, service with three routes and three page briefs, location, secondary-contact); `wireframes_path` rooted at `iaRoot` (A,B). Reason: each case's inputs are one producer-consistent set; one rule in `prepHandoff`. Cost: copies of three stems and the overrides file.
- 1b extend the shared set: two routes on the service stem and section-source map plus two page briefs; `wireframes_path` stays shared (C). Reason: smallest diff, no duplication; nothing today checks wireframe routes against the plan. Cost: the shared set names routes the happy IA and plan lack; a future parity check or happy re-record trips on it.

### Q2 Shared IA tree shape

- 2a Sports Injury nested under Services, other pages under Home (A,C). Reason: Step 4 then maps `has_child_pages: true` on services and `false` on new-patients, which is what the recorded happy specs hold (`services.yaml:80`, `new-patients.yaml:61`).
- 2b every row a root (B). Reason: no `tree_parent`, simplest. Cost (A): Step 4 would map services `has_child_pages: false` against the recorded `true`; Step 5c's byte-identity does not catch it because `has_child_pages` is written by Step 3, not 5c.

### Q3 The input check the lesson asks for

- 3a a test in this leaf beside the composition capture-input test in `recording-driver-inputs.test.ts`, reading every case's handoff from `prepHandoff` (no hand-copied case list), running `map-unit-types.ts` on its `page_plan_path` and `carry-wireframe-briefs.ts` on specs built from that map output with the case's wireframes and meta-mapping, expecting exit 0; red on main today (A,C). C adds: assert the rewrite plan's mapped `output_relpath` set equals `rewrite/site/manifest.yaml`'s `spec_path` set, which `extractRewriteIds` joins after three paid sessions.
- 3b commands in the report only, and a separate leaf for an all-drivers test (B). Reason: an all-drivers test cannot pass until ecommerce and local are fixed.
- A's note: 3a covers only cases routed through `prepHandoff`, all of which this leaf makes green, so B's reason applies to an all-drivers test, not to 3a.

### Q4 Contact type and office placement (C only)

- 4a set `/contact/` to `SECONDARY | SECONDARY` and move `offices[]` to `/locations/summit/` (C). Reason: matches `ROLE_TYPES.utility` and prevents a later `ROLE_TYPE_MISMATCH` or `OFFICE_UNKNOWN`.
- 4b keep `CONTACT` and the plan's current `offices[]` (A). Reason: the real stamper and both validators accept the current values (A's prototype), the change touches model-facing input with no observed refusal, and it widens scope.

## Pitfalls and what removes each

- An N8 run spent on a scripted refusal: the 3a test runs every scripted prep refusal offline (A,B,C).
- Hand-typed stamps drifting from the tree: `stampPlan` plus the no-op re-stamp check (A,B,C).
- Rewrite pages briefed from the sports-injury record, biasing the consumer's repeat measurement (plant source is pelvic-floor): one page brief per service route citing its own record (A,B,C).
- Plant section ids: keep `service-intro`, `what-to-expect`, `faq` in the rewrite service stem (B).
- No real client text in new H1s or briefs (A).

## Open questions

- Who records ecommerce and local inputs as follow-up work (A: recorded only under autopilot; B,C: a seed).
