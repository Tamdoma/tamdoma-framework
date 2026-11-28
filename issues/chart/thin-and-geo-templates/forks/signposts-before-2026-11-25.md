# Signposts: page-data-by-script

Original for the door session opened 2026-11-22T09:19:30Z (door t1xr). Charts of this session copy this file verbatim.

## Question

1. Where does a fact or a piece of copy live? (a, recommended) Its earliest producer is its one home (business record for facts, SEO plan for H1 and meta, writer page for copy); everything downstream is derived by script at build, and stored downstream copies (`_approved`, unit-spec fact copies, H1 copies, seeded status data) are deleted. (b) The writer page is the home and upstream plans write back into it. (c) Copies stay and get sync checks. Steers #806, #807, #817, #819, #823, #826, #832, #833, #828.
2. What is the unit of work for a site with template families? (a, recommended) The template family plus each custom page: extract, capture, review, record findings and repair once per template; the whole site is covered once by script. (b) The page, with better reuse keys. Steers #797, #804, #805, #826, #827, #828, #829.
3. Where does a contract between producer, consumer and checker live? (a, recommended) In one executable definition (a schema or a script entry point that finds its own inputs) that every side imports; skill prose points to it and stops restating it. (b) In skill prose, with parity checks against drift. Steers #795, #806, #810, #811, #815, #818, #821, #824, #825.
4. What do hooks keep doing? (a, recommended) Hard safety and spend guards only; when a hook misfires, narrow or delete it before repairing its scoping, and move workflow checks to the script boundary of the step that owns them. (b) Keep hook enforcement and repair each hook. Steers #796, #820, #822, #830, #831, #834.
5. What proves a leaf done, and how are paid re-records handled? (a, recommended) Committed fixtures, copied from the Buffalo walk's saved data, dist and logs where a real-size input is needed, replayed by script at no model cost; a leaf that still needs a paid re-record gets that re-record cut into its own leaf so the rest hands off without waiting. (b) Fixtures only, re-records bundled. (c) A paid walk on a second site. Steers every leaf's done-criteria.
6. Scope toward live sites and the walk's local fixes? (a, recommended) New walks only: no migration code and no change to the Buffalo site; fixes the walk made locally (#805, #806, #809, #810, #811) are ported from the walk's diff as reference, charting designs on top of them now, and the operator's verification holds only the affected leaf's handoff. (b) Migrate in-flight sites and pause overlapping charts until verification.
7. Chart order? (a, recommended) Dependency first, then cost: page data by script, then the browser review unit and cost, then templates and thin states, then one home per decision and fact, then contracts and gate integrity, then the mini-blueprint and orchestration path, then hooks, then the analytics port. (b) Small independent fixes first.

## Findings

Missed angles from slots B and C (slots/signposts-B.md, slots/signposts-C.md, 2026-11-22). Adopted: one home per fact (B M3, C 1), template as unit (B S2, M5; C 2), executable contract (C 3, B S4), hooks role (C 4), proof by Buffalo replay (B M1), in-flight sites (B M6), walk-diff sequencing (C 5). Dropped from A's draft as settled by locks: cost-versus-early-checks (B N1, C), the hard-limits question (B N2, C), port-versus-re-derive (B N3, C). Kept as a fork in its chart, not a signpost: the page data shape (B M2), since it steers one chart. Kept as map work, not a signpost: release lag (B S1, check each seed against framework main before charting) and conflicting facts across reports (B S8).

## Taken

A's picks under full autopilot (signposts: A), 2026-11-22: 1a, 2a, 3a, 4a, 5a, 6a, 7a.

Reason: each pick removes a layer or a copy instead of guarding it, which is what the session goal ("as efficient, as cheap, and as fast as possible") and the eight locks saying "removing or simplifying a step rather than adding another check" ask for. Reading of "simplify" used in every chart (B S7): a check that runs at the boundary of the step that owns the rule and lets a later agent step, stored copy or full-site rerun be deleted counts as simplification; a check added on top of an unchanged pipeline does not. #804 (a browser look per template) and #795 (proof scripts) are locked additions and are charted as written.

Gives up: migration of in-flight sites, per-page review depth on every round, and repairs of hooks or gates whose layer is being removed.

Drops A would make: none.

## Needs

- N1 pending: #795 analytics apply. Purpose: the read-only access proof and the live apply the decision's `Done when:` names. Consumers: the analytics-port leaf. Keys `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET`, `GOOGLE_OAUTH_REFRESH_TOKEN` in the framework repo's gitignored `.env` (holder repo); scopes Tag Manager edit, publish and GA4 admin (source: the reference `google-targets.ts` `APPLY_SCOPES`). Grant: a live publish and readback on a named real GTM container and GA4 property, account and container named by the operator. Done looks like: the presence check names no missing key, and the grant is recorded in readiness.yaml with operator provenance.
- N2 pending: paid model launches. Purpose: any re-record a leaf cannot avoid under signpost 5, and this host's permission to launch paid capture sessions. Bound proposed per leaf at its handoff review. Done looks like: an operator-approved grant per leaf.
- N3 pending: the operator's verification of the Buffalo walk's results for #805, #806, #809, #810, #811 (each decision: "becomes canonical in the framework after the operator verifies the walk's results"). Human-only. Holds only the leaves porting those fixes. Done looks like: the operator's words recorded here with a date.
- 2026-11-22 correction to N3 (map-merged.md, B N8): the verification also states whether the walk's uncommitted files outside the five seeds (`_shared/scripts/family-membership.ts`, `_shared/scripts/image-slot-assignment.ts`, `dev-build-astro/scripts/site-media-publisher.ts`, `site-media-map.md`, `compute-content-batch-assignments.md`) are part of what becomes canonical; status pending.
- 2026-11-22T12:38:11Z correction to N2, operator in door t1xr, verbatim: "continue going. I don't want to be giving any approvals on the budgets, you know yourself what the best budgets are." Status: supplied. A's reading of scope: covers N2 (paid model launches and paid test budgets for every leaf this session): A sets each leaf's grant bounds at its handoff review, cheapest sufficient, with the reason recorded, and the operator's words above are each grant's `approved` provenance. It does not cover N1 (keys and a named live GTM container and GA4 property, not a budget) or N3 (verification of the walk's results, human-only).
