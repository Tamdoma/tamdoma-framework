# Implementation Brief

## Inherited Intent Snapshot

Requested change: Implement the approved planning decision — record whether PR browser operations are eligible for project-recipe or future candidate-pack promotion — as a contract edit to the existing PR browser-recording surface.

Execution outcome sought: The PR browser-recording evidence contract requires a promotion ledger: each run classifies its recorded operations (pack-eligible seam / skill-local-run-evidence / blocked-login), names the current ladder stage, and states the future-tense gates a later candidate pack must pass.

Why this implementation matters now: Browser evidence should mature into reusable automation only when stable, and the recording leaf `11p` needs a defined contract to satisfy when it produces run evidence.

Constraints and exclusions: Do not create a global pack. Do not create a project-recipe file (no repeat-run evidence exists). Do not add a top-level `promotion_status` manifest field. Do not add a new `outputs` member key. Do not edit the run-manifest schema or validator. Do not add control-flow DSL to any manifest. Do not include credentials or automate ChatGPT login. Do not bypass browser-core. Do not use Claude-in-Chrome MCP.

Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. This leaf is a documentation/contract edit, not a code or schema change.

Execution trigger: Start after the implementation plan is approved execution-ready.

## Implementation Scope

The single buildable deliverable is a contract edit to the PR blueprint's browser-recording evidence section. Concretely, edit `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` `## Browser Run Recording Evidence` so the run-evidence contract requires a promotion ledger, expressed inside surfaces the live run-manifest validator already allows. An optional one-line backlog breadcrumb in `.claude/docs/browser-pack-candidates.md` may echo the eligible seam, but it is not the source of truth and may be dropped.

## Non-Goals

- No global pack; no `.claude/browser-packs/<id>/` directory or `pack.yaml`.
- No project-recipe file under `.spec/workspaces/**/browser-automation/recipes/` (no repeat-run evidence exists in this checkout).
- No top-level `promotion_status` key in any manifest (the run-manifest validator rejects unknown top-level keys).
- No new enumerated `outputs` member key (e.g. no `outputs.promotion_ledger` sibling); the ledger rides inside the existing `outputs.notes` member.
- No edit to `.claude/schemas/browser-run-manifest.schema.yaml` or `.claude/hooks/infrastructure/run-manifest-validator.ts`.
- No `browser_packs:` frontmatter entry in the blueprint.
- No control-flow DSL (`if`/`when`/`loop`/`retry`/`wait`/`assert`) in any manifest example.
- No credentials, account state, or login automation in any field.

## Deliverables

1. Edited `## Browser Run Recording Evidence` prose in `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` that makes the promotion ledger a normative, future-tense requirement of the run-evidence contract.
2. Edited synthetic `manifest.json` example in that section: `outputs.notes` enriched to carry the promotion-ledger content, with top-level keys unchanged.
3. New `## Promotion notes` section in the synthetic `log.md` skeleton in that section, carrying the three-bucket classification and the current ladder stage.
4. (Optional) A single "Spec only" `chatgpt-pr-preflight` echo line in `.claude/docs/browser-pack-candidates.md`, explicitly marked as a backlog breadcrumb, not the contract.

## Judge Synthesis

Both implementation consultants converged after one rebuttal round; no operator decision fork remains. The single divergence was surface choice, and it resolved cleanly:

- **Agreed guardrails (both sides, load-bearing).** No new run-manifest writer or capture subroutine is implemented here; none has shipped. A top-level `promotion_status` key is impossible — `.claude/hooks/infrastructure/run-manifest-validator.ts` rejects any key outside its nine-key `ALLOWED_RUN_KEYS` allowlist, and `.claude/schemas/browser-run-manifest.schema.yaml` has no such field. No pack, no recipe file, no `browser_packs:` entry, no schema/validator edit.
- **Resolved surface choice — blueprint, not candidates inventory.** Claude's independent position routed the deliverable to `.claude/docs/browser-pack-candidates.md`; Codex routed it to the PR blueprint's recording contract. Claude's own rebuttal conceded Codex's surface is better grounded: `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` already owns the `pr-browser-core-recording` evidence contract (required `manifest.json` keys, `outputs.notes`, synthetic `log.md` skeleton, no-stop attestation), and its **Constraint #4 names `12s-pr-pack-promotion` verbatim** as the owner of the promotion note in that manifest. The blueprint is the pre-declared, precise home; the candidates entry is an optional echo.
- **Resolved "Blocked" framing — buildable now.** Claude's independent position marked the run-evidence slice `Status: Blocked` (no writer, `11p` unmaterialized). Codex's rebuttal rejected that, and Claude's rebuttal conceded: the validator only requires `outputs` to be an object, and the blueprint's synthetic manifest already carries `outputs.notes`, so the ledger is a buildable documentation edit today. Only *exercising* the ledger in a live run waits on `11p`; authoring the contract does not. The slice is therefore NOT marked Blocked.
- **Resolved serialization — inside `outputs.notes`.** Codex's main direction floated either `outputs.notes` or a new nested `outputs.promotion_ledger` object; both sides' fallback (Codex's Simpler Alternative, Claude's refinement) preferred `outputs.notes`, because a new sibling key expands the blueprint's enumerated `outputs` set (`status`/`materialized_files`/`quality_check`/`notes`/`conversation_url`) while enriching the existing `notes` member does not. Merged decision: the ledger rides inside `outputs.notes` — no new outputs member, no top-level field.
- **Resolved normative placement.** The three-bucket classification and the future-tense gates are normative and belong in the `## Browser Run Recording Evidence` prose contract; the `## Promotion notes` log section and the enriched `outputs.notes` show the illustrated shape. The classification is not left only in a synthetic skeleton.

