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
- The seed-issue forbidden-pattern guard already carries a lockstep-drift rule referencing the shared `grill-with-docs` lineage — the natural anchor point for the shared standard's lockstep wording.

## Recommended Direction

1. Author one shared `### Question Authoring Standard` block with four rules: embedded background with jargon defined in place; current-state inventory surfaced with the first batch; per-option concrete consequences; recommended option first and marked.
2. Add it once to each skill's grill-gate section, worded identically in `seed-issue` and `consult-issue` per their existing lockstep-drift rule; apply the mirror rule across all copies of each skill.
3. Reference the standard (do not duplicate it) from any other operator-question moment in the two skills.
4. Keep the standard tool-agnostic: it governs question content, not `AskUserQuestion` mechanics.

## Decision Framing

All planning forks were resolved by the operator in the grill round (settled; not re-opened):

- Mirror-rule sentence: fixed in this issue to name all three homes.
- `.pi` role posture: `.pi` mirrors `.codex` byte-for-byte; pi acts as the Codex consultant and writes `codex.md`. No third consultant role.
- Reference scope: one blanket sentence per skill governs all operator-facing questions; no per-site reference lines; not grill-gates-only.
- Verification: manual hash-compare and role-swap-diff steps in the implementation checklist; no new check script.

## Detailed Checklist

- [ ] Draft the four-rule `### Question Authoring Standard` text once; confirm identical wording targets for both skills.
- [ ] `seed-issue`: insert the block in `## Seed Grill Gate`; add the blanket reference sentence governing all operator-facing questions in the skill.
- [ ] `consult-issue`: insert the block in `## Planning Grill Gate`; add the blanket reference sentence governing all operator-facing questions in the skill.
- [ ] `consult-issue`: rewrite the mirror-rule sentence to name three copies (`~/.claude/skills/`, `~/.codex/skills/`, `~/.pi/agent/skills/`): `.claude` differs only by Claude<->Codex role swaps; `.codex` and `.pi` byte-identical.
- [ ] `seed-issue`: add a mirror sentence naming its three byte-identical copies.
- [ ] Replicate each edited skill to all of its agent-home copies (`.claude`, `.codex`, `.pi/agent`), preserving each copy's existing role swaps and only those.
- [ ] Verify: hash-compare `seed-issue` copies (must be identical ×3); diff `consult-issue` copies (`.codex` == `.pi`; `.claude` differs only by role swaps).
- [ ] Verify: no section outside the grill gates duplicates the standard's text.
- [ ] Preservation: firing conditions, batching mechanics, termination, Auto-Mode text, and forbidden-pattern guard unchanged byte-for-byte outside the inserted block.

## Acceptance Criteria

- Both grill-gate sections in every copy of both skills carry the identical question-authoring standard.
- The standard requires: embedded background, defined jargon, current-state inventory in the first batch, per-option consequences, recommended-first marking.
- No other section duplicates the standard's text; other question moments reference it.
- The `seed-issue`/`consult-issue` lockstep rule and the cross-agent mirror rule are both satisfied after the edit across all three agent homes.
- The `consult-issue` mirror-rule sentence names all three copies and their role posture; `seed-issue` carries an equivalent three-copy mirror sentence.
- Each skill contains one blanket sentence subjecting every operator-facing question to the standard.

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

## Addendum Log

- 2026-07-20: Imported from seed `issues/open/grill-background-contract.md`; scope corrected from four to six skill copies per operator note and live hash comparison.
- 2026-07-20: Planning grill round 1 (four questions, one batch): operator locked mirror-rule fix in-scope, pi-mirrors-Codex posture, blanket reference sentence, manual diff verification; seed-issue's missing mirror sentence folded into the mirror workstream.
