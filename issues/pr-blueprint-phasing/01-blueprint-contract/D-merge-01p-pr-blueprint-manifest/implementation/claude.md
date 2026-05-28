# Position

Execute the approved planning decision as one file write plus one verifier run, but with one execution-critical correction the planning `## Decision` did not surface: the two semantic gates (research-QA-verdict-before-final-copy, design-system-styling-before-PDF) cannot be authored as `### Advisory` Phase Contract rows in this manifest, because `bun run contracts:verify` will reject the file with `overclassified-phase` findings. Every one of the ten phases is already classified `blocking` through the adjacent-boundary `handoff-schema` chain, and the verifier's `checkUnclassifiedPhases` treats any phase that appears in more than one of the Blocking / Advisory / No-Blocking tables as an error (`.claude/workflow/scripts/contracts-verify.ts`). A phase cannot be both blocking and advisory. Since the operator's non-negotiable is a *blocking* handoff chain, the advisory table must stay empty and the two semantic gates move to a `## Constraints` prose section.

This is not a reversal of the planning intent — the intent was "record the two semantic gates; do not fake-enforce them against an owner that cannot read an artifact status field." That intent is fully preserved by prose constraints that name the future owners (`02p`, `03p`). Only the *mechanism* changes (prose `## Constraints` instead of `### Advisory` rows), and the new mechanism is exactly what both shipped SEO blueprints already do: `backlink-portfolio-audit.md` and `technical-seo-audit.md` both keep their `### Advisory` and `### No Blocking Cross-Phase Contract` tables header-only/empty and put every semantic rule in `## Constraints` prose. The planning checklist line "QA-verdict-before-final-copy and design-system-styling-before-PDF are advisory rows" is the one item that is not verifier-compatible and must be implemented as prose, not as table rows.

Everything else in the planning `## Decision` is directly executable: the ten-phase spine, the six checkpoints, the `pr-angle-review` (`skill: manual`, `actor: user`, `checkpoint: true`, `scope: review`) shape, the leaf-slug name mapping, and the single `deterministic-deliverable-verification` blocking row for `pr-final-review`.

# Recommended Direction

One deliverable: `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`, frontmatter plus prose, mirroring `backlink-portfolio-audit.md` section-for-section. No other file is created or edited in this leaf.

## Frontmatter

Per `.claude/schemas/blueprint.schema.yaml`: `name: data-led-pr-campaign` (matches `^[a-z][a-z0-9-]*$`), `version: "1.0.0"` (matches `^[0-9]+\.[0-9]+\.[0-9]+$`), `type: blueprint`, then the placement quartet `workspace_package: seo`, `workspace_scope: named`, `artifact_root: seo/`, `planning_root: .spec/workspaces/seo/` (verbatim from `.claude/workspaces/seo/manifest.yaml` and both shipped blueprints). Then `phases:` with the ten entries in order.

Phase entries (skill assignment uses only what exists today; everything else is a documented gap, and `contracts:verify` does not validate skill existence so gap names are safe in this leaf):

1. `pr-campaign-preflight` — `skill: browser-core`, `checkpoint: true`, `scope: setup`. (browser-core verifies ChatGPT login/Pro availability; the business-resolution step is the gap that `03p` shapes.)
2. `pr-prompt-intake` — `skill: browser-core`, `checkpoint: false`.
3. `pr-angle-review` — `skill: manual`, `actor: user`, `checkpoint: true`, `scope: review`.
4. `pr-research-build` — `skill: browser-core`, `checkpoint: false`.
5. `pr-research-qa` — `skill: browser-core`, `checkpoint: true`, `scope: qa`.
6. `pr-press-release` — `skill: browser-core`, `checkpoint: true`.
7. `pr-research-article` — `skill: browser-core`, `checkpoint: true`.
8. `pr-journalist-pitch` — `skill: browser-core`, `checkpoint: true`.
9. `pr-browser-core-recording` — `skill: browser-core`, `checkpoint: false`.
10. `pr-final-review` — `skill: manual`, `checkpoint: false`, `scope: review`. (The deterministic deliverable check is the contract owner; the phase actor confirms.)

