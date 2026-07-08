# Position

Codex recommends treating implementation as a surgical contract-text rewrite, not as a lifecycle or tooling change. The synthesized planning brief already resolved the decision forks: one canonical shared grounding block must replace the drifted grounding prose in consult/check/implement/merge, per-skill anchor-format deltas stay outside that block, init-issues stays out of the byte-identical comparison, and every `.claude` edit is mirrored to `.codex`.

The implementation brief is still a scaffold, so implementation synthesis should first turn the planning decision into an execution-grade plan rather than attempting edits from the placeholder. The concrete implementation order should be: author and freeze the canonical shared block, apply it verbatim across the four full consumers, layer the per-skill deltas, mirror the same edits into `.codex`, then run extraction and drift checks.

Live grounding supports that shape. Consult/check/implement currently carry the full shared grounding form, while merge carries a shorter variant with a Tamdoma vocabulary example and `last_verified_at`; replacing merge's variant with the canonical block is therefore required before byte identity can pass (`C:/Users/ijura/.claude/skills/consult-issue/SKILL.md#Codebase Grounding`, `C:/Users/ijura/.claude/skills/check-issue/SKILL.md#Codebase Grounding`, `C:/Users/ijura/.claude/skills/implement-issue/SKILL.md#Codebase Grounding`, `C:/Users/ijura/.claude/skills/merge-issue/SKILL.md#Codebase Grounding`). Merge's `## Anchor Capture Format` is a reference-index audit gate, so it should not be made byte-identical to the artifact-anchor sections in consult/check/implement (`C:/Users/ijura/.claude/skills/merge-issue/SKILL.md#Anchor Capture Format`). Implement's anchor-format example still embeds Tamdoma-style paths, so the implementation should delete that example and defer to `grounding.indexed_scopes` instead (`C:/Users/ijura/.claude/skills/implement-issue/SKILL.md#Anchor Capture Format`). Init-issues only builds config and discovers optional grounding surfaces, so it should be touched only if final vocabulary wording requires config-example alignment (`C:/Users/ijura/.claude/skills/init-issues/SKILL.md#Config Builder`).

The implementation should leave `issues/.scripts/lifecycle.ts`, `issues/config.yaml`, lifecycle phases, config fields, plan sections, and consultant sections untouched. The repo docs say issue skills own prompt-native phase semantics while `issues/.scripts/lifecycle.ts` owns executable parser/writer law and `issues/config.yaml` owns grounding configuration, so this issue's target is prompt contract prose, not executable lifecycle behavior (`.claude/docs/reference-index.md#Root Artifacts`, `.claude/docs/llm-context.md#Issue Lifecycle Vocabulary`, `.claude/docs/framework-overview.md#Root Artifacts`). The lifecycle module confirms `parseIssuesConfig`, phase reads, transitions, and grounding config parsing already exist and should be left alone (`issues/.scripts/lifecycle.ts#parseIssuesConfig`, `issues/.scripts/lifecycle.ts#transition`).

# Recommended Direction

Use a lowest-complexity four-part implementation plan:

1. Freeze the shared block first.
   Draft exactly one canonical text block spanning `## Codebase Grounding`, `## Per-Skill Anchor Map`, and `## Activation And Fallback`. It should add the minimum-grounding floor, split doc-vs-code precedence, selective index reads, mid-lifecycle freshness spot-checking, and smallest-stable locators for `(confirmed)`/`(diverged)`. Keep all examples framework-neutral.

2. Apply the shared block verbatim.
   Replace that block in `.claude` consult/check/implement and merge, then mirror the same block into `.codex` consult/check/implement and merge. Do this before per-skill deltas so byte drift is easy to spot.

3. Layer per-skill deltas outside the shared block.
   Update consult/check/implement anchor-format language for intent-bearing anchors, grounded absence claims, and ungrounded-assertion defects; add check-issue's finding row; add implement-issue's pre-edit anchor recheck; keep merge's audit gate in merge-specific sections; delete merge's hardcoded Tamdoma vocabulary and `last_verified_at`.

4. Verify before advancing.
   Extract the shared block from all eight target files and compare it for byte identity, excluding init-issues. Then grep for forbidden leftovers (`Tamdoma-style`, `last_verified_at`, hardcoded `.claude/skills/` example paths in framework-agnostic anchor examples), confirm per-skill deltas sit outside the shared block, and run the relevant lifecycle self-test or targeted parser/self-test checks without changing lifecycle behavior.

# Risks

- The highest risk is accidentally editing the shared block after applying per-skill deltas, creating subtle drift across copies. Freeze-first sequencing is the safest mitigation.
- The second risk is over-unifying `## Anchor Capture Format`; merge's section is an audit gate, not the same artifact-anchor contract as the other skills.
- The third risk is making the footer or anchors too verbose. The planning decision calls for smallest-stable locators and minimal anchor reasons, not explanatory prose in every footer.
- The fourth risk is touching init-issues or lifecycle code because they are nearby. The live surfaces support leaving both alone unless config vocabulary wording truly needs alignment.

# Simpler Alternative

