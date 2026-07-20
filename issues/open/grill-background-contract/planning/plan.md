# Planning Brief

Seed: `issues/open/grill-background-contract.md`

## User Intent Snapshot

Requested change: Make operator-facing interview questions in the global issue lifecycle skills carry their own background — concept in plain language, current-state inventory, per-option consequences, recommended-first marking — as a durable question-authoring contract in `seed-issue` and `consult-issue`.

Outcome sought: Every grill-gate question batch is answerable by a non-expert without reconstructing prior sessions or framework internals.

Why this matters now: The operator experienced this style live in a planning grill round and wants it owned by contract, not left to model mood. Question content quality is currently the one gate property no contract owns.

Constraints and exclusions: Do not change gate firing conditions, batching mechanics, termination rules, or the forbidden-pattern guard. Do not touch non-lifecycle skills. No minimum question count.

Decision trigger: Planning synthesis approved after both consultant positions and rebuttals.

## Observed Symptom

Both operator interview surfaces — the Seed Grill Gate in `seed-issue` (`### Gate behavior`) and the Planning Grill Gate in `consult-issue` ("What the gate does") — specify batching mechanics only. Neither requires a question to embed background, define jargon, surface current-state inventory, or state per-option consequences. A context-free question like "Should the gate honor the leaf-executor rule?" is fully compliant today.

## Expected Behavior

Every grill-gate question batch follows a shared question-authoring contract: embedded background with jargon defined at point of use; relevant current-state inventory surfaced before or inside the first batch; concrete consequence stated in each option's description; recommended option first and marked when one exists.

## Scope

- `~/.claude/skills/consult-issue/SKILL.md`, `~/.codex/skills/consult-issue/SKILL.md`, `~/.pi/agent/skills/consult-issue/SKILL.md` — the `## Planning Grill Gate` section.
- `~/.claude/skills/seed-issue/SKILL.md`, `~/.codex/skills/seed-issue/SKILL.md`, `~/.pi/agent/skills/seed-issue/SKILL.md` — the `## Seed Grill Gate` section.
- Any other operator-question moment those two skills define inherits the standard via one blanket reference sentence per skill ("Any operator-facing question this skill asks follows the Question Authoring Standard."), not per-site lines and not duplication. (Operator-locked.)
- The mirror-rule sentence in `consult-issue` is corrected in this issue to name all three homes: `.claude` differs by Claude<->Codex role swaps; `.codex` and `.pi` are byte-identical. (Operator-locked.)
- `seed-issue` carries no mirror sentence today; add one naming its three byte-identical copies as part of the same mirror-rule workstream (same defect class as the stale `consult-issue` sentence).

## Non-Goals

- No changes to gate firing conditions, batching shape, termination, Auto-Mode interaction, or the forbidden-pattern guard.
- No changes to non-lifecycle skills (`tamdoma-app-seed`, etc.).
- No minimum question count; zero-batch termination on a clean brief remains valid.

## Deliverables

- One shared `### Question Authoring Standard` block (four rules) worded identically in both skills' grill-gate sections, replicated across all skill copies per the mirror rule.
- By-reference inheritance from any other operator-question moment in the two skills.
- Mirror/lockstep verification after the edit (all copies of each skill consistent).

## Inputs Reviewed

- `issues/open/grill-background-contract.md` (seed; also lifecycle `seed_path`)
- `issues/config.yaml` via `parseIssuesConfig`
- `~/.claude/skills/consult-issue/SKILL.md` — `## Planning Grill Gate`
- `~/.claude/skills/seed-issue/SKILL.md` — `## Seed Grill Gate`
- Live hash comparison of all six skill copies across `~/.claude/skills/`, `~/.codex/skills/`, `~/.pi/agent/skills/`

## Findings