Manual phases (`pr-angle-review`, `pr-final-review`) omit `subroutines` entirely. No phase emits an empty `subroutines: []` array. browser-core phases omit `subroutines` too until `03p` defines them, delegating to the skill by omission (`.claude/skills/meta-create-blueprint/SKILL.md`).

The skill assignments are a proposal, not a `01p` decision: `03p-pr-skill-contracts` owns final skill shapes. The only hard requirements are that `manual` covers `pr-angle-review` and the manifest stays runnable-when-skills-exist.

## Body sections (mirror the live examples)

`# Data-Led PR Campaign` title + one-paragraph summary; `## Workflow` ASCII diagram; `## Phase Intent` with one short block per phase; `## Handoffs` with `### A -> B` criteria per adjacent boundary; `## Phase Contracts`; `## Constraints`; `## User Checkpoints`; `## Skill Gap Analysis`.

## Phase Contracts (the part the verifier actually gates)

`## Phase Contracts` must contain all three `###` tables, each with the exact header row and separator the verifier expects, even when empty (`.claude/workflow/scripts/contracts-verify.ts` emits `malformed-row` if a heading or its header/separator is missing).

`### Blocking` — ten rows, ten columns each (`id | produced_by | consumed_by | source_artifact | consumer_artifact | enforced_by | blocks_at_kind | blocks_at_target | failure_code | evidence`):

- Nine `handoff-schema` rows, one per adjacent boundary (preflight->intake, intake->angle-review, angle-review->research-build, research-build->research-qa, research-qa->press-release, press-release->research-article, research-article->journalist-pitch, journalist-pitch->browser-core-recording, browser-core-recording->final-review). Each: `source_artifact` `-`, `consumer_artifact` `-`, `enforced_by` `handoff-schema`, `blocks_at_kind` `hook`, `blocks_at_target` `validate-handoff-schema`, `evidence` `.claude/hooks/validation/validate-handoff-schema.ts`. This is verbatim the pattern both shipped blueprints use for all blocking rows.
- One `deterministic-deliverable-verification` row: `produced_by` `pr-browser-core-recording`, `consumed_by` `pr-final-review`, `source_artifact` `-`, `consumer_artifact` `-`, `enforced_by` `deterministic-deliverable-verification`, `blocks_at_kind` `phase`, `blocks_at_target` `pr-final-review`, `evidence` `.claude/workflow/orchestrator/verification.md`. The owner exists today and checks declared output existence plus placeholder-absence (`.claude/workflow/orchestrator/verification.md`), so the operator's hardest gate is blocking on day one. Artifact cells stay `-`/`-` because the runtime deliverable paths under `seo/deliverables/pr/` do not exist at authoring time and a real path would trip `unresolved-consumer-artifact`.

Failure codes: a fresh, collision-free family `PCC-DLPR-001`..`PCC-DLPR-010` (existing codes are `PCC-BPA-00x` and `PCC-SEOA-00x`; the verifier dedupes failure codes across all blueprints).

`### Advisory` — header + separator only, zero rows.

`### No Blocking Cross-Phase Contract` — header + separator only, zero rows.

All ten phases appear as `produced_by`/`consumed_by` across the blocking rows, so every phase is classified exactly once. No phase is classified twice. No phase is unclassified.

## Constraints (where the semantic gates live)

Prose section, mirroring both shipped blueprints. Includes at minimum:

- Research findings must pass the `pr-research-qa` checkpoint (verdict approved or proxy-approved) before any of `pr-press-release` / `pr-research-article` / `pr-journalist-pitch` writes final copy. Owner for the status-field check created by `03p-pr-skill-contracts`; until then enforced structurally by the blocking `pr-research-qa -> pr-press-release` handoff plus this constraint.
- The design-system styling gate resolves before the press-release PDF renders. Owner/artifact shape created by `02p-pr-artifact-contracts`.
- `browser-core` is the only browser automation lane; no Claude-in-Chrome MCP.
- The source prompt is preserved as input under the sibling umbrella `.claude/workspaces/seo/data-led-pr-campaign/`, never embedded in the manifest body.
- `seo/deliverables/pr/` is the hard output root for the three deliverables; runtime evidence lives under `.spec/workspaces/seo/`.
- Pack-promotion is a note inside `pr-browser-core-recording`, not a phase (owned by sibling `12s`).

