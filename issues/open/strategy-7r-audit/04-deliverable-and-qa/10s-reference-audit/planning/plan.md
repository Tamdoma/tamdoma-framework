# Planning Brief

Parent seed: `issues/open/7r-framework.md`
Series: `issues/open/strategy-7r-audit/`
Phase: `04-deliverable-and-qa`
Issue root: `issues/open/strategy-7r-audit/04-deliverable-and-qa/10s-reference-audit/`

## User Intent Snapshot

Author one canonical R0–R7 reference 7R audit deliverable by running the blueprint, and promote it to a shared deliverable.

- **Requested change:** Produce the first 7R audit — a canonical reference deliverable covering R0–R7 (8 stages) — by running the `7r-audit` blueprint (08s) through its skills (09s) against a reference brief, then promote it to `.spec/shared/deliverables/`.
- **Outcome sought:** A complete, coherence-verified reference audit exists as the blueprint's deliverable, demonstrating the reusable pipeline AND serving as the canonical "both: reference + reusable" artifact the operator chose.
- **Why this matters now:** This is the deliverable the whole strategy layer was built to produce; it proves the libraries + blueprint + skills work end-to-end and gives downstream workspaces a shared reference.
- **Constraints and exclusions:** Use a reference/example brief (not a live client unless the operator supplies one); the audit consumes the libraries via the skills — it does not re-document the methodology. Respect the `.spec/` gitignore reality.
- **Decision trigger:** Complete when a coherence-verified R0–R7 reference audit exists in the workspace deliverable path and is promoted to shared.

## Observed Symptom

There is no 7R audit deliverable yet, and no proof the libraries + blueprint + skills produce one end-to-end. The deliverable model the operator chose ("both: reference + reusable") needs a first canonical instance.

## Expected Behavior

A canonical R0–R7 reference 7R audit lands at `.spec/workspaces/strategy/deliverables/audit/7r-audit/<reference-slug>/` (path fixed by 08s) and is promoted to `.spec/shared/deliverables/audit/7r-audit/<reference-slug>/` via the automatic `ownership: shared` mechanism, with a `.gitignore` `!` exception making it tracked. The audit has 8 parts (R0 intel + R1–R7), each produced by the blueprint's skills reading the `_shared/libraries` method.

## Scope Of The Leaf

Author + produce + promote the reference audit (sequential; runs after 09s).

Named-surface inventory:
- A **reference brief** (example client/brand) sufficient to drive R0→R7 — minimal but realistic.
- Running the `7r-audit` blueprint phases (08s) through the skills (09s) to produce the 8-part audit (R0 intel substrate → R1 Reach → R2 Relevance → R3 Relatability → R4 Resonance → R5 Relationship → R6 Reliance → R7 Reality), with report-build synthesis.
- The deliverable at `.spec/workspaces/strategy/deliverables/audit/7r-audit/<reference-slug>/`.
- Promotion to `.spec/shared/deliverables/audit/7r-audit/<reference-slug>/`.
- The `.gitignore` `!` exception (designed in 08s) so the shared deliverable is tracked.

## Non-Goals

- Building the libraries/blueprint/skills (phases 01–03 own those).
- Re-documenting the methodology inside the audit (the audit APPLIES the method; the libraries ARE the method).
- A full live-client engagement (use a reference brief unless the operator supplies a client).
- The final cross-build QA (11s).

## Deliverables

- A complete R0–R7 reference 7R audit at the workspace deliverable path.
- The same audit promoted to `.spec/shared/deliverables/...`.
- The `.gitignore` `!` exception applied so the shared deliverable is committed.
- The reference brief used to drive it (recorded for reproducibility).

## Inputs Reviewed

- Parent seed `issues/open/7r-framework.md` (the deliverable acceptance criteria).
- 08s blueprint (phase list, deliverable path, promotion design, gitignore exception design).
- 09s skills (the producers).
- 07s `_shared/libraries` 7R methodology (the method the skills apply).
- Promotion grounding: `.claude/hooks/infrastructure/shared-promotion.ts`; `.gitignore`; `.claude/skills/admin-activate-workspace/`.

## Findings

- "Both: reference + reusable" (operator decision): the libraries/blueprint/skills are the reusable engine; this leaf produces the first canonical audit that proves and exemplifies them.
- Promotion is automatic when the producing path declares `ownership: shared`; this leaf must ensure the run actually triggers promotion (or invoke the finalize subroutine that does).
- `.spec/shared/deliverables/` is gitignored in the framework repo; the `!` exception designed in 08s must be applied so the reference audit is tracked/shipped.
- The audit's 8 parts map 1:1 to the journey canon's R0–R7 stages (03p) and the blueprint's producing phases (08s).

## Recommended Direction

Activate the `strategy` workspace, select the `7r-audit` blueprint, supply a minimal realistic reference brief, and walk the blueprint through its skills to produce the 8-part audit; let the framework promote it to shared; apply the gitignore exception so it is tracked. Record the reference brief for reproducibility.

## Decision Framing

