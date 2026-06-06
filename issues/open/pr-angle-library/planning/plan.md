# Planning Brief

Issue root: `issues/open/pr-angle-library/`
Type: standalone framework issue (not a series leaf)
Related series: `issues/open/pr-blueprint-phasing/` — the open leaves (06s/07s/10p) reconcile their own phases against the reference library in their own planning; this issue does not edit them (a correcting addendum was appended to each so they don't proceed on the superseded `force_load` premise).

## User Intent Snapshot

- **Requested change:** Build a research-backed reference library from the three operator PR-angle docs, and reconcile the existing `data-led-pr-campaign` angle methodology with that research into the best possible prompt. On conflict, the research library takes precedence (it is grounded in real research). The work is split across the issues that own each prompt phase; the phases owned by already-merged leaves (04/05) are modified directly in the framework.
- **Outcome sought:** One reconciled, research-backed angle methodology in the prompt surfaces (no second, contradictory system), plus a durable reference library recording the research provenance.
- **Why this matters now:** The angle methodology is duplicated and contradictory — the master prompt already encodes generation/scoring/selection/pitch (Phases 4–8, 20), and the operator's research disagrees with it (e.g. 15-criterion weighted 1–5 score vs a ≥80 gate). Reconciling, research-wins, gives one correct prompt and keeps the research as provenance.
- **Constraints and exclusions:** Zero-writers contract holds (no PR-domain authoring skill). `browser-core` stays the only browser lane. No client-specific facts in framework surfaces. No second scoring system / formula menu. No `force_load`/runtime library-injection (the research is baked into the prompt; and `browser-core` is unreachable by injection anyway). Edit only the merged per-leaf surfaces (Option Y) — do not install a separate master prompt; do not edit open leaves' design.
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

- Reconcile the merged angle phases into the `05s` runtime-pack surfaces (Option Y), library precedence:
  - Phase 5 Campaign Format Menu ⟵ formulas F01–F25 + high-probability formulas → `angle-options.md` + `filled-prompt.md` overlay.
  - Phase 6 Generate Concepts ⟵ extraction algorithm Steps A–E + human-unit conversion → `filled-prompt.md` `Dormant Overlay`.
  - Phase 7 Score the Ideas ⟵ scoring matrix (≥80 gate) + kill rules + scorecard → `angle-options.md` scoring scaffold (remove the contradictory 15-criterion scale).
  - Phase 8 Choose Winner ⟵ present-to-operator rules → `selected-angle.md`.
- Keep example headlines/data generic; no client-specific facts.
- Keep `schemas/filled-prompt.schema.json` valid (the `prompt_snapshot` digest references the operator-supplied master prompt at runtime; overlay edits must not break the schema).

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

1. **Reconcile, don't add a parallel system.** Phases 4–8/20 already cover the docs' ground and the scoring scales contradict; merge into one prompt, research wins.
2. **No `force_load`.** The research is baked into the prompt surfaces, not injected; the prior 06s/07s/10p plan to `force_load` onto `browser-core` is invalid (browser-core is outside the skill registry) and superseded.
3. **No installed master prompt.** The runtime references the operator's master prompt by snapshot digest; reconciliation lands on the merged runtime-pack surfaces (Option Y), not a new prompt file.
4. **Per-phase reconciliation map** — see `INDEX.md`.

## Detailed Checklist

### Foundation (done)
- [x] Create `_shared/libraries/digital-pr-angles/` and relocate the three docs (`git mv`).
- [x] Write `SKILL.md` (reference library; not runtime-injected).
- [x] Write `INDEX.md` provenance map.
- [x] Append correcting addenda to 06s/07s/10p (force_load superseded; library relocated; reconcile-into-prompt direction).
- [x] Finalize this planning brief with locked decisions.

### Merged 04/05 reconciliation (next session)
- [ ] Reconcile Phase 5 (format menu ⟵ F01–F25) into `angle-options.md` + `filled-prompt.md` overlay.
- [ ] Reconcile Phase 6 (generation ⟵ extraction A–E + human-unit) into `filled-prompt.md` `Dormant Overlay`.
- [ ] Reconcile Phase 7 (scoring ⟵ ≥80 matrix + kill rules) into `angle-options.md`; remove the 15-criterion scale.
- [ ] Reconcile Phase 8 (selection ⟵ present-to-operator) into `selected-angle.md`.
- [ ] Record each override in `INDEX.md` / the implementation plan.

### Verification (next session)
- [ ] `bun issues/.scripts/lifecycle.ts --audit-bridge` green.
- [ ] `schemas/filled-prompt.schema.json` still valid.
- [ ] No second scoring system / formula menu remains; no client-specific data.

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

- **Two contradictory angle methodologies (reconciled by this issue).** Master prompt Phases 5/7 vs the library formula menu/scoring; scales conflict. Resolution: reconcile into the merged surfaces, library precedence; record overrides in `INDEX.md`.
- **`force_load` onto `browser-core` invalid (superseded).** browser-core is outside the registry; library-injection cannot reach it. Resolution: bake research into prompt surfaces; library is reference only.
- **No installed master prompt.** Reconciliation lands on the merged runtime-pack surfaces (Option Y).

## Addendum Log

- 2026-06-06: Opened standalone issue `pr-angle-library` (slug shortened from "pr-angle-library-integration" for the 3-word convention).
- 2026-06-06: Grounding found the master prompt already encodes the angle methodology and contradicts the library's scoring; framework has no installed master prompt; `force_load` cannot reach `browser-core`.
- 2026-06-06: Operator confirmed decomposition (this issue = foundation + merged 04/05; open leaves own their phases) and Option Y (edit merged per-leaf surfaces; no installed master prompt). Built the foundation: library created, three docs relocated, SKILL.md + INDEX.md written, 06s/07s/10p correcting addenda appended. Merged 04/05 reconciliation handed to a separate operator session. State `P-draft`.