## Verification

`bun run contracts:verify` is the targeted, required gate and must reach `contracts: ok`. `framework:verify` is the wider regression surface (it shells through `contracts:verify` at `package.json`); optional for this leaf and only meaningful once it reports no *new* findings attributable to this file. Validate frontmatter against `.claude/schemas/blueprint.schema.yaml`. Confirm `.claude/workspaces/seo/blueprints/` contains only the three `.md` manifests after the write.

# Risks

1. (Highest) Authoring the two semantic gates as `### Advisory` rows. Because all ten phases are already `blocking` via the handoff chain, any advisory row referencing them yields `overclassified-phase` and `contracts:verify` fails. Smallest safe fix: empty advisory table, semantic gates in `## Constraints` prose (`.claude/workflow/scripts/contracts-verify.ts`).
2. (High) Dropping or emptying a `###` table *heading*. The verifier requires all three headings, each with a header row + separator, or it emits `malformed-row` / "Missing ### X table". Fix: copy the three table skeletons verbatim from `backlink-portfolio-audit.md`.
3. (High) Header text, order, or column count drift in any contract table → `malformed-row`. Fix: copy the ten-, four-, and two-column headers verbatim; do not rename or reorder.
4. (Medium) `deterministic-deliverable-verification` row mis-authored: non-canonical evidence, missing file, or a real artifact path in the cells. Fix: evidence exactly `.claude/workflow/orchestrator/verification.md` (confirm it exists first), `blocks_at_kind` `phase`, `blocks_at_target` `pr-final-review`, artifact cells `-`/`-`.
5. (Medium) `failure_code` colliding with `PCC-BPA-*` / `PCC-SEOA-*` → `duplicate-failure-code`. Fix: the `PCC-DLPR-0NN` family.
6. (Medium) A phase name in a contract row that does not match a frontmatter phase `name` → `unknown-phase`; or a phase missing from every table → `unclassified-phase`. Fix: lock the ten names once and reuse them verbatim in every row.
7. (Low) Embedding the ~60k-char master prompt inline blows the pure-manifest shape. Fix: reference the sibling umbrella folder only.
8. (Low) Referencing not-yet-built skills. `contracts:verify` does not validate skill existence, so this passes the targeted gate, but the blueprint is not run-ready. Fix: record every PR-specific capability as a gap in `## Skill Gap Analysis` and keep the rollout note.
9. (Low) Line count exceeding the 50-200 target with ten phases plus full contracts. Acceptable: the reference pure-manifest `backlink-portfolio-audit.md` is 254 lines. Honor the "frontmatter + prose, no domain artifacts under `blueprints/`" spirit over a hard line cap.

# Simpler Alternative

Pure structural clone of `backlink-portfolio-audit.md`: ten phases, blocking `handoff-schema` chain only, empty advisory and no-blocking tables, all semantics in `## Constraints` — and *omit* the `deterministic-deliverable-verification` row, since neither shipped blueprint uses that owner. This is the lowest-risk path and is 100% shipped-pattern-aligned.

I recommend the baseline plus exactly one addition: the single `deterministic-deliverable-verification` blocking row for `pr-final-review`. Deliverable existence + placeholder-absence is the operator's non-negotiable, the owner already exists, and it is one well-formed row. The fully monolithic alternative — one phase that runs the whole prompt and saves outputs — is rejected: it reproduces the seed failure where fluent final copy lands before the calculations finish.

# Checklist

### Pre-write grounding
- [ ] Re-read the approved `planning/plan.md` `## Decision` and the sibling `SERIES.md` leaf slugs.
- [ ] Confirm `.claude/workflow/orchestrator/verification.md` exists on disk (required by the deterministic row).
- [ ] Confirm `.claude/hooks/validation/validate-handoff-schema.ts` exists on disk (required by the nine handoff rows).
- [ ] Re-read `backlink-portfolio-audit.md` as the section + table-skeleton template.

