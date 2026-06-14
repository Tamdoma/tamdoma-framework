# Position

The implementation plan is directionally right, but it needs one important tightening before execution: "promotion-status fields" must not mean a new top-level run-manifest field. The live run manifest validator only allows `workspace`, `phase`, `pack_id`, `recipe_id`, `inputs`, `ops`, `outputs`, `started_at`, and `ended_at`, and rejects unknown top-level keys (`.claude/hooks/infrastructure/run-manifest-validator.ts`). The browser-run schema mirrors that contract and has no `promotion_status` field (`.claude/schemas/browser-run-manifest.schema.yaml`).

The smallest correct implementation is therefore a contract edit to the existing PR browser recording surface, not a new pack or new runtime layer. Update the `pr-browser-core-recording` evidence contract in `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` so the run log gains an explicit promotion-notes section, and the manifest keeps the promotion ledger inside the already-allowed `outputs` object, preferably under `outputs.notes` or a clearly named nested output object only if the implementation plan accepts that as run-output metadata rather than a schema-level status field (`.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`, `.claude/schemas/browser-run-manifest.schema.yaml`, `.claude/hooks/infrastructure/run-manifest-validator.ts`).

Do not create a global browser pack in this issue. Browser packs are flat ordered `browser-core` operations, not a second orchestrator, and the four-stage ladder starts with dry-run evidence before project recipe and later candidate pack promotion (`.claude/docs/browser-packs.md`). The PR workflow's ChatGPT branching, checkpoints, response monitoring, and extraction decisions stay skill-local/run-evidence because pack and recipe ops accept only `op` plus optional `with`, with DSL keys such as `if`, `when`, `loop`, `retry`, `wait`, and `assert` rejected (`.claude/docs/browser-pack-authoring.md`, `.claude/hooks/infrastructure/pack-manifest-shared.ts`).

# Recommended Direction

Implement this as a blueprint/contract update centered on `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`.

1. In the `## Browser Run Recording Evidence` prose, add a promotion-ledger requirement to the run log and manifest notes. The ledger should record stable setup actions, dynamic/non-pack actions, blocked actions with reason, current ladder stage, and future promotion gates. Keep ladder-stage wording separate from the pack `status:` enum: a dry run is an exploratory dry run, not `status: candidate` (`.claude/docs/browser-packs.md`, `.claude/schemas/browser-pack.schema.yaml`).
2. In the synthetic `manifest.json` example, keep top-level fields schema-valid. Put promotion evidence under `outputs.notes` as prose or under an `outputs` child object if the implementation wants a more structured run output. Do not add `promotion_status` beside `workspace` or `phase` (`.claude/schemas/browser-run-manifest.schema.yaml`, `.claude/hooks/infrastructure/run-manifest-validator.ts`).
3. In the synthetic `log.md` skeleton, add a `## Promotion notes` section that classifies the recorded PR browser actions into the three planning buckets: pack-eligible seam, skill-local/run-evidence, and blocked. The eligible seam is `open_tab`/`navigate`/logged-in probe/page-state capture, while login itself is blocked because literal credentials are forbidden and `{ secret_env }` is still rejected everywhere while its allowlist is empty (`.claude/docs/browser-pack-review.md`, `.claude/docs/browser-pack-authoring.md`, `.claude/hooks/infrastructure/pack-manifest-shared.ts`).
4. Do not create `.claude/browser-packs/<id>/`. Do not add a blueprint `browser_packs:` entry for the PR workflow. Pack creation belongs after repeat evidence, non-author signoff, live smoke, and soak (`.claude/docs/browser-pack-review.md`, `.claude/docs/browser-packs.md`).
5. Do not create a project recipe artifact in this leaf unless actual repeated run evidence exists in the checkout. The project-recipe home and schema are clear, but the planning synthesis already records that the recording sibling evidence is missing, so a recipe file now would be speculative (`.claude/docs/browser-project-overlays.md`, `.claude/schemas/browser-recipe.schema.yaml`).

# Risks

- The implementation brief's phrase "Add promotion-status fields to run evidence" is easy to overread as a top-level manifest-field change. That would fail the live validator unless `.claude/schemas/browser-run-manifest.schema.yaml`, `.claude/hooks/infrastructure/run-manifest-validator.ts`, and the schema tests are deliberately changed together.
- A nested `outputs.promotion_ledger` object would be schema-valid today because `outputs` is only required to be an object, but it still changes the blueprint's run-output contract. If used, it should be explicit and documented in the same browser recording section rather than smuggled in as a generic status.
- Creating a recipe candidate without repeat evidence would invert the promotion ladder. The current issue should define how recording captures promotion evidence, not pretend the evidence already exists.
- The optional model-selection step remains selector-brittle because `select_option` only supports native `<select>` elements; ChatGPT's custom picker should stay optional and droppable in the promotion notes (`.claude/docs/browser-pack-authoring.md`).