- `seed-issue/SKILL.md` is byte-identical across all three agent homes (single canonical text, no role swaps).
- `consult-issue/SKILL.md` in `.pi` is a byte-copy of the `.codex` copy; only the `.claude` copy differs (Claude<->Codex role swaps).
- The mirror-rule sentence in every `consult-issue` copy names only the `.claude` and `.codex` copies; the `.pi` copy is invisible to its own mirror rule.
- The `.pi` skills home is `~/.pi/agent/skills/` (verified live); `~/.pi/skills` is not traversable from the shell used.
- `seed-issue`'s `### Forbidden-pattern guard` lockstep sentence does **not** cover question-authoring content. Its object is the exclusion list, pinned to `issues/open/planning-grill-gate/planning/plan.md` — a repo-local path that does not travel with the global skills. The standard needs its own lockstep sentence; the guard is not the anchor.
- The `.claude`/`.codex` `consult-issue` delta is two adaptation classes, not one: Claude<->Codex role swaps and the question-tool name (`AskUserQuestion` vs `request_user_input`). Verified live by both consultants.
- `consult-issue`'s gate already uses "consequence surfaces" to mean the five fuzz categories, so the standard's option rule must avoid that phrase.

## Judge Synthesis

Both consultants proposed the same shape — one named, identically-worded standard block per gate section, one skill-wide reference sentence, three-home mirror repairs, manual verification — and the two rebuttal rounds closed every difference between them. The synthesis records four resolved forks and one correction to the brief's own prior reasoning.

- **Scope ownership (resolved: Codex).** Claude's draft block opened with a gate-scoped preamble ("Every operator-facing question this gate emits...") and then added a second "any other question" sentence, creating two scopes for one contract. Codex's single-owner shape wins: the block carries only the four rules plus the preservation closer, and the operator-locked blanket sentence is the sole scope owner. Claude conceded this in round 2.
- **Blanket-sentence placement (resolved: Claude).** Codex initially placed the sentence at an abstract skill-wide level; Claude argued for physical adjacency to the block so the block-plus-sentence unit stays paste-identical across all six copies. A sentence subjected to "this skill asks" governs skill-wide regardless of position, so adjacency costs nothing and buys verification simplicity. Codex accepted in round 2.
- **Gate-paragraph deletion (resolved: Claude).** Codex's independent position removed the duplicated "with the recommended option first when one exists" clause from `consult-issue`'s gate paragraph. That clause is embedded mid-sentence in the batching-mechanics sentence the brief's preservation constraint protects, and the duplication is directionally identical so no contradiction can arise. Codex withdrew the deletion in round 2. **All edits to both gate sections are insert-only.**
- **Lockstep ownership (resolved: convergent, correcting this brief).** The brief's earlier finding treated `seed-issue`'s forbidden-pattern guard as the natural anchor for the standard's lockstep wording. That is wrong on the live surface: the guard's object is the exclusion list, pinned to `issues/open/planning-grill-gate/planning/plan.md`, a repo-local path that does not travel with global skills. The standard needs its own standalone lockstep sentence beside the block in both skills; the guard stays byte-unchanged.
- **Mirror boundary (resolved: convergent, verified live).** Both consultants independently confirmed that the `.claude`/`.codex` `consult-issue` delta is role swaps **plus** a question-tool-name swap (`AskUserQuestion` vs `request_user_input`). The repaired mirror sentence and the verification step must name exactly those two adaptation classes; a "role swaps only" promise is already false on disk.

Rule-text improvements folded in from Codex: the recommendation rule is evidence-based (no manufactured recommendation when evidence is balanced), the inventory rule covers relevant existing surfaces, settled constraints, and the known gap rather than disk files alone, and that broadened wording is bounded so "settled constraints" cannot become a replay of issue history.

## Decision

Insert one shared, tool-agnostic `### Question Authoring Standard` into each skill's grill-gate section, followed immediately by the operator-locked blanket sentence and a standalone lockstep sentence. Repair both mirror rules. Replicate to all six copies. Verify manually.

The standard's normative text, identical word-for-word in both skills and all six copies:

> **Self-contained background:** state the decision context in plain language, define necessary jargon at first use, and explain why the answer matters.
> **Current-state inventory:** before or within the first question batch, enumerate the relevant existing surfaces, settled constraints, and known gap so the operator does not have to reconstruct prior context. Bound this to what the current choice needs; do not replay issue history.
> **Consequence-bearing options:** every option description states the concrete behavior, scope, or tradeoff that selecting it authorizes.
> **Evidence-based recommendation:** when evidence favors an option, place it first and mark it recommended; when evidence does not favor one, do not manufacture a recommendation.
>
> These rules govern question content only. They change nothing about when the gate fires, how questions batch, or how the gate terminates.

