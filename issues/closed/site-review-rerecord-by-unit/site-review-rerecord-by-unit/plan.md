# Plan: site-review-rerecord-by-unit

Slot A plan.synthesis, 2026-11-23. Re-record the finished-site-review
sessions under the capture-by-unit and findings-by-cause contract, after
changing the driver so its lane exercises them.

## Read first

- Brief + design: `brief.md`, `design.md` (this folder).
- Driver under edit: `.claude/hooks/tests/fixtures/finished-site-review/scripts/capture.ts`
- Recording layout + consumer notes: `.claude/hooks/tests/fixtures/finished-site-review/README.md`
- Review contract the reviewer executes: `.claude/skills/test-verify/subroutines/verify/finished-site-review.md`
- Selection/carry engine: `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts`
  (`findPriorRun`, `selectRoutes`, `minimalCover`, render key, `REVIEW_EVIDENCE_FIELDS`)
- Emit/batch consumers: `.claude/skills/_shared/scripts/gate-repairs.ts`,
  `.claude/skills/_shared/scripts/batch-lane.ts`
- Page-unit binding rules the model applies: `.claude/skills/test-verify/subroutines/verify/render-coverage.md` ("Page-unit derivation")
- Page-map shape + member resolution: `.claude/skills/_shared/libraries/page-map/index.ts`,
  `.claude/skills/dev-build-astro/scripts/lib/architecture/composition-page-map-resolver.js`
- Real `.page-map.json`/template-composition shapes to mirror:
  `.claude/skills/test-verify/kit/fixtures/finished-site-review/{acceptable,two-template}/`,
  `.claude/skills/test-verify/kit/fixtures/finished-site-review/buffalo-cut/composition-maps/templates/service-location.json`
- Built bytes served by the review: `.claude/skills/test-verify/kit/fixtures/finished-site-review/{unacceptable,acceptable}/dist/`
- Carry mechanics proven at unit level: `.claude/skills/test-verify/test/site-capture-reuse.test.ts`
- Session launcher + consumer lifecycle: `.claude/workflow/scripts/lib/session-trace.ts`,
  `.claude/workflow/scripts/lib/context-acceptance-consumer.ts` (`dispose()` empties the consumer,
  so the lane never survives between capture.ts invocations)
- Lessons: `learnings/LESSONS.md` (bind planted defects to a verifiable state — 2026-11-01 entry applies
  to the seed table below: every seed asserts a state another artifact declares).

## Decisions

- D1 — Shared service page file. Both service routes bind
  `src/pages/services/[service].astro` via `.page-map.json` `sources`, with
  member `unit_id`s `drain-clearing` / `water-main-repair` listed in
  `templates/service.json` `pages`. Both kit pages render the same
  `(service-detail, prices, contact)` structure, so `minimalCover` looks at
  `/services/drain-clearing` (path order) and `water-main-repair` is
  light-measured only — the "not every route is judged" site this leaf needs.
- D2 — Composition inputs trimmed to the template unit. The fabricated
  `custom/services-drain-clearing.json` is deleted; the 'service' template
  composition is the design authority for both service routes, so a looked
  `missing-action` cause binds `unit_type: template` (`unit_id: service`,
  `templates/service.json`) — the evidence the deleted replay assertion
  pinned, now under the redirect-to-operator path.
- D3 — One assembly unit per page file. The assembly manifest collapses the
  two service rows into `unit_id: services` with
  `path: src/pages/services/[service].astro` and `_batch-assignments`
  `unit_ids: [index, services, products-drain-jetter]`; page-unit derivation
  matches by `path`, so both service routes resolve to this one unit and two
  causes on it exercise the coalesced-unit stage in replay.
- D4 — Real `.page-map.json` rows. Fabricated entries mirror the kit shape:
  `{route, unit_id, data_file: src/data/<slug>.json, template:
  src/layouts/Base.astro, sources: [<one src/pages source>]}`, status pages
  `unit_id: null`. `captureAll` never triggers; selection rules distinguish
  custom/status/family-coverage.
- D5 — Looked-at set is fixed at five. `/`, `/products/drain-jetter`,
  `/services/drain-clearing`, `/404.html`, `/thank-you`; the only unlooked
  route is `/services/water-main-repair`. Replay asserts this set and the
  selection rules, so a selection regression lands in the recording.
- D6 — Seed table for the looked-at world. Seeds assert
  `(judgment, route, producer-set)` against findings `routes[]` instead of
  `items[]`: colors on `/` + drain-clearing; missing-action on `/`
  (assembly) and drain-clearing (composition-omitted contact, producer
  `design-compose-batch` or post-redirect `operator`); shape-fit on `/`
  (writer-flattened) and drain-clearing (assembly-flattened); status-page on
  `/404.html` (operator, `site-review:<cause>`); first-screen,
  image-delivery, card-navigation on `/products/drain-jetter` (assembly).
  No seed on the unlooked route — by design D1's accepted miss.
- D7 — Handoff per run. `id` becomes `fsr-test-verify-<case>`
  (`fsr-test-verify-carry` for the round); the objective drops "Judge every
  route" for "judge the looked-at routes the capture selects".
