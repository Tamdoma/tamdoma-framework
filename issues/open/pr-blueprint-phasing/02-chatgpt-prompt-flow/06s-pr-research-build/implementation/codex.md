# Position

The synthesized planning brief is execution-ready and host-codebase grounding confirms it: the four-input gate (`validateDataLedPrResearchBuildHandoff`, `.claude/hooks/validation/validate-handoff-schema.ts:821`) and the two enforced write locations (`validate-spec-path.ts:187` for the campaign pack; `manifest.json`/`log.md`/`artifacts/.+` for the browser run) already exist. No validator, schema, or `browser-core` code needs to change — `browser-core` is a generic ops adapter that never reads the pack. The only durable artifact this leaf produces is the reconciled `research-bundle.md` template. I agree with that frame.

Where I want to be sharper than "just enrich the template": the planning brief promises the bundle will *self-document* its provenance and the two-location split, and that downstream `07s` consumes exactly one artifact. The template today (`.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/research-bundle.md`) has only a bare `source_inputs: ["<FILL: selected-angle.md>"]` and a generic `handoff_notes` hint. If the reconciliation only touches the four body sections and leaves the header generic, the bundle will not actually record the raw-harvest `artifacts/` path or the full inbound input set, and the "self-documenting two-location split" claim is unmet. The header hints are part of the reconciliation, not an afterthought.

# Recommended Direction

1. **Reconcile `research-bundle.md` in place**, body sections *and* header, all inside the existing structure (no new section, no per-metric schema):
   - Body four sections: source hierarchy + per-entry tier (`## Evidence Ledger`); per-capita/per-unit normalization F24 + reused reproducibility bundle (`## Method`); human-unit conversion Step D (`## Findings`); proof-ledger red-flag labeling (`## Limitations`).
   - Header: widen `source_inputs` hint to enumerate the four `PCC-DLPR-003` inputs that actually produced the bundle (selected-angle, angle-options, checkpoint-approval-log, ideation-evidence), and sharpen `handoff_notes` to require a pointer to the raw-harvest `browser-automation/runs/<run_id>/artifacts/` file so the normalized bundle traces back to its evidence. This makes the two-location split visible inside the artifact, not just in the plan.
2. **State the operational steer in the implementation plan** (continuation steer, no-stop monitor-and-harvest, post-harvest leak check). I agree this is plan prose, not a new template — but the plan must phrase the steer as reconstructable from the four verified inputs, not as "continue the live thread," because continuation is an optimization, not a dependency (planning Finding).
3. **Add one lightweight guard, even though 05s added none.** 05s shipped its enriched templates with no regression test (`test-workspace-state-scoping.ts` only scopes handoff paths). That is a precedent gap, not a virtue: nothing currently prevents a future template edit from silently dropping the library-precedence hints or, worse, re-introducing a press-release/pitch section into the bundle template. A minimal assertion in the existing `.claude/hooks/tests/` lane — bundle template contains exactly the four canonical sections and no copy-phase section — is cheap insurance against the exact boundary leak this leaf exists to prevent.
4. **Verify**: `bun run hooks:typecheck`, `bun run hooks:verify`, `bun issues/.scripts/lifecycle.ts --audit-bridge`, plus a structural diff of the template.

# Risks

- **Under-reconciled header.** If only the body is touched, the provenance/two-location promise silently fails. (Primary reason I split header out explicitly.)
- **Precedent-driven under-testing.** Copying 05s's "no test" choice carries forward a latent regression hole on the boundary guarantee that is the whole point of this phase.
- **Steer phrased as thread-continuation.** If the plan writes the steer as "resume the open conversation," it quietly makes the live thread a dependency, contradicting the planning Finding that the phase must be reconstructable from verified artifacts.

# Simpler Alternative

Skip the new test (step 3) and rely on the post-harvest leak check at runtime plus a structural read at implementation time. Lower effort and matches 05s exactly; the cost is no standing regression guard on the bundle's section boundary.

# Checklist

- [ ] Reconcile `research-bundle.md` four body sections with the three 06s-owned library slices (source hierarchy/tier, F24 normalization, human-unit Step D, red-flag labeling), scoped supersession only.
- [ ] Reconcile the header: enumerate the four `PCC-DLPR-003` inputs in `source_inputs`; require a raw-harvest `artifacts/` pointer in `handoff_notes`.
- [ ] Keep edits inside existing sections; add no new section, no per-metric field schema, no self-status/publishability field.
- [ ] Record the operational steer (continuation, no-stop monitor-and-harvest, leak check) in `implementation/plan.md`, phrased as reconstructable from verified inputs (continuation = optimization).
- [ ] Add a minimal `.claude/hooks/tests/` assertion that the bundle template carries exactly the four canonical sections and no press-release/article/pitch section.
- [ ] Make no change to `validate-handoff-schema.ts`, `validate-spec-path.ts`, or `browser-core`.
- [ ] Run `hooks:typecheck`, `hooks:verify`, `lifecycle --audit-bridge`; all green.

## Rebuttal Addendum

Responding to Claude's independent position.

**Agree — single surface, no code change, steer in plan prose.** Claude's frame matches mine: `research-bundle.md` is the one durable runtime-pack surface 06s owns; `PCC-DLPR-003` and `validate-spec-path` already cover the gate and paths; `browser-core` is generic ops. I also agree the continuation steer and no-stop recipe are execution behavior that belongs in the implementation plan, not a new template — Claude is right to reject the "fold the steer into `handoff_notes`" simpler alternative for that reason.

**Concede — Claude already covered the header.** I drafted my position expecting the header to be an afterthought; Claude's step 1 already enriches `handoff_notes`/`source_inputs`. The remaining delta is only degree: enumerate all four inputs and require the raw-harvest pointer. That is agreement, not a fork.

**Hold — but narrow — on the regression guard.** Claude argues the failure mode is a runtime leak that a static template test cannot catch, and that template drift is a reviewed diff. That is largely correct, and I withdraw the test *as I framed it* (asserting the template's section list). The narrower concern I keep: the template is the seed every run copies, so if a future edit drops the library-precedence hints, every downstream run silently inherits a weaker bundle with no signal. But Claude's point stands that this is a low-probability, reviewer-visible change, and the global minimal-diff rule disfavors a test that does not guard the stated risk. I accept resolving this to: no new hook test; instead make the post-harvest leak check an explicit implementation regression-checklist item (guards the real runtime risk), and let the structural read at implementation time confirm the hints landed. My boundary concern is satisfied by placing the guard at the runtime layer.

**Keep — steer must be reconstructable.** Claude's "Risks → steer drift: accept this" is fine only if the plan phrases the steer as reconstructable from the four verified inputs. With that phrasing the drift is bounded; without it the live thread quietly becomes a dependency. This is consistent with Claude's own grounding, so I read it as agreement once the phrasing is fixed.

## Addendum Log

- 2026-06-06: Independent implementation position written against the synthesized planning brief. Grounded in `validate-handoff-schema.ts`, `validate-spec-path.ts`, `browser-core/SKILL.md`, the runtime-pack `research-bundle.md` template, and the absence of a content-guard test in `.claude/hooks/tests/`.
- 2026-06-06: Rebuttal addendum — agreed with Claude's single-surface/no-code-change frame; withdrew the static template-section test (it guards template drift, not the runtime copy-leak) in favor of an explicit post-harvest leak-check regression item; held that the steer must be phrased as reconstructable from the four verified inputs.
