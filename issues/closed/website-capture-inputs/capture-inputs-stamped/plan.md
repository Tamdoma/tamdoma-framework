---
slug: capture-inputs-stamped
phase: plan.synthesis
slot: A
base: 23039a69584787a52d925862e2ceed65d43e845b
test_commit: cbca4842f (Test-Change citation for capture-website.ts in the following empty commit)
run: serial-solo
---

# Plan: capture-inputs-stamped

Root `F` = `.claude/hooks/tests/fixtures/client-voice-spine`. Logs below sit under `implementation/` in this leaf folder.

## Read first

- `docs/reference-index.md` (grounding index). Relevant areas: hooks tests and the IA spine fixtures `.claude/hooks/tests/fixtures/ia-spine/` (tree examples).
- `learnings/LESSONS.md:277` and `learnings/history/2026-11-20-capture-inputs-stranded-by-stamped-page-plan.md`. The line stays: ecommerce and local inputs keep the same stranded path (design Exclusions).
- `.claude/skills/arch-create-ia/kit/contracts.md` `## Site Tree Format Specification` (tree is the only IA form).
- `.claude/skills/arch-create-ia/scripts/stamp-page-plan.ts` `stampPlan`, `.claude/hooks/tests/harness/stamped-plan.ts` (call shape `stampPlan(ia, plan, [])` + `toYaml`).
- `.claude/skills/arch-create-ia/scripts/ia-plan.ts:136` `readStampedPlan` (`PAGE_PLAN_UNSTAMPED`).
- `.claude/skills/write-content/scripts/map-unit-types.ts`, `unit-type-rules.ts` (URL rule `/contact` → `core-contact` binds before TYPE).
- `.claude/skills/write-content/scripts/carry-wireframe-briefs.ts`, `.claude/skills/_shared/libraries/wireframe/wireframe.ts:352` `joinRoute`, `:371` `sectionBriefs` (page brief replaces stem brief sources).
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` Step 4 and Step 5c.
- `.claude/skills/arch-create-wireframe/scripts/assemble-wireframes.ts:174` (producer stem brief: one source per section for all routes).
- `F/scripts/capture-website.ts` `prepHandoff`, `rewritePrepHandoff`, `rewriteUnitIds`, `extractRewriteIds`.
- `F/website/README.md`.

No grounding gap found.

## Decisions

- D1. Export name: `PREP_HANDOFF_CASES = [...PREP_ONLY_CASES, 'rewrite'] as const` in `capture-website.ts`. `prepHandoff`'s parameter type is derived from it (`PrepHandoffCase`), so the driver and the test read one list and a case outside it cannot reach `prepHandoff` (typecheck). `REWRITE_ROUTES` becomes `export const`. Both landed in the test commit `cbca4842f` as the interface the test imports.
- D2. Rewrite service stem-level sources (Open for the plan 1): the stem brief `service.yaml` and its `_section-source-map/service.yaml` `service-intro` cite `services/categories.md`, the one record that covers all three routes, and the stem topic reads "What the service treats". Reason: the producer writes one stem-level source for every route of a stem (`assemble-wireframes.ts:174`), so a three-route stem citing one route's record would be wrong state at its source. Every rewrite service route has its own page brief, and `sectionBriefs` reads the page brief, so stem-level sources reach no carried spec (criterion 5 observes this).
- D3. Page briefs: `rewrite/wireframes/wireframes/briefs/service/services/<slug>.yaml` for sports-injury (copied from the shared set), pelvic-floor and post-surgical-rehab (same shape, `route` and every `ref` set to the page's own `services/<slug>.md`, second topic invented from the record: "Private treatment room for every visit", "Following the surgeon's protocol"). Section ids stay `hero`, `service-intro`, `what-to-expect`, `faq`, `cta`.
- D4. Shared IA tree: Home root; Services, Summit, Patient Resources, Contact under Home; Sports Injury under Services; `/contact/` `SECONDARY | SECONDARY`. Template Summary moves CONTACT to SECONDARY. No old-shape reader (signpost 6a).
- D5. Rewrite IA tree: all five non-home routes directly under Home.
- D6. Both page plans are written as unstamped `routes:` entries (design roles; shared `offices[]` moves from `/` to `/locations/summit/`), then stamped in place with `toYaml(stampPlan(iaText, plan, []))` through a one-off `bun -e` (no committed helper). Never typed by hand.
- D7. Rewrite meta-mapping: `## Quick Reference Table` with `| Page URL | Title Tag | Meta Description | H1 | Primary Keyword | Secondary Keywords |`. H1s for `/`, sports-injury, summit, contact are the shared set's; pelvic-floor "Pelvic Floor Therapy in Summit", post-surgical-rehab "Post-Surgical Rehabilitation in Summit" (invented). Intro line matches the shared file.
- D8. Rewrite wireframes copy home, location, secondary-contact stems (list, brief, sidecar) and `overrides.yaml` byte-for-byte from the shared set. No services or new-patients stem.
- D9. `prepHandoff` sets `wireframes_path` and `page_plan_path` from `iaRoot`, like `ia_path` and `meta_mapping_path`. `rewritePrepHandoff` inherits it.
- D10. `map-unit-types.test.ts` "editorial Page Names…" reads the committed `ia.md` tree directly (drop the `- ` row filter, `tree()` wrapper and its stale comment). Expectations unchanged.
- D11. README: the `inputs/rewrite/` bullet names the stamped page plan and the six-route wireframes set; the `inputs/` bullet says the IA is a tree and the page plan is stamped.
- D12. `capture-local.ts` (`localPrepHandoff`, `sabPrepHandoff`) now reads `rewrite/page-plan.yaml` through `prepHandoff('rewrite')`. Not fixed (design). implementation/report.md names this changed path.

