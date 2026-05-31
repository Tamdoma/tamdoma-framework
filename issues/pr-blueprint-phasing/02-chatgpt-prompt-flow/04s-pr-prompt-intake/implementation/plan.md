# Implementation Brief

Parent seed: `issues/P-draft-pr-blueprint-phasing.md`
Series: `issues/pr-blueprint-phasing/`
Phase: `02-chatgpt-prompt-flow`
Issue root: `issues/pr-blueprint-phasing/02-chatgpt-prompt-flow/D-merge-04s-pr-prompt-intake/`

## Inherited Intent Snapshot

Requested change: Implement the approved prompt-intake phase — load the current master prompt for a client run, fill its variable block from client business data, carry anti-index framing (title/framing variety, not removal of index analysis), and confirm ChatGPT readiness — by tightening the existing `data-led-pr-campaign` umbrella contract rather than building a parallel PR runtime.

Execution outcome sought: A run that references the immutable master prompt, fills the `VARIABLES TO FILL IN` block with per-variable provenance, carries anti-index steering through the three sanctioned variable fields (with a dormant, evidence-gated bounded overlay), runs a read-only ChatGPT precondition check, and emits the campaign runtime artifacts leaf `05s-pr-angle-checkpoint` consumes.

Why this implementation matters now: Prompt input quality controls must exist before campaign ideation starts; the Good Gene Medical run proved the prompt works but needed manual steering off crowded index angles.

Constraints and exclusions: Do not edit the master-prompt body, including its Phase 7 virality weights. Do not automate ChatGPT login (the v1 pack `{ secret_env }` allowlist is empty, so this is a hard framework fact, not a preference). Do not invent business facts. Do not author a standalone `pr-*` skill from this leaf (that contract is leaf-`03p`-owned). Do not unilaterally add required runtime artifacts to the leaf-02-owned umbrella schema.

Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The `data-led-pr-campaign` umbrella already owns the artifact home, the `source-prompt.md` / `business-context.md` templates, the `templates/runtime-pack/` directory, and the runtime-artifact-header schema — reuse them; do not fork a parallel placement location.

Execution trigger: Start after this implementation synthesis is approved and the wave-1 → wave-2 barrier is satisfied (the blueprint manifest, artifact contract, and skill contract from leaves `01p`/`02p`/`03p` are accepted) so handoff and artifact names can be bound, not guessed.

## Implementation Scope

- Tighten the `data-led-pr-campaign` umbrella so the `pr-prompt-intake` phase has a concrete, consumable artifact contract: reference the immutable master prompt, normalize the operator request, fill the variable block with provenance, capture login-precondition evidence, and define the leaf-05 handoff.
- Specify the read-only ChatGPT browser precondition check using the connector's canonical op surface only.
- Coordinate the genuinely-new artifacts (`filled-prompt.md`, variable-provenance ledger, `blocked-preflight.md`) with leaf 02 as a schema-versioned addition — do not add them unilaterally.

## Non-Goals

- Do not execute a live ChatGPT campaign in this leaf.
- Do not edit the master-prompt body or its Phase 7 virality weights.
- Do not embed the master-prompt text into the umbrella runtime (the manifest intent is to reference it, not embed it).
- Do not author a new `pr-*` skill, a new browser pack, or a new placement location.
- Do not decide the final campaign angle (leaf 05 owns the first ChatGPT response).
- Do not freeze a new skill id, new handoff names beyond existing blueprint phase names, or new browser-run manifest/log schemas owned by leaf 11.

## Deliverables

- A tightened umbrella artifact contract for `pr-prompt-intake` (README + `templates/runtime-pack/` + blueprint manifest handoff prose), produced through leaf-02 schema coordination where new required artifacts are introduced.
- A master-prompt **reference + digest** mechanism (path, sha256, byte size) that proves the committed master prompt was not mutated by a run — not an embedded copy.
- The variable-fill mapping onto `VARIABLES TO FILL IN` with per-variable provenance, carried through `business-context.md`.
- The anti-index variable-field steering plus the fully pre-specified, dormant, evidence-gated bounded overlay attached to the filled prompt.
- The read-only ChatGPT precondition recipe (canonical connector ops only) with logged-out HALT behavior.
- The leaf-05 handoff contract: the filled prompt plus precondition evidence.

