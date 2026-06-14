# Planning Brief

Parent seed: `issues/pr-blueprint-phasing.md`
Series: `issues/pr-blueprint-phasing/`
Phase: `04-browser-recording`
Issue root: `issues/pr-blueprint-phasing/04-browser-recording/12s-pr-pack-promotion/`

## User Intent Snapshot

Requested change: Plan how PR browser actions may become recipes or browser packs according to the framework's existing promotion mechanism, without forcing unstable ChatGPT branching into a flat pack.

Outcome sought: A promotion path that maps the PR workflow onto the framework's existing four-stage ladder (exploratory dry run -> project recipe -> candidate pack -> verified pack) and promotes only the stable, flat, reusable slice.

Why this matters now: The operator asked to record browser actions and packs, but ChatGPT workflows mix dynamic responses, long-running waits, and operator checkpoints that the flat-ops pack contract forbids.

Constraints and exclusions: Do not create a pack in this leaf. Do not promote a single successful run directly to a verified pack. Do not add conditionals or loops to pack manifests. Do not include credentials or automate ChatGPT login. Do not bypass browser-core. Do not use Claude-in-Chrome MCP for this browser workflow.

Decision trigger: The plan is ready when implementation can classify every PR browser operation as record-only/skill-local, project-recipe candidate, or blocked, and knows the exit gates a future candidate pack must pass.

## Scope

- Bind the PR browser-promotion decision to the existing four-stage ladder (`.claude/docs/browser-packs.md`) and the reviewer signoff bar (`.claude/docs/browser-pack-review.md`) by citation, not by restating them as new PR rules.
- Classify every PR workflow browser operation into exactly one of three buckets: pack-eligible seam, skill-local/run-evidence, or blocked.
- Specify the eligible seam's stability gates as future-tense exit conditions for a later candidate-pack promotion.
- Define a recipe-first staging path and a promotion ledger that records the current ladder stage of each recorded run.

## Non-Goals

- Do not create a browser pack in this leaf.
- Do not add conditionals, loops, or other DSL keys to any manifest.
- Do not promote a single successful run directly to a verified pack.
- Do not automate or store ChatGPT login/credentials in any recipe, pack, override, log, or run manifest.
- Do not duplicate the ladder stages or the default review counts as new PR-specific prose.

## Deliverables

- A PR-seam promotion decision: a classification table plus future-tense stability gates, bound to the live host docs by citation.
- Recipe-candidate boundaries (the eligible preflight seam) and the explicit blocked surface (login/credentials).
- A promotion-ledger field contract for the recording leaf's run evidence, reusing ladder-stage names and the pack `status:` enum.

## Inputs Reviewed

- `.claude/docs/browser-packs.md` (four-stage ladder)
- `.claude/docs/browser-pack-authoring.md` (flat-ops authoring rules, `select_option` native-only, `{ secret_env }`)
- `.claude/docs/browser-pack-review.md` (signoff bar, default counts, credential boundary)
- `.claude/docs/browser-project-overlays.md` (recipe->pack promotion mechanics)
- `.claude/schemas/browser-pack.schema.yaml` (flat-ops contract, `status:` enum, credential shape)
- `.claude/schemas/browser-recipe.schema.yaml` (recipe omits `id`/`version`; same op contract)
- `.claude/schemas/browser-run-manifest.schema.yaml` (run-manifest field contract)
- `.claude/skills/_shared/subroutines/invoke/browser-pack.md` (`pack_id`/`op_index` failure-context contract)
- `issues/pr-blueprint-phasing.md` (parent seed, artifact context)
- `issues/pr-blueprint-phasing/source-pr-prompt.md` (workflow evidence, artifact context)

## Findings

