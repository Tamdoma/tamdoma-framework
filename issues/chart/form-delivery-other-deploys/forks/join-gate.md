# Join gate

## Question

Q1. Where does the form check run for a landing offer that joins a static hub: in `runJoinPrep` over the candidate build before it is discarded (before the operator's push), or at join bring-up/go-live (after Workers Builds has deployed)?

Q2. Which forms does a join check: every form in the candidate dist, or only the joining offer's routes?

Q3. EmDash offers (`join_stage: draft`, emdash-add-offer): out of scope named, or a check over Worker output?

### Carries

- Signposts Taken 1a, 3a, 4a, 6a, 7a.
- website-proof Taken round 2 items 1 (one shared check, never submits live), 6 (EmDash skipped).
- Operator 2026-11-12 and 2026-11-13 words as in landing-gate.md.

## Findings

Merged notes: ../slots/map-merged.md (sections Facts agreed, Fork join-gate). Blind notes: ../slots/map-A.md, map-B.md, map-C.md, map-D.md.
- Rebuttals: D R2 (candidate `_headers`) checked 2026-11-13: Stopsol (`website/public/_headers`), flexadur (`public/_headers`) and Buffalo Exterminators (`landing-pages/public/_headers`) all commit `public/_headers` (`git ls-files`), so a `buildAtCommit` candidate carries the policy; the join evidence records `policy_status` so a `no_headers` pass is visible. C R7a: whole-dist halts must name the owning offer; `FormFinding` holds page, form index and action, so join prep maps each failing page to its `offers.yaml` entry. C R2: no real join hub with offers exists on this machine (no `offers.yaml` outside framework fixtures), so the join proof is the leaf's own done-criterion over a fixture hub; nothing pre-existing outside `buildAtCommit` and the shared check is relied on. B R1: EmDash boundary does not prove delivery under the Worker CSP.

## Taken

A's picks, 2026-11-13, under full autopilot (round printed in door t3k). Not operator words.

- Q1: 1a. Run `verifyFormDelivery` over `candidateDist` inside `runJoinPrep`, static runtime, non-dry-run, before `discardBuildTree`, reusing the browser prep launched where the check accepts it, halting `FORM_DELIVERY_FAILED` before prep evidence is written; add an injectable verifier seam to `runJoinPrep`. Claim: before the operator's push that ships it. Reason: signpost 7a (first cheap point, same code as the late step); bring-up is after Workers Builds deployed. Rejected 1b: detects a shipped form.
- Q2: 2a. Every form in the candidate dist; the halt detail names, per failing page, the offer whose `offers.yaml` routes own it (or `hub` when none); join prep evidence records `policy_status`. Reason: a shared `_headers` or layout change can break a running offer; no route filter in the shared check. Rejected 2b: needs a filter and lets shared breakage through.
- Q3: 3a. EmDash offers out of scope, recorded under Off route with the residual: the hub Worker's own CSP is never observed by a submit check, so "no deploy kind" is incomplete for EmDash-rendered offers. Reason: signpost 5a (no EmDash offer with a form exists to record) and fewer parts. Rejected 3b: a second check mode with no real subject. Standing dissent: B (map-rebuttal-B.md R1).

Correction 1, 2026-11-13, A after final-shape check 1 (slots/final-shape-1-check-{B,C,D}.md). Binding; supersedes the browser-reuse clause and refines Q1 and Q2:

- Browser (C2, D J1): call `verifyFormDelivery(candidateDist)` as it is; it launches its own Chromium. The shared check's API is unchanged. `runFormDeliveryGate` is not used here (its `FORM_DELIVERY_DIST_MISSING` cannot occur on a `buildAtCommit` result).
- Seam (C3): an optional `verifyFormDelivery` dependency on `runPrep(handoffPath, dependencies)`, threaded to `runJoinPrep`, mirroring `BringUpDependencies`, so existing `runPrep` join tests inject it.
- Order (D J2): the report is taken inside the `try` before `discardBuildTree`; `FORM_DELIVERY_FAILED` halts after the existing `UNCHANGED_OUTPUT_NOT_COMPARED` / `UNCHANGED_OUTPUT_FAILED` halts and before the prep evidence write, so a form failure never hides an unchanged-output failure and the gate result file is still written.
- Offer naming (C4, D J3): each failing page is normalized with `normalizeRoute`; it belongs to the offer whose `routes` or `optional_routes` match exactly, else whose `folders` contain it as a prefix, else `hub`. The halt detail lists findings with that owner.
- Evidence (C5, D J4): `JoinPrepEvidence` and the prep branch of `data/deploy-log.schema.json` gain an optional `form_delivery` object (`policy_status`, page count) under `_schema_version` 3.0.0, so evidence written before this change still validates.

Charting observations, 2026-11-13, A, framework 8fcfb0dfcf, local tests on this host, no credential, cleanup by the tests:

- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "form delivery gate|join|unchanged|FORM_RECEIPT"` → 96 pass, 0 fail (join prep build, compare, discard and receipt halts; create-route seam). Limits: the form check inside join prep is the leaf's criterion.
- `data/deploy-log.schema.json` prep branch (`_schema_version` 3.0.0) has `additionalProperties: false`, so `form_delivery` must be declared as an optional property there.

Leaf-review correction, 2026-11-13, A's pick under full autopilot (slots/leaf-review-C.md J2, J3; leaf-review-D.md J1 to J4), not operator words. Binding; refines Correction 1's offer naming and halt detail:

- Offer naming gains a second tier: after exact `routes`/`optional_routes` match, the offer with the longest declared route that is a path prefix of the page owns it (e.g. `/offer-b/thank-you` → the offer declaring `/offer-b`); then `folders` prefix; else `hub`. Reason: `folderUrlPrefixes` maps only `public/` folders, so offer subpages would otherwise be named `hub` (fixture `01-clean-added-offer/offers.yaml`). (A,C)
- The halt detail carries `candidate_sha` instead of `dist_root`, since the candidate tree is discarded before the halt is read. (A,C)
- The landing blueprint's join-mode prep steps gain the form check step, owned by join-form-gate. (A,D)
