# Planning Brief

Seed: `issues/open/explain-issue-depth.md`
Issue root: `issues/open/explain-issue-depth/`

## User Intent Snapshot

- **Requested change:** Make the `explain-issue` skill reliably produce the depth, zero-knowledge grounding, and teaching quality of the endorsed `consent-lifecycle-gap` run, by promoting three teaching moves from implicit/optional to required output elements in `explain-issue/SKILL.md`, mirrored across both the Claude and Codex copies.
- **Outcome sought:** The skill contract *guarantees* the three moves that made that output land for a true beginner, instead of leaving them to the agent to improvise.
- **Why this matters now:** The operator got an exceptional explanation once and wants it to be the floor, not a lucky ceiling — surgically, without bloating the skill or changing its structure.
- **Constraints and exclusions:** Surgical, additive edits only; no rewrite of the existing skill structure, section order, or output shape; both skill copies must stay byte-identical.
- **Decision trigger:** Approve this planning brief to advance to implementation planning once both consultants agree on which sections receive the three additive rules and how the byte-parity constraint is verified.

## Scope

In scope:

- The `explain-issue` skill contract `SKILL.md` under both agent homes: `~/.claude/skills/explain-issue/SKILL.md` and `~/.codex/skills/explain-issue/SKILL.md`.
- Promoting three teaching moves from implicit/optional to required output elements, integrated into the existing sections:
  1. **Domain-primitive grounding** — define the real-world, non-framework primitives the issue depends on, from zero, before using them.
  2. **Required worked example** — at least one concrete end-to-end worked example that traces the smallest moving thing through the system and names the exact step where it fails.
  3. **Inline failure annotation** — the runtime/"before" ASCII diagram must mark the exact failure points inline so the diagram shows what breaks.
- Keeping both copies byte-identical and verifying parity with a diff.

## Non-Goals

- Any change to the skill's existing structure, section order, or output shape.
- Changes to other issue-lifecycle skills (`consult-issue`, `seed-issue`, `check-issue`, etc.).
- Building an automated cross-home parity guard (note it; do not build it here).
- Editing the thin `agents/openai.yaml` interface adapter (it is an interface stub, not the skill body, and is not the source of the gap).

## Deliverables

- Three additive rules integrated into existing `SKILL.md` sections (no new top-level sections).
- The identical diff applied verbatim to both `~/.claude/` and `~/.codex/` copies.
- A byte-parity verification step (empty `diff`) recorded as part of the change.

## Inputs Reviewed

- `issues/open/explain-issue-depth.md` — the imported seed report (source material).
- `~/.claude/skills/explain-issue/SKILL.md` — live Claude copy (217 lines), read this turn.
- `~/.codex/skills/explain-issue/SKILL.md` — live Codex copy; confirmed byte-identical via empty diff this turn.
- `~/.claude/skills/explain-issue/agents/openai.yaml` — interface stub (4 lines), confirmed not the skill body this turn.
- `.claude/docs/reference-index.md` — grounding index (skills section consulted; `explain-issue` is an issue-lifecycle skill not indexed in the framework `.claude/skills/` table, which is consistent with it living under the agent homes, not the project checkout).

## Inherited Agreements

None — this is a fresh planning phase imported from a seed.

## Findings

1. **The gap is under-specification, not drift.** The two `SKILL.md` copies are byte-identical (empty diff, 217 lines each), so the quality gap is shared by both copies, not variant drift. Any fix must be applied to both and re-verified byte-identical.
2. **Move 1 (domain primitives) is genuinely unguaranteed.** `## Explanation Rules` line 138 says "Define jargon the first time it appears," and `## Anchor Capture Format` requires pulling *framework* term definitions verbatim. Neither requires defining the real-world, non-framework concepts (e.g. "what is a tracker," "what is consent") from zero. For a true beginner this omission is the difference between "structured" and "understood."
3. **Move 2 (worked example) is incidental.** The `grill-with-docs` lineage names "concrete-scenario verification" as an *internal* grounding technique. `## Default Output Shape` and `## Quality Bar` describe the container of a good explanation but no rule requires the finished output to *contain* a worked example. The endorsed run's "walk it through with a real order" step is exactly this and is currently optional.
4. **Move 3 (inline failure annotation) is unrequired.** `## ASCII Mental Model Standard` line 179 says to "Label boxes and arrows in simple language" but never asks the runtime/"before" diagram to mark the failure points inside the diagram. The endorsed run's inline break markers tied the picture directly to the problem list.
5. **Natural homes already exist for all three rules.** Move 1 fits `## Explanation Rules` (and the `## Quality Bar` checklist). Move 2 fits `## Default Output Shape` plus `## Quality Bar`. Move 3 fits `## ASCII Mental Model Standard`. No new section is needed; each addition is a few lines inside an existing section, matching the seed's surgical-additive constraint.

