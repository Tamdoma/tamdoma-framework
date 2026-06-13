# Planning Brief

Parent seed: `issues/pr-blueprint-phasing.md`
Series: `issues/pr-blueprint-phasing/`
Phase: `04-browser-recording`
Issue root: `issues/pr-blueprint-phasing/04-browser-recording/11p-pr-browser-core-recording/`

## User Intent Snapshot

Requested change: Define how the framework records browser-core actions during the ChatGPT PR-generation workflow — run manifest, run log, no-stop safety invariant, and output-extraction evidence.

Outcome sought: Every PR run leaves a schema-valid run manifest and a human-readable run log under the workspace `browser-automation/runs/<run-id>/` folder, ties its recorded outputs to the final hard deliverables, and proves the no-stop safety rule was honored.

Why this matters now: The operator explicitly corrected that the workflow must keep watching long-running ChatGPT responses and must never interrupt them; the only live run to date hit that exact hazard and had to recover.

Constraints and exclusions: Drive the run through the `connectors/browser-automation` lane (browser-core engine beneath it); never Claude-in-Chrome MCP. Do not automate ChatGPT login. Do not interrupt active ChatGPT generation. Keep credentials and full private transcripts out of recorded files. This is a contract leaf — bind to existing primitives, do not build a writer or invent a manifest format.

Decision trigger: The plan is ready when implementation can record an exploratory dry run under the `seo` workspace, conform it to the existing manifest schema, and tie it to the final phase-deliverable paths.

## Scope

- Define the run-recording residency: `.spec/workspaces/seo/browser-automation/runs/<run-id>/` holding `manifest.json`, `log.md`, and `artifacts/`.
- Bind `manifest.json` to the existing `.claude/schemas/browser-run-manifest.schema.yaml` and specify the PR-specific `inputs` and `outputs` objects the schema leaves open.
- Specify the `log.md` shape with a required no-stop attestation.
- Author the canonical no-stop invariant text and bind its enforcement to existing blueprint machinery.
- Define output-extraction evidence that references the durable PR deliverables under `seo/deliverables/pr/`.
- Keep credentials and full transcript content out of all recorded files.

## Non-Goals

- Do not create a global browser pack or project recipe in this leaf (owned by `12s-pr-pack-promotion`).
- Do not author a run-manifest writer or capture subroutine; manifests stay agent-authored (deferred per `.claude/docs/browser-project-overlays.md`).
- Do not automate ChatGPT login.
- Do not store full private ChatGPT transcripts; reference prompt/response content by provenance path only.
- Do not re-author the pack-promotion ladder, signoffs, or deprecation policy.

## Deliverables

- **Browser run manifest path + schema contract** — residency path plus binding to `browser-run-manifest.schema.yaml`, with the PR `inputs`/`outputs` substructures specified.
- **Browser run log contract** — `log.md` sections plus the required no-stop attestation.
- **No-stop invariant text** — canonical wording that disambiguates the two "stops" and names every interrupt action, with its reuse home and enforcement binding.
- **Output-extraction evidence contract** — the `outputs` key floor that ties recorded evidence to the durable phase deliverables.

## Inputs Reviewed

- Both consultant independent positions, both rebuttal addendums, and Claude's round-2 rebuttal-of-rebuttal (`planning/claude.md`, `planning/codex.md`).
- `.claude/schemas/browser-run-manifest.schema.yaml`, `.claude/schemas/operator-invariant.schema.yaml`.
- `.claude/docs/browser-default.md`, `.claude/docs/browser-project-overlays.md`, `.claude/docs/browser-packs.md`, `.claude/docs/architecture.md`.
- `.claude/skills/_shared/subroutines/connectors/browser-automation.md` (connector op vocabulary v3.0.0).
- `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` (the host blueprint this phase belongs to).
- The live dry run `.spec/workspaces/website/browser-automation/runs/2026-05-27-goodgene-pr-codex/{manifest.json,log.md}`.
- Parent seed browser evidence summary.

