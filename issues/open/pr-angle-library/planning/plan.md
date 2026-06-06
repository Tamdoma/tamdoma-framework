# Planning Brief

Issue root: `issues/open/pr-angle-library/`
Type: standalone framework issue (not a series leaf)
Related series: `issues/open/pr-blueprint-phasing/` — the open leaves (06s/07s/10p) reconcile their own phases against the reference library in their own planning; this issue does not edit them (a correcting addendum was appended to each so they don't proceed on the superseded `force_load` premise).

## User Intent Snapshot

- **Requested change:** Build a research-backed reference library from the three operator PR-angle docs, and reconcile the existing `data-led-pr-campaign` angle methodology with that research into the best possible prompt. On conflict, the research library takes precedence (it is grounded in real research). The work is split across the issues that own each prompt phase; the phases owned by already-merged leaves (04/05) are modified directly in the framework.
- **Outcome sought:** One reconciled, research-backed angle methodology in the prompt surfaces (no second, contradictory system), plus a durable reference library recording the research provenance.
- **Why this matters now:** The angle methodology is duplicated and contradictory — the master prompt already encodes generation/scoring/selection/pitch (Phases 4–8, 20), and the operator's research disagrees with it (e.g. 15-criterion weighted 1–5 score vs a ≥80 gate). Reconciling, research-wins, gives one correct prompt and keeps the research as provenance.
- **Constraints and exclusions:** Zero-writers contract holds (no PR-domain authoring skill). `browser-core` stays the only browser lane. No client-specific facts in framework surfaces. No second scoring system / formula menu. No `force_load`/runtime library-injection (the research is baked into the prompt; and `browser-core` is unreachable by injection anyway). Edit only the merged per-leaf surfaces (Option Y) — do not install a separate master prompt; do not edit open leaves' design.
- **Mold, don't destroy (governing principle — applies to all future PR-prompt work).** The library is never force-loaded; instead the actual prompt ChatGPT receives is **shaped by** the library — modified where the research genuinely conflicts with or improves on the existing prompt, and otherwise left intact. Library precedence applies **only on genuine conflict**. The runtime-pack steering must not blanket-override the master prompt: every supersession instruction is scoped to the specific conflicting element (e.g. Phase 7's scorer), and the master prompt's non-conflicting good content (its other phases, structure, and working guidance) is preserved, not replaced wholesale. This rule is **not specific to this issue's merged phases** — it governs every prompt written in any current or future PR issue, including the open leaves (06s/07s/10p) and any later work. It is recorded durably in the library's `INDEX.md` reconciliation rule so every future leaf inherits it as the standing reconciliation contract.
- **Decision trigger:** Resolved — see Locked Decisions.

## Locked Decisions

1. **Decomposition (operator-confirmed).** This issue owns: (a) the shared reference library, and (b) the **merged** angle phases (04/05). The **open** leaves (06s sourcing, 07s QA, 10p pitch; light 08p/09p) reconcile their own phases against the library in their own planning.
2. **Channel = Option Y (operator-confirmed).** Reconcile by editing the merged per-leaf runtime-pack surfaces — `filled-prompt.md` (`Dormant Overlay`, `Anti-Index Steering`), `angle-options.md`, `selected-angle.md`. Do **not** install a canonical master prompt; do not rely on `force_load`.
3. **Library precedence on conflict** in every reconciliation.
4. **Library is reference/provenance**, at `.claude/skills/_shared/libraries/digital-pr-angles/`.

## Status

- **Foundation — DONE (this session):** library created at `.claude/skills/_shared/libraries/digital-pr-angles/`; the three research docs relocated there from the series root via `git mv`; `SKILL.md` + `INDEX.md` (provenance map) written; correcting addenda appended to 06s/07s/10p; planning brief finalized.
- **Merged 04/05 reconciliation — PENDING (next session):** the operator will start `pr-angle-library` implementation in a separate session. Remaining work is the merged-surface reconciliation in the checklist below.

## Scope (remaining merged-phase work for the next session)

