# Position

Implement this leaf as a single pure blueprint manifest at `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`, with no sibling artifacts created in this issue. The planning phase already resolved the phase spine, checkpoint count, target workspace, output root, and contract split, so the implementation should be a careful transcription into the existing SEO blueprint shape rather than a fresh design pass.

The host-codebase fit is strong: `.claude/workspaces/seo/manifest.yaml` already declares the named SEO workspace defaults, and the two existing SEO blueprints are frontmatter plus prose files under `.claude/workspaces/seo/blueprints/`. The `meta-create-blueprint` contract says generated manifests stay one markdown file, while co-located domain artifacts belong in a sibling umbrella folder outside `blueprints/` (`.claude/skills/meta-create-blueprint/SKILL.md`). This leaf should reference the future umbrella path only as a contract placeholder; it should not create that folder.

The manifest should keep `browser-core` as the browser automation lane, but it should describe that lane through the framework's actual browser model: the global `browser-core` skill and `connectors/browser-automation`, with browser packs reserved for later stable recipes, not invented in this blueprint (`.claude/docs/architecture.md`, `.claude/docs/browser-packs.md`).

# Recommended Direction

Build the manifest directly from the synthesized planning decision.

Use this frontmatter skeleton:

```yaml
---
name: data-led-pr-campaign
version: "1.0.0"
type: blueprint
workspace_package: seo
workspace_scope: named
artifact_root: seo/
planning_root: .spec/workspaces/seo/
phases:
  - name: pr-campaign-preflight
    skill: browser-core
    checkpoint: true
    scope: preflight
  - name: pr-prompt-intake
    skill: browser-core
    checkpoint: false
    scope: prompt-intake
  - name: pr-angle-review
    skill: manual
    checkpoint: true
    actor: user
    scope: review
  - name: pr-research-build
    skill: browser-core
    checkpoint: false
    scope: research-build
  - name: pr-research-qa
    skill: browser-core
    checkpoint: true
    scope: research-qa
  - name: pr-press-release
    skill: browser-core
    checkpoint: true
    scope: press-release
  - name: pr-research-article
    skill: browser-core
    checkpoint: true
    scope: research-article
  - name: pr-journalist-pitch
    skill: browser-core
    checkpoint: true
    scope: journalist-pitch
  - name: pr-browser-core-recording
    skill: browser-core
    checkpoint: false
    scope: recording
  - name: pr-final-review
    skill: internal
    checkpoint: false
    scope: final-review
---
```

Do not add `subroutines:` yet. The planning decision says manual phases omit it, and `meta-create-blueprint` says delegated phases omit the key unless a non-empty ordered list is intentionally hard-pinned (`.claude/skills/meta-create-blueprint/SKILL.md`). The PR-specific subroutine and skill-shape choices belong to `03p-pr-skill-contracts`, so this leaf should keep target selection delegated and record the gaps in prose.

Mirror the live SEO blueprint body order:

1. Title and one-paragraph purpose.
2. `## Workflow` with the ten-phase ASCII flow and six checkpoint markers.
3. `## Phase Intent` with one short subsection per phase.
4. `## Handoffs` with adjacent boundary criteria.
5. `## Phase Contracts`.
6. `## User Checkpoints`.
7. `## Constraints`.
8. `## Skill Gap Analysis`.

The Phase Contracts section is the most important implementation surface. It should include:

- Nine adjacent handoff rows using `enforced_by: handoff-schema`, `blocks_at_kind: hook`, `blocks_at_target: validate-handoff-schema`, and evidence `.claude/hooks/validation/validate-handoff-schema.ts`; the contracts verifier accepts this owner/evidence pair (`.claude/workflow/scripts/contracts-verify.ts`).
- Four final-review barrier rows using `enforced_by: deterministic-deliverable-verification`, `blocks_at_kind: phase`, `blocks_at_target: pr-final-review`, and evidence `.claude/workflow/orchestrator/verification.md`: one each from `pr-press-release`, `pr-research-article`, `pr-journalist-pitch`, and `pr-browser-core-recording`. Deterministic verification owns declared output-path existence and placeholder-text checks, so it is the correct existing owner for the hard deliverable gate (`.claude/workflow/orchestrator/verification.md`).
- Advisory rows for semantic research-QA verdict and PDF styling, each naming the sibling issue that creates the future owner plus a `Promotion criterion:` sentence. The current verifier accepts advisory text, but blocking rows must use existing owners (`.claude/skills/meta-create-blueprint/SKILL.md`).
- No browser-pack rows and no pack IDs. Browser packs are recipe references above `browser-core`; this issue has no verified pack to reference (`.claude/docs/browser-packs.md`).

For verification, run `bun run contracts:verify` after writing the manifest. I would not require the full `bun run framework:verify` for this leaf unless `contracts:verify` exposes a broader dependency problem, because the planning decision chose the targeted command and `framework:verify` is a larger regression suite that already shells through `contracts:verify` (`.claude/docs/framework-overview.md`).

# Risks

