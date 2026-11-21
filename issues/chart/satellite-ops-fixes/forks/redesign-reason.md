# #726 operator redesign carries its reason

## Question

1. Where does an operator-named redesign's reason come from? 1a both the operator's per-site text in the request file and the pending gate reasons prep already reads; 1b operator text only; 1c gate reasons only.
2. A site is named with no operator text. 2a refuse naming the site; 2b allow with a "replace from scratch" signal; 2c refuse only when operator text and gate reasons are both empty.
3. How does the redesign reach the worker? 3a a `redesign` object in the spec on every fresh unit over a saved package, the objective says it is a redesign and points at the spec, site-design.md says the saved package is replaced; 3b the same with the reasons also copied into the objective; 3c prep deletes the saved package first.
4. Split: one leaf, or a deterministic leaf plus a paid re-record leaf under N1?

### Carries

Signposts 3a, 4a (re-record only when a leaf changes model-facing input of an existing recording; a refused paid launch parks only the re-record leaf), 5a, 6a. Seed #726 has no decision section.

## Findings

- design-prep.ts:726-729 sets `repair = null` for an operator redesign; the objective is fixed (design-prep.ts:347-353); the request file carries only `operator_named_sites` (design-prep.ts:515, RequestFile :227-231) (A,B,C).
- Wider: a pending `design-review-request.json` or binding repair's reasons are dropped and both requests consumed (design-prep.ts:706-729, 847-850) (A,B,C). Blocked rows in `00-network/homepage-design-blocked.json` hold reasons per revision (design-prep.ts:220-225, 743-746) (B,C).
- The moved-plan-inputs path makes the same fresh unit over a saved package (design-prep.ts:735-737) (B,C).
- Other readers of the request list: network-plan.ts:925-938, run-satellite-live-replay.ts:1017-1021; a sibling map keeps them unchanged (B,C).
- check-design-instructions.ts:25 SITE_KEYS refuses an undeclared spec key (C, confirmed). Same-id handoffs are not rewritten (design-prep.ts:780-786), so a reason added before dispatch is ignored (C, confirmed). context-build.ts:409 puts the handoff objective at the top of worker context (C).
- units/site-design.md never mentions a saved package; site-design-repair.md § Repair says everything else stays (A,B,C). No doc names the request file (B).
- No recording of the site-design unit exists; homepage-chain uses a fixture for it (A,C). B withdrew the paid re-record leaf in rebuttal.
- Rebuttals: B for 2a, a blocked site reaches operator redesign after the gate-reason repair already failed, so gate reasons alone re-send a steer that did not work; C for 2c. B for spec-only, C for an objective summary.

## Taken

A's picks under full autopilot, 2026-11-19, not operator words:

- **1a.** Reason: prep already holds the gate reasons and throws them away; only the operator has the guidance the reporter had to add by hand. Shape: a sibling map `operator_reasons: { "<site_id>": "<text>" }` beside `operator_named_sites`; a non-object map, a blank entry or a key outside the named list refuses loud. Gate reasons come from the pending review request after the existing dead-reason filter and from blocked rows at the package's current revision only. Rejected 1b (drops recorded pairs), 1c (no steer for an operator-only redesign).
- **2a.** Reason (B): gate reasons alone already failed as a repair steer for exactly the blocked sites that reach operator redesign; requiring the operator's text removes the reported no-op round. Signpost 6a: an old-shape request naming a site fails loud by site. Rejected 2b (keeps the no-op round), 2c (lets it through for blocked sites). Standing dissent: C prefers 2c.
- **3a.** Reason: the spec is where the worker reads repair reasons today (design-prep.ts:840), and stating each fact once avoids two copies drifting; the objective stops contradicting the spec by naming the unit a redesign of revision N and pointing at `spec.redesign` (C's context-build point). The `redesign` object is present on every fresh unit over a saved package, operator-named or moved-inputs; the moved-inputs path carries no operator reason. SITE_KEYS declares it. A reason edited before dispatch reaches the handoff and spec (same-id rewrite when the content differs and the run has not finished). Runbook and skill text name the request file and `operator_reasons`. Rejected 3b (duplicate fact), 3c (breaks prep idempotency, leaves no package on failure).
- **4: one leaf, no paid run.** Reason: nothing is re-recorded because no recording of this unit exists, and a model choice never buys a paid call by itself (standing-design). Unproven and stated in the brief: that the new text changes what the designer does; the rendered-review gate judges every later run.

Binding mechanisms: no script compares old and new package bytes (standing-design script-check line); the designer's choice is read.

Correction 2026-11-19 from leaf review (A's picks, not operator words): 2a applies only to named sites whose request is not consumed for them, because a consumed request stays on disk (design-prep.ts:243-250) (B). An operator-named site with no saved package gets a create unit carrying `redesign` with the operator's text and no replaced revision (B). Reasons live only in the spec, so an edited reason rewrites the spec, not the handoff (C). Four outside test files with old-shape requests are owned by the leaf (C).
 Final check (B): whenever `redesign` is present the new package resolves every listed reason, the replaced-package instruction applies only with a replaced revision, and a no-package operator unit keeps the create objective.
