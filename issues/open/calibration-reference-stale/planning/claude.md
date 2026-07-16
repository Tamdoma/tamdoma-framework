# Position

The brief correctly locates the defect: the reference set is authored as immutable ground truth with no revision path. But the evidence in the brief shows the repair is larger than "swap the stale category." Three grounded observations drive my position:

1. **The US failure is not (only) a smart-rings failure.** The recorded inversion pair is `video doorbells (0.623) > cloud accounting (0.571)` — neither of which is the category the operator locked for replacement. If revision only swaps smart rings and leaves the doorbells/accounting positions untouched, the next refresh can fail on the exact same pair and promotion stays unreachable. The rank check orders all three categories, so revision must re-validate the whole set, not patch one row (`.claude/skills/_shared/libraries/diffusion-curve-method/calibration-reference/reference-set.md` `## Calibration check — rank-order correctness`).
2. **Known positions are per-category, market slices are per-market.** The scorer types `known_position`/`known_rank` once per reference category and resolves a per-market slice for each; if any category lacks the target market's slice, reference resolution returns null and the run demotes (`.claude/skills/test-audit-journey-strategy/scripts/score-diffusion-curve.ts`, `ReferenceCategory`/`resolveReferences`). Two consequences: (a) HR promotion requires hr slices for ALL categories, and the tracked snapshot has never carried any hr slice (`.claude/skills/_shared/libraries/diffusion-curve-method/calibration-reference/calibration-snapshot.json`, us-only `markets`); (b) any replacement category must hold the SAME rank position in both us and hr, because the schema has no per-market known positions. Category selection is therefore a cross-market constraint, not a US-only one.
3. **The HR compression has an existing extension point.** The codebook already owns SERP-level resolution and exclusion for ambiguous head terms, per-language adaptation, and a versioning rule that forces a rank-check re-run on any edit (`.claude/skills/_shared/libraries/diffusion-curve-method/tribe-codebook.md` `## Classification procedure`, `## Per-language adaptation`, `## Versioning and refresh`). The Samsung problem is a conglomerate default-brand whose navigational mass attaches to every category it merely participates in, which is a classification defect, not a reference-set defect. It should be fixed where classification rules live.

# Recommended Direction

Three workstreams, all inside the method pack, no scorer changes.

**W1 — Full-set re-authoring with written selection criteria.** Rewrite `reference-set.md`'s category table as a v2.0.0 re-authoring of all three rows, not a one-row patch. Codify the selection criteria that are currently implicit in the rationale column, so this revision and every future one has a testable bar: (1) demand profile matches the target stage (mechanism/replacement-dominant for the pre-chasm anchor; navigational-brand-dominant for the late anchor); (2) no single brand owns bare-brand navigational demand in ANY target market for the pre-chasm anchor; (3) measurable query volume in every target market (a degenerate corpus cannot produce a trustworthy center of mass); (4) rank order plausibly stable across target markets (us and hr), because known positions are per-category (`score-diffusion-curve.ts`, `ReferenceCategory`). For the replacement pre-chasm category I propose a validated shortlist rather than an armchair lock — smart glasses (highest volume, but Meta's bare-brand share may already violate criterion 2), wellness CGMs (medical head terms manageable via the existing ambiguous-head exclusion), cold-plunge/recovery tubs (criterion 3 risk in hr) — with the winner confirmed by a cheap live probe (bare-brand share + volume floor per market) as the first step of the revision procedure, before the table is re-authored. Video doorbells' position must be re-examined in the same pass: the seed snapshot itself already shows `ring doorbell` navigational volume dominating that corpus, and the measured 0.623 suggests the category has drifted toward late majority; either its known position moves or it is re-ranked against the replacement set.

**W2 — Conglomerate default-brand rule in the codebook.** Extend the existing ambiguous head-term rule with a conglomerate-brand clause: a brand-navigational term counts as late-majority evidence for a category only when the market's SERP for that term is category-dominant; bare conglomerate-brand terms and brand+category terms with mixed SERPs are excluded with a distinct `classification_basis` (e.g. `excluded-conglomerate-brand`), mirroring the existing `excluded-ambiguous-head` mechanics (`tribe-codebook.md` `## Classification procedure` step 2). This is a codebook minor-version bump, which already mandates the rank-check re-run before the new version classifies anything (`tribe-codebook.md` `## Versioning and refresh`) — the safety machinery exists; we only add the rule.

