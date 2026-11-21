# Inputs shape

## Question

1. Where do the rewrite case's wireframes live: (1a) a rewrite-owned `website/inputs/rewrite/wireframes/` with `wireframes_path` rooted at `iaRoot`, or (1b) the shared set widened with the two extra service routes?
2. Shared IA tree shape: (2a) Sports Injury nested under Services, the rest under Home, or (2b) every row a root?
3. Does this leaf add a test that the committed capture-website prep inputs pass prep's scripted steps: (3a) yes, beside the composition capture-input test, or (3b) report commands only?
4. While rewriting the IA rows and plans, (4a) set `/contact/` to `SECONDARY | SECONDARY` and move `offices[]` to the `gbp_landing_page` entry, or (4b) keep `CONTACT` and `offices[]` on home?

### Carries

- Operator decision (relayed by w-framework t1xw 2026-11-20, INTAKE.md `## Source: operator decisions relayed by w-framework t1xw 2026-11-20`): "chart the inputs leaf that brings website/inputs (shared page-plan.yaml, rewrite/ia, rewrite/meta-mapping.md) to the stamped page-plan contract from 5a5b8299f".
- N8 grant (operator, 2026-11-20): at most 2 more rewrite capture invocations for repeats-move-to-verify, effective once the inputs leaf merges. This leaf has no paid grant.
- Signposts (A's picks, forks/signposts.md `## Taken`): 3a fix where the wrong state is created, no new script gate unless it checks text with one right answer; 4a recordings, re-record only under a grant; 5a one leaf per independently checkable outcome; 6a no compatibility fallback.

## Findings

- Maps: slots/map-A.md, slots/map-B.md, slots/map-C.md; merged slots/inputs-shape-merged.md; rebuttals slots/inputs-shape-rebuttal-B.md, slots/inputs-shape-rebuttal-C.md (all 2026-11-20).
- Research (better-than-training, inspected 2026-11-20): `map-unit-types.ts` exits 1 `PAGE_PLAN_UNSTAMPED` on `website/inputs/page-plan.yaml`; `ia-tree.ts` `parseIaRows` refuses a flat `## Page Inventory` (both IAs); `meta-mapping.js` `parseMetaMapping` returns no rows for `rewrite/meta-mapping.md`'s `| Route | SEO Title |` header; `wireframe.ts` `joinRoute` throws `ROUTE_STEM_MISSING` for `/services/pelvic-floor/` and `/services/post-surgical-rehab/` on the shared set (B5, not in #761); `wireframe.ts` `sectionBriefs` falls back to the stem brief, whose refs name `services/sports-injury.md` (A,B,C).
- Cases on the shared plan that reach Step 4: happy, neutral, no-voc-approved, rewrite; stop and no-voc halt earlier by design; refine and repair run no prep (B,C).
- Scratch prototype (A, discarded): `stampPlan(ia, plan, [])` stamps both plans; Step 4 exits 0 on both; Step 5c over a copy of the recorded happy specs (`c04f08899`) with the stamped shared inputs is byte-identical; with 2a the mapped `page_title` and `has_child_pages` equal the recorded happy specs (services `true`, new-patients `false`). B's all-roots run gave services `false` (B withdrew 2b).
- C (offline, 2026-11-20): `CONTACT` is not in `unit-type-rules.ts` `PAGE_TYPES`; `ia-plan.ts` `ROLE_TYPES.utility` is `CUSTOM | SECONDARY`; `resolveStem` throws for `CONTACT`; with `SECONDARY` the contact unit maps the same and Step 5c over the recorded happy `contact.yaml` is byte-identical. `carry-wireframe-briefs.ts` reads office types only from `gbp_landing_page` entries.
- B D1/D2: `capture-local.ts` `localPrepHandoff` and `sabPrepHandoff` start from `prepHandoff('rewrite')` and will inherit the new `page_plan_path`; local and SAB inputs stay stranded (old flat wireframes), so the test's scope is the capture-website case list, read from that script's export (`PREP_ONLY_CASES` and `CASES` are not exported today, C).
- C: assert the rewrite plan's mapped `output_relpath` set equals `rewrite/site/manifest.yaml`'s `spec_path` set (`extractRewriteIds` joins them after three paid sessions); B confirmed it holds on a scratch plan.
- B: `map-unit-types.test.ts` reads `website/inputs/ia/ia.md` as `- ` rows and must read the tree.
- Stranded outside scope (A,B,C): ecommerce inputs (`ecommercePrepHandoff` sends no `page_plan_path`, flat IA, header-less meta-mapping, old wireframes) and `capture-local.ts` local/SAB inputs.

## Taken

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