## Findings

- **The run-manifest contract already exists as a machine-checkable schema.** `.claude/schemas/browser-run-manifest.schema.yaml` requires `workspace`, `phase`, `ops`, `inputs`, `outputs`, `started_at`, `ended_at`; makes `pack_id`/`recipe_id` optional; and forbids orchestration keys (`if`/`when`/`loop`/`retry`/`wait`/`assert`). The residency tree in `.claude/docs/browser-project-overlays.md` matches it.
- **A live, schema-valid prior run already exists** and is the exact PR ChatGPT run the parent seed cites. It is the worked example to standardize, not a format to replace.
- **`plan.md`'s old field list diverged from the schema.** `blueprint` and a top-level `target URL` are not schema fields; blueprint identity belongs in `phase`, the ChatGPT URL in `inputs.chatgpt_target`.
- **The two "stops" are different hazards.** The browser-core `stop` op ends a per-tab daemon (detaches observation); it does not click ChatGPT's "Stop generating" control. The hazard that fired in the live run was interrupting generation, not the daemon op.
- **The lane is the connector, the engine is browser-core.** `.claude/docs/browser-default.md` makes Tier-1 `connectors/browser-automation` the default and lists raw browser-core calls as a forbidden alternative; the blueprint's QA constraint confirms the "Tier-1 `connectors/browser-automation` entrypoint to the `browser-core` engine" framing.
- **The richer op vocabulary lives in the connector subroutine**, not the lean installed browser-core SKILL table — including `wait_for_selector` (a clean non-destructive completion primitive) and `press_key` (so Escape is an interrupt action that must be named in the no-stop list).
- **The workspace is `seo`, pinned by the blueprint.** `data-led-pr-campaign.md` is `workspace_scope: named` / `workspace_package: seo`, with Constraint 6 pinning evidence under `.spec/workspaces/seo/` and hard outputs under `seo/deliverables/pr/`. The historical `website` run carried a `workspace_selection_note` only because it ran off-blueprint with no active sentinel.
- **The blueprint already owns the evidence-presence gate.** Recording phase contract `PCC-DLPR-013` (`data-led-pr-campaign-recording-final-review-barrier`, `enforced_by: deterministic-deliverable-verification`, `blocks_at_target: pr-final-review`) plus handoff `PCC-DLPR-009` already make recorded evidence a blocking precondition of final review — a more native home than a new operator-invariant file.

## Judge Synthesis

Both consultants converged that this is a **thin contract leaf**: the framework already owns every primitive, and the work is to bind the PR run to them, not to build anything. The one-round rebuttal plus the operator-requested deeper round resolved all four live forks, each on codebase evidence rather than authorship:

1. **Lane.** Claude's independent position said "browser-core is the only lane"; Codex grounded that framework browser work routes through Tier-1 `connectors/browser-automation` with raw browser-core forbidden. Claude conceded; the blueprint confirms. Merged: drive through the connector, record the browser-core canonical ops beneath it. The recorded `ops` are unchanged either way.
2. **`outputs` shape.** Claude proposed reusing the live run's `outputs` verbatim; Codex objected that the schema leaves `outputs` open and "verbatim" freezes one campaign's payload. Claude conceded a required-key floor with conditional campaign keys. Merged: a fixed floor plus campaign-conditional keys; the live run is a sample/fixture, not a mandate.
3. **No-stop enforcement home.** Claude proposed a new workspace `INV-N.md` operator invariant; Codex called that optional hardening that risks pulling runtime state into a contract leaf. Reading the blueprint surfaced `PCC-DLPR-013`, an existing barrier that already gates recorded evidence into final review. Merged: canonical no-stop text in the phase contract, attestation in the log, evidence-presence on the existing barrier; `INV-N.md` optional only.
4. **Workspace.** Claude flagged `seo` as a hardcode to replace with runtime active-workspace resolution; Codex kept `seo`. The blueprint settles it: this is a named-scope blueprint bound to `seo`. Claude retracted. Merged: `workspace = seo`, with the manifest recording the resolution provenance (named-scope → `workspace_package`) so the contract stays reusable for floating-scope blueprints.

