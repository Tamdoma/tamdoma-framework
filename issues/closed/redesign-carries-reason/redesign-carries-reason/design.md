# Design: redesign-carries-reason

## Binding decisions, verbatim

### Session signposts (issues/chart/design-lane-runs/forks/signposts.md, A's picks)

A's picks under full autopilot (signposts: A), 2026-11-19, not operator words:

- 1a. Reason: locked decisions settle design-lane-runs fastest and the consumer already runs that change; review-copy-cost next because its consumer patch must land before the consumer's framework:update --overwrite (B R3) and it consumes the #734 pin leaf; area-facts-in-context last because it rewrites text the waiting town-pages leaf owns (B G1, C Q4). Rejected 1b: delays the consumer-patch charts. Rejected C's test-run-fixes first: lowest value.
- 2a. Reason: locks are operator answers; whole consumer patches carry stale hunks (C). Rejected 2b, 2c.
- 3a. Reason: removing over adding; standing-design script-check line. Rejected 3b.
- 4a. Reason: price and speed; last session's paid launches were refused by this host and parked whole charts (B, C). Rejected 4b.
- 5a. Reason: chart-issues split rule; #729 is a bundle (B, C). Rejected 5b.
- 6a. Reason: consumer repos are outside the destination; live-network migration is unasked scope (B Q4). Rejected 6b.
- 7a. Reason: #734 is locked; 7b needs a Fix-bar finding against it, which no one showed. Standing dissent: C prefers 7b.

Account: the session prioritizes landing the operator's locked decisions and consumer patches upstream, fixing wrong state where it is created, and dispatchable leaves proven on recorded data; it gives up live runs, migrations of deployed networks and any compatibility fallback.

Hard limits: no edit in any consumer repo; no live mutating outside call (Cloudflare, D1 hosting ledger, Lens, registrars); no paid DataForSEO call; paid model runs only inside an operator-approved leaf grant; recordings are re-recorded, never hand-patched; no real client review text or reviewer names in fixtures.

### #726 operator redesign carries its reason (issues/chart/satellite-ops-fixes/forks/redesign-reason.md)

A's picks under full autopilot, 2026-11-19, not operator words:

- **1a.** Reason: prep already holds the gate reasons and throws them away; only the operator has the guidance the reporter had to add by hand. Shape: a sibling map `operator_reasons: { "<site_id>": "<text>" }` beside `operator_named_sites`; a non-object map, a blank entry or a key outside the named list refuses loud. Gate reasons come from the pending review request after the existing dead-reason filter and from blocked rows at the package's current revision only. Rejected 1b (drops recorded pairs), 1c (no steer for an operator-only redesign).
- **2a.** Reason (B): gate reasons alone already failed as a repair steer for exactly the blocked sites that reach operator redesign; requiring the operator's text removes the reported no-op round. Signpost 6a: an old-shape request naming a site fails loud by site. Rejected 2b (keeps the no-op round), 2c (lets it through for blocked sites). Standing dissent: C prefers 2c.
- **3a.** Reason: the spec is where the worker reads repair reasons today (design-prep.ts:840), and stating each fact once avoids two copies drifting; the objective stops contradicting the spec by naming the unit a redesign of revision N and pointing at `spec.redesign` (C's context-build point). The `redesign` object is present on every fresh unit over a saved package, operator-named or moved-inputs; the moved-inputs path carries no operator reason. SITE_KEYS declares it. A reason edited before dispatch reaches the handoff and spec (same-id rewrite when the content differs and the run has not finished). Runbook and skill text name the request file and `operator_reasons`. Rejected 3b (duplicate fact), 3c (breaks prep idempotency, leaves no package on failure).
- **4: one leaf, no paid run.** Reason: nothing is re-recorded because no recording of this unit exists, and a model choice never buys a paid call by itself (standing-design). Unproven and stated in the brief: that the new text changes what the designer does; the rendered-review gate judges every later run.

Binding mechanisms: no script compares old and new package bytes (standing-design script-check line); the designer's choice is read.

Correction 2026-11-19 from leaf review (A's picks, not operator words): 2a applies only to named sites whose request is not consumed for them, because a consumed request stays on disk (design-prep.ts:243-250) (B). An operator-named site with no saved package gets a create unit carrying `redesign` with the operator's text and no replaced revision (B). Reasons live only in the spec, so an edited reason rewrites the spec, not the handoff (C). Four outside test files with old-shape requests are owned by the leaf (C).
 Final check (B): whenever `redesign` is present the new package resolves every listed reason, the replaced-package instruction applies only with a replaced revision, and a no-package operator unit keeps the create objective.

### Split (issues/chart/satellite-ops-fixes/forks/split.md)

A's pick under full autopilot, 2026-11-19, not operator words: **1a**. Leaves: proposal-binding-scope (#725), redesign-carries-reason (#726), gate-status-path-doc (#727), domain-ready-command (#728, waits on N3). Each is its own completion owner with one GitHub identity in `sources`. Rejected 1b, 1c (forks redesign-reason Q4).

Applies here: Signposts 3a, 4a, 5a and 6a apply: prep creates the wrong state (a unit with no reason), so the fix sits in prep and the unit text; a request naming a site without a reason fails loud by site with no old-shape fallback. No recording of the site-design unit exists, so nothing is re-recorded and no grant is needed. Excluded: forks/binding-scope.md, forks/status-path.md, forks/domain-ready.md (other leaves).

/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/chart-issues/assets/standing-design.md

Interpretation: criteria 1-5 are proven by own tests at the prep CLI boundary in design-prep.test.ts (and repair-regressions.test.ts where its fixtures write the request file), each failing on main first or red under a deliberate break. Criterion 6 is model-facing text: its record takes function checks only (`check-design-instructions.ts --check-subroutines` and `--spec` pass); whether the designer replaces the package is the model's choice, read by the reviewing seat on the text, never tested by a script comparing package bytes, and never buying a paid call. Unproven and stated: that the new text changes what the designer does; the rendered-review gate judges every later run.

## Leaf architecture

Owned: .claude/skills/design-satellite-homepage/scripts/design-prep.ts, the old-shape request fixtures in .claude/hooks/tests/unit-path-authority.test.ts, .claude/hooks/tests/record-design-step-timing.test.ts, .claude/skills/write-satellite-content/test/chrome-gate.test.ts and .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts (C), scripts/check-design-instructions.ts (`SITE_KEYS`, and a key set for the `redesign` object), subroutines/units/site-design.md, SKILL.md, .claude/workspaces/seo/satellite-network/runbook.md (the homepage-design row), and their tests.

- Request file `00-network/homepage-design-request.json`: `operator_named_sites` stays a string list (network-plan.ts and run-satellite-live-replay.ts read it unchanged); `operator_reasons` is a sibling object keyed by site id. Read once at prep's boundary and validated: object, every value a non-blank string, every key in `operator_named_sites`, and an entry for every named site whose request is not consumed for it (`isDesignRequestConsumed`); a consumed request stays on disk rewritten in place (design-prep.ts:243-250), so a spent old-shape file never refuses (B). Any failure refuses `DESIGN_REQUEST_INVALID` naming the site or field and emits no unit.
- Spec `redesign` object on every operator-named unit and every fresh unit over a saved package: the replaced revision (only when a saved package exists; an operator-named site with no package gets a create unit carrying the operator's text, design-prep.ts:749-751, B); the operator's reason (operator path only); gate reasons: the pending `design-review-request.json` reasons after the existing dead-reason filter (`currentGateReasons`) and `homepage-design-blocked.json` rows for this site at the package's current revision. An unnamed create unit and a repair unit carry no `redesign`. Open for the plan: the field names inside `redesign`.
- Objective: a unit with a replaced revision names it a redesign of that revision and points at `spec.redesign`; reasons live only in the spec. Create (including a no-package operator unit) and repair objectives unchanged (B).
- Consumption: today an operator redesign consumes both pending requests unused (design-prep.ts consume calls after the unit is built); after this leaf their reasons are carried first, then consumed as today.
- Same-id rewrite: today a handoff with an unchanged id is not rewritten. A redesign handoff or spec whose content changed is rewritten when its run has not finished (`logIsDone`); a byte-identical rerun writes nothing, and the rebind collision guard stays. Open for the plan: the exact comparison.
- site-design.md: whenever `redesign` is present, the new package resolves every listed reason; when it names a replaced revision, the saved package in `output_dir` is being replaced; read it only to see what failed; the new package resolves every reason. `repairs_used: 0` for a redesign stays.
- Consumers relying on the changed state: the site-design worker (reads the spec), check-design-instructions.ts `--spec` (must accept the key), design-prep's own consumption bookkeeping (`isDesignRequestConsumed`), network-plan.ts and the live-replay driver (read only `operator_named_sites`).
- Exclusions: no package deletion by prep, no change to the repair route or `DESIGN_REPAIR_ALLOWANCE`, no script comparison of old and new packages, no paid run.
