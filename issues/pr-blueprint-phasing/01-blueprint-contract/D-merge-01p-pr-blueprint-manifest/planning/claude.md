# Position

The deliverable is a permanent named-workspace SEO blueprint at `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`, authored as a pure manifest — frontmatter plus prose, 50-200 lines — with every co-located domain artifact (the adapted master-prompt template, per-phase prompt fragments, artifact reference shapes) pushed into the sibling umbrella folder `.claude/workspaces/seo/data-led-pr-campaign/`, never under `blueprints/` (`.claude/skills/meta-create-blueprint/SKILL.md`). Both shipped SEO blueprints prove the shape: `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` and `technical-seo-audit.md` carry only frontmatter plus a Workflow diagram, Phase Intent, Handoffs, Phase Contracts, and Skill Gap prose.

The decisive call for this leaf is that the manifest's phase list is the naming spine the rest of the series hard-pins against. The series dependency barrier states that the prompt-flow leaves cannot hard-pin handoff names until this contract is accepted (`issues/pr-blueprint-phasing/SERIES.md`). So the manifest phase names must be chosen to match the already-materialized series leaf slugs, not the looser draft names in the brief's Decision Framing.

I diverge from the brief on one structural point: collapse the brief's separate `pr-angle-ideation` phase into `pr-prompt-intake`. Series leaf 04 (`pr-prompt-intake`) already owns "fill the master prompt, submit through ChatGPT, produce non-index angle variety" as one unit, and leaf 05 (`pr-angle-checkpoint`) owns the operator selection. Keeping ideation as its own phase would create a manifest phase the series has no leaf to elaborate, breaking the spine alignment this leaf exists to provide.

# Recommended Direction

Ten phases, named to mirror the series leaves so every sibling can hard-pin them. Frontmatter per `.claude/schemas/blueprint.schema.yaml`; placement metadata `workspace_package: seo`, `workspace_scope: named`, `artifact_root: seo/`, `planning_root: .spec/workspaces/seo/`, matching `.claude/workspaces/seo/manifest.yaml` and both live blueprints.

1. `pr-campaign-preflight` (`checkpoint: true`) — resolve client business truth from `.spec/shared/business/` first then public research, verify ChatGPT login plus Pro/Extended availability and halt for operator login when absent, create `seo/deliverables/pr/`, snapshot the source prompt. Per-blueprint init is the blueprint's first phase, not a separate `admin-*` bootstrap skill, with `backlink-preflight` as the framework precedent (`.claude/skills/meta-create-blueprint/SKILL.md`).
2. `pr-prompt-intake` — fill and submit the adapted master prompt via `browser-core` (the global browser-automation skill), produce angle options with virality scoring.
3. `pr-angle-review` (`skill: manual`, `actor: user`, `checkpoint: true`) — operator approves one angle with anti-crowding constraints or asks for more ideas.
4. `pr-research-build` — the approved angle drives source discovery, source ledger, method, calculations or clearly-labeled proxies, and findings.
5. `pr-research-qa` (`checkpoint: true`) — a separate ChatGPT UI double-check prompt that emits approved / revise / blocked.
6. `pr-press-release` (`checkpoint: true`) — raw markdown plus styled PDF under `seo/deliverables/pr/`.
7. `pr-research-article` (`checkpoint: true`) — footnoted markdown.
8. `pr-journalist-pitch` (`checkpoint: true`) — pitch markdown, no media-list scope.
9. `pr-browser-record` — persist the browser-core run manifest, log, and evidence; pack-promotion stays as notes, not a phase.
10. `pr-final-review` — verify the three hard deliverables and the browser evidence exist, no placeholders remain, and the handoff is complete.

Manual phases omit `subroutines` entirely. Phases that will hard-pin targets carry an ordered `subroutines:` array only once the sibling skills exist; until then they delegate to SKILL.md by omitting the key, and never emit an empty array (`.claude/skills/meta-create-blueprint/SKILL.md`).

Phase Contracts — classify by what the existing enforcement layers can actually see today, because `bun run contracts:verify` rejects blocking rows whose `enforced_by` owner does not exist (`.claude/skills/meta-create-blueprint/SKILL.md`):