- The framework already ships the exact ladder this leaf is asked to decide: exploratory dry run -> project recipe -> candidate pack -> verified pack, with home directories and machine-checkable exit gates (`.claude/docs/browser-packs.md`). The correct output is a mapping/classification decision, not a new set of criteria.
- The load-bearing rule is the flat-ops contract: a pack's `ops:` list forbids `if`, `when`, `loop`, `retry`, `wait`, and `assert`; it is deliberately non-Turing-complete (`.claude/schemas/browser-pack.schema.yaml`). The PR ChatGPT workflow is built largely from those forbidden shapes (angle-approval checkpoint, research-QA approve/revise/block fork, no-stop monitoring of a long response, format-dependent output extraction), so none of that may enter a pack.
- The only deterministic, pack-eligible seam is the ChatGPT preflight: `open_tab` -> `navigate` -> logged-in probe via `snapshot`/`eval` -> optional model-select `click` -> capture conversation URL/page state.
- That seam is not promotion-ready in this checkout, for three concrete reasons:
  - No repeat-run evidence exists. The sibling recording leaf `11p-pr-browser-core-recording` is not materialized here (only `12s` exists under `04-browser-recording/`), and a candidate pack requires repeat-run evidence (`.claude/docs/browser-pack-review.md`).
  - The model-select step does not reduce cleanly to a canonical op. ChatGPT's model picker is a custom div dropdown, and the `select_option` canonical op only drives native `<select>` elements (`.claude/docs/browser-pack-authoring.md`), so it collapses to a `click` on a brittle, frequently-changing selector.
  - The logged-in *probe* is eligible, but the *act of logging in* is forbidden: the operator constraint bars automating ChatGPT login, and the only credential-binding shape `{ secret_env }` is validator-rejected until an allowlist entry ships (`.claude/docs/browser-pack-review.md`, `.claude/schemas/browser-pack.schema.yaml`).
- A project recipe is the right first home for a stable seam: `browser-recipe.schema.yaml` forbids `id`/`version` and reuses the pack op contract, and promotion to a global pack is the mechanical add-`id`/add-`version`/strip-workspace-defaults/re-validate step (`.claude/docs/browser-project-overlays.md`).
- The run-manifest has no promotion field. `.claude/schemas/browser-run-manifest.schema.yaml` requires `workspace`, `phase`, `ops`, `inputs`, `outputs`, `started_at`, `ended_at`; allows optional `pack_id`/`recipe_id`; and carries the same forbidden DSL keys. A machine-readable `promotion_status` field would be a schema change, not a free line.

## Judge Synthesis

Both consultants converged on the load-bearing decision after two rebuttal rounds: no pack in this leaf, record/dry-run first, the only eligible slice is the ChatGPT preflight, that slice starts as a workspace project recipe before any global pack, and "never promote" is rejected because the framework already ships a promotion ladder this issue is meant to use responsibly. The synthesis adopts the strongest specifics from each side:

- From Claude: the explicit three-bucket classification with a distinct **blocked** bucket that separates the eligible logged-in *probe* from the forbidden *act of logging in*; the `11p`-missing dependency flag forcing future-tense gates; and the cite-not-copy (DRY) discipline so the leaf does not become a second source of truth for the ladder or the review counts.
- From Codex: the concrete promotion-ledger field set (stable setup actions / dynamic actions / excluded actions with blocked reason / current confidence stage) as the ledger spine; the `pack_id`/`op_index` invocation-contract preservation note (a pack expands `ops` sequentially and bubbles the underlying browser-core failure rather than reinterpreting model behavior, `.claude/skills/_shared/subroutines/invoke/browser-pack.md`); and the direct recipe-schema anchor for the `id`/`version`-omitting recipe shape.
- Resolved jointly: the promotion signal lives as a ledger/notes block whose **values reuse the existing ladder-stage names and the pack `status:` enum** (`candidate`/`verified`/`deprecated`); it does not invent a new vocabulary, and it does not collapse the two vocabularies into one. Ladder stages (exploratory dry run, project recipe, candidate pack, verified global pack) describe where a run sits; the `status:` enum is a pack trust signal that only applies to a real `pack.yaml` after a global pack exists. A dry run is never `status: candidate`. Any machine-readable run-manifest field is flagged as a `.claude/schemas/browser-run-manifest.schema.yaml` change for implementation scope, not a planning assumption.

No residual decision fork remains for the operator.

## Decision

The leaf decides: **recipe-eligible seam now, candidate pack later under the existing review bar, branching workflow never.** Concretely:

1. **Bind by citation, do not copy.** Promotion follows the four-stage ladder (`.claude/docs/browser-packs.md`) and the signoff bar with starting defaults of two reruns, one non-author signoff, one live smoke, one soak (`.claude/docs/browser-pack-review.md`). The leaf cites these; it does not restate them as PR-specific rules.
2. **Classify every PR browser operation** into the three buckets below by the flat-ops contract.
3. **Specify the eligible seam's stability gates** as future-tense exit conditions a later candidate-pack promotion must pass, and record that none are met in this checkout.
4. **Stage recipe-first.** The eligible seam lands as a workspace-local project recipe before any global pack.
5. **Record a promotion ledger** per run, reusing ladder-stage names and the pack `status:` enum; flag any structured run-manifest field as a schema change.

### Classification (the deciding rule: flat-ops forbids `if`/`when`/`loop`/`retry`/`wait`/`assert`)

