# Review A: seo-planning-narrow

Base 5de547004ae11e9d9c14f08fffc2536994e33b2a. Reviewed head 651f59213c6e096d02006c5d80c69b89c7746fa4 (tree equal to 2883108710, where `akrogon verify` ran green).

A implemented this leaf. That is a limit on this review's independence, and B's blind review is the independent read.

## Verdict: nits

No Fix. Every done-criterion has a test that catches its failure, and all ran green on the reviewed tree (report "Criterion proofs on the committed head"). `akrogon verify` is green: `verify leaf 28831087106e79a91939cc8ad68da2fa2af1b20f: green`.

## What was checked

- `check-seo-plan.ts` read whole against brief-3 and plan D7 and IN2.
  - It iterates page-plan routes and compares through `normalizeRouteKey`.
  - Sections are checked against the route's own stem (`joinRoute`).
  - Facts are kept inside the business folder, and a `#key` resolves to a non-blank value.
  - Every fault is reported, and unreadable input exits 2.
  - `plan.templates[binding.template]!` is safe because `parseSchemaPlan` refuses a binding that names no declared template (`schema-plan/index.js:142`).
- T1-T6: each deliberate break turned `[seo-c2]` red at its own sub-case, and an unbroken control passed (report "Deliberate breaks T1-T6").
- Skill docs:
  - The three blueprints pass `route: planning-local|national|ecommerce` to the planning phase.
  - The resolver has entries for `page_plan_path`, `wireframes_path` and `business_data_path` (`.claude/workflow/skill-dependencies.yaml:47,264,392`).
  - PLB and SAB come from `offices[].office_type` (`whole-skill-planning.md:68`, `schema-recommendation.md:133`).
  - `ia_path` remains only on validation subroutines, which are out of scope.
- Criterion 4: `[seo-c4]` is green, and no live file names the map.
- Docs: every doc in plan "Docs affected" is in the diff. No `AREA.md` is in the diff. `meta-slice.md` and `verify/meta-content-coverage.md` describe the new H1 behavior.
- Grant audit: 7 count lines in the report, 7 `check-seo-rec-*`/`check-schema-rec-*` logs, and 7 start and end pairs in `issues/timings.jsonl`, all exit 0. Bound 14, no overrun. No other run in the timings could launch a session. The U4 worker ran its driver only with `--help`.
- Recorded model output, read per MC2:
  - Buffalo's meta-mapping has the H1 column with H1s filled.
  - The repeated "free estimate" claim is backed by `buffalo/business/facts/trust.yaml`, and the phone matches `facts/gbp-profiles.yaml`.
  - The three recordings mention FAQPage only to say it is not used.
  - The sources block covers all 42 Buffalo routes.
  - A different wording choice would be a different reading, not a Fix.
- Expectation corrections: ceb8393152, a0e697e7fa and 5d20c3b71e each cite a real source (brief What and D5, and the real national and e-commerce wireframes) and keep the fault each case proves.

## Nits

- N1 `whole-skill-planning.md:56`: on the `default` route, scope comes from the handoff's `business_scope`, with no stated refusal when it is absent.
  - Deferred because all three blueprints pass a scoped route, so no real run reaches it.
  - Promote with a real handoff that reaches P0 on `default` without `business_scope`.
- N2 Six committed mappings have no H1 column: `client-voice-spine/{ecommerce,ecommerce/broken,local/sab-inputs,website,website/rewrite}/inputs/meta-mapping.md` and `composition-spine/live/meta-mapping.md`.
  - Nothing in this leaf parses them, so nothing fails today.
  - wireframe-readers-move will meet `META_MAPPING_H1_MISSING` when it carries the H1 through `parseMetaMapping`. That is its re-record, as design line 221 assigns.
  - Promote if a parser call on one of them lands before those fixtures are re-recorded.
- N3 `whole-skill-planning.md:96`: "rerun until exit 0" sets no repair-attempt bound.
  - Deferred because every recorded run passed. Buffalo's log shows one `SEO_PLAN_OK pages=42`.
  - Promote with a recorded run that loops.
- N4 The schema subroutine version fields were not bumped (report Limitations).
  - No reader of those versions failed, and `akrogon verify` is green.
  - Promote if a version-keyed cache or gate is found reading them.
- N5 The schema-spine capture driver records no cost, so cases 4-7 have no cost in the report. Count and exit evidence are complete, so this is not material to verification.

## Operator actions

None.