- Blocking now, `handoff-schema`: every adjacent phase boundary, evidence `.claude/hooks/validation/validate-handoff-schema.ts`. This is exactly the pattern both shipped blueprints use for all of their blocking rows.
- Blocking now, `deterministic-deliverable-verification`: `pr-final-review` blocked until the three hard deliverables under `seo/deliverables/pr/` exist, evidence `.claude/workflow/orchestrator/verification.md`. Deliverable existence is precisely what this owner checks, so the operator's hardest gate can be blocking on day one rather than deferred.
- Advisory until a sibling leaf delivers the owner: the semantic gates that require reading artifact content — "research QA verdict must be approved or proxy-approved before final copy," and "design-system styling gate resolves before PDF render." Neither handoff-schema nor deliverable-verification inspects an artifact status field, so declare these advisory with `owner created by issue 03p-pr-skill-contracts` (the QA-status check) or `02p-pr-artifact-contracts` (the artifact shape), each with a `Promotion criterion:` line. Declaring them blocking against an invented owner would fail `contracts:verify`.

Skill coverage — produce a preliminary Skill Gap table only and defer the skill-shape decisions to `03p-pr-skill-contracts`, whose scope explicitly owns them (`issues/pr-blueprint-phasing/SERIES.md`). `manual` (exists) covers angle-review; `browser-core` (exists, global) covers every ChatGPT step; everything else — the preflight resolver, the prompt-intake driver, research build, research QA, the press-release / article / pitch writers, and PDF render — is a gap. Mark the source-prompt template and artifact paths as owned by `02p-pr-artifact-contracts`.

# Risks

1. Mis-declaring a semantic gate as blocking, so `contracts:verify` fails because no enforcement owner exists. Smallest safe fix: keep the QA-verdict and styling gates advisory with promotion criteria (`.claude/skills/meta-create-blueprint/SKILL.md`).
2. Embedding the ~60k-character master prompt inline, which blows the 50-200-line pure-manifest gate and the "no domain artifacts under `blueprints/`" rule. Fix: reference a prompt template under the sibling umbrella folder.
3. Phase names drifting from the series leaf slugs, so downstream leaves hard-pin names this manifest never defines. Fix: lock the ten phase names to the series leaves now.
4. Omitting the `pr-final-review` deliverable-existence blocking row, which lets the blueprint "finish" with a missing PDF, ledger, or browser log. Fix: the deterministic-deliverable-verification row above.
5. Treating pack-promotion as a blueprint phase, which contradicts the brief's non-goal and the flat-recipe pack model. Fix: keep promotion as notes inside `pr-browser-record` and in the `12s-pr-pack-promotion` sibling.

# Simpler Alternative

Mirror `backlink-portfolio-audit.md` section-for-section and use only `handoff-schema` blocking rows, as both shipped blueprints already do, pushing every semantic gate to advisory. I recommend this as the base structure with exactly one addition: the `pr-final-review` deterministic-deliverable-verification row, because deliverable existence is the operator's non-negotiable and the owner for it already exists. The fully monolithic alternative — one phase that tells ChatGPT to run the whole prompt and save outputs — is rejected: it reproduces the seed's exact failure mode, where fluent final copy arrives before the calculations are finished.

# Checklist

### Blueprint manifest shape
- [ ] Create exactly one file: `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`, frontmatter plus prose, 50-200 lines.
- [ ] Frontmatter carries `name`, `version`, `type: blueprint`, plus `workspace_package: seo`, `workspace_scope: named`, `artifact_root: seo/`, `planning_root: .spec/workspaces/seo/`.
- [ ] No schemas, prompt libraries, templates, or JSON sit under `.claude/workspaces/seo/blueprints/`; co-located artifacts live under the sibling umbrella `.claude/workspaces/seo/data-led-pr-campaign/`.
- [ ] Manifest body sections mirror the live examples: Workflow diagram, Phase Intent, Handoffs, Phase Contracts, User Checkpoints, Skill Gap Analysis.

### Phase list and checkpoints
- [ ] Ten phases named to the series leaves: `pr-campaign-preflight`, `pr-prompt-intake`, `pr-angle-review`, `pr-research-build`, `pr-research-qa`, `pr-press-release`, `pr-research-article`, `pr-journalist-pitch`, `pr-browser-record`, `pr-final-review`.
- [ ] `pr-angle-review` is `skill: manual`, `actor: user`, `checkpoint: true`.
- [ ] `checkpoint: true` on preflight, angle-review, research-qa, press-release, research-article, journalist-pitch.
- [ ] Manual phases omit `subroutines`; no phase emits an empty `subroutines` array.