- **Reference brief source:** synthetic example vs an operator-supplied client. Recommended: a synthetic but realistic reference brief unless the operator supplies one. (Open: operator may provide a brief at execution time.)
- **Run mode:** drive the blueprint via the orchestrator (full machinery) vs directly invoke the skills/subroutines. Recommended: drive via the blueprint to prove the pipeline end-to-end.
- Inherited operator-locked decisions: deliverable is R0–R7 (8 stages); promote to shared; "both reference + reusable".

## Detailed Checklist

### Workstream A — Setup
- [ ] Activate `.claude/workspaces/strategy/` (creates `.spec/workspaces/strategy/...`).
- [ ] Select the `7r-audit` blueprint.
- [ ] Supply/record a minimal realistic reference brief.

### Workstream B — Produce the audit
- [ ] Walk R0 (intel substrate) → produce the substrate-fed foundation.
- [ ] Walk R1 Reach, R2 Relevance, R3 Relatability, R4 Resonance, R5 Relationship, R6 Reliance, R7 Reality.
- [ ] Walk report-build synthesis fan-in → assemble the 8-part audit.
- [ ] Pass the blueprint's checkpoints (resonance substrate; final review).

### Workstream C — Promote + track
- [ ] Confirm the deliverable lands at `.spec/workspaces/strategy/deliverables/audit/7r-audit/<reference-slug>/`.
- [ ] Confirm automatic promotion to `.spec/shared/deliverables/audit/7r-audit/<reference-slug>/`.
- [ ] Apply the `.gitignore` `!` exception so the shared deliverable is tracked.

### Workstream D — Verification
- [ ] The audit has all 8 parts (R0 + R1–R7), each produced from the libraries via the skills.
- [ ] The audit is coherence-verified (cross-references resolve; "7R Tamdoma Framework" branding present per 06p craft rule).
- [ ] The shared deliverable is tracked by git.

## Acceptance Criteria

- A complete R0–R7 (8-part) reference 7R audit exists at the workspace deliverable path, produced by the blueprint's skills reading the `_shared/libraries` method.
- The audit is promoted to `.spec/shared/deliverables/...` and tracked via the gitignore exception.
- The audit applies (does not re-document) the methodology and follows the craft rules (17-section spine, `.foryou` footer, report-language, "7R Tamdoma Framework" branding) where applicable.

## Constraints And Exclusions

- Use a reference brief unless the operator supplies a client.
- The audit applies the method; it does not re-document the libraries.
- Respect the `.spec/` gitignore reality; apply the designed `!` exception.
- Do not modify the libraries/blueprint/skills (fix upstream leaves if a gap surfaces).

## Done Means

A canonical, coherence-verified R0–R7 reference 7R audit exists as the blueprint's deliverable and is promoted to a tracked shared deliverable — proving the reusable strategy pipeline end-to-end.

## Grounding Anchors

- `.claude/hooks/infrastructure/shared-promotion.ts` (automatic promotion mechanism)
- `.gitignore` (the `.spec/shared/deliverables/` tracking exception)
- `.claude/skills/admin-activate-workspace/`, `.claude/skills/admin-select-blueprint/`
- The 08s `7r-audit` blueprint + 09s skills + 07s `_shared/libraries` pack
- `.claude/workspaces/seo/blueprints/technical-seo-audit.md` (deliverable + promotion analog)
- `issue-series-structure.md` — the structural reference this series materialization honors.

## Doc/Code Tensions

- **Reference vs live audit:** "both reference + reusable" means a synthetic reference instance proves the reusable pipeline. Resolved: synthetic brief unless operator supplies one.
- **Shared-deliverable tracking:** gitignored by default; needs the `!` exception. Resolved: apply the 08s-designed exception here. Sequencing: the workspace deliverable is untracked, so `shared-promotion.ts` runs `fs.renameSync` + `git add -A`, which skips a still-ignored shared path; the `!` exception must be applied BEFORE the `promote` phase, not after (`.claude/hooks/infrastructure/shared-promotion.ts`).
- **Blueprint name:** brief calls it the `7r-audit` blueprint; the live blueprint name/file is `seven-r-audit` (`.claude/workspaces/strategy/blueprints/seven-r-audit.md`). Resolved: `7r-audit` is the deliverable *name segment* in the path; `seven-r-audit` is the blueprint.
- **Deliverable path placeholder:** brief uses `<reference-slug>`; the blueprint and `finalize/promote-deliverable` use `<client-slug>` (`.spec/workspaces/strategy/deliverables/audit/7r-audit/<client-slug>/`). Resolved: same slot; the reference run's client-slug IS the reference slug.
- **"8 parts" framing:** brief frames the audit as 8 parts (R0 + R1–R7); the live blueprint runs finer-grained per-phase producers (R4 = manifesto + identity; R5 = nurture + crm; R7 = reality-pr + reality-audit) across 18 `test-audit-7r` phases plus report-build. Resolved: "8 parts" is the conceptual R0–R7 stage map, not the count of produced artifacts.
- None other observed during the planning grounding pass.

## Addendum Log

- Materialized from parent seed `issues/open/7r-framework.md` after the planning grill chose deliverable = per-run R0–R7 audit + "both reference + reusable" + promote-to-shared. This leaf produces the first canonical reference audit.