- Reconcile the merged angle phases into the `05s` runtime-pack surfaces (Option Y), library precedence. The framework surfaces are **blank FILL templates**, so every edit is **additive authoring** into a `<FILL>` block, not removal of a competing system:
  - Phase 5 Campaign Format Menu ⟵ formulas F01–F25 + high-probability formulas → `angle-options.md` option scaffold + the `filled-prompt.md` `Anti-Index Steering` framing slice.
  - Phase 6 Generate Concepts ⟵ extraction algorithm Steps A–E + human-unit conversion → `angle-options.md` (always-on, where angles are produced); the framing/steering slice → `filled-prompt.md` `Anti-Index Steering`. **Do not** route the always-on generation algorithm into `Dormant Overlay` — that section's own FILL contract is evidence-gated framing-diversity, dormant by default (`filled-prompt.md` line 38), so generation parked there is off-by-default and contradicts the section's stated purpose. Reserve `Dormant Overlay` strictly for the evidence-gated framing-diversity content its contract describes.
  - Phase 7 Score the Ideas ⟵ scoring matrix (≥80 gate) + kill rules + scorecard → author the library scorecard + 80+ lead-angle gate into `angle-options.md`. This is a **criteria-set swap, not a scale removal**: the library scorer is itself a per-criterion 1–5 *weighted* matrix summing to an 80+ gate (`digital-pr-angle-library.md` §4), and so is the master prompt's Phase 7 — both use 1–5 weighting. The reconciliation replaces the master prompt's 15-criterion set with the library's criteria (including risk as a subtract-up-to-10 penalty, not a positive criterion) and the explicit 80+ gate. Add an explicit runtime instruction in `angle-options.md` that the library scorecard supersedes the referenced master prompt's Phase 7 during angle review. Do **not** edit the operator's master prompt, and do **not** echo its 15-criterion scale anywhere on the framework surface.
  - Phase 8 Choose Winner ⟵ present-to-operator rules + kill-rule survival → `selected-angle.md`.
- Correct `INDEX.md` line 21 to re-map extraction Steps A–E from `Dormant Overlay` to `angle-options.md` (+ the `Anti-Index Steering` framing slice), matching the corrected placement above.
- Keep example headlines/data generic; no client-specific facts.
- Keep `schemas/filled-prompt.schema.json` valid. Note: `prompt_snapshot` hashes the **external** master-prompt source (`filled-prompt.md` lines 11–15), not the runtime-pack file — editing FILL bodies does not invalidate the digest. The real constraint is structural: edits must keep the schema's frontmatter + section shape valid without adding frontmatter fields.

## Non-Goals

- Do not retain two scoring systems or two formula menus.
- Do not create any PR-domain authoring/copy skill (`dev-build-press-release-document` PDF renderer, 08p, remains out of scope).
- Do not `force_load` or runtime-inject the library.
- Do not install a separate master prompt (Option Z rejected).
- Do not embed client-specific data in framework surfaces.
- Do not edit the open leaves' (06s/07s/10p) design; they reconcile their own phases. (A correcting addendum was added only to flag the superseded mechanism.)

## Deliverables

- `.claude/skills/_shared/libraries/digital-pr-angles/` (SKILL.md + INDEX.md + 3 docs) — **done**.
- Reconciled `05s` runtime-pack surfaces (filled-prompt overlay, angle-options, selected-angle) — pending (next session).
- Per-phase reconciliation record in `INDEX.md` / the issue — provenance map done; override notes added during reconciliation.

## Inputs Reviewed

- `.claude/skills/_shared/libraries/digital-pr-angles/digital-pr-angle-library.md` (850 lines): JT01–JT09; extraction Steps A–E; formulas F01–F25; scoring matrix; present-to-operator; kill rules; proof patterns; worked example; source IDs.
- `.claude/skills/_shared/libraries/digital-pr-angles/digital-pr-proof-ledger.md` (516 lines): preference evidence; agency case studies; cross-case conclusions; source hierarchy; red flags.
- `.claude/skills/_shared/libraries/digital-pr-angles/pr-angle-agent-checklist.md` (229 lines): minimum viable angle; journalist filters; data-scan order; formulas; triggers; angle output format; scorecard; kill rules; human-unit conversion.
- Master prompt (24 phases): `issues/open/pr-blueprint-phasing/source-pr-prompt.md` — confirmed it already encodes Phases 4–8 (virality/format/generate/score/choose) and Phase 20 (pitch); Phase 7 is a 15-criterion weighted scorer that conflicts with the library's ≥80 gate.
- Provenance model: `.claude/workspaces/seo/data-led-pr-campaign/README.md` (master prompt referenced, not installed; `prompt_snapshot` digest), `templates/runtime-pack/{filled-prompt,source-prompt,angle-options,selected-angle}.md`, `schemas/filled-prompt.schema.json`.
- Blueprint manifest `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`.
- Force_load reality: `library-injection.ts`, `normalize.ts` (`isFrameworkSkill`), `skill-registry.ts` — `browser-core` is outside the registry; injection cannot reach it.
- Library-shape precedent: `_shared/libraries/humanizer-contract/`.