No fork remains that needs the operator's call; the merged path follows directly from the schema, the browser-default tiers, and the host blueprint.

## Decision

Author this leaf as a **bind-and-specialize contract** over existing primitives:

- **Run residency:** `.spec/workspaces/seo/browser-automation/runs/<run-id>/` with `manifest.json`, `log.md`, `artifacts/` (`.claude/docs/browser-project-overlays.md`). No PR-specific format.
- **Manifest:** conforms to `.claude/schemas/browser-run-manifest.schema.yaml`. Top-level `workspace=seo` (provenance: blueprint `workspace_package`), `phase` carries blueprint/phase identity, `ops`, `inputs`, `outputs`, `started_at`, `ended_at`; `pack_id`/`recipe_id` = `null` for the exploratory dry run. No top-level `blueprint` or `target URL`.
- **`inputs`:** `chatgpt_target` (ChatGPT URL), `model_selection`, `prompt_source` (provenance path only — never embedded prompt text), client/campaign reference fields, and `workspace_selection_note` only when no active sentinel resolves (not expected under this named blueprint).
- **`outputs` floor (required):** `status`, `conversation_url` (when available), `materialized_files` (durable `seo/deliverables/pr/` paths), a `quality_check`/verification summary, `notes`. **Conditional:** `selected_campaign`, `shortlist[]` when `pr-angle-review` produced them.
- **`ops` entries:** record the real op name, target, and selector for each step; no forbidden control-flow keys; reference prompt/response content by `inputs.prompt_source`, never literal `type` text.
- **Run log:** `log.md` free-form (operator constraints, actions, checkpoints, completion, verification) with a **required no-stop attestation** (whether generation was interrupted and, if so, how it was recovered).
- **No-stop invariant text (canonical):** *"While a ChatGPT response is generating, never interrupt the stream — do not click ChatGPT's Stop-generating control, press Escape in the compose box, navigate/reload/close the tab, or submit a new message that cancels the in-flight response. Observe generation state with `wait_for_selector`/`snapshot`/`html`/`eval` polling only. Do not run the browser-core `stop` operation on the watched tab's daemon until the run is complete; `stop` ends observation and recording even though it does not halt ChatGPT. If the response stalls, type a resume instruction only after active generation has ceased, and keep watching."*
- **No-stop home + enforcement:** canonical text lives in the blueprint/phase contract for the ChatGPT-driving phases; the log attests it; evidence-presence rides the existing `PCC-DLPR-013` deterministic-deliverable-verification barrier into `pr-final-review`. A workspace `INV-N.md` (`.claude/schemas/operator-invariant.schema.yaml`) is optional hardening only, deferrable to integration.
- **Promotion boundary:** record dry-run exit evidence (one green run + a note that `ops` reduce to canonical browser-core ops); reference, do not re-author, the promotion ladder owned by `12s-pr-pack-promotion`.
- **No writer built:** manifests are agent-authored during the run.

Status: synthesized, awaiting operator approval to begin implementation planning.

## Dependencies

- **Upstream:** the `data-led-pr-campaign` blueprint pins the workspace (`seo`), the deliverable root (`seo/deliverables/pr/`), and the recording-phase contracts (`PCC-DLPR-009`, `PCC-DLPR-013`). This leaf inherits those; it does not set them.
- **Sibling `12s-pr-pack-promotion`:** consumes this leaf's dry-run evidence to decide recipe/pack promotion. Keep the two `files_disjoint` by referencing the ladder, not re-authoring it.
- **Sibling `13s-pr-blueprint-integration`:** consumes the recorded evidence at final review.

