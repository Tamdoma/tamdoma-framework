# Planning Brief

Parent seed: `issues/P-draft-pr-blueprint-phasing.md`
Series: `issues/pr-blueprint-phasing/`
Phase: `02-chatgpt-prompt-flow`
Issue root: `issues/pr-blueprint-phasing/02-chatgpt-prompt-flow/I-draft-04s-pr-prompt-intake/`

## User Intent Snapshot

Requested change: Plan the phase that loads the current master prompt into ChatGPT Pro Extended, fills variables from client business data, and adapts the prompt so campaign concepts are framed with creative variety instead of all surfacing as "index" articles — while still performing rigorous index/ranking meta-analysis where the data supports it.

Outcome sought: The framework keeps the exact prompt as the base, but routes client context gathering, variable filling, and angle-variety instruction into a durable preflight/intake phase.

Why this matters now: The Good Gene Medical run proved the prompt can work, but the operator had to manually steer it away from crowded generic angles.

Constraints and exclusions: Use `issues/pr-blueprint-phasing/source-pr-prompt.md` as the current prompt snapshot and `.temp/pr-prompt.md` as the live local prompt source. Use `.spec/shared/business/` first, then online research fallback. Do not automate login.

Decision trigger: The plan is ready when the phase can fill prompt variables, preserve the prompt's principles, and add anti-index variety without weakening research rigor.

## Scope

- Define how the blueprint reads `.temp/pr-prompt.md` or the copied source prompt.
- Define how client info is resolved from canonical business truth via the framework's discovery lane.
- Define online lookup fallback when shared business context is incomplete.
- Define the prompt modification: data-led angles should include indexes when appropriate, but also surveys, comparisons, gap analyses, forecasts, calculators, risk maps, local/national contrasts, and original syntheses.
- Define ChatGPT Pro Extended model readiness as part of preflight.

## Non-Goals

- Do not execute ChatGPT in this issue.
- Do not modify `.temp/pr-prompt.md` during planning.
- Do not edit the master prompt body, including its Phase 7 virality scoring weights.
- Do not decide the final campaign angle.

## Deliverables

- Planning contract for prompt intake.
- Variable-fill checklist with per-variable provenance.
- Anti-index variable-block mapping plus a pre-specified, dormant bounded-overlay specification.
- Read-only ChatGPT browser-precondition recipe.
- The intake handoff contract into leaf `05s-pr-angle-checkpoint`.

## Inputs Reviewed

- `issues/pr-blueprint-phasing/source-pr-prompt.md`
- `.temp/pr-prompt.md`
- `.claude/docs/architecture.md`
- `.claude/docs/browser-packs.md`
- `.claude/docs/browser-pack-authoring.md`
- `.claude/skills/_shared/business-data-discovery.md`
- `planning/claude.md`
- `planning/codex.md`

## Findings

- The master prompt at `source-pr-prompt.md` is already a 24-phase, principle-heavy instrument with its own variety machinery — a Phase 5 Campaign Format Menu (twelve formats), a Phase 6 ≥30-concept cross-pollination step, and a Phase 7 weighted virality score — plus a sanctioned steering surface, the `VARIABLES TO FILL IN` block. The intake contract is therefore small and must not bolt a second enforcement system onto the prompt.
- The anti-index goal rides the variable block first (`PREFERRED CAMPAIGN STYLE`, `CONSTRAINTS`, `OPTIONAL EXAMPLES I DISLIKE`); it must not edit the master prompt body. The Phase 7 virality weights are immutable, so anti-index "scoring" resolves to the `CONSTRAINTS` field plus a downstream review at leaf 05, never a weight edit.
- "Anti-index" targets output *framing*, not analytical method. Index/ranking meta-analysis stays a valid, encouraged engine and should still be produced where the data supports it; the requirement is that campaign concepts be framed creatively so they do not all surface as "index"-titled stories. An index-derived dataset can power a concept framed as a risk map, affordability stress test, gap analysis, or forecast.
- Phase 5 lists "The index" first but frames all twelve formats as fit-dependent — "consider the strongest formats," "use these formats where they fit" — with no "prefer/default to the index" directive (verified against `source-pr-prompt.md` this planning round); index leads only by print order. This shows index is *salient*, not that the variable block is *too soft* — which is empirical and is what the dry-run / angle-checkpoint gate measures.
- Business context resolves through the existing `business_data_path` handoff via `.claude/skills/_shared/business-data-discovery.md` (structural Glob/Read, then semantic-search fallback), not a literal `.spec/shared/business/` reader. `.spec/shared/business/` is the canonical value that handoff resolves to in workspace mode (`.claude/docs/architecture.md`). The discovery doc's per-category "zero-hit → proceed without, do not HALT" rule is preserved; the phase HALTs only on unresolved core identity.
- The per-run prompt copy is a workspace run snapshot under `.spec/workspaces/<ws>/browser-automation/runs/<run-id>/`, not a browser "pack" (`.claude/docs/browser-packs.md`). Browser preconditions are read-only canonical ops; login cannot be automated because the v1 pack `{ secret_env }` allowlist is empty (`.claude/docs/browser-pack-authoring.md`), so logged-out state HALTs to the operator.