- `browser-core` is a global skill dev-home at `.claude/browser-core/`, not a normal `.claude/skills/<name>/` package in this checkout. The manifest can still use the planning-approved lane, but the Skill Gap Analysis must make the distinction explicit so reviewers do not confuse browser access with a completed PR domain skill (`.claude/docs/architecture.md`).
- `pr-final-review` with `skill: internal` will not itself produce a normal skill deliverable, so the deterministic contract must point from the four producing/evidence phases to `pr-final-review` rather than relying on vague final-review prose (`.claude/workflow/orchestrator/verification.md`).
- The implementation brief currently says to validate against `.claude/schemas/blueprint.schema.yaml`, but the repo's enforceable targeted command here is `bun run contracts:verify`. If an ad hoc schema check is added, keep it secondary and do not turn this leaf into validator tooling work.
- The planning plan's `Issue root:` line still records the pre-implementation `P-synth` path. That is phase-history context, not an implementation blocker; do not rewrite the planning decision just to refresh that path.

# Simpler Alternative

The tempting simpler path is to add only the frontmatter and a short Workflow/Handoffs body. I do not recommend it. This issue's value is the durable contract surface: downstream leaves need stable phase names, checkpoint boundaries, and Phase Contracts. A manifest without complete Phase Contracts would pass as documentation-shaped prose but would not give the sibling leaves the spine they are waiting on.

The reasonable simplification is narrower: keep prose concise and avoid creating any umbrella folder, prompt template, schema, browser pack, or PR-specific skill. Let this leaf be the manifest spine only.

# Checklist

- [ ] Confirm no `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` already exists.
- [ ] Create only `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`.
- [ ] Use SEO workspace metadata: `workspace_package: seo`, `workspace_scope: named`, `artifact_root: seo/`, `planning_root: .spec/workspaces/seo/`.
- [ ] Encode the ten planning-approved phases in order.
- [ ] Mark exactly six checkpoints: preflight, angle review, research QA, press release, research article, journalist pitch.
- [ ] Use `pr-angle-review` as the manual user phase and record the mapping from leaf `05s-pr-angle-checkpoint`.
- [ ] Omit `subroutines:` on every phase for now.
- [ ] Keep all hard outputs under `seo/deliverables/pr/` in prose and handoff criteria.
- [ ] Add nine adjacent `handoff-schema` blocking rows.
- [ ] Add four deterministic final-review barrier rows targeting `pr-final-review`.
- [ ] Add advisory rows for research-QA verdict semantics and PDF styling, with promotion criteria and sibling owner references.
- [ ] Add a Skill Gap Analysis that distinguishes existing `manual`, global `browser-core`, existing `internal`, and missing PR-specific domain skills.
- [ ] Verify no Good Gene Medical, No-Relief Nights, or other client-specific facts appear.
- [ ] Verify no files or folders were created under `.claude/workspaces/seo/blueprints/` except the manifest.
- [ ] Run `bun run contracts:verify` and fix findings caused by the new blueprint.

## Rebuttal Addendum

Claude's core correction is right: do not put the two semantic gates in the `### Advisory` table if every phase is already classified by the blocking handoff chain. The live verifier classifies a phase once per Phase Contract table and emits `overclassified-phase` when the same phase appears across Blocking plus Advisory or No Blocking, so the planning intent must be implemented as constraint prose rather than advisory rows (`.claude/workflow/scripts/contracts-verify.ts`). This is a good host-codebase-fit correction because both existing SEO blueprints keep Advisory and No Blocking as empty tables and put semantic rules in `## Constraints`.

I would amend my independent direction in three places.

First, keep all three Phase Contract table skeletons, but leave `### Advisory` and `### No Blocking Cross-Phase Contract` empty. Move `research-QA-verdict-before-final-copy` and `design-system-styling-before-PDF` into `## Constraints`, with the sibling owner and promotion criterion stated there. That preserves the planning decision's intent without pretending today's verifier can inspect the future artifact status field.

Second, I do not agree with shrinking the deterministic final-review barrier to only one row from `pr-browser-core-recording` to `pr-final-review`. Multiple blocking rows keep the same classification category, so they do not trigger overclassification; the code deduplicates category membership per phase before checking for multiple categories (`.claude/workflow/scripts/contracts-verify.ts`). The manifest should keep four deterministic final-review rows, one each from `pr-press-release`, `pr-research-article`, `pr-journalist-pitch`, and `pr-browser-core-recording`, all with `source_artifact` and `consumer_artifact` set to `-`. That better matches the approved plan's final barrier: final review depends on all three hard deliverables plus browser evidence, not only the recording evidence.

Third, Claude is right to be cautious about `skill: internal` for `pr-final-review`. The live phase-actor resolver treats `skill: manual` plus `checkpoint: false` as a system-handled phase, while `skill: manual` plus `checkpoint: true` is user-handled (`.claude/hooks/infrastructure/phase-actor.ts`). The safer implementation shape for `pr-final-review` is therefore `skill: manual`, `checkpoint: false`, `actor: system`, `scope: final-review`. This keeps final review framework-owned and non-checkpointed without leaning on an implicit `internal` skill package.

I otherwise agree with Claude's implementation posture: one manifest only, section skeleton cloned from the SEO examples, exact table headers, failure-code family `PCC-DLPR-001` onward, no prompt templates or browser packs in this leaf, and targeted verification with `bun run contracts:verify`.

## Addendum Log

- 2026-05-27: Placeholder file created during series materialization.
- 2026-05-28: Independent Codex implementation position written from the synthesized planning decision, live SEO blueprint examples, blueprint contracts, browser architecture docs, and contract verifier surfaces.
- 2026-05-28: Rebuttal addendum accepted Claude's verifier-table correction, kept the four-row deterministic final-review barrier, and switched final-review guidance toward `manual` + `actor: system` based on the live phase-actor resolver.

