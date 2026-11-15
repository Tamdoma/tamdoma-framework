# Design: join-form-gate

## Binding decisions, verbatim

From issues/chart/form-delivery-other-deploys/forks/join-gate.md, Taken (A's picks under full autopilot, 2026-11-13, not operator words):

- Q1: 1a. Run `verifyFormDelivery` over `candidateDist` inside `runJoinPrep`, static runtime, non-dry-run, before `discardBuildTree`, reusing the browser prep launched where the check accepts it, halting `FORM_DELIVERY_FAILED` before prep evidence is written; add an injectable verifier seam to `runJoinPrep`. Claim: before the operator's push that ships it. Reason: signpost 7a (first cheap point, same code as the late step); bring-up is after Workers Builds deployed. Rejected 1b: detects a shipped form.
- Q2: 2a. Every form in the candidate dist; the halt detail names, per failing page, the offer whose `offers.yaml` routes own it (or `hub` when none); join prep evidence records `policy_status`. Reason: a shared `_headers` or layout change can break a running offer; no route filter in the shared check. Rejected 2b: needs a filter and lets shared breakage through.
- Q3: 3a. EmDash offers out of scope, recorded under Off route with the residual: the hub Worker's own CSP is never observed by a submit check, so "no deploy kind" is incomplete for EmDash-rendered offers. Reason: signpost 5a (no EmDash offer with a form exists to record) and fewer parts. Rejected 3b: a second check mode with no real subject. Standing dissent: B (map-rebuttal-B.md R1).

Correction 1, 2026-11-13. Binding; supersedes the browser-reuse clause and refines Q1 and Q2:

- Browser (C2, D J1): call `verifyFormDelivery(candidateDist)` as it is; it launches its own Chromium. The shared check's API is unchanged. `runFormDeliveryGate` is not used here (its `FORM_DELIVERY_DIST_MISSING` cannot occur on a `buildAtCommit` result).
- Seam (C3): an optional `verifyFormDelivery` dependency on `runPrep(handoffPath, dependencies)`, threaded to `runJoinPrep`, mirroring `BringUpDependencies`, so existing `runPrep` join tests inject it.
- Order (D J2): the report is taken inside the `try` before `discardBuildTree`; `FORM_DELIVERY_FAILED` halts after the existing `UNCHANGED_OUTPUT_NOT_COMPARED` / `UNCHANGED_OUTPUT_FAILED` halts and before the prep evidence write, so a form failure never hides an unchanged-output failure and the gate result file is still written.
- Offer naming (C4, D J3): each failing page is normalized with `normalizeRoute`; it belongs to the offer whose `routes` or `optional_routes` match exactly, else whose `folders` contain it as a prefix, else `hub`. The halt detail lists findings with that owner.
- Evidence (C5, D J4): `JoinPrepEvidence` and the prep branch of `data/deploy-log.schema.json` gain an optional `form_delivery` object (`policy_status`, page count) under `_schema_version` 3.0.0, so evidence written before this change still validates.

Carried from the session signposts (issues/chart/form-delivery/forks/signposts.md, operator 2026-11-12): 1a remove the class, 3a no new part, 4a a change to what blocks needs a way forward, 5a record what is real, 7a first cheap point.

Excluded here, owned elsewhere: the create-route scope change and landing producer phase (landing-form-gate), the Formspark allowance notes (formspark-allowance-floor). EmDash-rendered offers (`join_stage: draft`, emdash-add-offer, `end-offer.ts`) stay out of scope (CHART.md Off route).

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation here: no outside call and no model stage. Criteria 1 to 5 are proven through the new `runPrep` seam in the deploy skill's own join-prep tests, which already build real live and candidate trees with `buildAtCommit`. The seam can record its argument and read that directory at call time (criterion 3) without a second browser run. Criterion 4's schema check uses the existing `writeJsonAtomic(..., deployLogSchema)` path. A test fails first for each new halt and field. No machinery is built. The real shared check over real dists is already proven (Buffalo proof, and the create routes' real-check cases).

## Leaf architecture

Owned surfaces:

- `deploy-core.ts`:
  - `runPrep(handoffPath, dependencies: PrepDependencies = {})`, where `PrepDependencies = { verifyFormDelivery?: VerifyFormDelivery }`. It passes `dependencies` to `runJoinPrep`. The create-mode prep path ignores it. Callers that pass one argument (`run-prep.ts`, `launch-core.ts`, `end-offer.ts`, tests) keep working unchanged.
  - `runJoinPrep(runId, handoff, offerSlug, join, dependencies)`. The check runs only when `handoff.inputs.dry_run !== true` and `(join.config.worker.runtime ?? "static") === "static"`. Inside the existing `try`, after `candidate = await captureSite(...)` and before `finally` discards the trees, it calls `const formReport = await (dependencies.verifyFormDelivery ?? defaultVerify)(candidateDist)`, where `defaultVerify` is the same dynamic import of `../../_shared/libraries/form-delivery/verify-form-delivery` that `runFormDeliveryGate` uses today. The test file's top-level `mock.module` of that path relies on it (A,D). When the check does not run, `formReport` is `null` (typed `FormDeliveryReport | null`, one assignment per branch).
  - After the existing `UNCHANGED_OUTPUT_NOT_COMPARED` and `UNCHANGED_OUTPUT_FAILED` halts, a report with findings halts `FORM_DELIVERY_FAILED` with phase `validation/join-prep`. The detail holds `offer_slug`, `candidate_sha`, `policy_status` and `findings` (JSON, each finding plus `owner`). It does not hold `dist_root`, because that tree is discarded before the halt is read (A,C).
  - Owner naming is a pure function of `(page, offers.offers)`. First, exact `normalizeRoute` equality against each entry's `routes` and `optional_routes`. Second, the entry with the longest normalized route `r` (from either list) where the page starts with `r + "/"`. For example, `/offer-b/thank-you` belongs to the offer declaring `/offer-b` (A,C). Third, a prefix match against the entry's `folders` mapped to URL prefixes by `folderUrlPrefixes`. Else `"hub"`. Adding the route-prefix tier is a leaf-review correction to Correction 1's naming rule. Without it, offer subpages fall to `hub`, because `folderUrlPrefixes` maps only `public/` folders (fixture `test/fixtures/unchanged-output/01-clean-added-offer/offers.yaml`). When two offers match, the first entry in `offers.yaml` order wins. Open for the plan: whether two offers can own one route at all (`offersFileSchema` does not forbid it). If the plan finds a guard that forbids it, cite it; otherwise first-wins stands.
  - `JoinPrepEvidence` gains `form_delivery?: { policy_status: "headers" | "no_headers"; pages: number }`. It is set when the check ran and passed, and left out when the check did not run. It is a single object-literal expression, with no mutation.
- `data/deploy-log.schema.json`, prep `oneOf` branch with `_schema_version` const `3.0.0`: add the optional `form_delivery` property (`policy_status` enum, `pages` integer >= 0, `additionalProperties: false`). It is not added to `required`, and `_schema_version` stays `3.0.0`. Open for the plan: run `test:schema-version-bumps` (cheap checks). If it demands a version bump for an optional addition, follow its rule and update `readJoinPrepEvidence` and every reader of the version.
- `scripts/libraries/unchanged-output.ts`: export `folderUrlPrefixes`, with no other change (A,C,D).
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`: new cases inject through `runPrep(handoff, { verifyFormDelivery })`. Existing one-argument join-prep cases (non-dry-run, static) reach the module-level `mock.module` fake, which passes with `pages: []`. So every passing one gains `form_delivery: { policy_status: "headers", pages: 0 }`, and any case comparing whole prep evidence is updated for that field (A,D).
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`, section "Phase 6-prep: Deployment Prep", "Actions (join mode)": after step 2, one step saying join prep checks every form of the candidate build and halts `FORM_DELIVERY_FAILED` naming the owning offer. landing-form-gate edits other sections of this file (A,D). `kit/quickref.md` already lists `FORM_DELIVERY_FAILED` in its flat halt list, so it needs no change (A; D's quickref line not adopted for that reason).
- `SKILL.md`: one sentence. Join prep on a static hub, unless it is a dry run, runs the form check over the candidate build after the unchanged-output gate and before the evidence write, and halts `FORM_DELIVERY_FAILED` naming the owning offer.

State the change alters, and its consumers:

- Prep evidence gains an optional field. Its consumer is `readJoinPrepEvidence`, which reads `candidate_sha`, `prep_at` and `emitted_optional_routes` for `runJoinBringUp` and `runJoinGoLive`. The new field does not change those reads.
- Join prep gains one more Chromium launch, inside `verifyFormDelivery`. This is cost, not correctness, and accepted under Correction 1.
- The candidate build carries the hub's committed `public/_headers`. Stopsol, flexadur and Buffalo Exterminators all commit it. `policy_status` in the evidence shows a `no_headers` pass.
- An old dead form on a running offer now blocks a new join. The halt names that offer's slug as owner, which is the way forward (map-merged.md, Fork join-gate cost).

Not changed: `verify-form-delivery.ts`, `runFormDeliveryGate`, the create routes, `runJoinBringUp`, `runJoinGoLive`, `end-offer.ts`, the EmDash publish compare.