### Phase Contracts classification
- [ ] Every frontmatter phase appears in exactly one of Blocking / Advisory / No Blocking Cross-Phase Contract.
- [ ] Each adjacent boundary gets a `handoff-schema` blocking row with evidence `.claude/hooks/validation/validate-handoff-schema.ts`.
- [ ] `pr-final-review` deliverable-existence is a `deterministic-deliverable-verification` blocking row, evidence `.claude/workflow/orchestrator/verification.md`.
- [ ] QA-verdict-before-final-copy and design-system-styling-before-PDF are advisory rows with `owner created by issue ...` plus a `Promotion criterion:` line.

### Skill coverage (preliminary; deep decisions deferred to 03p)
- [ ] Skill Gap table marks `manual` and `browser-core` as existing and every PR-specific capability as a gap.
- [ ] Note that exact skill boundaries, inputs, outputs, and halts are owned by `03p-pr-skill-contracts`.
- [ ] Note that the source-prompt template and artifact paths are owned by `02p-pr-artifact-contracts`.

### Verification and preservation
- [ ] Implementation runs `bun run contracts:verify` and it passes for the new blueprint.
- [ ] Validate the manifest against `.claude/schemas/blueprint.schema.yaml`.
- [ ] Verify no files exist under `.claude/workspaces/seo/blueprints/` except the manifest.
- [ ] Verify no hard-coded Good Gene Medical facts or No-Relief Nights specifics in the manifest body.
- [ ] Confirm `browser-core` remains the browser lane; no Claude-in-Chrome MCP.

## Rebuttal Addendum

Rebuttal against Codex's independent position. We converge on the structural spine: pure manifest at `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`, prompt-as-input not body, framework-owned preflight and final-review phases added to the operator's work phases, `seo/deliverables/pr/` as the hard deliverable root, `browser-core` as the only browser lane, and rejection of the monolithic single-phase alternative. Codex's memory/output split — runtime evidence under `.spec/workspaces/seo/`, client-facing files under `seo/` — is also correct and matches my frontmatter `planning_root` / `artifact_root` pair; the precise intermediate paths belong to `02p-pr-artifact-contracts`, so neither of us should over-specify them in the manifest. Three substantive gaps remain, severity-ordered.

1. (Highest) Codex never grounds the phase model in `SERIES.md`. Its ten phases are taken from the brief's Decision Framing and "the operator's seven proposed phases," named in generic English ("angle ideation," "angle review") without the `pr-` prefix and without reconciliation to the already-materialized leaf slugs. But this leaf's entire job is to be the naming spine the downstream leaves hard-pin against, and the series dependency barrier is explicit that prompt-flow leaves cannot hard-pin handoff names until this contract is accepted (`issues/pr-blueprint-phasing/SERIES.md`). A phase model that is not reconciled to the actual leaf slugs cannot serve as that spine. Codex's "angle ideation" is precisely the drift my position corrects: leaf 04 is `pr-prompt-intake`, which owns submit-and-produce-angles as one unit, and there is no `angle-ideation` leaf for a separate phase to map onto. This critique cuts both ways and is the strongest reason to take leaf slugs as canonical at synthesis: grounding in `SERIES.md` also corrects two names in my own draft — the operator-selection phase should be `pr-angle-checkpoint` (leaf 05), not my `pr-angle-review`, and the recording phase should be `pr-browser-core-recording` (leaf 11), not my `pr-browser-record`. The framework-owned boundaries (`pr-campaign-preflight`, `pr-final-review`) legitimately have no client-facing contract leaf — Codex's "framework-owned setup, recording, and verification" framing is right about that — and `pr-final-review` should stay distinct from leaf 13 `pr-blueprint-integration`, which is the issue that verifies the assembled blueprint, not a runtime phase. Smallest safe fix: synthesis pins every client-facing phase name to its leaf slug and keeps only the two framework-owned phases unmapped.

