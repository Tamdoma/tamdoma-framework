# Planning Plan — 01 backlink-audit-blueprint-scaffold

## User Intent Snapshot

**Requested change.** Stand up the empty `backlink-portfolio-audit` blueprint and the empty `test-audit-backlink-portfolio` audit skill so every later sub-issue ([02] through [14]) has a destination to write into.

**Outcome sought.** A discoverable blueprint markdown file on the `seo` workspace with the four-phase shape, checkpoints exactly on preflight and review, per-phase `scope` values, handoff stubs naming the boundary plus a single-line artifact category, and a structural-placeholder `constraints:` section. Plus a peer-shape audit skill folder produced through `meta-create-skill` with the meta-skill's default scaffold preserved as-is and three `.gitkeep` files added to reach top-level parity with `test-audit-technical-seo`. All produced through `meta-create-blueprint` and `meta-create-skill`, not by hand.

**Why this matters now.** The full backlink-audit decomposition has 14 dependent sub-issues. None of them can land if the destination paths do not exist. This sub-issue is the unblocking step for the entire tree.

**Constraints and exclusions.**
- No phase wiring beyond stub handoffs. Phase bodies are populated by [04] through [14].
- No `subroutines:` declarations on any phase. Those are registered through `meta-update-skill-subroutines` from later sub-issues.
- No backlink-specific kit content. The patent kit is [02], the humanizer kit is [03], disavow rules are [11], fixtures are [13].
- No deviation from the meta-skills. Hand-rolled blueprint or skill content fails this sub-issue's acceptance.
- No edit to `.claude/workspaces/seo/manifest.yaml`. Registration is path + frontmatter + resolver visibility.

**Decision trigger.** Both consultants converged after one rebuttal round and a user-requested deeper round. No real forks remain. User approves before I-draft begins.

## Scope

In scope:

- Run `meta-create-blueprint` to produce `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` with pinned frontmatter, the four-phase shape, per-phase `scope` values, checkpoints on preflight and review, handoff stubs naming boundary + single-line artifact category, and a structural-placeholder `constraints:` section.
- Verify the new blueprint is discoverable through the live resolver listing — the same interface `admin-select-blueprint` reads.
- Run `meta-create-skill` once with `name: test-audit-backlink-portfolio`, `output-type: artifact`, and a description naming setup, pull, analysis, and review.
- Add exactly one narrow folder-normalization step: create `.gitkeep` files in `docs/`, `libraries/`, and `subroutines/` so the new skill's top-level directory layout matches `test-audit-technical-seo`.
- Verify the new skill is accepted by `bun run skills:scan --json`.

Out of scope:

- Any subroutine procedure file authored by this issue.
- Any backlink-specific kit content (patent, data study, humanizer, disavow rules, fixtures, test corpus).
- Any phase logic beyond stub handoffs.
- Any consumer-project edits.
- Any `manifest.yaml` edit. Registration in this repo is path + frontmatter, not a list edit.

## Non-goals

- Do not edit `technical-seo-audit`, its blueprint, or its skill.
- Do not pre-create kit subfolders that later sub-issues own (`patent-reference/`, `data-studies/`, `humanizer-contract/`, `disavow-rules/`, `fixtures/`, `test-corpus/`).
- Do not invent a parallel manifest key or registry path.
- Do not author content inside the meta-skill default outputs (no edits to `kit/quickref.md`, no edits to the QA rule-pack stub if produced, no procedure bodies).

## Deliverables

- `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` produced by `meta-create-blueprint`, containing:
  - **Frontmatter** (pinned):
    - `name: backlink-portfolio-audit`
    - `version: "1.0.0"`
    - `type: blueprint`
    - `workspace_package: seo`
    - `workspace_scope: named`
    - `artifact_root: seo/`
    - `planning_root: .spec/workspaces/seo/`
  - **Phases**:
    - `backlink-preflight` — skill `test-audit-backlink-portfolio`, scope `setup`, checkpoint `true`
    - `backlink-pull` — skill `test-audit-backlink-portfolio`, scope `pull`, checkpoint `false`
    - `backlink-analysis` — skill `test-audit-backlink-portfolio`, scope `analysis`, checkpoint `false`
    - `backlink-review` — skill `manual`, scope `review`, checkpoint `true` with `actor: user`
  - **Handoff stubs**: each phase-to-phase boundary names a single-line artifact category label only (e.g., "phase manifest", "anchor inventory", "domain graph", "review packet"). No filenames, no extensions, no schema bodies, no rule logic.
  - **Constraints block**: structural placeholder only. Scope-stop language ("audit collection, analysis, review — no remediation") lives in this issue plan and the meta-skill description input, not in the generated blueprint.
  - **No `subroutines:` declarations** on any phase.