## Detailed Checklist

### Manifest contract
- [ ] State residency `.spec/workspaces/seo/browser-automation/runs/<run-id>/manifest.json`, validating against `.claude/schemas/browser-run-manifest.schema.yaml`.
- [ ] Require top-level `workspace=seo` with recorded resolution provenance (named-scope blueprint `workspace_package`); reserve `workspace_selection_note` for the floating-scope fallback.
- [ ] Map blueprint/phase identity → `phase`; ChatGPT URL → `inputs.chatgpt_target`. Forbid top-level `blueprint` and `target URL`.
- [ ] Set `pack_id`/`recipe_id` = `null` for the exploratory dry run.
- [ ] Specify the PR `inputs` object: `chatgpt_target`, `model_selection`, `prompt_source` (provenance path only), client/campaign reference fields, optional `workspace_selection_note`.
- [ ] Specify the PR `outputs` floor: `status`, `conversation_url` (when available), `materialized_files` (durable `seo/deliverables/pr/` paths), `quality_check`/verification summary, `notes`; mark `selected_campaign`/`shortlist[]` campaign-conditional.
- [ ] Require each `ops` entry to record real op name + target + selector, with no `if`/`when`/`loop`/`retry`/`wait`/`assert` keys.
- [ ] Record explicitly that no manifest writer is built (deferred per `browser-project-overlays.md`).

### Run log contract
- [ ] Define `log.md` sections: operator constraints, actions recorded, checkpoint/awaiting-selection, completion, verification notes.
- [ ] Require the no-stop attestation: whether generation was interrupted and how it was recovered.

### No-stop invariant
- [ ] Author the canonical invariant text with the four-way interrupt enumeration (Stop control, Escape via `press_key`, navigate/reload/close, canceling submit) plus the daemon-`stop` clause.
- [ ] Locate the canonical text in the blueprint/phase contract for the ChatGPT-driving phases.
- [ ] Bind evidence-presence enforcement to the existing `PCC-DLPR-013` barrier (+ `PCC-DLPR-009` handoff); name `INV-N.md` as optional hardening only.
- [ ] Prefer `wait_for_selector` as the non-destructive completion primitive over raw `eval` polling where available.

### Workspace + deliverable paths
- [ ] Require evidence under `.spec/workspaces/seo/browser-automation/runs/<run-id>/` and `outputs.materialized_files` resolving to durable `seo/deliverables/pr/` paths (not `.temp/`).

### Scope boundary
- [ ] Record dry-run exit evidence (one green run + canonical-ops-reduction note); reference but do not re-author the `12s` promotion ladder.

### Evidence hygiene
- [ ] Keep credentials and secrets out of `manifest.json`, `log.md`, screenshots, snapshots, and artifacts.
- [ ] Reference prompt/response content by `inputs.prompt_source`; do not store full transcript text.
- [ ] Bound `artifacts/` to purposeful evidence (model/state confirmation, completion state, extraction, materialization).

### Acceptance / regression
- [ ] A completed run leaves a schema-valid `manifest.json` + `log.md` under `.spec/workspaces/seo/browser-automation/runs/<run-id>/`.
- [ ] `outputs.materialized_files` resolve to real `seo/deliverables/pr/` deliverables.
- [ ] The no-stop invariant text is unambiguous about UI-interrupt vs daemon-`stop` and names Escape.
- [ ] The run is driven through `connectors/browser-automation` (no Claude-in-Chrome MCP, no raw browser-core).
- [ ] The contract does not duplicate `12s` promotion criteria.

## Acceptance Criteria