## Implementation Synthesis

Both implementation consultants converged, and the convergence reshapes the inherited planning mechanics. Codex's independent position said: implement by tightening the existing `data-led-pr-campaign` umbrella, keep campaign artifacts in the umbrella's campaign runtime root, and split browser preflight evidence into the browser-automation evidence lane. Claude's independent position reached for a parallel run-snapshot home under `browser-automation/runs/` and a "subroutines on a wave-1 PR skill" shape; Claude's rebuttal then **grounded Codex's umbrella claim against the live checkout, found it correct, and withdrew its own placement and skill-shape framing**. Codex's rebuttal pressed the same placement point. So the one Claude/Codex fork — where campaign artifacts physically live — is resolved **Merged on Codex's split-ownership placement**, with Claude's contract-gating caution carried forward narrowly.

The decisive synthesis work is not the (now-closed) Claude/Codex fork but **three umbrella-contract reconciliations** that the rebuttal grounding surfaced — and these correct three mechanics the approved planning decision got wrong against the live host contract. The corrections preserve the planning **intent** (immutable prompt, anti-index framing variety, reproducible artifacts) while fixing the **mechanism** to match the umbrella the framework actually ships.

Settled (folded into the execution structure, not re-litigated):

1. **Artifact home — Merged (Codex).** Campaign artifacts live in the umbrella's campaign runtime root `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/`; ChatGPT tab/session/login-preflight evidence lives under `.spec/workspaces/seo/browser-automation/runs/<browser_run_id>/` and is *referenced* from the campaign artifacts. The planning decision's `browser-automation/runs/` home for the prompt/context artifacts is corrected.
2. **"Runtime pack" is the umbrella's own term.** `templates/runtime-pack/` and the README "Runtime Pack" section are live host vocabulary. The planning brief's "run snapshot / it implied a browser pack" re-term was itself a misread; reuse the umbrella's term.
3. **Filenames are not invented.** `source-prompt.md` and `business-context.md` are accepted leaf-02 templates, not inventions; the leaf-02 deliverable is materialized and at `D-merge` even though its issue-tracking folder is absent from this worktree.
4. **Skill home is leaf-`03p`-owned.** The manifest currently runs `pr-prompt-intake` as `browser-core`. Whether a dedicated `pr-*` skill exists is a leaf-`03p` decision; this leaf specifies the execution shape and binds to the accepted skill contract at integration. The skill-shape decomposition stays a sound organizing idea but is not a leaf-04 decision.
5. **Business-data lane, anti-index variable steering, dormant overlay, scoped HALT, no-credential browser check** — all inherited from the approved planning decision unchanged.

Reconciliation A — **`source-prompt.md` is a normalization artifact, not a verbatim snapshot; the master prompt is referenced, not embedded.** The umbrella's `source-prompt.md` template is a structured operator-request capture (frontmatter + Operator Request / Explicit Constraints / Handoff Notes), and the manifest's `pr-prompt-intake` intent is to "reference the source prompt as future umbrella input without embedding it, then normalize the campaign brief." The planning decision's "snapshot the master prompt into `source-prompt.md` with a zero-body-diff sha256 gate" conflated two different artifacts. Resolution: the master prompt (the committed 24-phase instrument at `issues/pr-blueprint-phasing/source-pr-prompt.md`) is **referenced** by path + sha256 + byte size; the immutability gate proves the *committed master file* is byte-identical before and after a run, rather than diffing a copy. The umbrella's `source-prompt.md` carries the normalized operator request; the filled core identity and optional context ride `business-context.md`.

Reconciliation B — **the filled prompt and the three new artifacts are a leaf-02-coordinated schema addition, not a unilateral leaf-04 add.** The *filled* master prompt that is actually pasted into ChatGPT has no home in the accepted contract, and `filled-prompt.md`, the variable-provenance ledger, and `blocked-preflight.md` are not in the umbrella's required runtime-pack table and have no template. The README makes the schema version a migration boundary: field/path/required-artifact changes require a version bump plus a migration note in the owning issue. Codex's "add the missing templates / update the README" is the right *mechanism*, but it must run *through* that migration boundary in coordination with leaf 02 (and leaf 03 for any skill binding). Resolution: leaf 04 specifies the execution shape and the exact contents of these artifacts now, but the new artifact names/schema additions are bound through a leaf-02 schema-version bump + migration note at integration — not frozen or silently extended here.