## Judge Synthesis

Both consultants converged on the same conservative "controlled setup room" shape. Five axes are settled and recorded as decided; one residual fork is resolved as Merged. No fork requires operator escalation — both consultants explicitly authorized the judge to settle the remaining item on evidence.

Settled axes (decided, not re-litigated):

1. The per-run prompt copy is a **run snapshot**, not a "runtime pack."
2. Business data is resolved through the **`business_data_path` discovery lane** (`.claude/skills/_shared/business-data-discovery.md`), with `.spec/shared/business/` as the canonical value that handoff resolves to — not a hard-pinned literal reader (`.claude/docs/architecture.md`).
3. The **`VARIABLES TO FILL IN` block** is the primary anti-index surface.
4. The brief's former "penalize crowded generic story formats in the virality score" is **rewritten as variable-block steering plus a downstream review at leaf 05** — never a Phase 7 weight edit.
5. The **scoped HALT** (core identity only, never per category) plus a **blocked-preflight artifact** on any HALT.

The one residual fork — what licenses the bounded preamble overlay:

- Claude held the overlay should be pre-specified and ready but stay dormant until recorded evidence (a dry run / the angle-checkpoint output) shows the variable block left concepts index-titled by default.
- Codex held the overlay should be available from the start with a written fill-time decision rule, grounded in the already-observed Good Gene Medical drift, to avoid re-living a known failure.