### Frontmatter
- [ ] `name: data-led-pr-campaign`, `version: "1.0.0"`, `type: blueprint`.
- [ ] `workspace_package: seo`, `workspace_scope: named`, `artifact_root: seo/`, `planning_root: .spec/workspaces/seo/`.
- [ ] Ten `phases:` in order with the names, skills, checkpoints, actors, and scopes listed in `# Recommended Direction`.
- [ ] `pr-angle-review`: `skill: manual`, `actor: user`, `checkpoint: true`, `scope: review`.
- [ ] `checkpoint: true` on exactly six: preflight, angle-review, research-qa, press-release, research-article, journalist-pitch.
- [ ] No phase carries an empty `subroutines: []`; manual phases omit the key.

### Body
- [ ] `## Workflow` ASCII diagram showing the six checkpoints.
- [ ] `## Phase Intent` block per phase; record the leaf mapping (`05s-pr-angle-checkpoint` -> `pr-angle-review`; `11p-pr-browser-core-recording` -> `pr-browser-core-recording`).
- [ ] `## Handoffs` with one `### A -> B` block per adjacent boundary.

### Phase Contracts (verifier-gated)
- [ ] `## Phase Contracts` present; all three `###` tables present with exact headers + separators.
- [ ] `### Blocking`: nine `handoff-schema` rows (`blocks_at_kind` `hook`, target `validate-handoff-schema`, evidence the hook path, artifacts `-`/`-`).
- [ ] `### Blocking`: one `deterministic-deliverable-verification` row for `pr-final-review` (`blocks_at_kind` `phase`, evidence `.claude/workflow/orchestrator/verification.md`, artifacts `-`/`-`).
- [ ] Failure codes `PCC-DLPR-001`..`PCC-DLPR-010`, all unique.
- [ ] `### Advisory` header + separator only; `### No Blocking Cross-Phase Contract` header + separator only.
- [ ] Every one of the ten phases appears exactly once across the tables (all in Blocking).

### Constraints / Checkpoints / Skill Gap
- [ ] `## Constraints`: QA-verdict-before-final-copy (owner created by `03p-pr-skill-contracts`), styling-before-PDF (owner created by `02p-pr-artifact-contracts`), browser-core-only, prompt-as-input, `seo/deliverables/pr/` hard root, pack-promotion-as-note.
- [ ] `## User Checkpoints`: list the six operator gates.
- [ ] `## Skill Gap Analysis`: table marking `manual` and `browser-core` as Exists and every PR-specific capability as a gap; note skill shapes owned by `03p`, prompt/artifact paths owned by `02p`.

### Verification + preservation
- [ ] `bun run contracts:verify` reaches `contracts: ok`.
- [ ] Frontmatter validates against `.claude/schemas/blueprint.schema.yaml`.
- [ ] `.claude/workspaces/seo/blueprints/` holds only the three `.md` manifests; no schemas/templates/JSON.
- [ ] No hard-coded Good Gene Medical or No-Relief Nights specifics in the body.
- [ ] `browser-core` is the only browser lane named.

## Rebuttal Addendum

Codex and I converge on the spine: one file at `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`, no sibling folder created in this leaf, `browser-core` as the only browser lane, `subroutines` omitted everywhere, nine adjacent `handoff-schema` blocking rows, `bun run contracts:verify` as the targeted gate, and rejection of the monolithic single-phase path. The disagreements are five, severity-ordered.

1. (Decisive — Codex is verifier-incompatible) Codex's `# Recommended Direction` and checklist call for `### Advisory` rows for the research-QA verdict and PDF-styling gates, asserting "the current verifier accepts advisory text." That claim is locally true but globally wrong against the live verifier. `checkAdvisoryRows` only validates the `reason_blocking_not_owned` string, so an advisory row *passes that check*. But `checkUnclassifiedPhases` separately calls `addClassification(produced_by, 'advisory')` and `addClassification(consumed_by, 'advisory')` for every advisory row, then flags any phase whose category set has length > 1 as `overclassified-phase` (`.claude/workflow/scripts/contracts-verify.ts`). An advisory QA-verdict row naming `pr-research-qa`/`pr-press-release`, and a styling row naming `pr-press-release`, reference phases already classified `blocking` through the handoff chain — so each lands in `{blocking, advisory}` and `contracts:verify` fails. This defect originates in the inherited planning `## Decision` line 118 ("advisory with `Promotion criterion:`"), which Codex transcribed faithfully; it is not a diligence miss on Codex's part, but it cannot be implemented as written. Resolution stands: empty `### Advisory` table, both gates recorded in `## Constraints` prose naming `02p`/`03p` as future owners — exactly what every shipped SEO blueprint does.