Brief/design conflicts: none.

Drafts of every product file (D2–D10) were built and run at planning: `plan-drafts/inputs.patch` (fixture files and `map-unit-types.test.ts`, applies on `cbca4842f` with `git apply`) and `plan-drafts/capture-website-full.patch` (diff from base, including the D9 two-line change; only the D9 lines remain to apply). Implement may apply them and must still run every proof below.

## Units and waves

Serial-solo: every unit's proof is the one criterion test, which goes green only when U2, U3 and U4 have all landed, so they share a test resource and each sits in its own wave. A implements with no workers.

| Wave | Unit | Owns | Shared test resource | After |
|---|---|---|---|---|
| 0 (done) | U1 test + exports (D1) | `.claude/hooks/tests/recording-driver-inputs.test.ts`, `F/scripts/capture-website.ts` exports | criterion test | — |
| 1 | U2 shared inputs (D4, D6, D10) | `F/website/inputs/ia/ia.md`, `F/website/inputs/page-plan.yaml`, `.claude/hooks/tests/map-unit-types.test.ts` | criterion test, `map-unit-types.test.ts` | U1 |
| 2 | U3 rewrite inputs (D2, D3, D5–D8) | `F/website/inputs/rewrite/ia/ia.md`, `rewrite/page-plan.yaml` (new), `rewrite/meta-mapping.md`, `rewrite/wireframes/` (new) | criterion test | U1 |
| 3 | U4 prepHandoff roots (D9) | `F/scripts/capture-website.ts` `prepHandoff` | criterion test | U1, U3 |
| 4 | U5 docs (D11) | `F/website/README.md` | none | U3 |

Docs: `F/website/README.md` (human, D11). No agent doc, skill text or `docs/` file is affected.

## Criteria, proofs and conditions

Proof command for all five (one test), run through `akrogon run-check`:

`bun test --isolate ./.claude/hooks/tests/recording-driver-inputs.test.ts`

Test: `website capture inputs pass the scripted prep steps for every capture-website prep case`. Size: seconds (about 0.6 s). Boundary: the real `map-unit-types.ts` and `carry-wireframe-briefs.ts` CLIs and the real `stampPlan`, over the committed inputs mapped from `prepHandoff(case).inputs` through `INPUTS_REL`. Offline, no model stage, no recording. Rerun trigger: any change under `F/website/inputs/`, to `prepHandoff`, `PREP_HANDOFF_CASES`, `REWRITE_ROUTES`, or the two prep scripts, `stampPlan`, `wireframe.ts`, `meta-mapping.js`.

Red at base with the test and exports in place: `check c1-red-base: 1 implementation/check-c1-red-base-1795174228284-3842031.log`. All six cases: `map-unit-types: PAGE_PLAN_UNSTAMPED: …/website/inputs/page-plan.yaml: / has no name`, received `"<case> map-unit-types 1"` for happy, stop, neutral, no-voc, no-voc-approved, rewrite.

Green with the drafts applied (before they were set aside): `check draft-green-typed: 0 implementation/check-draft-green-typed-1795174204390-3824538.log`.

### C1. Scripted prep steps exit 0 for every prepHandoff case, create and rewrite mode

- Before: every case exits 1 (`PAGE_PLAN_UNSTAMPED`). After: map exits 0, create-mode carry exits 0 over specs built from the map output, and for rewrite also rewrite-mode carry with the unit ids at `REWRITE_ROUTES`. Catches: a paid prep session halting in Step 4 or 5c on stale inputs.
- Condition "every case": D1 ties `prepHandoff`'s type to `PREP_HANDOFF_CASES`. Traced reason it cannot break: a case outside the export fails `bun run hooks:typecheck`. The test also asserts `rewrite` is in the list.
- Condition "rewrite mode on the selected units": the test derives ids from `REWRITE_ROUTES` through the map output and fails when a route is missing. Red (temporary edit adding `/services/missing/` to `REWRITE_ROUTES`): `check k2-rewrite-routes: 1 …/check-k2-rewrite-routes-1795174094441-3794971.log`, `REWRITE_ROUTES route /services/missing/ is not in …/rewrite/page-plan.yaml`.
- Condition "carry refuses a route with no H1" (the `H1_MISSING` path the brief names): red (pelvic-floor H1 blanked in the rewrite meta-mapping): `check k7-h1-missing: 1 …/check-k7-h1-missing-1795174097493-3796547.log`, `carry-wireframe-briefs: H1_MISSING /services/pelvic-floor/`.
- Condition "fresh specs per run": carry writes specs in place. Each case and each mode gets its own directory under the test's `mkdtemp` scratch (`prep-<case>/create`, `prep-<case>/rewrite`, `prep-happy-recorded`), so no run reads another run's carried output. Traced, no case.