## Findings

1. **Reconcile, don't add a parallel system.** Phases 4–8/20 already cover the docs' ground and the methodologies contradict; merge into one prompt, research wins.
2. **No `force_load`.** The research is baked into the prompt surfaces, not injected; the prior 06s/07s/10p plan to `force_load` onto `browser-core` is invalid (browser-core is outside the skill registry; `isFrameworkSkill` is a registry lookup that returns null for it, so `library-injection.ts` bails) and superseded.
3. **No installed master prompt.** The runtime references the operator's master prompt by snapshot digest; reconciliation lands on the merged runtime-pack surfaces (Option Y), not a new prompt file.
4. **The framework surfaces are blank FILL templates.** `angle-options.md` carries no scoring scale and `filled-prompt.md`'s `Anti-Index Steering` / `Dormant Overlay` are FILL placeholders. The contradictory 15-criterion scorer exists only in the operator's master prompt (`source-pr-prompt.md` lines 880–901), which this issue does not edit. So library precedence is enforced by **authoring** the library method into the templates + an explicit runtime-supersession instruction — not by deleting a competing scorer from a framework surface (there is none).
5. **Per-phase reconciliation map** — see `INDEX.md` (line 21 needs the Steps A–E re-route correction at implementation).

## Judge Synthesis

Both consultants ran the standard sequence plus an operator-requested rebuttal-of-rebuttal round, and converge with **no surviving fork**. Weighed through the six planning lenses (QA, Systems, Security, Scale, Intent, DRY), the merged decision is:

1. **Path and channel (full agreement).** Option Y — edit only the three `05s` runtime-pack surfaces (`filled-prompt.md`, `angle-options.md`, `selected-angle.md`). Library stays reference/provenance (mirrors the `humanizer-contract` shape). No second master prompt, no `force_load`/injection, no schema-frontmatter churn, no edits to `library-injection.ts` / `skill-registry.ts` / the blueprint. Update `INDEX.md` to record overrides.

2. **Scorer reconciliation (converged via both rebuttal rounds).** The brief's original "remove the contradictory 15-criterion scale" wording was a misframing — corrected here. There is no scorer on the framework surface to remove; both the library and the master prompt use 1–5 weighted scoring, so this is a **criteria-set swap** (library's criteria + subtractive risk penalty + explicit 80+ gate replaces the master prompt's 15-criterion set), authored additively into the blank `angle-options.md`. Because the file is blank and the master prompt is referenced by immutable digest, library precedence is made real by an **explicit runtime-supersession instruction** in `angle-options.md` (library scorecard supersedes the referenced Phase 7 during angle review) — "additive in the file, supersession in runtime behavior." Without that instruction both scorers would run at runtime, which is the "two scoring systems" failure both sides rank as the top risk.

3. **Generation placement (Claude pressed; Codex conceded in its rebuttal-of-rebuttal — resolved, not a fork).** Always-on generation (extraction Steps A–E, human-unit conversion) goes into `angle-options.md` where angles are produced, with the framing/steering slice in `Anti-Index Steering`. The `Dormant Overlay` is reserved strictly for evidence-gated framing-diversity content, because its own FILL contract self-describes as "framing-diversity overlay; dormant by default" (`filled-prompt.md` line 38) — routing the always-on generation algorithm there would make generation off-by-default and contradict the section's stated purpose. `INDEX.md` line 21 (which currently maps Steps A–E → `Dormant Overlay`) is corrected to match.