2. (High — host-fit) Codex sets `pr-final-review` to `skill: internal`. No shipped blueprint uses `internal`: `backlink-portfolio-audit.md` and `technical-seo-audit.md` delegate final phases to a real domain skill (`backlink-promote` → `test-audit-backlink-portfolio`) or to `manual`, and `satellite-network.md`'s final phase uses `cast-pbn-status-report`. `internal` is an invented token, the parallel-convention the Standard Review Sequence forbids. Use an existing token. My `manual` is itself semantically loose (host `manual` pairs with `actor: user` operator approval, which `pr-final-review` is not), so the cleaner resolution is a flagged gap domain-skill name with `03p` owning the final shape — but in no case `internal`. `contracts:verify` does not validate skill existence, so a gap name is safe.

3. (Medium — host-fit) Codex sets the preflight phase to `scope: preflight`. Both shipped preflight phases use `scope: setup` (`backlink-portfolio-audit.md` line 13, `technical-seo-audit.md` line 13). Adopt `setup`.

4. (Concede, with one gap) Codex's four `deterministic-deliverable-verification` rows (one each from `pr-press-release`, `pr-research-article`, `pr-journalist-pitch`, `pr-browser-core-recording` → `pr-final-review`) are verifier-valid: all four sit in the `### Blocking` category, so the producing phases dedupe to a single `blocking` classification and no overclassification fires. They also give per-deliverable failure-code attribution, which is arguably more legible than my single `pr-browser-core-recording → pr-final-review` row. I concede this is a reasonable merge toward Codex if the synthesis wants per-deliverable codes; the cost is three extra `PCC-DLPR-0NN` codes over enforcement the adjacency chain already orders. One gap in Codex's write-up: it is silent on the artifact cells for these rows. `checkArtifactPair` emits `empty-artifact-cell` if the cells are blank and `unresolved-source/consumer-artifact` if real `seo/deliverables/pr/...` paths are used (those paths do not exist at authoring time). Whatever the row count, the deterministic rows must use `-`/`-`.

5. (Concede) Codex assigns a descriptive `scope` to every phase. That matches the host norm — every shipped phase across all three blueprints carries a `scope`. My independent position under-specified scopes; adopt Codex's per-phase scope discipline, with preflight corrected to `setup` per point 3.

Net: my contract-correctness finding (point 1) is decisive and confirmed in code; Codex's `internal`/`preflight` tokens (points 2-3) lose on host-fit; Codex's four-row deterministic design and per-phase scopes (points 4-5) are adopted, with the `-`/`-` artifact-cell requirement added.

## Addendum Log

- 2026-05-27: Placeholder file created during series materialization.
- 2026-05-28: Initial Claude implementation position written from `implementation/plan.md`, the inherited `planning/plan.md` decision, `.claude/schemas/blueprint.schema.yaml`, both shipped SEO blueprints, `.claude/workspaces/seo/manifest.yaml`, and `.claude/workflow/scripts/contracts-verify.ts`. Surfaced the `overclassified-phase` constraint: the two semantic gates must be `## Constraints` prose, not `### Advisory` rows, because all ten phases are already blocking.
- 2026-05-28: Claude rebuttal addendum written against Codex's independent position. Confirmed the overclassification finding in `checkUnclassifiedPhases` (advisory rows fail despite `checkAdvisoryRows` passing); rejected Codex's `skill: internal` and `scope: preflight` as invented tokens via a `skill:`/`scope:` grep of all shipped blueprints; conceded Codex's four-row deterministic design and per-phase `scope` discipline, adding the `-`/`-` artifact-cell requirement from `checkArtifactPair`.