### C2. Rewrite mapped pages equal the extraction manifest's spec_path set

- Observation: `'/' + CONTENT_REL + '/' + output_relpath` sorted equals `rewrite/site/manifest.yaml` `units[].spec_path` sorted. Catches: `extractRewriteIds` failing after the paid write sessions.
- Red (manifest contact `spec_path` set to `custom-pages/contact.md`): `check k3-manifest-set: 1 …/check-k3-manifest-set-1795174095047-3795251.log`.

### C3. Committed page plans are stampPlan's output (no-op re-stamp)

- Observation: for each distinct plan the cases send, `toYaml(stampPlan(ia, plan, []))` equals the committed bytes. Catches: hand-typed or stale stamps.
- Red (rewrite plan `name: Pelvic Floor Therapy` changed to `Pelvic Floor`): `check k4-restamp: 1 …/check-k4-restamp-1795174095658-3795570.log`.

### C4. Shared inputs reproduce the recorded happy specs

- Observation: for every recorded spec under `F/website/happy/artifacts/workspaces/website/context/writing/hollow-brook/unit-specs` (excluding `_*` and `internal-links.yaml`), the happy map output has the same `unit_id`, `unit_type`, `output_relpath`, and the same `page_title` and `has_child_pages` where the spec's `inputs` holds them (services, new-patients). Carry over a copy of the whole recorded folder exits 0 and changes no byte of any file. So happy, neutral, no-voc-approved, refine and repair need no re-record.
- Condition "has_child_pages stays true for services" (2a): red (Sports Injury moved under Home, plan re-stamped so C3 holds): `check k5-child-pages-typed: 1 …/check-k5-child-pages-typed-1795174216143-3839555.log`, `["services.yaml","has_child_pages", -true +false]`.
- Condition "no byte change": red (shared meta-mapping `/services/` H1 changed): `check k6-carry-bytes: 1 …/check-k6-carry-bytes-1795174096896-3796257.log`, failing on `services.yaml`.

### C5. Each rewrite service page's carried service-intro brief cites its own record

- Observation: in create-mode carried specs of the three `service-page` units, `sections.service-intro.brief.required_topics[].source.ref` is non-empty and its distinct set is exactly `["services/<unit_id>.md"]`.
- Condition "never another page's" (D3): red (pelvic-floor page brief refs set to `services/sports-injury.md`): `check k1-own-record: 1 …/check-k1-own-record-1795174093845-3794561.log`, `pelvic-floor: -services/pelvic-floor.md +services/sports-injury.md`.

All break edits were restored, and the restored drafts passed (`check draft-green-restored: 0 …/check-draft-green-restored-1795174104796-3797416.log`) before the test commit.

## Other verification at implement end

- `bun test --isolate ./.claude/hooks/tests/{map-unit-types,client-voice-spine,website-rewrite,page-identity,capture-ecommerce,capture-failure-layouts,website-writer-voice}.test.ts`: tests that read the changed fixtures or import `capture-website.ts`. With drafts: 303 pass, 1 fail (the D10 case, before its fix) `check draft-neighbors: 1 …/check-draft-neighbors-1795174127753-3800118.log`. After D10, `map-unit-types.test.ts` passes 19/19 (`check draft-map-unit-types: 0 …/check-draft-map-unit-types-1795174135207-3806001.log`).
- `bun run hooks:typecheck`: 0 errors at `cbca4842f`.
- The configured `cheap` check.
- `git --no-pager diff 23039a695...HEAD --stat` shows no recording, skill text or `.claude/skills/` change.

## Open limitations

- Covers the scripted prep steps (Step 4, Step 5c) and the stamper only. Prep's model steps are first exercised by repeats-move-to-verify under its own grant.
- The rewrite recording stays stale until repeats-move-to-verify re-records it. `website-rewrite.test.ts` keeps replaying it.
- Ecommerce and local/SAB capture inputs keep the stranded path (Off route, no owner). The lesson line stays.

## Grants

`grants: []`. This leaf runs no paid or live operation. No credential is named, and `akrogon status` lists no `Missing:` line.

## Implementation notes

- 2026-11-20: Check and repair page-plan route order for design decision 1a's producer-consistent input sets. The IA Page Plan contract requires entries in tree order.