Reconciliation C — **the browser op vocabulary must be the connector's canonical surface.** `browser-default.md` fixes the connector op surface as `list_tabs, open_tab, navigate, click, click_xy, type, eval, snapshot, screenshot, html, network, stop, render_html, capture_creative` — which excludes `wait_for_selector` and `select_option`, ops both the planning recipe and Claude's independent Step 6 named. Resolution: login detection is `snapshot` (plus `eval`/`html`); model-picker interaction is `click` / `click_xy`. Canonical ops only; no credential op; logged-out → HALT with a blocked-preflight record; kept at the dry-run tier with pack promotion deferred to leaves `11p` / `12s`.

No fork requires operator escalation: each reconciliation is decided by the live host contract (the umbrella README, the blueprint manifest intent, the runtime-pack templates, and the connector op surface), and no live Claude/Codex disagreement remains where neither side wins on evidence. The phase awaits operator approval because approving this brief also ratifies the three corrections to the approved planning brief's *mechanics* (its intent is unchanged).

## Ordered Execution Structure

1. **Confirm the wave-1 barrier and bind names at integration.** Before freezing any handoff or artifact name, confirm the blueprint manifest (`01p`), the artifact contract (`02p`, at `D-merge`), and the skill contract (`03p`) are accepted and readable. Bind the owning skill id, handoff names, and any new artifact names to those accepted contracts; until then treat them as contract-gated placeholders.
2. **Reference the master prompt; do not embed it.** Resolve the live prompt source — `.temp/pr-prompt.md` when present, deterministic fallback to the committed `issues/pr-blueprint-phasing/source-pr-prompt.md` (`.temp` is absent in this checkout today). Record which source was used, its path, sha256, and byte size as a reference in the campaign runtime artifact. Never mutate the source during a run; warn (newline-normalized) when the two known sources disagree.
3. **Normalize the operator request into `source-prompt.md`.** Populate the umbrella's `source-prompt.md` template (Operator Request / Explicit Constraints / Handoff Notes) plus its required runtime-artifact-header frontmatter. This is the normalized brief capture, not a verbatim copy of the master prompt.
4. **Resolve client context through the discovery lane into `business-context.md`.** Consume `business_data_path` via `.claude/skills/_shared/business-data-discovery.md` (structural Glob/Read, then semantic-search fallback), then client-website research, then public web search. Record per-variable provenance tagged with the supplying tier. Preserve the discovery doc's per-category "zero-hit → proceed without" behavior; HALT to the operator only when *core identity* (name, website, description, industry) is unresolved from every tier, emitting a resumable blocked record.
5. **Fill the variable block; carry anti-index framing there.** Map resolved truth onto the master prompt's `VARIABLES TO FILL IN` block and carry framing variety through the three sanctioned fields: `PREFERRED CAMPAIGN STYLE` (seed the diverse format menu so "index" is one option among many), `CONSTRAINTS` (require framing diversity while keeping index/ranking analysis available as a method), `OPTIONAL EXAMPLES I DISLIKE` (name overdone *index-titled* packaging, not the analysis). Preserve index/ranking meta-analysis as an encouraged engine. Change zero bytes of the master-prompt body, including Phase 7 weights.
6. **Pre-specify the dormant bounded overlay; keep it dormant.** Author the overlay's exact delimited shape and single payload (a cross-phase framing-diversity quota: the Phase 6 concept set spans ≥ N format families; index/ranking analysis stays permitted) with an explicit clause preserving every calculation, citation, and data-rigor rule. Attach it to the filled-prompt artifact only when recorded evidence (an operator dry run, or the `05s-pr-angle-checkpoint` output) shows variable-block steering left concepts index-titled by default. Never write it back to `.temp/pr-prompt.md` or `source-pr-prompt.md`. Encode the trigger as a recorded gate, not a fill-time judgment.
7. **Run the read-only ChatGPT precondition check (canonical ops only).** `open_tab` → `navigate https://chatgpt.com/` → `snapshot` (plus `eval`/`html`) to detect login → login decision → optional Pro/Extended model pick via `click` / `click_xy` where the picker exposes it → capture tab/session metadata into the browser-automation run evidence lane, referenced from the campaign artifact. Author no credential op (empty `{ secret_env }` allowlist). Logged-out → HALT-to-operator with a blocked-preflight record. Keep it at the dry-run tier; defer pack/recipe promotion to leaves `11p` / `12s`.
8. **Emit the campaign runtime artifact set as the leaf-05 contract.** The master-prompt reference + digest, the normalized `source-prompt.md`, the filled `business-context.md` with provenance, the filled prompt (master text + filled variables + optional dormant overlay), the variable-provenance ledger, login-precondition evidence (referenced), and a blocked-preflight record on any HALT. State the contract leaf `05s-pr-angle-checkpoint` consumes: the filled prompt plus precondition evidence. Bind the genuinely-new artifact names through leaf-02 schema coordination at integration.

