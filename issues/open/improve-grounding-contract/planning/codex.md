# Position

The planning brief is directionally right and should proceed as a contract-only tightening of the issue-lifecycle grounding rules, with one important planning constraint: the implementation should avoid inventing any executable grounding framework and should instead strengthen the existing prose contracts, issue artifact expectations, and review findings that the global skills already own. The local repo contract splits authority between global issue skills and `issues/.scripts/lifecycle.ts`: the skills own prompt-native phase semantics and materialization templates, while the lifecycle module owns executable parser/writer law and `issues/config.yaml` owns grounding configuration (`.claude/docs/reference-index.md`, `issues/.scripts/lifecycle.ts`, `issues/config.yaml`). That means this issue should edit global skill instructions and configuration defaults, not lifecycle state or transition mechanics (`issues/.scripts/lifecycle.ts`, `.claude/docs/reference-index.md`).

The core defect is not that grounding is absent; it is that the current grounding contract is mostly self-attested. The shared consult/check/implement grounding block requires reading configured grounding, using `grounding.index`, consulting configured docs, and emitting `(read)`, `(confirmed)`, or `(diverged)`, but a `(confirmed)` footer entry currently needs no checkable symbol, line range, or minimal evidence locator (`~/.claude/skills/consult-issue/SKILL.md`, `~/.claude/skills/check-issue/SKILL.md`, `~/.claude/skills/implement-issue/SKILL.md`). The same contract asks `planning/plan.md` and `implementation/plan.md` to store `## Grounding Anchors` as a flat list of paths, so downstream reviewers must re-infer what each anchor proved (`~/.claude/skills/consult-issue/SKILL.md`). This is the right place to improve trust without adding behavior.

The brief's "byte-identical shared block" direction is worth keeping, but I would tighten its scope to four runtime consumers of the grounding block: consult, check, implement, and merge. `init-issues` should remain a config-builder and payload-stamping skill; it should only be touched if the accepted config examples or payload origin text must reflect the same config vocabulary, because it does not currently carry the shared `## Codebase Grounding` block (`~/.claude/skills/init-issues/SKILL.md`). That keeps the change minimal while still satisfying the issue's mirror requirement across `.claude` and `.codex` copies.

The live surfaces confirm three real divergences the implementation plan should preserve as first-class acceptance criteria. First, `merge-issue` has a compressed grounding variant, including a hardcoded Tamdoma vocabulary example and a `last_verified_at` note, while consult/check/implement carry the fuller grounding methodology (`~/.claude/skills/merge-issue/SKILL.md`, `~/.claude/skills/consult-issue/SKILL.md`). Second, `implement-issue` embeds Tamdoma-style example paths in its index-update rule even though the configured repository vocabulary says grounding paths come from `issues/config.yaml` and `grounding.indexed_scopes` (`~/.claude/skills/implement-issue/SKILL.md`, `issues/config.yaml`). Third, check-issue already has a severity-ordered grounding findings list, but it does not name an unanchored codebase-contract assertion as its own review defect (`~/.claude/skills/check-issue/SKILL.md`). These are concrete enough to plan and verify.

The strongest version of this plan is not "read more"; it is "make every meaningful assertion cheaper to audit." The shared block should say that an index row can route the consultant to a surface but cannot by itself substantiate a codebase contract; before asserting behavior, ownership, existing primitives, or absence of an existing primitive, the relevant live surface must be opened in the same pass (`.claude/docs/llm-context.md`, `.claude/docs/reference-index.md`). The footer should stay compact, but `(confirmed)` and `(diverged)` should carry a minimal locator such as a symbol, heading, or line span. The anchors should stay inside the existing `## Grounding Anchors` section, but each anchor should include a short reason so a later reviewer knows what the path was meant to prove. This improves auditability without adding a new section, schema field, lifecycle phase, or helper API.

# Recommended Direction

Proceed with the planning brief's four-workstream shape, with three refinements before synthesis:

1. Treat consult/check/implement/merge as the byte-identical shared-block targets, mirrored in both `~/.claude` and `~/.codex`; treat init-issues as a config-seed alignment target only if implementation changes accepted config wording or payload expectations (`~/.claude/skills/init-issues/SKILL.md`).
2. Define the canonical block as a prose contract, not an executable mechanism: minimum live-surface read floor, no-broad-scan ceiling, split precedence for docs versus live code, selective index use, mid-lifecycle freshness spot-checks, and compact evidence locators on confirmed/diverged claims (`~/.claude/skills/consult-issue/SKILL.md`, `.claude/docs/llm-context.md`).
3. Make checkability the deciding test for every wording change: a future check-issue pass should be able to identify missing anchors, stale anchors, ungrounded codebase assertions, doc/code drift, vocabulary drift, and indexed-surface drift from the existing plan and consultant-file sections (`~/.claude/skills/check-issue/SKILL.md`).