- D8 — Carry round restores into the same lane. `SITE_REVIEW_CASE=carry`
  copies the committed `review-unacceptable` recording's `inputs/` into
  `.temp/proof-34b/site-review-unacceptable/` and its `output/` into
  `<lane>/run/` (the same absolute lane name is required: the render key's
  `dependsOnHash` binds resolved design-input paths). `findPriorRun` then
  sees the round-1 pair at `run/site-review/` before the new capture
  overwrites it. `SITE_REVIEW_BASE_REC` overrides the source recording
  (test seam); an absent/incomplete base exits 1 before any launch.
- D9 — The change is a lane-local dist edit. Carry copies the kit
  `unacceptable/dist` into `<lane>/dist`, changes `Weight: 96 kg dry` to
  `97 kg dry` in `products/drain-jetter.html` (alters the tiles and the
  route's render key; no seeded judgment state moves), mints a new
  `build_id` into `dist/.build-origin.json` and
  `project/.build-published.json`, and points the handoff's `dist_root` at
  `/<lane>/dist` — a rebuilt build, not a re-run of the old bytes.
- D10 — Driver checks carry outcome, not hopes for it. After the carry
  session the driver reads `run/site-review/capture/capture-manifest.json`
  and fails (non-zero) unless exactly `/products/drain-jetter` is
  `reused: false` and the other four looked routes are `reused: true` —
  anything else means the product's carry did not engage and the recorded
  file is not the session this leaf pays for.
- D11 — Design "Open for the plan" items already answered by landed
  product code. Correction 3 implemented them: `emit` counts sibling
  `<parent>/<gate_handoff_id>/` envelopes keyed by findings `route` +
  `blueprint`, ordered by envelope mtime (`siblingRuns`,
  `consecutiveStagings` in `gate-repairs.ts`); id reuse is scoped by the
  `GATE_RECEIPT_ID_MISMATCH` guard. This leaf's run dirs take the
  `_variant-review` form, which the bound deliberately skips — nothing to
  plan here.
- D12 — Model-choice reading for criterion 2's second half. "The reviewing
  seat reads the recorded findings' causes, first-screen judgments and
  producer reasons" has no mechanical expectation; plan.md names the
  recorded paths B reads instead (`output/site-review/site-review.json`,
  `output/_variant-review/findings.json`, `log.md` `## Operator decisions`,
  `output/site-review/capture/capture-manifest.json`). Tests prove the
  mechanical half (looked-at set, carry flags, cause-keyed routes); the
  choice stays unproven — stated in `implementation/report.md`.

## Interfaces the work touches

- `launchSkillSession({consumer, prompt, model, effort, skipPermissions})` —
  unchanged launch surface; `--allowedTools Skill` per session.
- Capture manifest 1.1.0 (`capture-manifest.json`): `routes[]` looked-at
  only; `selection`, `render_key`, `reused`, `prior_review`,
  `prior_findings`, `captures[{width, png, measured_json, tiles[]}]`.
- `site-review.json` 1.0.0: `capture_id` binds the manifest; `routes[]` =
  manifest routes; `findings[]` = `{cause, judgment, producer, summary,
  routes[], evidence}`.
- `findings.json` entries: `kind: rendered_review` + `cause`, `routes[]`,
  `unit_id`, `path`, `spec_path`, `producer`, `producer_output_dir`,
  `items[]`; emit validates cause/routes/judgment and maps producers to
  `repairs[]` vs `operator_dispositions`.

## Waves (serial — every unit depends on the previous)

Shared test resource: the trusted consumer `.temp/proof-34b/consumer-site-review`
empties on dispose, so capture invocations are serial by construction; the
paid grant caps 3 sessions / 6 launches (readiness.yaml N2).

- U1 — Driver rewrite (wave 1, owns the diff below; no deps):
  - `.claude/hooks/tests/fixtures/finished-site-review/scripts/capture.ts`:
    `.page-map.json` with real sources (D4), `[service].astro` + `services`
    assembly unit (D1, D3), `pages` on `templates/service.json` and the
    `custom/services-drain-clearing.json` removal (D2), case/run handoff id
    + looked-at objective wording (D7), routes[]-based `reportSeeded` with
    the D6 table per case, the `carry` case: base-recording restore (D8),
    lane-local dist edit + build id mint + dist_root (D9), post-session
    carry-manifest check (D10). Early-exit guards stay before
    `syncConsumer()`: bogus `SITE_REVIEW_CASE`, carry without a complete
    base recording.
  - `.claude/hooks/tests/fixtures/finished-site-review/README.md`:
    recording layout gains `review-carry/`, lane/page-map/family-unit
    description, looked-at set, carry restore description, recapture
    commands for all three.
  - No doc outside this fixture is affected. The review doc, product
    scripts and kit fixtures are excluded by design; no agent doc changes.
- U2 — Re-record both cases (wave 2, owns `recordings/review-{unacceptable,acceptable}/`;
  needs U1; two serial capture.ts invocations: `SITE_REVIEW_CASE=unacceptable`
  then `acceptable`). `reportSeeded` clean, then `bun test --isolate
  ./.claude/hooks/tests/finished-site-review.test.ts` shows the two
  recordings green; the carry describe stays red until U3.
- U3 — Carry round (wave 3, owns `recordings/review-carry/`; needs U2's
  committed unacceptable recording): `SITE_REVIEW_CASE=carry` restores the
  lane, edits drain-jetter, runs the session, asserts reused=4/fresh=1;
  full test file green.

Serial-solo run: every wave holds one unit; A implements the plan itself
per implement-issue's rule. Restart boundaries: each `SITE_REVIEW_CASE`
invocation is self-contained and idempotent (it rewrites only its own
recording dir); a failed session is re-run by repeating that one
invocation, and carry needs only U2's committed unacceptable recording.

## Verification

Criterion tests were committed at plan (commit 19c11678bc) after the
planned red run `akrogon run-check --name plan-criterion-tests` (log:
`implementation/check-plan-criterion-tests-1795432404750-3398642.log`):
12 failures — every new-assertion test red against the old-shape
recordings (missing `selection`/`reused`/cause keys, per-route findings,
`product-first-screen` judgment, missing `review-carry` recording) plus
the carry-CLI guard that needs the driver edit; the 22 untouched tests
stayed green, and no case was compared for intended equality.

- Criterion 1 — "new recordings replay through `gate-repairs.ts emit` and
  `batch-lane.ts repair` on the current head with cause-keyed findings
  carrying non-empty `routes[]`".
  Proof: `bun test --isolate ./.claude/hooks/tests/finished-site-review.test.ts`
  — describe blocks `replay: unacceptable`, `replay: carry` and
  `replay: acceptable` run emit on the recorded findings (byte-equal
  envelope) and per-producer `batch-lane repair` staging validated
  handoffs; recording-contract tests assert cause + routes[] on every
  finding. Size: seconds. Rerun trigger: the test file, `capture.ts`, the
  recordings, or `gate-repairs.ts`/`batch-lane.ts` change.
  Failure it catches: emit refuses a finding missing cause/routes, or a
  repair unit stages a wrong producer unit — the replay the brief's
  done-criterion names.
- Criterion 2 — "reviewer judged only the looked-at pages; in the carry
  round only the changed page". Mechanical proof: same command — the
  looked-at set, `UNLOOKED` absent from both manifest and review,
  `reused` flags and byte-identical carried review entries in the carry
  describe. The rest is the model-choice part under D12: the reviewing
  seat reads the recorded `site-review.json` findings' causes,
  first-screen judgments and producer reasons; what stays unproven is
  recorded in `implementation/report.md`. Size: minutes for B's read;
  seconds for the test.
  Failure it catches: a finding/capture reaching an unlooked route, or a
  carry re-judging an unchanged page — the cost regression
  review-capture-by-unit exists to remove.
- Paid runs (criterion evidence source): three `capture.ts` sessions
  under grant N2 (`unacceptable`, `acceptable`, `carry`), each through
  `akrogon run-check` as `capture-unacceptable`, `capture-acceptable`,
  `capture-carry`; bounds 3 sessions / 6 `claude -p` launches, model pin
  `claude-sonnet-5-5` medium per LAUNCH. The fresh call is needed: the two
  product leaves changed model-facing instructions and the output
  contract, so no recorded green on current inputs exists (standing
  design recorded-output rule; design.md grant line).
  The driver's own collection retry is the only in-session retry.

## Conditions traced against the criteria

- "only looked-at pages judged" — checked by asserting the manifest's
  `routes[]` set and `site-review.json.routes` set equal LOOKED and a
  finding `routes[]` member outside LOOKED fails the contract test. The
  unlooked route lives in `total_routes` and `.build-origin.routes`, so a
  driver that reverted to every-route capture changes the sets and goes
  red.
- "only the changed page re-judged" — carry manifest `reused` flags are
  script-computed product state; the assert checks fresh=={drain-jetter}
  and carried=={rest} plus `prior_review` presence, so a broken render key
  or lost prior pair shows as a wrong flag set, not a diff guess.
- "cause-keyed with non-empty routes[]" — emit itself refuses otherwise;
  the byte-equal envelope assert proves the recorded emit output is
  reproduced, not approximated.
- The carry premise binds by `capture_id` inside `findPriorRun`; the
  restored pair is the recorded one byte-for-byte, so the observation is
  the real product lookup, not a stubbed prior.

## Implementation notes

2026-11-23, slot A implement, serial-solo (plan holds one unit per wave):

- Model-choice reading, criterion 2 second half ("the reviewing seat reads
  the recorded findings' causes, first-screen judgments and producer
  reasons on these recordings"): recorded as plan D12 — the recorded files
  are the evidence the reviewing seat reads; no mechanical expectation is
  asserted for what the model chose. The model-written cause names,
  first-screen judgment text and producer reasons are a choice; their
  records (cause present and non-blank, judgment inside REVIEW_JUDGMENTS,
  routes[] non-empty, producer in the admitted set) are mechanically
  proven by the replay assertions. What stays unproven is named in
  implementation/report.md.