## Ordered Execution Structure

1. **Read the live recording contract.** Re-read `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` `## Browser Run Recording Evidence` (the prose contract, the synthetic `manifest.json`, and the synthetic `log.md` skeleton) and Constraint #4. Confirm the current `outputs` member set and that `outputs.notes` is present.
2. **Add the normative promotion-ledger requirement to the prose contract.** In `## Browser Run Recording Evidence`, state that each run's evidence must record a promotion ledger with: stable setup actions (the pack-eligible seam), dynamic/non-pack actions (skill-local/run-evidence), excluded actions with blocked reason (login/credentials), and the current ladder stage named in prose. State the future-tense stability gates a later candidate-pack promotion must pass (selectors survive the default two repeat runs; typed secret-free inputs; deterministic conversation-URL capture; non-author signoff + one live smoke). State explicitly that none are met until `11p-pr-browser-core-recording` produces repeat-run evidence. Keep ladder-stage vocabulary (exploratory dry run / project recipe / candidate pack / verified pack) separate from the pack `status:` enum (`candidate`/`verified`/`deprecated`), which applies only to a real `pack.yaml`: a dry run is never `status: candidate`.
3. **Enrich `outputs.notes` in the synthetic `manifest.json`.** Carry the promotion-ledger content inside the existing `outputs.notes` member (preserving the existing provenance note). Keep all top-level keys within the validator allowlist; add no new `outputs` member key; add no `promotion_status`. Recommended form: a small structured sub-object under `notes` (current ladder stage, eligible seam, dynamic exclusions, blocked-login reason, unmet gates); prose under `notes` is an acceptable lower-structure alternative. Either way it stays schema-valid because the validator only requires `outputs` to be an object.
4. **Add `## Promotion notes` to the synthetic `log.md` skeleton.** Classify the recorded PR browser actions into the three buckets: pack-eligible seam (`open_tab` -> `navigate` -> logged-in `snapshot`/`eval` probe -> optional model-select `click` -> conversation-URL/page-state capture), skill-local/run-evidence (prompt assembly, no-stop submission, long-response monitoring, angle checkpoint, research-QA approve/revise/block, format-dependent extraction), and blocked (any login/credential step). Note the current ladder stage is exploratory dry run and the model-select node is optional and selector-brittle.
5. **(Optional) Echo the eligible seam in the candidates inventory.** If a global backlog breadcrumb is wanted, add one "Spec only" `chatgpt-pr-preflight` line to `.claude/docs/browser-pack-candidates.md` matching the existing entry shape, explicitly marked as a forward-planning echo, not the contract. Skip without loss if minimal-diff is preferred.
6. **Verify and check for accidental artifacts.** Run `bun run framework:verify`. Confirm the synthetic manifest still validates (top-level keys within the allowlist) and the blueprint passes drift/section checks. Grep the leaf to confirm no `.claude/browser-packs/**` and no `.spec/workspaces/**/browser-automation/recipes/**` artifact was created.

## Regression Checklist

- [x] Pack promotion remains evidence-based; gates are future-tense and recorded as unmet in this checkout.
- [x] Dynamic ChatGPT logic (branching, checkpoints, monitoring, extraction) stays out of any manifest; the flat-op contract (`op` + optional `with`) is preserved in every example.
- [x] No secrets, account state, or login automation appear in any recipe, pack, override, log, or manifest field.
- [x] Browser-core remains the runtime primitive; the pack layer is not turned into a second orchestrator.
- [x] The run-manifest validator and schema are untouched; the synthetic manifest's top-level keys stay within `ALLOWED_RUN_KEYS`.
- [x] No new `outputs` member key; the ledger lives inside `outputs.notes`.
- [x] The no-stop attestation and the existing browser-core connector lane in the blueprint are preserved.
- [x] Ladder-stage vocabulary and the pack `status:` enum stay separate.