| Bucket | Operations | Why |
| --- | --- | --- |
| **Pack-eligible seam** | `open_tab` -> `navigate` to the ChatGPT URL -> `snapshot`/`eval` logged-in probe -> (optional) model-select `click` -> `snapshot`/`eval` conversation-URL/page-state capture | Deterministic, reduces to canonical ops, no checkpoint or branching |
| **Skill-local / run-evidence** | Prompt assembly, submission with the no-stop invariant, long-response monitoring, the angle checkpoint, the research-QA approve/revise/block gate, format-dependent output extraction | Requires control flow, waiting, or operator judgment the flat-ops contract forbids; never becomes a pack |
| **Blocked** | Any login/credential step | Operator constraint bars automating ChatGPT login; `{ secret_env }` is validator-rejected until an allowlist entry ships. The logged-in *probe* is eligible; the *act of logging in* is not |

## Dependencies

- Sequential after `11p-pr-browser-core-recording`, which is **not materialized in this checkout**. The promotion ledger and stability gates are a contract `11p`'s run evidence must satisfy; this leaf specifies them but cannot exercise them until `11p` produces run manifests.

## Detailed Checklist

### Bind to the existing ladder (no duplication)

- [ ] Reference the four-stage ladder in `.claude/docs/browser-packs.md` by citation; do not restate its stages as new PR rules.
- [ ] Reference the signoff bar and default counts (2 reruns, 1 non-author signoff, 1 smoke, 1 soak) from `.claude/docs/browser-pack-review.md` by citation.
- [ ] Reuse the pack `status:` enum (`candidate`/`verified`/`deprecated`) and the ladder-stage names; introduce no new status vocabulary (`.claude/schemas/browser-pack.schema.yaml`).
- [ ] Keep the two vocabularies separate: ladder stage describes a run's confidence; `status:` is a `pack.yaml` trust signal that exists only after a global pack exists. A dry run is never `status: candidate`.

### Classify every PR browser operation

- [ ] Pack-eligible seam: `open_tab` -> `navigate` -> logged-in `snapshot`/`eval` probe -> optional model-select `click` -> conversation-URL/page-state capture.
- [ ] Skill-local / run-evidence: prompt assembly, no-stop submission, long-response monitoring, angle checkpoint, research-QA approve/revise/block, format-dependent extraction.
- [ ] Blocked: any login/credential step (operator constraint + empty `{ secret_env }` allowlist). Keep the eligible logged-in probe separate from the forbidden act of logging in.
- [ ] State the deciding rule once: flat-ops forbids `if/when/loop/retry/wait/assert`, so anything needing control flow or an operator checkpoint cannot be a pack.

### Specify the eligible seam's stability gates (future-tense)

- [ ] Selectors survive at least the default two repeat runs (`.claude/docs/browser-pack-review.md`).
- [ ] Inputs are typed and secret-free.
- [ ] Conversation-URL capture is deterministic across runs.
- [ ] Non-author signoff plus one live smoke recorded in `pack.md` `## Signoffs`.
- [ ] Treat model-select as the optional, brittle node: include it only if its selector reduces to a stable canonical `click` across repeated runs; otherwise drop it and keep open/navigate/logged-in-probe/state-capture as the stable core.
- [ ] Record explicitly that none of these gates are met in this checkout yet.

### Promotion ledger (run-evidence contract for `11p`)

- [ ] Ledger fields: stable setup actions, dynamic/non-pack actions, excluded actions with blocked reason, current confidence stage (named by ladder stage).
- [ ] The ledger records the current ladder stage in prose; it does not pretend a dry run has `status: candidate`.
- [ ] Any machine-readable run-manifest promotion field is flagged as a `.claude/schemas/browser-run-manifest.schema.yaml` change (implementation scope), not assumed available.

### Stage as recipe before pack

- [ ] Define the seam's project-recipe home under `.spec/workspaces/<ws>/browser-automation/recipes/<recipe-id>/`; the recipe omits `id`/`version` (`.claude/schemas/browser-recipe.schema.yaml`).
- [ ] Note the mechanical recipe->pack promotion steps (add `id`, add `version`, strip workspace defaults, re-validate) from `.claude/docs/browser-project-overlays.md`.

### Verification and preservation

- [ ] Acceptance: promotion criteria distinguish dry-run evidence, project recipe, candidate pack, and verified pack.
- [ ] Preservation: browser-core stays the runtime primitive; the pack layer never becomes a second orchestrator (`.claude/docs/browser-packs.md`).
- [ ] Preservation: pack invocation bubbles the underlying browser-core failure with `pack_id` and `op_index` rather than reinterpreting model behavior (`.claude/skills/_shared/subroutines/invoke/browser-pack.md`).
- [ ] Preservation: no dynamic ChatGPT branching is forced into a flat pack.
- [ ] Flag the missing sibling `11p-pr-browser-core-recording` so the sequential dependency is not silently assumed satisfied.