4. **Field structure (agreement, verified library-faithful).** `angle-options.md` requires ≥5 candidate angles, the six operator pick-menu categories (best lead / local / social / SEO / safest / most-provocative), and per-angle fields (formula ID, supporting data, target journalist, reader trigger, visual asset, caveat/risk, kill-rule result, weighted score, lead/no-lead rationale) — all derived from the library, not over-specified. `selected-angle.md` records the lead plus rejected alternatives and why the lead survives the kill rules.

## Decision

Proceed with the synthesized Option-Y reconciliation above, under the governing **mold-don't-destroy** principle: the library shapes the ChatGPT prompt (never force-loaded), modifying it only where the research genuinely conflicts with or improves the existing methodology, and preserving everything in the master prompt that is already working. Each runtime-pack supersession instruction is scoped to its specific conflicting element (the Phase 7 scorer), not to the master prompt as a whole — the prompt's other phases and structure stay active and intact. The plan is internally consistent, host-grounded, and carries no unresolved fork — it is ready for operator approval to advance planning to implementation. No user choice is required.

## Detailed Checklist

### Foundation (done)
- [x] Create `_shared/libraries/digital-pr-angles/` and relocate the three docs (`git mv`).
- [x] Write `SKILL.md` (reference library; not runtime-injected).
- [x] Write `INDEX.md` provenance map.
- [x] Append correcting addenda to 06s/07s/10p (force_load superseded; library relocated; reconcile-into-prompt direction).
- [x] Finalize this planning brief with locked decisions.

### Merged 04/05 reconciliation (next session)
- [ ] Reconcile Phase 5 (format menu ⟵ F01–F25 + high-probability formulas) into the `angle-options.md` option scaffold + the `filled-prompt.md` `Anti-Index Steering` framing slice.
- [ ] Reconcile Phase 6 (generation ⟵ extraction Steps A–E + human-unit conversion) into `angle-options.md` (always-on), with the framing/steering slice in `Anti-Index Steering`. Do NOT route generation into `Dormant Overlay`; keep that section for evidence-gated framing-diversity only.
- [ ] Reconcile Phase 7 (scoring ⟵ library scorecard + 80+ gate + kill rules) into `angle-options.md` as a criteria-set swap (do not frame as removing a 1–5 scale; both use 1–5 weighting). Add an explicit runtime instruction that the library scorecard supersedes the referenced master prompt's Phase 7. Do not echo the 15-criterion scale; do not edit the operator's master prompt.
- [ ] Reconcile Phase 8 (selection ⟵ present-to-operator + kill-rule survival) into `selected-angle.md`.
- [ ] Correct `INDEX.md` line 21: re-map extraction Steps A–E from `Dormant Overlay` to `angle-options.md` (+ `Anti-Index Steering` framing slice).
- [ ] Record each library-over-prompt override in `INDEX.md` / the implementation plan.

### Verification (next session)
- [ ] `bun issues/.scripts/lifecycle.ts --audit-bridge` green.
- [ ] `schemas/filled-prompt.schema.json` still valid.
- [ ] No second scoring system / formula menu remains; no client-specific data.
- [ ] Mold-don't-destroy check: each supersession instruction names the specific conflicting element it overrides (the Phase 7 scorer), not the master prompt as a whole; the master prompt's non-conflicting phases and working guidance are left intact, not replaced.

## Acceptance Criteria

- The reference library exists with the three docs + `INDEX.md` provenance map. **(met)**
- The merged angle phases (5/6/7/8) are reconciled into the `05s` runtime-pack surfaces with library precedence; no contradictory second methodology remains. (next session)
- Zero-writers intact; no `force_load`; no installed master prompt; `--audit-bridge` green; no client-specific data.

## Done Means

- Foundation complete (this session). Merged 04/05 reconciliation complete (next session). Open leaves reconcile their own phases separately.

## Framework Anchors

### Skills
- `.claude/skills/_shared/libraries/digital-pr-angles/` — the new reference library.
- `.claude/skills/_shared/libraries/humanizer-contract/` — prose-library shape precedent.
- `.claude/browser-core/SKILL.md` — worker lane (outside the registry; no `force_load`).

### Documentation
- `.claude/workspaces/seo/data-led-pr-campaign/README.md`, `templates/runtime-pack/*`, `schemas/filled-prompt.schema.json`.
- `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`.
- `.claude/docs/reference-index.md`, `framework-overview.md`, `llm-context.md`.