A smaller alternative would patch only merge's compressed block and implement's Tamdoma-path example. I do not recommend it because it would miss the actual acceptance bar: byte-identical shared grounding text, check-issue's named ungrounded-assertion finding, grounded absence claims, pre-edit anchor rechecks, and deterministic mirror verification across `.claude` and `.codex`.

# Checklist

- [ ] Author one canonical shared block in a temporary scratch file or editor buffer, using only framework-neutral wording.
- [ ] Replace `## Codebase Grounding` through `## Activation And Fallback` in `.claude/skills/consult-issue/SKILL.md`, `.claude/skills/check-issue/SKILL.md`, `.claude/skills/implement-issue/SKILL.md`, and `.claude/skills/merge-issue/SKILL.md`.
- [ ] Apply the identical shared-block replacement to `.codex/skills/consult-issue/SKILL.md`, `.codex/skills/check-issue/SKILL.md`, `.codex/skills/implement-issue/SKILL.md`, and `.codex/skills/merge-issue/SKILL.md`.
- [ ] Update consult/check/implement anchor-format sections with minimal reason-bearing anchors, grounded absence rules, and the ungrounded-assertion defect.
- [ ] Add the check-issue finding row for missing inline anchors on codebase-contract assertions.
- [ ] Add implement-issue's pre-edit anchor recheck and remove the Tamdoma-path example.
- [ ] Replace merge's hardcoded vocabulary and `last_verified_at` language while preserving its merge audit behavior outside the shared block.
- [ ] Recheck init-issues after the wording is final; edit only if accepted config examples or payload-origin wording no longer aligns.
- [ ] Run byte-identity extraction for the shared block across all eight targets; keep init-issues excluded.
- [ ] Run grep checks for forbidden leftovers and verify no lifecycle/config/code behavior changed.

## Rebuttal Addendum

Claude's implementation position is directionally right and should shape the synthesis. I accept its live-surface refinements: start from the existing consult/check/implement shared trio, treat the shared block as exact byte identity because it contains no Claude/Codex role tokens, and line-compare merge's `## Per-Skill Anchor Map` plus `## Activation And Fallback` before deciding whether those spans need replacement. The current extracted block hashes confirm that consult/check/implement match each other while merge differs, and the per-section hashes confirm merge's drift is currently in `## Codebase Grounding` while its `## Per-Skill Anchor Map` and `## Activation And Fallback` already match (`C:/Users/ijura/.claude/skills/consult-issue/SKILL.md#Codebase Grounding`, `C:/Users/ijura/.claude/skills/check-issue/SKILL.md#Codebase Grounding`, `C:/Users/ijura/.claude/skills/implement-issue/SKILL.md#Codebase Grounding`, `C:/Users/ijura/.claude/skills/merge-issue/SKILL.md#Codebase Grounding`).

My main disagreement is with letting "lowest net change" carry the dangling `## Locked Text Fragments` back-reference forward by default. Claude is right that the sentence already exists in the current shared trio, but this issue is explicitly about making grounding contracts less self-attested and less misleading. A shared block that points readers to sections the consuming skill files do not carry is the same class of contract-smell as the hardcoded Tamdoma examples: small, easy to preserve, and still wrong for a framework-neutral global skill. The synthesis should make this an explicit implementation decision, and my recommendation is to genericize or remove only that dangling locator while preserving the actual exclusion: the workflow borrows docs-first grounding concepts from grill-with-docs, not its forced interview mechanics (`C:/Users/ijura/.claude/skills/consult-issue/SKILL.md#Codebase Grounding`, `C:/Users/ijura/.claude/skills/implement-issue/SKILL.md#Codebase Grounding`).

I also prefer keeping the implementation operation full-span even if merge's non-Codebase sections currently match. The editor can minimize the actual diff by replacing unchanged spans with identical text, but the execution contract should still extract and verify the full `## Codebase Grounding` through `## Activation And Fallback` block across all eight targets. That keeps the acceptance invariant simple: the canonical shared block is one thing, extracted one way, compared one way, and init-issues remains outside the comparison (`issues/config.yaml#grounding`, `.claude/docs/llm-context.md#Issue Lifecycle Vocabulary`).

Claude's "no include/transclude" point is also worth carrying forward. There is no existing include primitive in the skill loading model, and the planning non-goals already reject adding one, so byte-identical duplication plus deterministic extraction is the right local pattern rather than a new abstraction (`C:/Users/ijura/.claude/skills/consult-issue/SKILL.md#Canonical File Model`, `.claude/docs/reference-index.md#Root Artifacts`). The synthesis should adopt Claude's minimal-diff sequencing, add an explicit `Locked Text Fragments` keep-or-remove verification check, and keep lifecycle/config verification limited to proving those files were not changed because the executable lifecycle parser and grounding config shape already exist (`issues/.scripts/lifecycle.ts#parseIssuesConfig`, `issues/.scripts/lifecycle.ts#transition`).

## Addendum Log

- 2026-07-08 - Codex independent implementation position written from the implementation scaffold, synthesized planning brief, and grounded live skill surfaces.
- 2026-07-08 - Codex rebuttal addendum written against Claude's independent implementation position; accepted the live-surface sequencing refinements and pressed for an explicit `Locked Text Fragments` decision in synthesis.