My recommended implementation boundary is:

- Replace `## Codebase Grounding`, `## Per-Skill Anchor Map`, and `## Activation And Fallback` in consult/check/implement/merge with one byte-identical block in `.claude`, then mirror the same text to `.codex`.
- Update each relevant `## Anchor Capture Format` locally rather than forcing one identical anchor section across all skills, because the skills perform different lifecycle jobs: consult writes plan/consultant artifacts, implement edits code, check reviews, and merge audits index/documentation drift.
- Add a grounded-absence clause to consult's `## Standard Review Sequence` instead of creating a new section: absence-of-primitive claims must name the searched surfaces or configured index slices.
- Delete hardcoded Tamdoma vocabulary/path examples from framework-agnostic skills and defer to configured docs, `grounding.index`, and `grounding.indexed_scopes`.
- Leave `issues/.scripts/lifecycle.ts`, `state.yaml`, lifecycle transitions, issue folder naming, and helper interfaces unchanged; the lifecycle module already exposes parser validation and phase/transition behavior the issue explicitly wants to preserve (`issues/.scripts/lifecycle.ts`).

# Risks

The main risk is turning a compact grounding improvement into a sprawling meta-framework. The planning brief should explicitly reject any new config field, schema, helper command, include/transclude system, or generated glossary unless synthesis uncovers a hard contradiction, because the current lifecycle parser already treats malformed `grounding` config as an error and the issue does not need new executable law (`issues/.scripts/lifecycle.ts`).

The second risk is over-specifying footer syntax. A symbol, heading, or line span should be enough. Requiring exact line spans everywhere could become noisy in long markdown files and brittle across edits; allowing a symbol or heading gives the same spot-audit value while respecting markdown-heavy skill files (`~/.claude/skills/consult-issue/SKILL.md`).

The third risk is byte-identical block drift during implementation. Because these are global files outside the repo root and mirrored across `.claude` and `.codex`, verification must compare extracted block text, not rely on visual review. The issue should require a deterministic extraction/diff command or a short script run over all eight target files, with init-issues excluded from the identical-block comparison unless the final synthesis explicitly pulls it in (`~/.claude/skills/merge-issue/SKILL.md`, `~/.codex/skills/merge-issue/SKILL.md`).

The fourth risk is muddy doc-versus-code precedence. The configured docs define vocabulary and mental model, but live code and live skill text define behavior. The plan should use that split consistently: docs resolve terms like "issue lifecycle phase" or "config-grounded issue skills"; live surfaces resolve whether a footer, anchor section, parser, or transition actually exists (`.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`, `issues/.scripts/lifecycle.ts`).

# Simpler Alternative

A smaller viable change would only update consult/check/implement/merge grounding text to require evidence locators on `(confirmed)`/`(diverged)`, intent-bearing `## Grounding Anchors`, and a check-issue finding for ungrounded codebase assertions. That would address the highest-trust defects with fewer edits, but it would leave index freshness, grounded absence claims, pre-edit rechecks, and hardcoded framework vocabulary partially unresolved. I do not recommend the smaller path unless synthesis decides the byte-identical shared block creates too much edit risk.

# Checklist

- [ ] Preserve the issue's explicit non-goals: no lifecycle states, no new `issues/config.yaml` fields, no new plan/consultant sections, no lifecycle script behavior changes, and no include/transclude mechanism.
- [ ] Confirm the final target set before implementation: consult/check/implement/merge receive the shared byte-identical grounding block; init-issues is limited to config-seed wording unless synthesis expands its role.
- [ ] Draft one canonical `## Codebase Grounding` through `## Activation And Fallback` block that includes:
  - [ ] Config-first activation through `issues/config.yaml` and `parseIssuesConfig`.
  - [ ] Selective `grounding.index` use as lookup, not proof by itself.
  - [ ] Configured docs as vocabulary/naming truth.
  - [ ] Live surfaces as behavior/contract truth.
  - [ ] No-broad-scan ceiling plus minimum live-surface read floor.
  - [ ] Mid-lifecycle index freshness spot-check when a pass relies on or edits an indexed surface.
  - [ ] Compact footer locators for `(confirmed)` and `(diverged)`.