Blanket sentence, immediately after the block, exactly once per skill: `Any operator-facing question this skill asks follows the Question Authoring Standard.`

Lockstep sentence, beside the block in both skills, identically worded: the two `### Question Authoring Standard` blocks must remain word-for-word identical.

The standard names no tool, so it stays byte-identical across copies whose question-tool names differ.

## Decision Framing

All operator forks were resolved in the grill round and all consultant forks were resolved in the two rebuttal rounds. Nothing is open.

Operator-locked (settled; not re-opened):

- Mirror-rule sentence: fixed in this issue to name all three homes.
- `.pi` role posture: `.pi` mirrors `.codex` byte-for-byte; pi acts as the Codex consultant and writes `codex.md`. No third consultant role.
- Reference scope: one blanket sentence per skill governs all operator-facing questions; no per-site reference lines; not grill-gates-only.
- Verification: manual hash-compare and role-swap-diff steps in the implementation checklist; no new check script.

## Detailed Checklist

**Workstream A — author the shared text once**

- [ ] Write the four-rule standard block, blanket sentence, and lockstep sentence exactly once as the canonical source; every copy is a paste of that source, never a retype.
- [ ] Confirm the block names no tool (`AskUserQuestion` / `request_user_input` must not appear inside it).
- [ ] Confirm rule 3 says "the concrete behavior, scope, or tradeoff" and never the bare phrase "consequence surface", which `consult-issue`'s gate already uses to mean fuzz categories.

**Workstream B — `seed-issue` (`~/.claude/skills/seed-issue/SKILL.md`)**

- [ ] Insert `### Question Authoring Standard` in `## Seed Grill Gate` immediately after `### Gate behavior`.
- [ ] Add the blanket sentence immediately after the block.
- [ ] Add the standalone lockstep sentence beside the block.
- [ ] Add a mirror sentence naming its three byte-identical copies (`~/.claude/skills/`, `~/.codex/skills/`, `~/.pi/agent/skills/`); no such sentence exists today.
- [ ] Leave `### Forbidden-pattern guard` byte-unchanged.

**Workstream C — `consult-issue` (`~/.claude/skills/consult-issue/SKILL.md`)**

- [ ] Insert the identical block in `## Planning Grill Gate` immediately after the `**What the gate does.**` paragraph.
- [ ] Add the blanket sentence and the lockstep sentence in the same adjacency as `seed-issue`.
- [ ] Rewrite the mirror-rule sentence (line ~73, Canonical File Model): three global copies; `.codex` and `.pi` byte-identical; `.claude` differs only by Claude<->Codex role swaps and the question-tool-name swap.
- [ ] Insert-only inside the gate section — do not delete the recommended-first clause or any other existing gate text.

**Workstream D — replication**

- [ ] Paste the `seed-issue` edits to `~/.codex/skills/seed-issue/SKILL.md` and `~/.pi/agent/skills/seed-issue/SKILL.md` (identical ×3).
- [ ] Paste the `consult-issue` edits to `~/.codex/skills/consult-issue/SKILL.md` and `~/.pi/agent/skills/consult-issue/SKILL.md`, preserving each copy's existing role and tool-name adaptations and only those.

**Workstream E — verification and regression**

- [ ] Hash-compare all three `seed-issue` copies: must be byte-identical.
- [ ] Hash-compare `~/.codex/skills/consult-issue/SKILL.md` against `~/.pi/agent/skills/consult-issue/SKILL.md`: must be byte-identical.
- [ ] Diff `.claude` vs `.codex` `consult-issue`; every difference must fall into exactly two classes — Claude<->Codex role swaps and `AskUserQuestion`<->`request_user_input`.
- [ ] Extract all six `### Question Authoring Standard` blocks and compare byte-for-byte.
- [ ] Grep each of the six files: exactly one standard heading and exactly one blanket sentence per file; no per-site duplicates.
- [ ] Confirm gate firing conditions, facet/consequence scans, batching, short-circuit, termination, Auto-Mode text, and the forbidden-pattern guard are byte-unchanged outside the insertions.
- [ ] Confirm no repository-local TypeScript, hook, schema, or non-lifecycle skill changed.