# Simpler Alternative

If implementation time is tight, make only the blueprint contract change: add `## Promotion notes` to the synthetic `log.md` skeleton and expand `outputs.notes` in the synthetic manifest example to name the ladder stage, eligible seam, dynamic exclusions, blocked login reason, and unmet gates. That satisfies the leaf's intent without touching validators, schemas, recipe files, or pack files.

# Checklist

- [ ] Edit `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` only if no other live surface is required.
- [ ] Keep the synthetic manifest's top-level keys within the run-manifest allowlist.
- [ ] Add promotion evidence under existing run evidence surfaces: `log.md` promotion notes and manifest `outputs`/`outputs.notes`.
- [ ] Classify actions into pack-eligible seam, skill-local/run-evidence, and blocked.
- [ ] State that current stage is exploratory dry run and that `status: candidate` belongs only to a real global `pack.yaml`.
- [ ] Preserve the flat-op contract: every `ops[]` entry remains `op` plus optional `with`.
- [ ] Preserve the no-stop invariant and the existing browser-core connector lane.
- [ ] Do not create `.claude/browser-packs/` entries, blueprint `browser_packs:` entries, or project recipe files without repeated evidence.
- [ ] Verify with the browser run manifest schema test and pack/recipe tests if any schema, validator, recipe, or pack surface changes.
- [ ] Verify no unintended pack file was created.

## Rebuttal Addendum

Claude is right about the two hardest constraints: there is no shipped run-manifest writer or capture subroutine yet, and a top-level `promotion_status` key would fail the closed run-manifest allowlist (`.claude/docs/browser-project-overlays.md`, `.claude/hooks/infrastructure/run-manifest-validator.ts`, `.claude/schemas/browser-run-manifest.schema.yaml`). That confirms the correction in my position: this issue must not implement a new manifest field, recipe runtime, or pack runtime.

I disagree with Claude's stronger conclusion that `.claude/docs/browser-pack-candidates.md` is the only durable host surface available today. The live PR blueprint already owns the recording evidence contract for this exact workflow: `pr-browser-core-recording` defines the required `manifest.json`, allowed top-level keys, `outputs.notes`, `log.md` skeleton, final-review handoff, and no-stop attestation (`.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`). Editing that contract is buildable even without a writer, because the blueprint already uses synthetic manifest/log examples to define what future run evidence must contain. That is a closer fit to the implementation brief's requested "run evidence" than a global candidate inventory entry.

The candidates inventory is useful, but it should be secondary or optional. Adding a spec-only `chatgpt-pr-preflight` entry would record the eligible seam in the framework's forward-looking pack backlog (`.claude/docs/browser-pack-candidates.md`). It would not, by itself, make the PR recording phase produce or require promotion notes, and it would leave the blueprint's current browser recording contract unaware of the ledger the planning phase approved. The smallest complete implementation is therefore still blueprint-first: add promotion notes to the PR recording log skeleton and schema-valid manifest `outputs` contract, with any candidate-inventory entry treated as an optional echo rather than the source of truth (`.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`, `.claude/schemas/browser-run-manifest.schema.yaml`).

I also would not rewrite `implementation/plan.md` as blocked merely because `11p-pr-browser-core-recording` is not materialized. The approved planning brief already names the missing `11p` dependency and makes the gates future-tense, and the current leaf's implementable job is to update the contract that `11p` must satisfy. Marking the run-evidence slice blocked would make this leaf appear unable to do its contract work, when the contract work is exactly what the blueprint evidence section is for.

My synthesis recommendation: accept Claude's guardrails, reject the surface swap. Implement the ledger as a future-tense, schema-valid requirement in `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`: keep top-level manifest keys unchanged, add promotion details under `outputs.notes` or a named `outputs.promotion_ledger` object, and add `## Promotion notes` to the synthetic `log.md` skeleton. Do not create a recipe, do not create a pack, do not add `browser_packs:`, and only add a `browser-pack-candidates.md` spec-only entry if the final implementation plan explicitly wants a global backlog breadcrumb.

## Addendum Log

- 2026-05-27: Placeholder file created during series materialization.
- 2026-06-14: Added Codex independent implementation position, tightening promotion recording to schema-valid run evidence and rejecting premature pack or recipe creation.
- 2026-06-14: Added Codex rebuttal, accepting Claude's no-writer/no-schema-field guardrails while keeping the PR blueprint recording contract as the primary implementation surface.