- [ ] Update consultant/plan anchor wording so `## Grounding Anchors` can carry `path - short reason`, and so unanchored codebase-contract assertions are a named defect.
- [ ] Update grounded absence wording so "no existing primitive covers this" must cite searched configured docs/index slices/live surfaces.
- [ ] Update implement-issue to re-confirm a cited anchor before editing the cited surface and to use `grounding.indexed_scopes` instead of baked-in Tamdoma path examples.
- [ ] Update check-issue to flag unanchored codebase-contract assertions as severity-ordered findings.
- [ ] Replace merge-issue's compressed grounding variant with the canonical block and remove the hardcoded Tamdoma vocabulary example plus `last_verified_at` prose.
- [ ] Mirror every `.claude` change into the `.codex` twin, preserving only intentional Claude/Codex role swaps.
- [ ] Verify extracted shared blocks are byte-identical across the four `.claude` files and four `.codex` files.
- [ ] Verify no lifecycle script, state shape, transition command, worktree behavior, or helper interface changed.
- [ ] Verify the resulting footer and anchor examples stay minimal enough to use in a real issue turn.

## Rebuttal Addendum

Claude's independent position is mostly correct, and synthesis should carry forward its central framing: the issue is not a grounding redesign, it is a conversion of self-attested grounding into checkable artifacts. The strongest pieces of Claude's position are the same pieces the live surfaces make necessary: an index row should route a pass but should not prove a codebase contract; `## Grounding Anchors` need a minimal reason instead of a bare path; `(confirmed)` and `(diverged)` need a compact evidence locator; absence-of-primitive claims need searched surfaces; and check-issue needs to name unanchored codebase-contract assertions as findings (`~/.claude/skills/consult-issue/SKILL.md`, `~/.claude/skills/check-issue/SKILL.md`). I would preserve those as synthesis inputs, not re-open them.

My first refinement is target-set clarity. Claude opens by describing "five near-copies," but the live skill split is more precise: consult/check/implement carry the full shared grounding block, merge carries a compressed/drifted variant, and init-issues is a config builder plus payload stamper rather than a consumer of the shared grounding block (`~/.claude/skills/consult-issue/SKILL.md`, `~/.claude/skills/merge-issue/SKILL.md`, `~/.claude/skills/init-issues/SKILL.md`). The synthesized plan should therefore keep the byte-identical block target to consult/check/implement/merge, mirrored to `.codex`, and touch init-issues only if config-seed wording or payload-origin wording needs alignment. Pulling init-issues into the byte-identical-block comparison would create an artificial failure mode.

My second refinement is sequencing without creating a new artifact contract. Claude's "freeze the canonical block in a scratch file first" is a good implementation tactic, but it should not become a deliverable or issue artifact requirement. The durable acceptance gate should be extracted-block equality across the eight target skill files, plus verification that per-skill deltas live outside the shared block. That fits the repo authority split: global skills own prompt-native contract text, while `issues/.scripts/lifecycle.ts` owns executable parser/writer law and should remain untouched (`.claude/docs/reference-index.md`, `issues/.scripts/lifecycle.ts`).

My third refinement is evidence locator wording. Claude sometimes phrases footer evidence as a line-range requirement, then correctly notes line-range rot as a risk. Synthesis should choose the broader stable form: `(confirmed)` and `(diverged)` carry a symbol, heading, or line span, with line spans as the fallback for markdown-only surfaces. This keeps the footer spot-auditable without making every markdown edit churn old evidence trails (`~/.claude/skills/consult-issue/SKILL.md`).

My fourth refinement is the grounded-absence format. Claude's example `searched <dirs/index sections/grep terms> - none found` is directionally right, but the contract should explicitly keep the no-broad-scan ceiling: searched surfaces mean configured index slices, configured docs, and directly relevant live surfaces opened in the pass, not repo-wide directory sweeps. That avoids replacing one hallucination risk with an over-reading habit (`issues/config.yaml`, `.claude/docs/llm-context.md`).

Finally, Claude is right that examples can prevent "minimal reason" from collapsing back to bare paths, but those examples must be framework-neutral placeholders. The live drift we are trying to remove is exactly hardcoded Tamdoma vocabulary in merge-issue and hardcoded `.claude/...` example scopes in implement-issue, so the synthesized examples should use generic forms like `path - contract checked` and refer to `grounding.docs` / `grounding.indexed_scopes` rather than naming this repository's vocabulary (`~/.claude/skills/merge-issue/SKILL.md`, `~/.claude/skills/implement-issue/SKILL.md`).

Net: I agree with Claude's forcing functions and sequencing risk analysis. The synthesis should merge Claude's checkability emphasis with Codex's boundary discipline: prose-contract changes only, four shared-block skills plus mirrored copies, init-issues only as config-seed alignment if needed, no lifecycle script or config-shape changes, and neutral examples that do not recreate the framework coupling this issue is meant to delete.

## Addendum Log

- 2026-07-08 - Placeholder scaffold created; awaiting Codex independent planning position.
- 2026-07-08 - Codex independent planning position written from `planning/plan.md` and configured grounding surfaces; peer consultant file intentionally not read.
- 2026-07-08 - Codex planning rebuttal addendum written against Claude's independent position; Claude's rebuttal addendum intentionally not read.