Resolution — **Merged, leaning Claude.** The overlay is fully pre-specified now (Codex's "not hypothetical" requirement) and instantly attachable, so there is no ceremony and no multi-cycle delay (Codex's "don't re-live the failure" concern is answered). But it stays dormant by default and attaches only when recorded evidence shows the variable block insufficient (Claude's evidence gate), because: (a) the Good Gene drift occurred *without* deliberate variable-block steering, so it does not prove the prompt's own sanctioned lever too soft; (b) the variable block is the prompt's sanctioned anti-index surface, and a permanent overlay would be a second enforcement path over one that may already work — the parallel-path smell the host framework's review sequence guards against; (c) leaf `05s-pr-angle-checkpoint` is the existing measurement surface, so the trigger reuses an in-pipeline gate rather than a ceremonial separate run. The trigger is recorded as a written gate in the checklist, not a subjective fill-time judgment.

## Decision

The intake leaf is a controlled-setup phase that:

1. Snapshots the master prompt immutably per run (`.temp/pr-prompt.md` first, deterministic fallback to `source-pr-prompt.md`), with path, sha256, and byte size recorded.
2. Fills the `VARIABLES TO FILL IN` block from `business_data_path` discovery with per-variable provenance and a scoped HALT (core identity only) that emits a resumable blocked-preflight record.
3. Carries anti-index steering through the three variable fields, with a fully pre-specified but dormant bounded overlay gated on recorded evidence.
4. Runs read-only ChatGPT browser preconditions with logged-out HALT and no credential op.
5. Emits the run-folder artifact set as the contract for leaf 05.

No master-prompt-body edits; no Phase 7 weight changes; no bespoke business reader; no browser pack. The phase awaits operator approval to advance to implementation drafting.

## Dependencies

- Consumes the Phase 01 blueprint / artifact / skill contract handoff names (SERIES wave-1 → wave-2 dependency barrier).
- Produces the filled prompt plus precondition evidence consumed by `05s-pr-angle-checkpoint`.

## Detailed Checklist

### Prompt Source Handling

- [ ] Resolve the live prompt source: `.temp/pr-prompt.md` first, deterministic fallback to `issues/pr-blueprint-phasing/source-pr-prompt.md` when `.temp` is absent; record which source was used.
- [ ] Copy the resolved prompt into the workspace run snapshot at `.spec/workspaces/<ws>/browser-automation/runs/<run-id>/source-prompt.md` (a run snapshot, not a browser pack).
- [ ] Record source path, sha256, and byte size; warn when the two known sources disagree.
- [ ] Never mutate the source prompt during a client run.
- [ ] Confirm the prompt's research / data / citation / calculation-gate principles are preserved verbatim (diff the snapshot to prove zero body bytes changed).

### Variable Fill

- [ ] Resolve client context via the `business_data_path` handoff through `.claude/skills/_shared/business-data-discovery.md` (structural Glob/Read, then semantic-search fallback), then client-website research, then public web search.
- [ ] Treat `.spec/shared/business/` as the canonical value the handoff resolves to in workspace mode, not a hard-pinned literal reader.
- [ ] Map resolved truth onto the master prompt's `VARIABLES TO FILL IN` fields.
- [ ] Record per-variable provenance: shared business truth | website research | web search.
- [ ] Do not invent business facts; defer to the prompt's "infer from website and state the assumption" rule for genuinely blank optional fields.
- [ ] Preserve the discovery doc's per-category "zero-hit → proceed without" behavior; do not HALT per category.
- [ ] HALT to the operator only when core identity (name, website, description, industry) is unresolved from all tiers, and write a blocked-preflight record so the run is resumable.

### Anti-Index Variety

- [ ] Encode the diverse format menu (ranking, contrast, trend, risk, affordability, access, gap, forecast, calculator, seasonal, contrarian) into `PREFERRED CAMPAIGN STYLE` so "index" framing is one option among many, not the default.
- [ ] Encode into `CONSTRAINTS` the requirement that concepts be framed across diverse formats so they do not all surface as index-titled stories — while keeping index/ranking analysis available as a method, never penalizing the analysis itself.
- [ ] Encode the overdone, generic *index-titled* angles to avoid into `OPTIONAL EXAMPLES I DISLIKE` — targeting tired "the index" packaging, not the underlying index/ranking analysis.
- [ ] Preserve index/ranking meta-analysis as an encouraged analytical engine; the steering targets *title/framing* diversity, never a reduction in index analysis or data rigor.
- [ ] Do NOT edit the master prompt's Phase 7 virality weights; the brief's former "penalize crowded generic story formats in the virality score" item is replaced by `CONSTRAINTS` steering plus a downstream review criterion at `05s-pr-angle-checkpoint`.
- [ ] Pre-specify the bounded preamble overlay now: a single clearly delimited block carrying one payload — a cross-phase framing-diversity quota (the Phase 6 concept set must span ≥ N format families so concepts are not all framed/titled as indexes; index/ranking analysis stays a permitted method) — that explicitly preserves every calculation, citation, and data-rigor rule in the master prompt.
- [ ] Keep the overlay dormant by default; attach it to `filled-prompt.md` only when recorded evidence (an operator dry run, or the `05s-pr-angle-checkpoint` output) shows variable-block steering left concepts index-titled by default. Never write it back to `.temp/pr-prompt.md` or `source-pr-prompt.md`.
- [ ] Write this overlay trigger into the checklist as a recorded gate, not a fill-time judgment call.
- [ ] Preserve calculation / data rigor even when a concept is framed as something other than an index.

### ChatGPT Browser Preconditions

- [ ] Specify the read-only op sequence: open_tab → navigate `https://chatgpt.com/` → wait_for_selector + snapshot to detect login → login decision → optional Pro/Extended model select where the picker exposes it → capture tab/session metadata. Canonical ops only.
- [ ] Author no credential / login-automation op (the v1 pack `{ secret_env }` allowlist is empty, so any login-bearing pack fails validation).
- [ ] Define logged-out behavior as HALT-to-operator with a blocked-preflight record.
- [ ] Keep the recipe at dry-run stage; defer pack promotion to leaves `11p-pr-browser-core-recording` and `12s-pr-pack-promotion`.

### Handoff And Artifacts

- [ ] Enumerate the run-folder deliverables: `source-prompt.md` (snapshot + hash), the variable-fill provenance ledger, `filled-prompt.md` (master text + filled variables + optional dormant overlay), login-precondition evidence, and a blocked-preflight record when the phase HALTs.
- [ ] State the artifact contract `05s-pr-angle-checkpoint` consumes: the filled prompt plus precondition evidence.

## Acceptance Criteria

- The intake phase fills the `VARIABLES TO FILL IN` block from canonical business truth via the discovery lane, with web fallback and per-variable provenance.
- Framing variety is carried by the variable block with zero bytes of the master prompt body changed; index/ranking meta-analysis remains available as a method, and the bounded overlay is pre-specified and stays dormant unless recorded evidence licenses it.
- The phase HALTs — with a resumable blocked-preflight record — rather than inventing missing core identity or automating login.
- The phase emits the run-folder artifact set so leaf 05 ideation is reproducible.

## Done Means

- `plan.md` is synthesized into one coherent intake contract for implementation.
- Both consultants have written independent positions and owned rebuttal addendums; the one residual fork (the overlay trigger) is resolved as Merged.
- Phase awaits operator approval to advance to implementation drafting (`I-draft`).

## Framework Anchors

### Skills

- `browser-core` global skill, referenced through framework browser docs.
- `.claude/skills/_shared/business-data-discovery.md` — the structural-then-semantic business-data resolution lane the intake consumes.

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/architecture.md`
- `.claude/docs/browser-packs.md`
- `.claude/docs/browser-pack-authoring.md`

### Workflow

- `.claude/workflow/orchestrator.md`

### Principles

- None consulted during the planning grounding pass.

### Root Artifacts

- `issues/pr-blueprint-phasing/source-pr-prompt.md`

## Doc/Code Tensions

- The user says the prompt "has to be `.temp/pr-prompt.md`" while also asking to move it into the issue root. Resolved contract: `.temp/pr-prompt.md` remains the live local prompt source; the issue series preserves the current snapshot at `source-pr-prompt.md`; the future blueprint runtime copies a run snapshot into `.spec/workspaces/seo/...`.
- "runtime pack" → "run snapshot": the brief's "runtime pack" wording implied a `browser-core` pack under `.claude/browser-packs/`, but a per-run prompt copy is a workspace run snapshot under `.spec/workspaces/<ws>/browser-automation/runs/<run-id>/` (`.claude/docs/browser-packs.md`). Corrected.
- `.spec/shared/business/` literal reader → `business_data_path` discovery lane: `.spec/shared/business/` is the canonical root (`.claude/docs/architecture.md`), but the framework consumes it through the `business_data_path` handoff and `.claude/skills/_shared/business-data-discovery.md`, not a hard-pinned literal reader; the per-category no-HALT behavior is preserved.
- "penalize ... in the virality score" → variable-block steering + downstream review: the virality score is Phase 7's fixed weights inside the immutable master prompt body, so anti-index "scoring" resolves to the `CONSTRAINTS` field plus a review criterion at leaf 05, never a weight edit.

## Addendum Log

- 2026-05-27: Materialized prompt-intake leaf.
- 2026-05-29: Synthesized the planning brief. Folded the five converged axes (run-snapshot term, `business_data_path` discovery, variable-block-primary anti-index, virality-score rewrite, scoped HALT plus blocked-preflight artifact) into the decision, and resolved the one residual fork — the bounded-overlay trigger — as Merged (leaning Claude): the overlay is fully pre-specified and instantly attachable but stays dormant until recorded evidence shows the variable block left concepts index-titled by default. Rewrote Findings, added Judge Synthesis / Decision / Dependencies, rewrote the Detailed Checklist, Acceptance Criteria, and Done Means, and recorded the three resolved terminology/path tensions. No master-prompt-body edits and no Phase 7 weight changes. Phase stays `P-synth` awaiting operator approval.
- 2026-05-29: Operator clarified the anti-index intent — "anti-index" means *framing/title* variety, not removing index analysis; rigorous index/ranking meta-analysis should still be produced where the data supports it. Sharpened the User Intent Snapshot, Findings, the Anti-Index Variety checklist, the overlay payload, and Acceptance Criteria to target output framing rather than the index method. No change to consultant positions or to the overlay-trigger decision; phase stays `P-synth` awaiting approval.