**W3 — Failure-triggered revision procedure in `reference-set.md`.** Add the operator-locked procedure as a sibling of the existing `## Refresh rule`: trigger (a refresh rank-check failure whose investigation attributes fault to the reference set rather than to classification or the refresh), operator authorization, full-set re-validation per the W1 criteria, version bump semantics (category membership change = major, position-only re-authoring = minor), seed-snapshot rewrite for the new set with `snapshot_status: seed` — a revision de-promotes by definition, since a new yardstick needs fresh promotion (`INDEX.md` `## Provenance label` demote rule makes this safe: consumers fall back to directional, they do not break) — and a ledger row per the existing one-row-per-content-change contract (`.claude/skills/_shared/libraries/diffusion-curve-method/calibration-reference/ledger.md`). No new snapshot schema field: the scorer's snapshot type has no reference-set version field and adding one would touch the scorer for pure traceability the ledger already provides (`score-diffusion-curve.ts`, `CalibrationSnapshot` type; searched surfaces: the scorer's snapshot type block and `reference-set.md` — no existing reference-set-version primitive exists in either).

Document per-market slice obligations in `reference-set.md`: promotion for a market requires slices for all reference categories in that market (grounded in `resolveReferences` null-on-missing-market behavior, `score-diffusion-curve.ts`).

# Risks

- **The replacement category drifts again.** Any real market moves; the failure-triggered procedure is the designed safety net, and criterion 1 should prefer slow-moving early categories. Severity: low, mitigated by W3.
- **Cross-market rank instability.** A category can be pre-chasm in us and crossed in hr (EU/US adoption asymmetry). Criterion 4 plus the pre-authoring live probe mitigates; if no candidate satisfies both markets, the honest outcome is per-market reference sets — a schema change flagged for the operator, not silently absorbed. Severity: medium.
- **Codebook rule change reshuffles US classifications too.** The conglomerate-brand rule applies everywhere, not just hr; the mandatory rank-check re-run on codebook bump catches regressions (`tribe-codebook.md` `## Versioning and refresh`). Severity: low.
- **Fixture drift.** `diffusion-scorer.test.ts` pins rank-order pass/fail and seed-demotion cases; if its fixtures embed the shipped category names or positions, re-authoring breaks the lane. Verify and update fixtures in the same change (`.claude/docs/reference-index.md` row for `diffusion-scorer.test.ts`). Severity: low, mechanical.
- **Scope temptation.** The consumer-side re-run must stay out; the done-line is framework-side only per the operator lock in `plan.md`.

# Simpler Alternative

Swap only the smart-rings row, add a one-paragraph revision note, and defer HR to the per-language adaptation that a consumer run would build anyway. Rejected: it leaves the recorded US inversion (`doorbells > accounting`) unaddressed, so the very next refresh can fail again and promotion stays unreachable — the issue's core violated intent. The genuinely simpler ground I do accept: no scorer changes, no new snapshot schema fields, no per-market known positions in v2 unless the live probe proves them necessary.

# Checklist

- [ ] Write selection criteria (demand profile, no-default-brand, per-market volume floor, cross-market rank stability) into `reference-set.md` as part of the revision procedure.
- [ ] Run the cheap live probe on the shortlist (smart glasses, wellness CGMs, cold-plunge tubs) for us + hr; lock the replacement pre-chasm category. (Framework-side design of the probe; execution may use staged consumer evidence where available.)
- [ ] Re-validate video doorbells and cloud accounting positions/ranks against the same criteria; re-author the full v2.0.0 category table with rationale.
- [ ] Add the conglomerate default-brand clause to `tribe-codebook.md` step 2 with `classification_basis: excluded-conglomerate-brand`; bump codebook minor version.
- [ ] Author `## Revision rule` in `reference-set.md`: trigger, operator authorization, full-set re-validation, version semantics (membership = major, positions = minor), seed-snapshot rewrite + de-promotion, ledger row.
- [ ] Document per-market slice obligations (all categories need the market's slice for that market to promote).
- [ ] Rewrite `calibration-snapshot.json` seed rows for the v2 set (`snapshot_status: seed`, bumped `snapshot_version`); append the ledger revision row (cost 0, source: revision).
- [ ] Reconcile `INDEX.md` `calibration-reference/` contents line with the new procedure vocabulary.
- [ ] Verify `diffusion-scorer.test.ts` fixtures still model intended pass/fail cases; update embedded category data if present; run the test lane and `bun run hooks:verify`.
- [ ] Document the consumer-side re-run/promotion path as the explicit follow-up outside this issue.

## Rebuttal Addendum

Pending rebuttal against Codex's independent planning position.

## Addendum Log

- 2026-07-16: Scaffold created at issue import. Planning grill pass ran in place of the initial Claude position.
- 2026-07-16: Independent Claude planning position written against the grill-sharpened brief; key stance — full-set re-authoring (the recorded US inversion is doorbells/accounting, not smart rings), codebook-side fix for the HR conglomerate-brand compression, no scorer or snapshot-schema changes.