## Acceptance Criteria

- Promotion criteria distinguish dry-run evidence, project recipe, candidate pack, and verified pack.
- Every PR browser operation is classified as pack-eligible seam, skill-local/run-evidence, or blocked.
- No dynamic ChatGPT branching is forced into a flat browser pack.
- The eligible seam's stability gates are written as future-tense exit conditions, and the checkout's unmet state is recorded.
- The promotion ledger reuses ladder-stage names and the pack `status:` enum; no new status vocabulary is introduced.
- Browser-core remains the runtime primitive.

## Done Means

- Planning defines the recipe and pack promotion boundaries as a classification decision bound to the live host docs, with the eligible seam, its future-tense gates, the blocked surface, and the promotion ledger specified, and the missing `11p` dependency flagged.

## Grounding Anchors

- `.claude/docs/browser-packs.md`
- `.claude/docs/browser-pack-authoring.md`
- `.claude/docs/browser-pack-review.md`
- `.claude/docs/browser-project-overlays.md`
- `.claude/docs/browser-pack-candidates.md`
- `.claude/schemas/browser-pack.schema.yaml`
- `.claude/schemas/browser-recipe.schema.yaml`
- `.claude/schemas/browser-run-manifest.schema.yaml`
- `.claude/skills/_shared/subroutines/invoke/browser-pack.md`
- `.claude/workflow/orchestrator.md`
- `issues/config.yaml`
- `issues/pr-blueprint-phasing.md` (parent seed, artifact context)
- `issues/pr-blueprint-phasing/source-pr-prompt.md` (workflow evidence, artifact context)

## Doc/Code Tensions

- The sibling recording leaf `11p-pr-browser-core-recording` is not materialized in this checkout - only `12s-pr-pack-promotion` exists under `04-browser-recording/`. This leaf is sequential after `11p`'s recording evidence, so the promotion gates can be specified but not exercised. Resolved contract: write the gates as future-tense exit conditions and treat the ledger as a contract `11p` must satisfy, rather than assuming a populated run surface exists.
- The seed's "Select Pro/Extended thinking" recipe-candidate step does not reduce cleanly to a canonical op: ChatGPT's model picker is a custom div dropdown, while `select_option` only drives native `<select>` elements (`.claude/docs/browser-pack-authoring.md`). Resolved contract: it collapses to a brittle `click` and is the optional, droppable node of the seam, expected to sit at `candidate` indefinitely.
- The run-manifest schema (`.claude/schemas/browser-run-manifest.schema.yaml`) defines no `promotion_status` field: required = `workspace`/`phase`/`ops`/`inputs`/`outputs`/`started_at`/`ended_at`, optional = `pack_id`/`recipe_id`, forbidden = `if/when/loop/retry/wait/assert`. Resolved contract: the promotion signal is a ledger/notes block reusing ladder-stage names and the pack `status:` enum; any machine-readable run-manifest field is a flagged schema change for implementation, not a planning assumption.
- Ladder-stage vocabulary and the pack `status:` enum are distinct and must not be collapsed: ladder stages (exploratory dry run / project recipe / candidate pack / verified global pack) describe a run's confidence; the `status:` enum (`candidate`/`verified`/`deprecated`) is a `pack.yaml` trust signal that exists only after a global pack exists.
- Minor schema/prose drift: `.claude/schemas/browser-pack.schema.yaml` lists 28 ops including reserved `block_request`/`intercept_request`, while `.claude/docs/browser-pack-authoring.md` prose says "26 browser-core operations." The reserved interception ops are validator-rejected, so this does not change the eligible seam; cite the schema as authoritative for pack-manifest requirements.

## Addendum Log

- 2026-05-27: Materialized pack-promotion leaf.
- 2026-06-14: Planning synthesis. Merged both consultant positions (high convergence after two rebuttal rounds) into one decision brief: recipe-eligible preflight seam now, candidate pack later under the existing review bar, branching workflow never. Adopted Claude's explicit blocked-login bucket and `11p`-missing dependency flag, Codex's promotion-ledger fields and `pack_id`/`op_index` invocation-contract note, and the jointly-resolved run-manifest correction (promotion signal as a ledger reusing ladder-stage names + pack `status:` enum; structured field flagged as schema scope). No operator decision fork remains. State stays `P-synth` pending approval to begin implementation planning.