## Judge Synthesis

Both consultants ran the placement question independently and converged on the same four-section additive shape without reading each other, which is strong evidence it is the right surgical fit. The rebuttal rounds (one standard round plus an operator-requested deeper round) resolved every sub-question with concessions on both sides; no fork remains for the user to decide.

Where both sides landed:

- **Placement map (shared).** Move 1 → `## Explanation Rules`; Move 2 → `## Default Output Shape` ("Within that structure" list); Move 3 → `## ASCII Mental Model Standard`. Each move also gains one matching `## Quality Bar` verification bullet so the obligation is checked at the finish gate, not only stated.
- **`## Quality Bar` doubling is an enforcement pattern, not duplication.** The descriptive bullet states the obligation in imperative prose in its home section; the matching `## Quality Bar` bullet is a distinct one-line yes/no reader-check. The two differ in form (rule vs. check) and function (instruct vs. verify), mirroring how the live section already separates `## Explanation Rules` obligations (lines 136-148) from `## Quality Bar` reader questions (lines 195-202). No `## Quality Bar` bullet may be a copy of its descriptive sentence.
- **Move 1 home is decided.** Domain-primitive grounding goes to `## Explanation Rules`, **not** `## Anchor Capture Format`. `## Anchor Capture Format` governs pulling *framework* term definitions from configured grounding docs; Move 1 is about *non-framework, real-world* primitives (a tracker, consent, an order), so mixing them would blur two different definition acts. This exclusion is now a recorded decision implementation may not reopen.
- **Move 3 is presence-conditional, not unconditional.** The live `## ASCII Mental Model Standard` already gates whether a diagram exists at all (line 177). The new rule must therefore be scoped to the diagram's presence — "when a before/runtime diagram is included, it must mark the exact failure points inline" — rather than re-listing the existing trigger words, which would duplicate line 177 and risk the two lists drifting apart.
- **Byte-parity strategy and command.** Edit the `~/.claude/` copy, then byte-copy the whole file to `~/.codex/`; do not hand-apply the same diff twice. Verify with `git --no-pager diff --no-index -- C:\Users\ijura\.claude\skills\explain-issue\SKILL.md C:\Users\ijura\.codex\skills\explain-issue\SKILL.md`, expecting empty output and exit code `0`. This replaces the earlier bare `diff` because POSIX `diff` is not reliably on `PATH` on this win32/PowerShell control root, and it matches the global `git --no-pager diff` terminal rule.
- **DRY guard on Move 1 wording.** The new domain-primitive bullet must stay distinct from the existing "Define jargon the first time it appears" rule (line 138): jargon = framework/technical terms at first use; domain primitives = real-world concepts the issue is built on, explained from zero. Extend, do not echo.

## Decision

Adopt the four-section additive patch with `## Quality Bar` enforcement, as locked above. The planning phase is decision-complete and awaiting approval to advance to implementation planning. No user choice is outstanding.

## Detailed Checklist

### Planning resolution (resolved in synthesis)

- [x] Target sections locked: Move 1 → `## Explanation Rules`; Move 2 → `## Default Output Shape`; Move 3 → `## ASCII Mental Model Standard`; plus one matching `## Quality Bar` bullet per move.
- [x] `## Quality Bar` gains a matching verification bullet per move — enforcement at the finish gate, phrased as a one-line yes/no check distinct from the descriptive rule.
- [x] Byte-parity strategy locked: edit `~/.claude/` copy, byte-copy whole file to `~/.codex/`, verify with `git --no-pager diff --no-index -- C:\Users\ijura\.claude\skills\explain-issue\SKILL.md C:\Users\ijura\.codex\skills\explain-issue\SKILL.md` expecting empty output and exit code `0`.
- [x] Move 1 home decided: `## Explanation Rules`, not `## Anchor Capture Format`.
- [x] Move 3 scoped to diagram presence, not a re-listed trigger.
- [x] No addition restates the existing jargon rule or any existing `## Quality Bar` item (anti-duplication guard recorded).

### Implementation contract (to be detailed in implementation phase)

