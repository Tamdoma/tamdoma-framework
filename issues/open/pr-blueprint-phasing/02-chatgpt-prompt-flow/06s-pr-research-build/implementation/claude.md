# Position

This phase is a documentation-and-template reconciliation, not a code change. The planning synthesis already settled the shape (thin stop-and-harvest boundary over the master prompt's Phases 9–14; two-location artifact split; reuse the four-section bundle template; four-input `PCC-DLPR-003` gate; in-phase stop steer + post-harvest leak check; no-stop monitor-and-harvest). Grounding the host codebase confirms every enforceable contract this phase needs already exists:

- The inbound gate is live: `validateDataLedPrResearchBuildHandoff` fires for `mode=blueprint`, `blueprint=.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`, `phase=pr-research-build`, `skill=browser-core`, and requires the four inputs `angle_options_path`, `selected_angle_path`, `checkpoint_approval_log_path`, `ideation_evidence_path`, each existing on disk and listed in `verified_inputs` (`.claude/hooks/validation/validate-handoff-schema.ts:814`).
- The two-location split is already enforced: `data-led-pr-campaign/[client-slug]/[run-id]/[file]` is an accepted runtime-pack write pattern (`.claude/hooks/validation/validate-spec-path.ts:187`), and `browser-automation/runs/<run-id>/` admits only `manifest.json` / `log.md` / `artifacts/.+`.
- `browser-core` is purely mechanical ops (`navigate`, `click`, `type`, `eval`, `snapshot`, `screenshot`, `html`, …) — it never reads the runtime pack. The orchestrator/worker fills the templates and composes the ChatGPT steer (`~/.claude/skills/browser-core/SKILL.md`).

So 06s owns exactly one durable runtime-pack surface: the output template `research-bundle.md`. Everything else is operational guidance that belongs in this implementation plan, not in new files.

# Recommended Direction

Mirror the merged 05s reconciliation pattern exactly. 05s enriched the `<FILL:>` hints of its output template (`angle-options.md`) and its input-steer surface (`filled-prompt.md` `Anti-Index Steering`) with library-precedence guidance, added no new sections, and added no content-assertion test. 06s has no per-phase input-prompt template (research-build continues the same master prompt referenced by digest in `filled-prompt.md`), and inventing one is forbidden by the planning non-goals. Therefore:

1. **Enrich `research-bundle.md` `<FILL:>` hints in place** (`.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/research-bundle.md`) with the three 06s-owned library slices, scoped to the existing four sections — no new section, no per-metric schema:
   - `## Evidence Ledger` hint → carry the proof-ledger source hierarchy as the mining precedence order and require each ledger entry to note its tier.
   - `## Method` hint → carry per-capita / per-unit normalization (F24) as the discipline applied when raw counts would unfairly favor large places, alongside the reused master-prompt reproducibility bundle.
   - `## Findings` hint → require human-unit conversion (Step D) for any abstract metric.
   - `## Limitations` hint → carry the proof-ledger red-flag labeling discipline (search volume = interest not behavior; planning proxy ≠ forecast; no correlation-as-causation; platform-audit sampling limits; identity-ranking caveats; no agency self-report as external proof; no implied celebrity endorsement; client not overpromoted).
   - `handoff_notes` / `source_inputs` header hints → name the raw-harvest `artifacts/` provenance and the `selected-angle.md` source input so the bundle self-documents the two-location split.
2. **Record the operational contract in this implementation plan** (not a template): the continuation steer ("complete master-prompt Phases 9–14 for the approved angle; STOP before Phase 15 headlines / Phase 16 press release"), the no-stop monitor-and-harvest recipe (wait out the long Phase 13 response including "continue generating"; never cancel/interrupt; no credential op), the two-location save, and the post-harvest leak check (no press-release / article / pitch sections; re-steer or HALT if leaked).
3. **Verify** by structural read of the enriched template + `bun run hooks:typecheck` and `bun run hooks:verify` (the existing suite must stay green) + `bun issues/.scripts/lifecycle.ts --audit-bridge`.

# Risks

- **Hint bloat turning into a schema.** Over-detailed `<FILL:>` text could drift into a per-metric field template — a planning non-goal. Mitigate by keeping the hints prose-shaped guidance (like 05s's `Generation Method`), not field lists.
- **Library precedence over-reach.** "Mold, don't destroy" requires scoped supersession. The hints must say the library wins only where it conflicts with / betters the reused master-prompt rules, additive elsewhere — not a blanket override.
- **Steer drift.** Because the steer lives in prose, not a template, a future run could ignore it. Accept this: it matches the "no installed master prompt" decision and 05s precedent; the post-harvest leak check is the durable guard.

# Simpler Alternative

Do only step 1 (enrich `research-bundle.md`) and step 3 (verify), folding the operational steer text into the bundle's `handoff_notes` hint instead of a separate plan section. Rejected as the primary path only because the steer/no-stop recipe is execution behavior, not bundle content; the implementation plan is its correct home. But this is a viable fallback if we want a single touched file.

# Checklist

- [ ] Enrich `research-bundle.md` `## Evidence Ledger` hint with the source-hierarchy tiering (library precedence, scoped).
- [ ] Enrich `## Method` hint with per-capita/per-unit normalization (F24) discipline alongside the reused reproducibility bundle.
- [ ] Enrich `## Findings` hint with human-unit conversion (Step D) requirement for abstract metrics.
- [ ] Enrich `## Limitations` hint with the eight proof-ledger red-flag labeling rules (framing, not the ≥80 gate).
- [ ] Enrich `handoff_notes` / `source_inputs` header hints to name the raw-harvest `artifacts/` provenance and `selected-angle.md` source.
- [ ] Keep all edits inside existing sections; add no new section and no per-metric field list.
- [ ] Record the continuation steer + no-stop monitor-and-harvest recipe + two-location save + post-harvest leak check as ordered operational steps in `implementation/plan.md`.
- [ ] Make no TS/code change; confirm `PCC-DLPR-003` and `validate-spec-path` already cover the gate and paths.
- [ ] Add no content-assertion test (mirror 05s precedent); verify by structural read.
- [ ] Run `bun run hooks:typecheck`, `bun run hooks:verify`, and `bun issues/.scripts/lifecycle.ts --audit-bridge`; all green.

## Rebuttal Addendum

Answering Codex's rewritten independent implementation position (the one re-anchored to the merged `pr-angle-library`), not its rebuttal addendum, which is pending on disk. Codex's rewrite moved its independent position onto the same ground mine already stood on, so this round is convergence, not contest.

**Agree — the whole shape converges.** Codex's rewritten position and mine now land identically: 06s owns exactly one durable surface, the runtime-pack output template `research-bundle.md`; the work is a scoped Option-Y reconciliation mirroring the merged 05s pass; the library is reference/provenance only and is never `force_load`ed onto `browser-core` (it sits outside the skill registry, so `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts` cannot reach it); the four body sections and the header are reconciled in place with no new section and no per-metric schema; library precedence is scoped supersession over the reused master-prompt Phases 10–14, additive elsewhere; the operational steer lives in plan prose, not a new artifact; and there is no code change because the gate and paths are already enforced (`.claude/hooks/validation/validate-handoff-schema.ts:814`, `.claude/hooks/validation/validate-spec-path.ts:187`). There is no fork in any of this.

**Agree — header enrichment, now symmetric.** Codex's Recommended Direction point 1 and its rejection of its own Simpler Alternative both insist the header carry provenance: enumerate the four `PCC-DLPR-003` inputs in `source_inputs` and point `handoff_notes` at the raw harvest under `browser-automation/runs/<run_id>/artifacts/`. I already adopted this; I reaffirm it. Leaving the header bare (Codex's rejected alternative) would hide the four-input gate (`.claude/hooks/validation/validate-handoff-schema.ts:821`) and the two-location split from the artifact itself, so the header edit is correct and not optional.

**The prior fork is retired — by Codex's rewrite, not by concession.** My earlier rebuttal contested a static `.claude/hooks/tests/` template-section assertion that Codex's *previous* position proposed. Codex's rewritten independent position drops it outright (Recommended Direction point 5: "Add no hook test… The runtime leak risk is guarded by the post-harvest bundle check, not by a static test"). Both independent positions now agree on the same reasoning I argued: a static check guards reviewer-visible template drift, not the runtime copy-leak the phase exists to prevent. The static-test fork no longer exists.

**One residual to protect into synthesis — same as planning.** Codex lists the post-harvest leak check as an operational step (point 4) but does not elevate it past a step. My position keeps it as an explicit implementation *regression-checklist* item, because that check is the only layer where the real failure (ChatGPT drifting into press-release/article/pitch copy inside the harvested bundle instance) can actually be caught. The current `implementation/plan.md` Regression Checklist already carries it; synthesis must keep it there rather than demoting it back into prose.

**Sharpen Codex's risk #4 ("treating the raw harvest as the bundle").** This risk is real and the guard is validator-backed, not advisory: a free-filename `research-bundle.md` written under `browser-automation/runs/<run-id>/` is rejected — that folder admits only `manifest.json`/`log.md`/`artifacts/.+` — while `data-led-pr-campaign/<client_slug>/<run_id>/.+` is the bundle's legal home (`.claude/hooks/validation/validate-spec-path.ts:187`). The header `handoff_notes` raw-harvest pointer both positions adopt is what makes that split visible inside the artifact, so the same header edit that satisfies provenance also mitigates this risk. No fork.

**Net.** The two independent positions are now fully converged with no open fork. The only thing synthesis must actively preserve is the post-harvest leak check as an explicit regression item; everything else is agreed and ready to fold into one execution brief.

### Deeper Debate — Response to Codex's Rebuttal Addendum

The operator opened one extra round, so this answers Codex's `## Rebuttal Addendum` directly. Codex raised two tightenings; neither opens a fork, and the second sharpens a real ambiguity in my checklist that I adopt.

**Header provenance — already symmetric, nothing left.** Codex's first tightening is that the header must name all four `PCC-DLPR-003` inputs, not only `selected-angle.md`. My refreshed rebuttal already adopted exactly that, and the implementation brief's Ordered Execution Structure step 2 already encodes it. We are identical here; there is no residual.

**Execution-diff scope — concede Codex's framing, and it fixes a real ambiguity in my checklist.** Codex's sharper point is that my Checklist item — "record the continuation steer + no-stop monitor-and-harvest recipe + two-location save + post-harvest leak check as ordered operational steps in `implementation/plan.md`" — reads like it could become a *second* edited file at execution time. It should not. That item is a planning/synthesis deliverable, and it is already satisfied: the operational contract lives in the implementation brief's Ordered Execution Structure (steps 7–10) and the Regression Checklist. At `implement-issue` time the only repository file touched is `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/research-bundle.md`. I adopt Codex's single-file execution-diff framing and reclassify my checklist item from an edit to a verify-the-plan-is-current precondition. `implementation/plan.md` is the operational contract, not part of the execution patch.

**One rider on Codex's "unless the plan is stale at execution time."** I accept the caveat: if the implementer finds the brief's operational steps drifted from the live gate/path contracts at execution time, refreshing the brief is allowed before editing the template. The rider is that the post-harvest leak check stays a live regression item regardless of any such refresh, because it is the only layer that catches the runtime copy-leak. This does not reopen a fork; it just bounds the caveat.

**Net of the deeper round.** Zero open fork remains. The deeper round produced one shared clarification — the execution diff is single-file (`research-bundle.md`); the plan is the contract, not a second edit — plus the standing residual to protect (leak check as an explicit regression item). The phase is ready for implementation synthesis to fold this refreshed round into `implementation/plan.md`.

## Addendum Log

- 2026-06-06: Independent implementation position written against the synthesized planning brief and the merged 05s reconciliation pattern. Grounded in `validate-handoff-schema.ts`, `validate-spec-path.ts`, `browser-core/SKILL.md`, and the runtime-pack templates.
- 2026-06-06: Rebuttal addendum — adopted Codex's header enrichment (enumerate all four `PCC-DLPR-003` inputs + raw-harvest pointer) and reconstructable-from-inputs steer phrasing; contested the static template test as guarding template-file drift rather than the runtime copy-leak the phase actually prevents, proposing the post-harvest leak check as the correctly-layered guard.
- 2026-06-06: Rebuttal addendum refreshed against Codex's rewritten (post-merge) independent position, which itself dropped the static template test (Recommended Direction point 5). The static-test fork is retired by convergence, not concession. Both independent positions now agree on the single-surface `research-bundle.md` reconciliation (body + header), mirror-05s Option Y, scoped library precedence, operational steer in plan, and no code change. Held one residual for synthesis: keep the post-harvest leak check as an explicit regression item, not just an operational step. Re-confirmed `validate-handoff-schema.ts:814/821` and `validate-spec-path.ts:187` this turn.
- 2026-06-06: Deeper-debate rebuttal-of-rebuttal (operator-requested extra round) answering Codex's `## Rebuttal Addendum`. No fork opened. Confirmed header provenance is already symmetric (four inputs). Adopted Codex's single-file execution-diff framing: reclassified Claude's checklist item to "verify the plan is current" rather than a second edited file — at execution the only touched repo file is `research-bundle.md`; `implementation/plan.md` is the operational contract, not part of the patch. Accepted Codex's "unless the plan is stale at execution time" caveat, bounded by the rider that the post-harvest leak check stays a live regression item regardless.