- `.claude/workspaces/seo/manifest.yaml` is **unchanged**. Registration is path + frontmatter + resolver visibility.
- `.claude/skills/test-audit-backlink-portfolio/` produced by `meta-create-skill`, containing:
  - The meta-skill's default whole-skill scaffold preserved as-is: `SKILL.md` (with validation checklist, quality criteria, log content), `kit/quickref.md`, `scripts/.gitkeep`, plus any QA rule-pack stub or other default-contract output.
  - Exactly three additional `.gitkeep` files added by the folder-normalization step: `docs/.gitkeep`, `libraries/.gitkeep`, `subroutines/.gitkeep`.
  - Top-level layout: `SKILL.md`, `docs/`, `kit/`, `libraries/`, `scripts/`, `subroutines/` — peer parity with `test-audit-technical-seo` at the directory level.

## Inputs reviewed

- `issues/P-draft-seo-backlink-portfolio-blueprint.md` (parent seed report).
- `.claude/workspaces/seo/blueprints/technical-seo-audit.md` (reference blueprint shape).
- `.claude/workspaces/seo/manifest.yaml` (current shape: `name`, `scope`, `default_artifact_root`, `default_planning_root`).
- `.claude/skills/test-audit-technical-seo/` (peer skill layout).
- `.claude/skills/meta-create-blueprint/SKILL.md` (creation contract).
- `.claude/skills/meta-create-skill/SKILL.md` (creation contract; default output is `SKILL.md` + `kit/quickref.md` + `scripts/.gitkeep` + QA rule-pack stub).
- `.claude/hooks/infrastructure/blueprint-resolution.ts` (resolver: scans `.claude/workspaces/*/blueprints/*.md` and validates frontmatter against the workspace manifest's package roots).
- `.claude/skills/admin-select-blueprint/` (live blueprint discovery interface).

## Inherited agreements (formalized)

- Four phases: `backlink-preflight`, `backlink-pull`, `backlink-analysis`, `backlink-review`.
- Checkpoints exactly on preflight (true) and review (true, actor user). Pull and analysis run without checkpoints.
- Per-phase `scope` values: `setup`, `pull`, `analysis`, `review`.
- Skill folder layout matches `test-audit-technical-seo` at the top-level directory layout, with documented exceptions for meta-skill-default content (e.g., `kit/quickref.md`).
- Blueprint registration is path + valid frontmatter + resolver visibility. No `manifest.yaml` edit.
- Handoff stubs name boundary + single-line artifact category label only.
- `constraints:` block is a structural placeholder.
- `subroutines:` omitted on every phase in this issue.

## Findings

- **`manifest.yaml` registration is path + frontmatter, not a list edit.** Repo evidence (`blueprint-resolution.ts`, `admin-select-blueprint`) confirms the live resolver scans `.claude/workspaces/*/blueprints/*.md` and validates each file's frontmatter against the workspace manifest's package roots. The SEO `manifest.yaml` declares only package shape (`name`, `scope`, `default_artifact_root`, `default_planning_root`); there is no blueprint catalog to append to.
- **`meta-create-skill` default output has a known peer-shape gap.** The default produces `SKILL.md` (with validation checklist, quality criteria, and log content), `kit/quickref.md`, `scripts/.gitkeep`, plus a QA rule-pack stub. `docs/`, `libraries/`, and `subroutines/` are not in the default scaffold and must be added by a narrow normalization step using `.gitkeep` files.
- **`meta-create-blueprint` default output is a markdown file at the workspace blueprints path with frontmatter.** The implementation issue must verify the produced file matches the pinned frontmatter contract before sign-off.
- **Phase dispatch needs `scope` values when three phases share the same skill.** Without explicit scopes (`setup`, `pull`, `analysis`, `review`), the executor has nothing to disambiguate which phase routine to run inside `test-audit-backlink-portfolio`.

## Judge synthesis

The two consultants converged after one rebuttal round and a user-requested deeper round. The substantive disagreements were resolved by repo evidence in three cases and by a middle-ground compromise in one. Neither consultant's authorship is itself evidence; the synthesis weighs each fork on what the repo and the meta-skill contracts actually support.

**Fork 1 — Registration mechanism.** Initial Claude position carried forward the seed's "manifest.yaml (or adjacent registry)" hedging. Codex inspected `blueprint-resolution.ts` and `admin-select-blueprint` and found the resolver works on path + frontmatter scanning, with no `blueprints:` list to append to. **Codex wins on evidence.** Claude conceded in first rebuttal. The merged plan drops any `manifest.yaml` edit and verifies discoverability through the resolver listing.

**Fork 2 — "Metadata only" SKILL.md framing.** Initial Claude position said "SKILL.md at root with metadata only." Codex flagged that `meta-create-skill` produces substantial default content (validation checklist, quality criteria, log) — that content is the contract. **Codex wins on evidence.** Claude conceded in second-round rebuttal. The merged plan accepts the meta-skill's default whole-skill scaffold as-is; the prohibition is on backlink-issue content (procedures, kit knowledge, libraries, scripts, subroutine bodies), not on meta-skill default content.

**Fork 3 — One-shot invocation versus narrow normalization.** Initial Claude position argued "no second invocation; fix inputs, not outputs." Codex showed the meta-skill default is missing `docs/`, `libraries/`, `subroutines/` relative to the peer skill, so a small structural follow-up is required to reach peer-shape parity. **Codex wins on evidence.** Claude conceded in second-round rebuttal. The merged plan: invoke each meta-skill once with correct inputs, then perform exactly one narrow normalization step adding only `.gitkeep` files to the missing peer-shape folders. Anything beyond that — editing produced content, second invocations, hand-written content in any leaf — remains forbidden.

**Fork 4 — Handoff stub specificity.** Initial Claude position named concrete artifact filenames (`manifest.json`, `raw/anchors.csv`). Codex argued for "expected artifact category" framing only, leaving filenames to later issues. **Merged.** Claude was right that the blueprint needs *something* concrete enough that [14]'s validators have a stable hook surface. Codex was right that exact filenames pre-empt decisions owned by the data-pull and validator issues. The merged compromise: stubs name the phase-to-phase boundary plus a single-line artifact category label (e.g., "phase manifest", "anchor inventory", "domain graph", "review packet"). No filenames, no extensions, no schema bodies, no rule logic.

**Fork 5 — Constraints block content (round-trip convergence).** Initial Codex position wanted scope-stop language in the blueprint. Claude argued for empty. In first rebuttal Claude leaned toward Codex's wording; in Codex's rebuttal, Codex withdrew toward Claude's empty/placeholder framing because scope-stop wording risks turning the placeholder into premature owned content. Both ended at the same place. The merged plan: `constraints:` section is a structural placeholder; scope-stop language lives in the issue plan and the meta-skill description input.

**Convergent additions** (no real disagreement; both consultants accepted): frontmatter fields pinned, per-phase `scope` values, `output-type: artifact` for the skill, `bun run skills:scan --json` as the skill verification command, "read meta-skills first" pre-work step, escalation rule (if either meta-skill cannot produce the required shape, file a meta-skill repair seed; do not hand-roll).

**Inspect-and-decide items** (handled by the implementation issue, not pre-decided here): `kit/quickref.md` content, the QA rule-pack stub, any subroutine procedure stubs `meta-create-skill` may produce. Allowed if they are meta-skill defaults with no backlink-specific leakage; neutralized if they pre-empt content owned by [02], [03], [05], [11], or [13].

## Decision

Use the meta-skills as the single creation path. Pin every input. Verify every output. Allow exactly one narrow folder-normalization step on the skill side (`.gitkeep` files in `docs/`, `libraries/`, `subroutines/`). Allow no edits to `manifest.yaml`. Allow no hand-rolled blueprint or skill content beyond the meta-skill defaults plus the three `.gitkeep` files needed for peer-shape parity.

If either meta-skill cannot produce the required shape, stop and file a separate seed for meta-skill repair. Do not work around either meta-skill in this issue.

## Detailed checklist

**Workstream A — Read first, write nothing.**
- [ ] Read `.claude/skills/meta-create-blueprint/SKILL.md` end to end. Capture inputs, target paths, frontmatter rules.
- [ ] Read `.claude/skills/meta-create-skill/SKILL.md` end to end. Capture inputs, target paths, default output content (`SKILL.md`, `kit/quickref.md`, `scripts/.gitkeep`, QA rule-pack stub).
- [ ] Read `.claude/workspaces/seo/blueprints/technical-seo-audit.md`. Capture phase header style, checkpoint syntax, handoff syntax, constraints section style.
- [ ] Read `.claude/skills/test-audit-technical-seo/SKILL.md`. Capture metadata header style.
- [ ] Read `.claude/workspaces/seo/manifest.yaml`. Confirm current shape: `name`, `scope`, `default_artifact_root`, `default_planning_root` only. Confirm no `blueprints:` key.
- [ ] Read `.claude/hooks/infrastructure/blueprint-resolution.ts` and the `admin-select-blueprint` interface. Confirm the resolver scans `.claude/workspaces/*/blueprints/*.md` and validates frontmatter.

**Workstream B — Create the blueprint.**
- [ ] Invoke `meta-create-blueprint` with `name: backlink-portfolio-audit`, `workspace: seo`, phase list `[backlink-preflight, backlink-pull, backlink-analysis, backlink-review]`.
- [ ] Confirm the produced file at `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`.
- [ ] Confirm frontmatter exactly: `name: backlink-portfolio-audit`, `version: "1.0.0"`, `type: blueprint`, `workspace_package: seo`, `workspace_scope: named`, `artifact_root: seo/`, `planning_root: .spec/workspaces/seo/`.
- [ ] Set checkpoints: `backlink-preflight: true`, `backlink-pull: false`, `backlink-analysis: false`, `backlink-review: { required: true, actor: user }`.
- [ ] Set per-phase skill dispatch: preflight/pull/analysis use `test-audit-backlink-portfolio` with scopes `setup`, `pull`, `analysis`; review uses `manual` with `actor: user` and scope `review`.
- [ ] Add handoff stubs naming each boundary + a single-line artifact category label only ("phase manifest", "anchor inventory", "domain graph", "review packet" — final wording is the implementation issue's call, but they must be category labels, not filenames). No filenames, no extensions, no schema bodies, no rule logic.
- [ ] Leave `constraints:` block as a structural placeholder.
- [ ] Confirm no `subroutines:` declarations on any phase.

**Workstream C — Verify blueprint registration.**
- [ ] Verify `.claude/workspaces/seo/manifest.yaml` is unchanged.
- [ ] Verify the new blueprint is discoverable through the resolver listing (the same interface `admin-select-blueprint` reads).

**Workstream D — Create the skill.**
- [ ] Invoke `meta-create-skill` with `name: test-audit-backlink-portfolio`, `output-type: artifact`, and a description naming setup, pull, analysis, review (the description input is where scope-stop language belongs).
- [ ] Confirm the produced scaffold contains the meta-skill default content: `SKILL.md` with validation checklist, quality criteria, log content; `kit/quickref.md`; `scripts/.gitkeep`; plus any QA rule-pack stub the meta-skill produces.
- [ ] **Inspect-and-decide on default content.** If `kit/quickref.md`, the QA rule-pack stub, or any auto-generated subroutine procedure stub leaks content owned by [02], [03], [05], [11], or [13] (especially disavow rules, fixtures, or backlink-specific procedure bodies), neutralize the leakage by removing the offending content while leaving the structural file in place. If the leakage is too large to neutralize cleanly, escalate per Workstream G.

**Workstream E — Folder normalization.**
- [ ] Add `.gitkeep` files to `.claude/skills/test-audit-backlink-portfolio/docs/`, `.claude/skills/test-audit-backlink-portfolio/libraries/`, and `.claude/skills/test-audit-backlink-portfolio/subroutines/`.
- [ ] Diff the new skill's top-level directory listing against `.claude/skills/test-audit-technical-seo/`. Layouts must be identical at the top level. Document any meta-skill-default exceptions (e.g., `kit/quickref.md` if the peer skill does not have it — meta-skill default wins).

**Workstream F — Verification.**
- [ ] Run `bun run skills:scan --json`. Confirm the new skill is accepted with no errors.
- [ ] Run the blueprint resolver listing (whatever interface `admin-select-blueprint` uses). Confirm `backlink-portfolio-audit` appears alongside `technical-seo-audit`.
- [ ] Inspect `git --no-pager diff`. Confirm the diff contains only: the new blueprint file, the new skill folder with meta-skill default content, the three `.gitkeep` normalization files, and any meta-skill log/rule-pack output that is part of the meta-skill default contract.
- [ ] Confirm `technical-seo-audit` blueprint and `test-audit-technical-seo` skill are unedited.
- [ ] Confirm no consumer-project files outside `.claude/` were touched.

**Workstream G — Escalation gate.**
- [ ] If `meta-create-blueprint` cannot produce a file matching the pinned frontmatter contract, stop and file a separate seed for meta-skill repair.
- [ ] If `meta-create-skill` produces backlink-specific content that cannot be neutralized cleanly, stop and file a separate seed for meta-skill repair.
- [ ] Do not hand-roll either output as a workaround. The whole point of this seed is that the meta-skills are the contract source.

**Sign-off prerequisites.**
- [ ] Synthesis is internally consistent and resolves all four substantive forks (verified by this brief).
- [ ] User explicitly approves before I-draft begins.

## Acceptance criteria

This sub-issue lands when:

1. `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` exists, was produced through `meta-create-blueprint`, contains the pinned frontmatter, the four-phase shape with per-phase `scope` values and skill dispatch (three phases on `test-audit-backlink-portfolio`, review on `manual`), checkpoints exactly on preflight (true) and review (true with actor user), handoff stubs naming boundary + single-line artifact category label only, a structural-placeholder `constraints:` section, and no `subroutines:` declarations.
2. `.claude/workspaces/seo/manifest.yaml` is unchanged. Discoverability of the new blueprint is verified through the resolver listing.
3. `.claude/skills/test-audit-backlink-portfolio/` exists, was produced through `meta-create-skill`, contains the meta-skill's default whole-skill scaffold preserved as-is, plus exactly three `.gitkeep` files added in `docs/`, `libraries/`, and `subroutines/`. Top-level directory layout matches `test-audit-technical-seo`.
4. `bun run skills:scan --json` accepts the new skill.
5. No backlink-specific procedures, kit knowledge, libraries, scripts, or subroutine bodies have been authored. Any meta-skill-default content (e.g., `kit/quickref.md`, QA rule-pack stub) has been inspected and either preserved as-is or neutralized for backlink-specific leakage.
6. No edits to `technical-seo-audit`, its blueprint, or its skill.
7. No edits to consumer-project files outside `.claude/`.
8. `git --no-pager diff` contains only the new scaffold files, the three `.gitkeep` normalization files, and meta-skill default-contract output.

## Done means

A planner can list available blueprints in the SEO workspace and see `backlink-portfolio-audit` discovered through the resolver. They can `cd` into `.claude/skills/test-audit-backlink-portfolio/` and find the same six-element top-level shape as `test-audit-technical-seo/`. Every later sub-issue ([02] through [14]) has a stable destination to write into. Nothing else has changed in the framework.

## Addendum log

- 2026-04-29: Imported from `issues/P-draft-seo-backlink-portfolio-blueprint.md` (parent seed). Initial planning brief drafted.
- 2026-04-29: Codex independent planning position written from `planning/plan.md` and live repo context; `planning/claude.md` was not read.
- 2026-04-29: Claude independent planning position written from the parent seed and `planning/plan.md`; `planning/codex.md` was not read.
- 2026-04-29: Codex rebuttal addendum written against Claude's independent planning position only; Claude's rebuttal addendum was not read.
- 2026-04-29: Claude rebuttal addendum written against Codex's independent position. Material concessions: registration is path+frontmatter not list-edit, frontmatter pinned, per-phase scopes added, folder-gap normalization required, verification commands named.
- 2026-04-29: Claude second-round rebuttal written at user request, responding only to Codex's rebuttal. Conceded "metadata only" framing; conceded "no second invocation" was too strict; converged on structural-placeholder constraints block. Held: handoff stubs name single-line artifact category label per boundary.
- 2026-04-29: Synthesis written. All four substantive forks resolved: registration mechanism (Codex), SKILL.md framing (Codex), one-shot vs normalization (Codex), handoff stub specificity (merged compromise). Constraints block round-tripped to convergence. Issue root advanced from `P-draft` to `P-synth`. Awaiting user approval before transition to `I-draft`.
