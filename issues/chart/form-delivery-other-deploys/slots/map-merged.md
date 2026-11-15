# Merged map: form-delivery-other-deploys

Merged by A from slots/map-A.md, map-B.md, map-C.md, map-D.md (blind, 2026-11-13). These maps also serve as each slot's blind notes for forks landing-gate, join-gate and allowance-watch (each map gives a pick, rejected options, evidence, pitfalls and extra questions per fork). Tags cite only lines the slot wrote.

## Facts agreed

- Scope today is one function, `workspaceIsWebsite` in `deploy-core.ts`, on `runBringUp`, `runReviewDeploy`, confirmed `runGoLive`, each non-dry-run and static (A,B,C,D).
- Only website and landing-pages use this deploy lane, plus extension emdash-add-offer; pitch and satellites use `dev-cf-pages-deploy`, so widening cannot reach the satellite lock (A,C). D asked to verify satellites; A and C did (F2 in both).
- Landing create deploys reach all three call sites; removing the condition covers them (A,B,C,D).
- Landing blueprint has no `development-build-verify` after `development-forms-declaration`; the merged website leaf left it out on purpose; the website producer route is reusable as is (B,C,D; A as Fog).
- Join bring-up and go-live run after the operator's push and the Workers Builds deploy; the last pre-ship point is `runJoinPrep`, which already builds the candidate (`buildAtCommit`), launches Chromium and discards the build in `finally` (A,B,C,D).
- Join prep already halts `FORM_RECEIPT_MISSING` / `FORM_RECEIPT_NOT_READY`; that proves the receipt, not the submit (A,B,C,D).
- EmDash convert refuses declared forms (`FORMS_DECLARED`); `add-offer.ts` declares `formEntries: []` (A,B,C,D). `compare.ts` `formSignatures` (action, method, fields) makes `add-offer-publish` fail `COMPARE_MISMATCH forms differ` when the served EmDash offer's forms differ from the approved static build (A). C called this unproven; A read the function.
- Real landing dist (Buffalo Exterminators, live since 2026-10-12): shared check exit 0, 8 pages, 4 forms in static HTML submitted, 0 findings, 0 skipped, 0 violations (A, run 2026-11-13). This is the observation C (Q6b, Q9a) and D (P1) asked for.
- Existing tests assert the gate does not run for landing-pages and must flip (C,D).
- Formspark: per-workspace limits (10 free forms, 100 upgraded; 50,000 per bundle, never expire); past the balance a small buffer, then submissions are held (Overflow) and released after purchase, then past a further limit discarded; 402 documented for AJAX, native posts redirect (B,D; docs read 2026-11-13). No documented low-balance alert (B,C,D searched).
- `integrations/formspark` already reads `submissionsQuota` and form count: `provision-run.ts` halts at quota <= 0 and at `FORM_LIMIT = 100`; `doctor.ts` reports plan, quota, formCount for `FORMSPARK_WORKSPACE_ID` only (A,B,C,D). Receipts carry `workspace_id` per form, and forms can sit in several workspaces (B,D).
- Recorded real reply (A, found after the maps): `issues/chart/formspark-api/proofs.md` P2, 2026-10-08, agency token, `GET /workspaces?limit=100` → 200, plan `BUNDLE_50000`, `submissionsQuota 49764`. A 50,000 bundle showing 49764 means the field is the remaining balance. This settles C F11 / D F15 / B F10's semantics question.

## Fork landing-gate

- Delete `workspaceIsWebsite`; gate every non-dry-run static deploy of this lane (A,C,D). B: one local eligibility decision covering website/landing static and joins, settled before branching; same effect on the create path.
- Add `development-build-verify` after `development-forms-declaration` in `advertising-landing-page`, same three keys (B,C,D). Reason: producer before check (signpost 4a), an in-lane way forward (7a).
- Ordering claim: the merged leaf promises "before external mutation" (go-live reads DNS first); B asks whether to strengthen to "before any external call". A: keep the merged contract; the intake's wording came from A's own summary.
- Pitfalls: gate without producer turns a silent defect into a block with no remedy (B,C,D) → the producer phase; live consumer blocked (C,D) → Buffalo run passed; JS-driven or multi-step landing forms (C, model knowledge) → the real dist showed plain POST forms.

## Fork join-gate

- Attach in `runJoinPrep` over `candidateDist` before discard, static hub, reusing `FORM_DELIVERY_FAILED`; claim becomes "before the push that ships it" (A,B,C,D). Add a verifier seam to `runJoinPrep` (C).
- Whole candidate dist (B,D) vs the offer's routes only (C open, A silent). Whole dist needs no route filter and catches shared `_headers`/layout damage; cost: an old dead form on a running offer blocks a new join (C P3, D R3) and run time grows with offers (C P2).
- Dry run: keep the mutating-runs-only rule (C Q8).
- EmDash offers: out of scope, named (A,C Q5a,D). B: silent skip does not satisfy "no deploy kind"; prefers enforcing the no-forms boundary at every producer or a check over real Worker responses. A: the boundary already holds by `FORMS_DECLARED` plus the publish compare to the checked static build; residual is the hub's own CSP.
- `end-offer.ts` runs join prep for EmDash offers only, so a static-only join gate does not touch it (A from extension.md; D R5 raised it).

## Fork allowance-watch (N9)

- Options seen: operator watches dashboard/billing (A,C,D listed; none recommend alone); extend existing reads with a floor at provision/doctor (C Q7b, D Q6 O3); scheduled read over every receipt workspace (B,D recommend; C Q7c); deploy-time read inside the gate (C rejects: gate makes no external call and holds no Formspark token).
- Schedule home and where the token may run is the operator's call (D Q7, C Q7c); B wants failed or stale observations visible.
- Floor: one fixed number beside `FORM_LIMIT` (D: e.g. 5,000 and form ceiling 90); halting is a change to what blocks (C) → warn only.
- Pitfalls: one env workspace id misses older workspaces (B,D) → read every receipt `workspace_id`; doctor must stay credential-tolerant (C P8); a dead watch looks healthy (B,D) → the result says when it last read; spam bursts spend the balance (D R9).

## Where slots differ

- Join scope: whole dist (B,D) vs offer routes (C leaning neither).
- EmDash: named out of scope (A,C,D) vs enforce or check Worker output (B).
- Watch: scheduled (B,D) vs piggyback on existing reads (C Q7b as no-new-part option).
- Split: one leaf for landing and join (B) vs separate leaves (A,C,D).