## Risks

- **Schema-boundary violation (high).** Adding `filled-prompt.md`, the provenance ledger, or `blocked-preflight.md` directly to the leaf-02-owned umbrella without a version bump + migration note forks the accepted contract. Mitigation: route the new artifacts through a leaf-02 schema-version bump and migration note at integration; specify their contents now, bind their names then.
- **Stale seed brief steering the executor (high).** The pre-synthesis `implementation/plan.md` said "runtime pack" (as if a browser pack), literal `.spec/shared/business/`, a single anti-index clause, a `browser-automation/runs/` home, and `wait_for_selector`/`select_option`. An executor following it verbatim re-opens every closed tension. Mitigation: this synthesized brief is the execution contract; the executor follows it, not the seed.
- **Re-embedding the master prompt (high).** Treating the umbrella's `source-prompt.md` as a verbatim master-prompt snapshot contradicts the manifest's "reference without embedding" intent and the template's normalization shape. Mitigation: reference the committed master file by path + digest; keep `source-prompt.md` as the normalized capture; run the byte-identity gate against the committed file.
- **Non-existent browser ops (medium).** `wait_for_selector` / `select_option` are not on the connector surface; a recipe naming them fails the canonical-ops contract. Mitigation: login via `snapshot`/`eval`/`html`, model-picker via `click`/`click_xy`.
- **Premature skill authoring (medium).** No `pr-*` skill exists; the manifest runs the phase as `browser-core`, and the skill contract is leaf-`03p`-owned. Mitigation: specify the execution shape; bind the owning skill at integration; author no standalone skill here.
- **Login-state detection is DOM-fragile (medium).** `chatgpt.com` markup churn breaks snapshot-based login checks. Mitigation: read-only snapshot + operator HALT, kept at dry-run tier so drift cannot break a promoted global pack.
- **Sparse `business_data_path` in Direct mode (low).** The business folder may be empty. Mitigation: zero-hit → proceed-without; scoped HALT only on unresolved core identity.

## Regression Checklist