## Acceptance Criteria

- Both grill-gate sections in all six skill copies carry the identical four-rule standard, byte-for-byte.
- The standard requires self-contained background with jargon defined at first use, a bounded current-state inventory in or before the first batch, per-option concrete consequences, and evidence-based recommended-first marking with no manufactured recommendation.
- The preservation closer is present, so the content-versus-mechanics boundary is explicit in the text itself.
- Each skill contains exactly one blanket sentence and one lockstep sentence; no section outside the gates duplicates the standard's text.
- The `consult-issue` mirror sentence names all three copies and both adaptation classes; `seed-issue` carries an equivalent three-copy mirror sentence.
- Gate mechanics text is byte-unchanged outside the insertions, and no gate text was deleted.

## Done Means

A non-expert operator can answer any grill-gate question batch from the batch alone, and that guarantee is identical text in every copy of both lifecycle skills.

## Grounding Anchors

- `issues/config.yaml` - lifecycle config and grounding entry points.
- `issues/.scripts/lifecycle.ts` - `parseIssuesConfig` / `createIssueState` contracts used for issue creation.
- `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md` - `## Planning Grill Gate` live gate text; mirror-rule sentence.
- `C:/Users/ijura/.claude/skills/seed-issue/SKILL.md` - `## Seed Grill Gate` live gate text; lockstep-drift guard.
- `C:/Users/ijura/.codex/skills/` and `C:/Users/ijura/.pi/agent/skills/` - copy inventory and hash comparison surfaces.
- `.claude/docs/reference-index.md` - consulted; carries no rows for global skill homes (repo-scoped index).

## Doc/Code Tensions

- Seed claims the skills are "mirrored across two global copies each" (four total); live reality is three copies each (six total) at `~/.claude/skills/`, `~/.codex/skills/`, `~/.pi/agent/skills/`. Resolved in this brief to three homes per the operator's invocation note.
- The mirror-rule sentence in all `consult-issue` copies names only `.claude` and `.codex`; the `.pi` copy exists but is unnamed by the rule that governs it. Fork recorded in Decision Framing.
- The `.pi` `consult-issue` copy is a byte-copy of the `.codex` copy (Codex role text), not a pi-adapted variant. Fork recorded in Decision Framing.
- The live `consult-issue` mirror sentence promises the copies "differ only by Claude<->Codex role swaps", but the copies also differ by question-tool name. The sentence is inaccurate against its own live surface; the repair must name both adaptation classes. (`C:/Users/ijura/.claude/skills/consult-issue/SKILL.md` — Canonical File Model mirror sentence; `## Planning Grill Gate` — `**What the gate does.**`)
- This brief's own earlier finding — that the forbidden-pattern guard's lockstep sentence covers the shared standard — was contradicted by the live guard text and is corrected in `## Findings` above.

## Addendum Log

- 2026-07-20: Imported from seed `issues/open/grill-background-contract.md`; scope corrected from four to six skill copies per operator note and live hash comparison.
- 2026-07-20: Planning grill round 1 (four questions, one batch): operator locked mirror-rule fix in-scope, pi-mirrors-Codex posture, blanket reference sentence, manual diff verification; seed-issue's missing mirror sentence folded into the mirror workstream.
- 2026-07-20: Operator approved the planning synthesis as written; issue advanced `P-synth -> I-draft`. Carried forward as a known open item, not a blocker: rule 1's merged wording dropped the seed's "no presumed knowledge of prior sessions or framework internals" clause in favor of "explain why the answer matters". Operator approved without restoring it.
- 2026-07-20: Planning synthesis over both independent positions and both rebuttal rounds. Resolved four consultant forks (single blanket owner to Codex, adjacency to Claude, insert-only gate edits to Claude, standalone lockstep and two-class mirror boundary convergent), corrected this brief's stale forbidden-pattern-guard finding, and finalized the standard's normative text. No operator fork remains.