## Rollout Notes

This leaf authors the contract `11p-pr-browser-core-recording` must satisfy; it does not exercise it. When `11p` materializes and produces real run manifests, those runs populate the `outputs.notes` ledger and the `log.md` `## Promotion notes` section per this contract. A later issue may promote the eligible seam to a workspace project recipe once repeat-run evidence accrues, and only then to a candidate pack under the existing review bar (2 reruns, 1 non-author signoff, 1 live smoke, 1 soak). No machine-readable run-manifest promotion field exists; introducing one would be a separate `.claude/schemas/browser-run-manifest.schema.yaml` + validator change owned by a later leaf.

## Done Means

- The PR blueprint's `## Browser Run Recording Evidence` contract requires a promotion ledger (classification + current ladder stage + future-tense gates), with the ledger illustrated inside `outputs.notes` and a `## Promotion notes` log section.
- No top-level `promotion_status` field, no new `outputs` member, no pack, no recipe file, and no schema/validator edit were introduced.
- `bun run framework:verify` passes and no accidental pack/recipe artifact was created.

## Grounding Anchors

- `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`
- `.claude/hooks/infrastructure/run-manifest-validator.ts`
- `.claude/schemas/browser-run-manifest.schema.yaml`
- `.claude/docs/browser-packs.md`
- `.claude/docs/browser-pack-authoring.md`
- `.claude/docs/browser-pack-review.md`
- `.claude/docs/browser-project-overlays.md`
- `.claude/docs/browser-pack-candidates.md`
- `.claude/schemas/browser-pack.schema.yaml`
- `.claude/schemas/browser-recipe.schema.yaml`
- `.claude/skills/_shared/subroutines/invoke/browser-pack.md`
- `package.json` (`framework:verify`)

## Doc/Code Tensions

- The seeded brief's "Add promotion-status fields to run evidence" reads as a top-level manifest-field change, but `.claude/hooks/infrastructure/run-manifest-validator.ts` rejects any top-level key outside its nine-key `ALLOWED_RUN_KEYS` allowlist and `.claude/schemas/browser-run-manifest.schema.yaml` has no `promotion_status` field. Resolved contract: the promotion ledger rides inside the already-allowed `outputs.notes` member; no top-level field and no schema/validator change.
- The blueprint's `outputs` contract enumerates a fixed member set (`status`, `materialized_files`, `quality_check`, `notes`, plus `conversation_url`). Adding a new `outputs.promotion_ledger` sibling would expand that enumerated contract; enriching the existing `notes` member does not. Resolved contract: the ledger lives inside `outputs.notes`.
- The sibling recording leaf `11p-pr-browser-core-recording` is not materialized in this checkout, so no live run directory exists. Resolved contract: this leaf authors the contract (buildable now via the blueprint's synthetic examples); only live ledger population waits on `11p`. The slice is not marked Blocked.
- The model-select step does not reduce cleanly to a canonical op: ChatGPT's model picker is a custom div dropdown, while `select_option` drives only native `<select>` (`.claude/docs/browser-pack-authoring.md`). Resolved contract: it is the optional, droppable, selector-brittle node of the eligible seam.

## Review Addendum

### Review - Codex

- Last review date: 2026-06-14
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex
- Addendum authored by: Codex
- Issue state: series leaf was `I-ready` at review; lifecycle transition not yet applied
- Merge readiness: merge-ready, awaiting lifecycle transition
- Summary: QA found no contract violations. The implementation is scoped to the blueprint recording contract, preserves the schema/validator and connector constraints, and the synthetic manifest validates through `validateRunManifest`.

#### Fix Checklist
- [x] No required fixes from this review.

## Addendum Log

- 2026-05-27: Implementation brief seeded.
- 2026-06-14: Implementation synthesis. Merged both implementation consultant positions (full convergence after one rebuttal round) into one execution brief. Primary deliverable is a contract edit to `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` `## Browser Run Recording Evidence` (promotion ledger as a future-tense, schema-valid requirement inside `outputs.notes` + a `## Promotion notes` log section), with the candidates-inventory entry optional. Adopted the agreed guardrails (no writer, no top-level `promotion_status`, no pack/recipe/schema edit), Codex's blueprint-primary surface (Constraint #4 names this leaf), and the joint resolutions (ledger inside `outputs.notes`, slice not Blocked, normative classification in prose). No operator decision fork remains. State advances `I-draft -> I-synth` pending approval to execute.
- 2026-06-14: Codex QA review. Checked the implementation plan, the changed blueprint recording section, the browser-pack ladder docs, the run-manifest schema and validator, and the current worktree diff. Marked the regression checklist items complete after validating the synthetic manifest with `validateRunManifest` and rerunning `bun run framework:verify`; no required fixes were found.