- A completed PR run leaves a schema-valid `manifest.json` and a `log.md` under `.spec/workspaces/seo/browser-automation/runs/<run-id>/`, with `artifacts/` for purposeful evidence.
- The manifest's `outputs.materialized_files` reference the durable PR deliverables under `seo/deliverables/pr/`.
- The no-stop invariant text exists in canonical form, disambiguates the daemon `stop` op from interrupting generation, and enumerates every interrupt action including Escape.
- The recorded `ops` use canonical browser-core operations through the connector lane, with content referenced by provenance path and no forbidden control-flow keys.
- Recorded evidence is gated into final review by the existing `PCC-DLPR-013` barrier; no new mandatory invariant machinery is required.
- The contract references the `12s` promotion ladder without re-authoring it.

## Done Means

Planning defines the run residency, the schema-bound manifest with PR-specific `inputs`/`outputs`, the run-log shape with a no-stop attestation, the canonical no-stop text and its enforcement via the existing blueprint barrier, and the durable deliverable-path linkage — all by binding to existing primitives, with promotion deferred to `12s`.

## Grounding Anchors

- `.claude/schemas/browser-run-manifest.schema.yaml`
- `.claude/schemas/operator-invariant.schema.yaml`
- `.claude/docs/browser-default.md`
- `.claude/docs/browser-project-overlays.md`
- `.claude/docs/browser-packs.md`
- `.claude/docs/architecture.md`
- `.claude/skills/_shared/subroutines/connectors/browser-automation.md`
- `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`
- `.spec/workspaces/website/browser-automation/runs/2026-05-27-goodgene-pr-codex/manifest.json`
- `.spec/workspaces/website/browser-automation/runs/2026-05-27-goodgene-pr-codex/log.md`
- `~/.claude/skills/browser-core/SKILL.md`

## Doc/Code Tensions

- **Browser-core op-list drift (diverged → resolved).** The richer ops (`wait_for_selector`, `press_key`, `scroll`, `upload_file`, `back`, `reload`, `select_option`, `set_geolocation`, `render_pdf`) live in `.claude/skills/_shared/subroutines/connectors/browser-automation.md` v3.0.0 but not in the installed `~/.claude/skills/browser-core/SKILL.md` lean table nor in `browser-default.md`'s canonical 14-op list. Resolution: treat the connector subroutine as the authoritative op vocabulary, since it is the lane.
- **Lane-vs-engine vocabulary (resolved).** "browser-core" names the engine; `connectors/browser-automation` is the lane. `data-led-pr-campaign.md` lists phase `skill: browser-core` while its QA constraint routes through the "Tier-1 `connectors/browser-automation` entrypoint to the `browser-core` engine" — consistent once engine and lane are distinguished.
- **Workspace `seo` vs historical `website` (resolved).** The named-scope blueprint pins `seo`; the `website` run's `workspace_selection_note` was an off-blueprint floating-scope fallback, not evidence the contract should resolve at runtime for this blueprint. For the SEO data-led PR blueprint the workspace is `seo`, with `workspace_selection_note` reserved for genuine fallback.
- **`stop` ambiguity (resolved).** The browser-core `stop` op ends a per-tab daemon and is distinct from interrupting ChatGPT generation; the canonical invariant text names both.
- The browser-pack flat-ops contract supports reusable recipes, but this workflow has checkpoints and branching, so it records exploratory dry runs first and defers any pack promotion to `12s`.

## Addendum Log

- 2026-05-27: Materialized browser-core-recording leaf.
- 2026-06-13: Captured second-round grounding tensions on browser operation vocabulary and active-workspace evidence paths.
- 2026-06-13: Claude and Codex independent planning positions written; one rebuttal round each, plus an operator-requested round-2 rebuttal-of-rebuttal.
- 2026-06-13: Planning synthesis. Merged both positions and all rebuttal rounds into one bind-and-specialize contract. Resolved four forks on codebase evidence: connector lane (not raw browser-core), `outputs` required-floor (not verbatim), no-stop enforcement on the existing `PCC-DLPR-013` barrier (INV-N.md optional), and `workspace=seo` pinned by the named-scope blueprint. No fork escalated; awaiting operator approval to begin implementation planning.