### Workflow
- `.claude/workflow/orchestrator.md`.

### Principles
- None consulted during the planning grounding pass.

### Root Artifacts
- `issues/config.yaml`, `issues/.scripts/lifecycle.ts`.

## Doc/Code Tensions

- **Two contradictory angle methodologies (reconciled by this issue).** Master prompt Phase 7 (15-criterion scorer) vs the library scorecard/80+ gate. Both use 1–5 weighting, so the conflict is the **criteria set**, not the scale. Resolution: author the library scorecard into the blank `angle-options.md` + an explicit runtime-supersession instruction; record overrides in `INDEX.md`.
- **Brief misframing corrected at synthesis.** The original checklist said "remove the contradictory 15-criterion scale" from `angle-options.md`, but that surface is blank (`angle-options.md` — confirmed three FILL slots + recommendation, no scorer). The scorer lives only in the non-installed master prompt. Corrected to "author the library scorecard + 80+ gate; do not echo the 1–5 scale; add a supersession instruction; do not edit the master prompt."
- **`Dormant Overlay` placement vs the live FILL contract (corrected at synthesis).** `filled-prompt.md` line 38 self-describes the `Dormant Overlay` as "framing-diversity overlay; dormant by default; attaches only on recorded evidence," and line 34 describes `Anti-Index Steering` as "framing variety." Neither is a generation-method section. `INDEX.md` line 21 maps always-on extraction Steps A–E → `Dormant Overlay`, which would make generation off-by-default. Resolution: route always-on generation to `angle-options.md`, framing slice to `Anti-Index Steering`, and correct `INDEX.md` line 21 at implementation.
- **`force_load` onto `browser-core` invalid (superseded).** browser-core is outside the registry; `isFrameworkSkill` returns null and library-injection bails. Resolution: bake research into prompt surfaces; library is reference only.
- **No installed master prompt.** Reconciliation lands on the merged runtime-pack surfaces (Option Y). `prompt_snapshot` hashes the external master prompt, not the runtime-pack file, so FILL edits do not invalidate the digest.

## Addendum Log

- 2026-06-06: Opened standalone issue `pr-angle-library` (slug shortened from "pr-angle-library-integration" for the 3-word convention).
- 2026-06-06: Grounding found the master prompt already encodes the angle methodology and contradicts the library's scoring; framework has no installed master prompt; `force_load` cannot reach `browser-core`.
- 2026-06-06: Operator confirmed decomposition (this issue = foundation + merged 04/05; open leaves own their phases) and Option Y (edit merged per-leaf surfaces; no installed master prompt). Built the foundation: library created, three docs relocated, SKILL.md + INDEX.md written, 06s/07s/10p correcting addenda appended. Merged 04/05 reconciliation handed to a separate operator session. State `P-draft`.
- 2026-06-06: Planning synthesis. Both consultants ran the full sequence plus an operator-requested rebuttal-of-rebuttal round and converged with no surviving fork. Merged the decision into this brief: corrected the scorer misframing (criteria-set swap + runtime-supersession instruction, not a scale removal), corrected the generation placement (Steps A–E → `angle-options.md`, not `Dormant Overlay`, decided by the live FILL contracts), added the `INDEX.md` line-21 re-route to the checklist, and recorded the resolved tensions. State stays `P-synth` (synthesis exists; awaiting operator approval to advance to implementation).
- 2026-06-06: Operator clarification folded in as a governing principle — "mold, don't destroy": the library shapes the ChatGPT prompt (never force-loaded), modifying only where the research genuinely conflicts/improves and preserving the master prompt's non-conflicting good content; supersession is scoped to the specific conflicting element, never a blanket override. Added to Constraints, the Decision, and a verification checklist item.
- 2026-06-06: Operator broadened the principle to all current and future PR-prompt work, not just this issue's merged phases. Recorded it durably as the standing reconciliation rule in the library's `INDEX.md` (mold where in conflict, library wins; everything non-contradicting stays as-is; scoped supersession; no `force_load`), so the open leaves (06s/07s/10p) and any future leaf inherit it as the reconciliation contract.