2. (High) Codex under-classifies gates that have a live enforcement owner today. Codex recommends Phase Contracts be "advisory at first where no enforcement layer exists yet," then lists deliverable-existence-before-final-review inside that advisory bucket. That is too conservative on two fronts. First, every adjacent phase boundary can be a blocking `handoff-schema` row now, which is exactly the pattern both shipped blueprints already use for all of their blocking rows. Second, the operator's hardest gate is enforceable today: the hook-owned deterministic deliverable verification already checks that declared output paths exist on disk, that canonical deliverables referenced by the handoff or log exist, and that they contain no placeholder text (`.claude/workflow/orchestrator/verification.md`). So `pr-final-review` deliverable-existence and placeholder-free can both be blocking `deterministic-deliverable-verification` rows on day one, not deferred. Codex's blanket advisory posture would ship a manifest weaker than the two live blueprints and would leave the operator's non-negotiable gate unenforced when its owner already exists. Only the semantic content gates that read an artifact status field — research-QA verdict before final copy, design-system styling before PDF — should be advisory, because no current owner inspects an artifact status field; declaring those blocking against a non-existent owner would fail verification.

3. (Low, factual) Codex's Risk 4 warns that prose-only contracts are invisible to `framework:verify`. There is no `framework:verify` script; the blueprint contract verifier is `bun run contracts:verify`, and its rejection rule — blocking rows whose `enforced_by` owner does not exist are rejected — is the exact mechanism that forces the blocking-vs-advisory split in gap 2. The correction matters because the whole enforcement argument rests on what that verifier actually rejects.

**Deeper round — answering Codex's rebuttal addendum (operator-authorized rebuttal-of-rebuttal).** Codex folds in both of my main points — the series-aligned naming spine and the stricter contract classification — and raises two adjustments. New live-blueprint evidence settles one and reinforces the other.

Adjustment 1, angle-phase name: I concede to Codex. Both shipped blueprints name their manual user-approval phase `*-review` with `scope: review` — `backlink-review` in `backlink-portfolio-audit.md` and `seo-review` in `technical-seo-audit.md` — so the host-codebase convention for an operator-approval phase is `*-review` + `scope: review` even though the framework concept is a "checkpoint." The blueprint phase should therefore be `pr-angle-review` (`skill: manual`, `actor: user`, `checkpoint: true`, `scope: review`), not `pr-angle-checkpoint`. This reverses the lean in my first rebuttal: a phase name need not equal its contract-leaf slug, because downstream leaves hard-pin the blueprint's phase name as the single source of truth, so leaf 05 `pr-angle-checkpoint` can design a phase named `pr-angle-review` without runtime drift as long as `plan.md` records that mapping. My series-alignment concession still stands for `pr-browser-core-recording` (leaf 11), where no competing host-codebase precedent exists.

Adjustment 2, preflight checkpoint: the same live evidence cuts the other way, so I hold. Both shipped blueprints make preflight a checkpoint — `backlink-preflight` is `checkpoint: true` ("Stops at the preflight checkpoint for user approval") and `seo-spider-preflight` is `checkpoint: true`. Codex's claim that preflight should only halt on missing input and carry no approval checkpoint argues from the brief's count and an abstract halt-vs-checkpoint distinction rather than from how the host blueprints actually work, which is the reasoning the rebuttal rule warns against; the framework itself defines a checkpoint as "a pause where you review before continuing" (`.claude/docs/framework-overview.md`). The one real tension is the brief's explicit "5 operator checkpoints," which enumerates the client-facing campaign approvals (angle, research QA, and the three deliverables) and omits preflight. So this is the single item synthesis must put to the operator: keep preflight `checkpoint: true` to match every shipped SEO blueprint (six gates, one a setup approval), or honor the brief's literal five by demoting preflight to a halt-only setup phase. I recommend the former on host-codebase-fit grounds, but it is an operator-intent call.

Net of the deeper round: the angle name is resolved (`pr-angle-review` + `scope: review`); the preflight checkpoint is the lone fork left for the operator to settle at synthesis.

## Addendum Log

- 2026-05-28: Initial Claude planning position written from the phase brief, the blueprint schema, both shipped SEO blueprints, `meta-create-blueprint`, the parent seed, the source prompt, and `SERIES.md`.
- 2026-05-28: Claude rebuttal addendum written against Codex's independent position, grounded in `SERIES.md` leaf slugs and `.claude/workflow/orchestrator/verification.md`; conceded two name corrections to Claude's own draft.
- 2026-05-28: Operator-authorized deeper round (rebuttal of Codex's rebuttal) appended after reading both shipped SEO blueprints; conceded angle-phase name `pr-angle-review` + `scope: review` on host-codebase precedent, held preflight `checkpoint: true`, and flagged the preflight-checkpoint-vs-brief's-five tension as the lone operator fork for synthesis.
