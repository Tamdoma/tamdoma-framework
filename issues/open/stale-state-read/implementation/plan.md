# Implementation Brief — stale-state-read

Imported seed: `issues/open/stale-state-read.md`
Inherited planning brief: `issues/open/stale-state-read/planning/plan.md`

> This brief is a seeded scaffold. It is filled out and synthesized only after the planning phase is approved (`P-synth -> I-draft`). The mechanism choice in planning Fork 1 governs whether Workstream 2 (CLI read verb) is included.

## Inherited Intent Snapshot

- **Requested change**: Harden the shared `stale-state-read` contract sentence across the five lifecycle skills (both mirrors) so no phase gate or transition can run on a stale/replayed `state.yaml` value.
- **Execution outcome sought**: Ten carrier files carry one identical hardened sentence; mirror parity holds; (if chosen) a canonical read verb backs the mandated mechanism.
- **Why this implementation matters now**: The contract is currently unenforceable; any lifecycle skill can mis-gate after a context compaction until the wording mandates a hazard-free read mechanism.
- **Constraints and exclusions**: Documentation/contract change required; engine read verb optional and decision-gated. Working-tree control-root file is canonical; no `git show HEAD:` substitute. No state-machine or schema change. No repo-local skill edits.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger**: Planning approved and Fork 1 resolved.

## Implementation Scope

- The ten carrier files listed in the planning brief's Scope table (5 skills × `.claude`/`.codex`).
- (Decision-gated) `issues/.scripts/lifecycle.ts` `runCli` plus a small exported read helper, only if planning Fork 1 chooses Option B.

## Non-Goals

- Inherited verbatim from planning Non-Goals (no incident remediation, no state-machine/schema change, no rename, no committed-snapshot read, no narrowing to two skills, no repo-local skill edits).

## Deliverables

- The hardened sentence applied identically across all ten carriers.
- (If Option B) the read verb + helper, with typecheck and self-test green.
- Mirror-parity and completeness verification evidence.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The contract edit is a single repeated string replacement; do not introduce per-skill divergence.

## Risks

- **Mirror drift**: a per-file hand edit could introduce subtle wording differences. Mitigation: one canonical replace string + post-edit `.claude` vs `.codex` diff.
- **Indented placement (explain-issue)**: the sentence is a list continuation; ensure the replacement preserves the leading indentation and list flow.
- **Over-prescription**: naming a shell command that is wrong on one platform. Mitigation: name both `cat`/`Get-Content`, or (Option B) a single `bun` verb.
- **Scope creep into engine code** if Option B is chosen without keeping the verb minimal.

## Ordered Execution Structure

### Workstream 1 — Apply the hardened contract sentence (always)
1. Replace the shared sentence with the hardened version in all five `.claude` SKILL.md files.
2. Apply the byte-identical replacement in all five `.codex` SKILL.md files (role-swap aside — the contract sentence itself has no role tokens, so it is literally identical).
3. Verify explain-issue's indented list continuation still renders as step 2 of `## Investigation Workflow`.

### Workstream 2 — CLI read verb (only if Fork 1 = Option B)
1. Add an exported read helper to `lifecycle.ts` that re-parses the control-root `state.yaml` from disk via the existing parser and returns the canonical phase.
2. Add a `status`/`phase` branch to `runCli` (and update the inert usage message).
3. Add a self-test assertion for the new verb.
4. `bun run hooks:typecheck` (or the lifecycle module typecheck) and `bun issues/.scripts/lifecycle.ts --self-test` green.
5. Point the hardened contract sentence at the new command as the canonical mechanism.

## Review Addendum

_Pending implementation consultant positions and synthesis._

## Regression Checklist

- [ ] `.claude` vs `.codex` per-skill diff shows only intended role-swap differences (the contract sentence itself identical).
- [ ] Re-grep `untrusted until that fresh read completes` (or the new equivalent phrase) → appears in exactly the ten carriers, nowhere new, and the old fragile wording is gone everywhere.
- [ ] Each skill's surrounding structure preserved (`## Issue Root State` heading for 4 skills; explain-issue list step 2 intact).
- [ ] The `stale-state-read` contract concept and mirror discipline preserved.
- [ ] (If Option B) `lifecycle.ts --self-test` passes; typecheck clean; `transition`/`advance` behavior unchanged.

## Rollout Notes

The edits land in global skill roots outside the repo, so they take effect for every future lifecycle-skill invocation immediately and are not gated by a repo commit. There is no staged ramp; the change is atomic per file. Record completion in this issue's lifecycle state, not in the global files.

## Done Means

All ten carriers carry the identical hardened sentence, parity and completeness verification pass, and (if chosen) the read verb is live and self-tested — so the planning acceptance criteria are provably met.

## Grounding Anchors

- `issues/.scripts/lifecycle.ts`
- `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md`
- `C:/Users/ijura/.claude/skills/check-issue/SKILL.md`
- `C:/Users/ijura/.claude/skills/implement-issue/SKILL.md`
- `C:/Users/ijura/.claude/skills/merge-issue/SKILL.md`
- `C:/Users/ijura/.claude/skills/explain-issue/SKILL.md`
- `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`
- `C:/Users/ijura/.codex/skills/explain-issue/SKILL.md`

## Doc/Code Tensions

- Inherited from planning: live carriers are global (outside the repo); the configured grounding index does not cover them; the contract name is conceptual; the blessed read mechanism is itself replayable; no engine read verb exists. Re-resolve against live surfaces at implementation time before editing.

## Addendum Log

- 2026-06-14 — Seeded scaffold created during import. Awaiting planning approval and Fork 1 resolution before implementation consultant passes.
