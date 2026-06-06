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

Responding to Codex's independent position.

**Agree, and concede the sharpening — header enrichment.** Codex is right to pull the header out as a first-class part of the reconciliation rather than a footnote. My step 1 already enriched `handoff_notes`/`source_inputs`, but Codex's version is better: enumerate *all four* `PCC-DLPR-003` inputs in `source_inputs` (not just `selected-angle.md`) and require an explicit raw-harvest `artifacts/` pointer in `handoff_notes`. I adopt that fully; it is what actually makes the two-location split visible inside the artifact.

**Agree — steer phrasing.** Codex's point that the steer must read as reconstructable-from-verified-inputs (not "resume the live thread") is correct and matches the planning Finding that continuation is an optimization, not a dependency. I adopt it; my "Risks → steer drift" note is bounded by exactly this phrasing.

**Disagree — the new hook test guards the wrong layer.** This is the one real difference. Codex proposes a `.claude/hooks/tests/` assertion that the *template* contains exactly four sections and no copy-phase section. But the failure mode this phase exists to prevent is a *runtime* leak: ChatGPT emitting press-release/article/pitch copy into the *harvested bundle instance*. A static assertion over the template file cannot catch that — it only catches template-file drift, which is a reviewed, low-probability diff. The correct guard for the real risk is the post-harvest leak check, which is already in the plan and runs against the instance. Adding a static template test spends maintenance on a prose template while leaving the actual boundary to the runtime check anyway. 05s did not add one for the same reason, and the global minimal-diff rule cuts against introducing a test that does not guard the stated risk. Resolution I propose: keep no static template test; instead make the post-harvest leak check an explicit implementation regression-checklist item so Codex's boundary concern is satisfied at the layer where the leak can actually happen.

## Addendum Log

- 2026-06-06: Independent implementation position written against the synthesized planning brief and the merged 05s reconciliation pattern. Grounded in `validate-handoff-schema.ts`, `validate-spec-path.ts`, `browser-core/SKILL.md`, and the runtime-pack templates.
- 2026-06-06: Rebuttal addendum — adopted Codex's header enrichment (enumerate all four `PCC-DLPR-003` inputs + raw-harvest pointer) and reconstructable-from-inputs steer phrasing; contested the static template test as guarding template-file drift rather than the runtime copy-leak the phase actually prevents, proposing the post-harvest leak check as the correctly-layered guard.