- [x] The committed `issues/pr-blueprint-phasing/source-pr-prompt.md` is byte-identical before and after a run; the master-prompt body (incl. Phase 7 weights) is unchanged in the filled prompt.
- [x] `.temp/pr-prompt.md` is never overwritten by a run.
- [x] The umbrella's `source-prompt.md` carries the normalized operator request, not an embedded verbatim master prompt.
- [x] Per-variable provenance is complete: every filled variable is tagged with its supplying tier.
- [x] The HALT path (unresolved core identity or logged-out ChatGPT) writes a resumable blocked-preflight record.
- [x] The browser recipe validates as canonical-ops-only: no `{ secret_env }`, no `wait_for_selector`/`select_option`, none of the banned DSL keys (`if`/`when`/`loop`/`retry`/`wait`/`assert`).
- [x] Any new required runtime artifact carries a leaf-02 schema-version bump + migration note; no unilateral schema change. (Implementation fix, 2026-05-30: Path A defers required-artifact binding; the leaf-04 pass keeps the templates but removes the README's runtime-pack artifact-set version bump, migration note, required-artifact entries, and `04s` ownership row.)
- [ ] Placeholder-absence scan passes over runtime outputs while templates stay exempt as templates.
- [x] `bun run framework:verify` passes after the change.

## Review Addendum

- Last review date: 2026-05-30
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex
- Addendum authored by: Codex
- Issue state: D-merge-04s-pr-prompt-intake
- Summary: Re-check after the Path A repair found no required fixes. The early schema-binding deviation is removed, the prompt-intake templates remain specified-but-not-yet-required for leaf-02 coordination, and verification passes.

### Fix Checklist

- [x] No required fixes. Prior Path A repair verified: the umbrella README no longer carries the `1.1.0` schema row, migration note, required-artifact rows, blocked-preflight required paragraph, or `04s` ownership row.
- [x] Verification passed on 2026-05-30: `bun run framework:verify`, targeted README residue scan, banned browser op/DSL scan, master-prompt diff, and `git --no-pager diff --check`.

Confirmed clean (no action needed): Reconciliation A (reference-not-embed + `source-prompt.md` normalization); Reconciliation C (canonical-ops-only read-only browser precondition, no credential op, logged-out HALT); no master-prompt body edit; no standalone `pr-*` skill, browser pack, or alternate placement root; anti-index framing carried through the three sanctioned variable fields with index/ranking analysis preserved; reference-index umbrella row updated.

## Rollout Notes

This phase is safe to implement before the final deliverable leaves because it only prepares prompt-reference, normalized-brief, and client-context artifacts plus a read-only precondition check; it executes no live campaign. The one cross-leaf dependency is the leaf-02 schema coordination for the new artifacts — sequence that coordination before binding artifact names at integration.

## Done Means

- The `data-led-pr-campaign` umbrella names the prompt-intake artifacts, schema migration note, prompt-reference behavior, variable provenance, blocked-preflight behavior, and browser-evidence lane required by this leaf.
- The blueprint handoff prose carries `pr-prompt-intake -> pr-angle-review` inputs without adding a standalone `pr-*` skill, browser pack, credential flow, alternate browser lane, or master-prompt body edit.
- QA and check-issue have checked the implemented contract and the issue root has advanced to `D-merge` for merge.

## Framework Anchors

### Skills

- `browser-core` global skill — the manifest's current browser lane for `pr-prompt-intake`.
- `.claude/skills/_shared/business-data-discovery.md` — the structural-then-semantic business-data resolution lane the intake consumes.

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/architecture.md`
- `.claude/docs/browser-default.md`
- `.claude/docs/browser-packs.md`
- `.claude/docs/browser-pack-authoring.md`

### Workflow

- `.claude/workflow/orchestrator.md`
- `.claude/workflow/skill-shape-contract.md`

### Principles

- `.claude/skills/_principles/principles-test.md` — severity-ordered, evidence-backed contract review.
- `.claude/skills/_principles/principles-meta.md` — framework consistency and minimal surface-area review.

### Root Artifacts

- `issues/pr-blueprint-phasing/source-pr-prompt.md` — the committed master-prompt snapshot the run references.
- `.claude/workspaces/seo/data-led-pr-campaign/README.md` — the leaf-02 umbrella contract (campaign runtime root, runtime-pack required artifacts, schema migration boundary).
- `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/source-prompt.md`, `.../business-context.md` — the accepted artifact templates this leaf reuses.
- `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` — the blueprint manifest (`pr-prompt-intake` reference-without-embedding intent, handoff contracts, `browser-core` lane).

## Doc/Code Tensions

- **`source-prompt.md` snapshot-vs-normalization.** The approved planning decision treats `source-prompt.md` as a byte-for-byte master-prompt snapshot with a zero-body-diff gate; the live umbrella template and the blueprint manifest treat it as a normalized operator-request capture referenced without embedding. Resolved in this brief: reference the committed master prompt by path + digest; keep `source-prompt.md` as the normalized capture.
- **New artifacts exceed the accepted contract.** `filled-prompt.md`, the variable-provenance ledger, and `blocked-preflight.md` are absent from the umbrella's required runtime-pack table; the README makes the schema version a migration boundary. Resolved: coordinate them as a leaf-02 schema-version bump + migration note, not a unilateral add.
- **Connector op surface.** The planning recipe and Claude's independent position named `wait_for_selector` / `select_option`, which are not on the connector surface in `browser-default.md`. Resolved: login via `snapshot`/`eval`/`html`, model-picker via `click`/`click_xy`.
- **"Runtime pack" term.** The planning brief's Doc/Code tension re-termed "runtime pack" → "run snapshot (implied a browser pack)"; the umbrella ships a literal `templates/runtime-pack/` and a README "Runtime Pack" section, so "runtime pack" is correct host vocabulary and the re-term was itself a misread. Resolved: use the umbrella's term.
- **Artifact home.** The planning decision placed the prompt/context artifacts under `.spec/workspaces/<ws>/browser-automation/runs/<run-id>/`; the umbrella's campaign runtime root is `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/`, with browser evidence referenced from there. Resolved: split ownership per the umbrella.

## Addendum Log

- 2026-05-27: Implementation brief seeded.
- 2026-05-29: Synthesized the implementation brief. Resolved the one Claude/Codex fork (artifact placement) Merged on Codex's umbrella split-ownership, after Claude's rebuttal grounded Codex's umbrella claim against the live checkout and withdrew its own `browser-automation/runs/` placement and wave-1-PR-skill framing. Folded the convergence into the execution structure and recorded three umbrella-contract reconciliations that correct the approved planning mechanics while preserving its intent: (A) `source-prompt.md` is a normalization artifact, so the master prompt is referenced (path + sha256 + byte size) not embedded, and the byte-identity gate runs against the committed master file; (B) `filled-prompt.md` / provenance ledger / `blocked-preflight.md` are a leaf-02 schema-versioned addition (version bump + migration note), not a unilateral leaf-04 add; (C) the browser recipe uses the connector's canonical op surface (`snapshot`/`eval`/`html` for login, `click`/`click_xy` for the model picker), dropping `wait_for_selector`/`select_option`. Also corrected the planning "run snapshot" re-term (the umbrella's own term is "runtime pack") and the `browser-automation/runs/` artifact home (campaign runtime root, with browser evidence referenced). Rewrote Inherited Intent, Scope, Non-Goals, Deliverables, Ordered Execution Structure, Risks, Regression Checklist, Rollout Notes, Done Means, Framework Anchors, and Doc/Code Tensions. No master-prompt-body edits; no Phase 7 weight changes. Phase advances to `I-synth` awaiting operator approval; the leaf-02 schema-coordination dependency is recorded.
- 2026-05-29: QA reviewer pass completed. No blocking findings across contract compliance, missed files, regressions, overscope, verification gaps, duplication, or naming/placement drift. Left the runtime-output placeholder scan item unchecked because no runtime outputs exist in this implementation pass.
- 2026-05-29: Implementation completed and issue root advanced to `C-ready` for independent check-issue review.
- 2026-05-29: Codex review addendum authored by Codex using Codex (GPT-5). No required fixes found; issue advanced to `D-merge` for merge.
- 2026-05-29: Independent check-issue review by Claude (Opus 4.8), concurrent with Codex's pass. One medium finding overrides Codex's D-merge: the new runtime artifacts' schema additions were bound into the leaf-02-owned umbrella README (version bump 1.1.0 + required-table entries + migration note) inside leaf 04's pass, rather than specified-now / bound-at-integration through leaf-02 coordination per Reconciliation B, Risk #1, the Inherited-Intent constraints, and Rollout Notes; the umbrella's "migration note in the owning issue" rule is also unmet. Reconciliations A and C, no-body-edit, no-new-skill/pack/placement, anti-index steering, and the reference-index update all verified clean; `bun run framework:verify` passes (exit 0). Issue rewound `D-merge -> C-fix` in both checkouts (intermediate rename kept staged) so the finding can be addressed before re-check.
- 2026-05-30: Implementation fix chose Path A from the Review Addendum: kept the three prompt-intake runtime-pack templates, removed the umbrella README's early `Runtime pack artifact set 1.1.0` row, migration note, `filled-prompt.md` / `variable-provenance.md` required-artifact rows, blocked-preflight required paragraph, and `04s` ownership row. The artifacts remain specified-but-not-yet-required for leaf-02 coordination at integration.
- 2026-05-30: QA reviewer pass found no contract issue in the Path A fix. It requested checklist bookkeeping for the passed `framework:verify` rerun and staging the live fix files before final handoff.
- 2026-05-30: Implementation repair completed and issue root advanced to `C-ready` for independent check-issue review.
- 2026-05-30: Codex check-issue review by Codex using GPT-5 Codex found no required fixes after the Path A repair. Verified the README residue scan, banned browser op/DSL scan, master-prompt diff, `git --no-pager diff --check`, and `bun run framework:verify`; issue advanced to `D-merge` for merge.
