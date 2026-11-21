# Design: capture-inputs-stamped

## Binding decisions, verbatim

### Operator decision (relayed by w-framework t1xw 2026-11-20)

"(1) chart the inputs leaf that brings website/inputs (shared page-plan.yaml, rewrite/ia, rewrite/meta-mapping.md) to the stamped page-plan contract from 5a5b8299f; (2) new rewrite capture grant approved: at most 2 capture sessions, effective once the inputs leaf merges." The grant belongs to repeats-move-to-verify, not this leaf: this leaf runs no paid session.

### Inputs shape (issues/chart/rewrite-inputs-stamp/forks/inputs-shape.md `## Taken`)


A's picks under full autopilot, 2026-11-20, not operator words.

- 1a. Reason: each case's prep inputs become one producer-consistent set and `prepHandoff` roots every per-case input at `iaRoot` with no exception (systems thinking; signpost 3a). Rejected 1b: the shared happy set would list routes its IA and plan lack, which no producer emits and which a later parity check or happy re-record trips on. Standing dissent: C prefers 1b as the smaller diff.
- 2a. Reason: reproduces the recorded happy `has_child_pages` values, so no recording moves. Rejected 2b: flips services to `false` against the recording and silently disables the child-enumeration assertion in `client-voice-spine.test.ts` on the next happy recapture (C). No dissent (B withdrew).
- 3a, scoped to the capture-website prep cases read from a new export of that script's case list, plus C's rewrite manifest assertion. Reason: red-first reproduction of #761 with one right answer (the scripts' exit codes and a set equality), precedent `recording-driver-inputs.test.ts` composition test, removes the paid-failure path the lesson names. Rejected 3b: no guard against the next contract change. No dissent (B withdrew 3b for these cases).
- 4a. Reason: the leaf writes these rows and the new rewrite plan anyway; writing values the current contract refuses (`CONTACT`, offices off the landing page) would create wrong state at its source (signpost 3a); C showed no mapped unit or carried happy spec changes. Rejected 4b. Standing dissent: B prefers 4b, keeping model-facing values unchanged until these fixtures come under `check-page-plan.ts`.
- Binding avoidance mechanisms: one page brief per service route citing its own service record; the rewrite service stem keeps section ids `service-intro`, `what-to-expect` and `faq` (plant search, `capture-website.ts`); stamps come from the real `stampPlan`, never typed, with a no-op re-stamp check; Step 4 and Step 5c over the new shared inputs reproduce the recorded happy specs, so happy, neutral, no-voc-approved, refine and repair are not re-recorded; new H1s and briefs are invented fixture text.
- Not this leaf: ecommerce and local/SAB capture inputs (recorded only under autopilot, Off route).

Drawing (1a):

```text
website/inputs/
  ia/ia.md            (tree)        <- happy, neutral, no-voc*, stop
  page-plan.yaml      (stamped)
  meta-mapping.md
  wireframes/         (unchanged)
  rewrite/
    ia/ia.md          (tree)        <- rewrite (prep and rewrite-prep)
    page-plan.yaml    (new, stamped)
    meta-mapping.md   (Quick Reference + H1)
    wireframes/       (new: home, service x3 + page briefs, location, secondary-contact)
```

### Session signposts (A's picks, issues/chart/design-lane-runs/forks/signposts.md `## Taken`), the ones that apply

- 3a: fix at the point the wrong state is created; no new script gate unless it checks text with one right answer.
- 4a: recordings and synthetic fixtures; a model stage is re-recorded only when a leaf changes its model-facing input, under an operator-approved grant. This leaf has no grant; criterion 4 shows its input change moves no recorded output.
- 6a: no compatibility fallback (no old-shape reader for the flat `## Page Inventory`).
- Hard limits: no real client text in fixtures; recordings are re-recorded, never hand-patched.

## Standing design

Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.

- Tests: one new test is the proof of criteria 1-5 and the red-first reproduction of #761; it runs the real prep scripts (the smallest real boundary, their CLIs) on the committed inputs, offline, with one right answer each (exit code, set equality, byte equality, a ref string). It never keeps a hand-copied case list: it reads the case list and `prepHandoff` from `capture-website.ts`.
- Recordings: none is edited. The rewrite recording stays stale until repeats-move-to-verify re-records it under its grant; `website-rewrite.test.ts` keeps replaying it unchanged.
- Machinery: none is built. The test uses the repo's runner and temp directories; building minimal specs from map output inside the test is fixture setup, not machinery.
- Fixtures: the new IA rows, H1s and page briefs are invented, as the existing fixture files state.

## Leaf architecture

Root `F` = `.claude/hooks/tests/fixtures/client-voice-spine`. Owned surfaces:

- `F/website/inputs/ia/ia.md`: `## Page Inventory` replaced by a `## Page Hierarchy` tree in the `arch-create-ia/kit/contracts.md` Site Tree Format: Home at the root; Services, Summit, Patient Resources and Contact under Home; Sports Injury Rehabilitation under Services; `/contact/` typed `SECONDARY | SECONDARY`. `## Template Summary` follows the new types.
- `F/website/inputs/page-plan.yaml`: same six routes and roles; `offices[]` moves from `/` to the `/locations/summit/` `gbp_landing_page` entry; stamped by `stampPlan` (`arch-create-ia/scripts/stamp-page-plan.ts`) with `offices = []` (no borrowing role), as `tests/harness/stamped-plan.ts` calls it.
- `F/website/inputs/rewrite/ia/ia.md`: the same tree conversion; all five non-home routes under Home (no hub page in this IA).
- `F/website/inputs/rewrite/page-plan.yaml` (new): `/` home, the three service routes (`page_role: service`, `services: [<slug>]`), `/locations/summit/` `gbp_landing_page` with `office: summit` and `offices: [{office: summit, office_type: plb}]`, `/contact/` utility; stamped the same way.
- `F/website/inputs/rewrite/meta-mapping.md`: `## Quick Reference Table` with `| Page URL | Title Tag | Meta Description | H1 | Primary Keyword | Secondary Keywords |` (the header `meta-mapping.js` `parseMetaMapping` recognizes); the four routes the shared set also has reuse its H1s; pelvic-floor and post-surgical-rehab get invented H1s in the same style.
- `F/website/inputs/rewrite/wireframes/` (new): a producer-layout set for the six rewrite routes: stems home, service (routes sports-injury, pelvic-floor, post-surgical-rehab), location, secondary-contact, with their `_section-source-map` entries and `overrides.yaml`, copied from the shared set where the route is shared; one page brief per service route at `wireframes/briefs/service/services/<slug>.yaml`, shaped like the shared sports-injury page brief and citing `services/<slug>.md` (records exist under `F/website/business/services/`). The service stem keeps section ids `hero`, `service-intro`, `what-to-expect`, `faq`, `cta`.
- `F/scripts/capture-website.ts`: `prepHandoff` sets `page_plan_path` to `abs(iaRoot) + '/page-plan.yaml'` and `wireframes_path` to `abs(iaRoot) + '/wireframes'`; two new exports, which the capture code itself uses so the test and the driver read one list: the case names that go through `prepHandoff` (today `PREP_ONLY_CASES` plus `rewrite`, none exported; `PREP_ONLY_CASES` already holds `happy`), and `REWRITE_ROUTES`, the rewrite case's selected routes for rewrite mode. (A,B,C) `INPUTS_REL` is already exported; `prepHandoff` returns consumer paths under `/.temp/website-inputs/`, which the test maps back to `F/website/inputs/` through `INPUTS_REL`.
- `.claude/hooks/tests/recording-driver-inputs.test.ts`: the new test (criteria 1-5).
- `.claude/hooks/tests/map-unit-types.test.ts`: the case that reads `F/website/inputs/ia/ia.md` as `- ` rows reads the tree instead; its expectations stay.
- `F/website/README.md`: names the rewrite page plan and wireframes as rewrite inputs.

Consumers of changed state:

- `capture-website.ts` `rewritePrepHandoff` spreads `prepHandoff('rewrite')` and inherits both new paths (wanted).
- `capture-website.ts` `runRewrite` `PLANT_SOURCE_ROUTE` / `PLANT_TARGET_ROUTE` and `extractRewriteIds`: rely on the rewrite unit ids and `output_relpath` values; criterion 2 holds them to `rewrite/site/manifest.yaml`.
- `capture-local.ts` `localPrepHandoff` and `sabPrepHandoff` start from `prepHandoff('rewrite')` and will read `rewrite/page-plan.yaml`; both already override `wireframes_path`, and their inputs stay stranded on the old wireframe layout. Not fixed here and not a criterion; the leaf report names the changed path for them.
- `client-voice-spine.test.ts` "website/happy prep specs carry the input briefs, section lists and meta-mapping H1" joins the happy recording to the shared wireframes and meta-mapping, which this leaf leaves unchanged.
- `seedConsumer` copies all of `website/inputs` into the consumer, so the new rewrite files arrive with no seeding change.

Exclusions, with owners:

- No skill text, script under `.claude/skills/`, or recording changes.
- Ecommerce capture inputs (`ecommercePrepHandoff` sends no `page_plan_path`) and `capture-local.ts` local/SAB inputs: outside the operator's named scope, recorded in the chart's Off route; no owner yet.
- The lesson `learnings/history/2026-11-20-capture-inputs-stranded-by-stamped-page-plan.md` keeps its LESSONS.md line: this leaf guards the website capture inputs only, while ecommerce and local inputs keep the same stranded path, so it is not the complete stop.

Cross-leaf: repeats-move-to-verify (issues/open/review-cost-runs/) lists this leaf in `blocked-by` and names the consumed inputs in its brief; the door writes both on main with this handoff (operator relay 2026-11-20). (A,C)

Open for the plan: the stem-level brief sources of the rewrite service stem, given each of its three routes has its own page brief; and the name of the new case-list export.