- [ ] Add Move 1 (domain-primitive grounding) rule to the agreed section(s).
- [ ] Add Move 2 (required worked example) rule to `## Default Output Shape` and `## Quality Bar`.
- [ ] Add Move 3 (inline failure annotation) rule to `## ASCII Mental Model Standard`.
- [ ] Apply the identical change to both `~/.claude/` and `~/.codex/` copies.
- [ ] Run `diff` across both copies and confirm empty output (byte-identical).
- [ ] Confirm no section was removed or reordered and no new top-level section was added.

### Verification

- [ ] Line-count and structural check: the only delta is the additive rules inside existing sections.
- [ ] Optional acceptance: re-run `explain-issue` on `consent-lifecycle-gap` and confirm all three moves are visibly exercised.

## Acceptance Criteria

- `explain-issue/SKILL.md` requires defining non-framework domain primitives from zero before use.
- It requires at least one concrete end-to-end worked example that names the failing step.
- Its ASCII standard requires inline failure annotation on the runtime/"before" diagram.
- All additions are integrated into existing sections; no section was removed or reordered and no new top-level section was added.
- Both skill copies are byte-identical after the change (verifiable with an empty `git --no-pager diff --no-index` between the two copies, exit code `0`).
- Re-running `explain-issue` on an existing issue (e.g. `consent-lifecycle-gap`) visibly exercises all three required moves.

## Done Means

The three teaching moves are mandatory, contract-level output elements in both byte-identical copies of `explain-issue/SKILL.md`, integrated surgically into existing sections with no structural change, and the byte-parity is verified.

## Framework Anchors

### Skills

- `~/.claude/skills/explain-issue/SKILL.md` — Claude copy of the skill contract; the primary edit target.
- `~/.codex/skills/explain-issue/SKILL.md` — Codex copy; confirmed byte-identical (empty diff, 217 lines) this turn.
- `~/.claude/skills/explain-issue/agents/openai.yaml` — interface adapter stub (4 lines), confirmed not the skill body this turn.

### Documentation

- `.claude/docs/reference-index.md` — grounding index; skills section consulted (partial read) to confirm `explain-issue` is an agent-home issue-lifecycle skill, not a project-checkout framework skill.

### Workflow

- None consulted this turn.

### Principles

- None consulted this turn.

### Root Artifacts

- `issues/config.yaml` — grounding configuration confirming an initialized issue lifecycle.
- `issues/.scripts/lifecycle.ts` — lifecycle state authority; `createIssueState` used to write this issue's initial `state.yaml`.

## Doc/Code Tensions

1. **Stated intent (doc) vs enforced contract (skill) — diverged.** The Core Intent (`SKILL.md` lines 47-58) promises "assume zero background … reason from first principles," but the enforced output rules (`## Explanation Rules`, `## Default Output Shape`, `## ASCII Mental Model Standard`, `## Quality Bar`) guarantee only the explanation's structure, not the three teaching moves that deliver zero-background understanding. Re-resolved against the live `SKILL.md` this turn: line 138 requires defining only *jargon*, no rule requires a worked example in the output, and line 179 requires labeling boxes/arrows but not inline failure markers. The endorsed run met the intent; the contract under-guarantees it.
2. **Single skill contract (intent) vs duplicated bodies (install layout) — confirmed latent.** One logical skill exists as two byte-identical `SKILL.md` files across two agent homes with no parity guard; re-confirmed byte-identical via empty diff this turn. The single-source intent is maintained only by manual lockstep editing, so the fix must be applied to both copies and re-verified.

## Addendum Log

- 2026-06-06: Issue created from seed `issues/open/explain-issue-depth.md` via consult-issue import flow. Single-issue path (no `### Issue Series Breakdown` block; one file-disjoint surgical change). Seed framework anchors re-resolved against live surfaces: byte-parity confirmed, `openai.yaml` confirmed a stub, three "not-required" moves confirmed against the live `SKILL.md`. State at `P-draft`.
- 2026-06-06: Planning synthesis written after both consultant positions, both first-round rebuttals, and an operator-requested second-round (rebuttal-of-rebuttal) pass. Both sides converged on the four-section additive patch with `## Quality Bar` enforcement; live `SKILL.md` lines 136-148, 161-167, 177, 179-189, 195-202 re-confirmed this turn. `## Decision Framing` open sub-questions resolved into `## Judge Synthesis` and `## Decision`; no fork remains. State stays `P-synth` pending approval to advance to implementation planning.
