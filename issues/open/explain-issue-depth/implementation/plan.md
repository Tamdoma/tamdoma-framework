# Implementation Brief

Seed: `issues/open/explain-issue-depth.md`
Issue root: `issues/open/explain-issue-depth/`
Inherited from: `planning/plan.md`

## Inherited Intent Snapshot

- **Requested change:** Promote three teaching moves (domain-primitive grounding, required worked example, inline failure annotation) from implicit/optional to required output elements in `explain-issue/SKILL.md`, mirrored across both the Claude and Codex copies.
- **Execution outcome sought:** Both byte-identical copies of `SKILL.md` carry the three rules as mandatory contract elements, integrated into existing sections.
- **Why this implementation matters now:** The endorsed `consent-lifecycle-gap` explanation delivered all three moves by improvisation; the contract must guarantee them so the quality is the floor, not a lucky ceiling.
- **Constraints and exclusions:** Surgical, additive only; preserve existing structure, section order, tone, and output shape; no new top-level sections; do not duplicate existing guidance; edit both copies in lockstep and verify byte-parity.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger:** Implementation synthesis is complete; both consultant positions plus rebuttals are resolved into the locked wording and execution sequence below. Awaiting operator approval to advance to `I-ready` and execute.

## Implementation Scope

- `~/.claude/skills/explain-issue/SKILL.md` (`C:\Users\ijura\.claude\skills\explain-issue\SKILL.md`) — primary edit target; add the six additive bullets to the four agreed sections.
- `~/.codex/skills/explain-issue/SKILL.md` (`C:\Users\ijura\.codex\skills\explain-issue\SKILL.md`) — receives the identical change by wholesale byte-copy, not a second hand-applied diff.

## Non-Goals

- Structural rewrite, section reordering, or output-shape change.
- New top-level sections.
- Parity-guard tooling.
- Editing `agents/openai.yaml`.

## Deliverables

- Edited `SKILL.md` in both agent homes, byte-identical.
- Recorded byte-parity verification (empty `git --no-pager diff --no-index`, exit code `0`).

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

- **Wording drift into shape change (Systems lens).** Move 2 is the highest-risk addition because a "worked example" can read like a new required section. Mitigation: keep it a bullet inside the existing "Within that structure" list with a short in-section placement clause, requiring *existence* with flexible *placement*, never a heading.
- **Silent two-home drift (Security/integrity lens).** Parity is held only by manual lockstep; a one-sided edit has no automated guard. Mitigation: a pre-edit parity check proves the copies were already identical, the wholesale byte-copy keeps them identical, and the post-edit parity check confirms it. Building an automated guard is an explicit non-goal.
- **Duplication inflation (DRY lens).** The Move 1 bullet must not restate the jargon rule (line 138), the Move 3 bullet must not re-list the diagram trigger (line 177), and the three `## Quality Bar` bullets must not copy their descriptive sentences. Mitigation: the rule states the obligation; the check asks a reader-answerable question — different form, different function.
- **Line-number staleness (QA lens).** Earlier insertions shift later line numbers. Mitigation: anchor every edit on section *text*, not hardcoded line numbers.

## Ordered Execution Structure

Locked exact wording (final, from synthesis). Anchor each insertion on the section text, not the line number.

**Move 1 — `## Explanation Rules`, new bullet immediately after "Define jargon the first time it appears.":**

```
- Define the real-world domain primitives the issue depends on from zero before using them; keep this distinct from framework jargon definitions.
```

**Move 2 — `## Default Output Shape`, new bullet appended to the "Within that structure" list:**

```
- Include at least one concrete end-to-end worked example that follows the smallest moving thing through the system and names the exact step where it fails, placed inside "What the problem is" or "What this issue does about it".
```

**Move 3 — `## ASCII Mental Model Standard`, new bullet appended to the `Rules:` list:**

```
- When a before or runtime diagram is included, mark the exact failure point inline.
```

**`## Quality Bar` — three new bullets appended to the reader-question list (content questions, matching the live "could answer all of these" preamble):**

```
- What real-world domain concepts does the reader need before the framework terms make sense?
- Which concrete example shows the smallest moving thing failing end to end?
- Where does the diagram mark the exact failure point?
```

Execution sequence (one direction only, lowest drift):

1. **Pre-edit parity check.** Run `git --no-pager diff --no-index -- C:\Users\ijura\.claude\skills\explain-issue\SKILL.md C:\Users\ijura\.codex\skills\explain-issue\SKILL.md`; require empty output and exit code `0` before touching either file. This proves the copies are already identical so the later copy cannot silently launder a pre-existing one-sided drift.
2. **Edit the Claude copy only.** Apply all four insertions to `C:\Users\ijura\.claude\skills\explain-issue\SKILL.md`, anchored on section text.
3. **Byte-copy the whole file to the Codex home.** `Copy-Item C:\Users\ijura\.claude\skills\explain-issue\SKILL.md C:\Users\ijura\.codex\skills\explain-issue\SKILL.md -Force`. Do not hand-apply the diff twice.
4. **Post-edit parity check.** Re-run the step-1 command; require empty output and exit code `0`.
5. **Structural regression check.** Confirm the only delta versus the pre-edit Claude file is the six added bullets inside the four existing sections: no section heading added, removed, renamed, or reordered, and `## Anchor Capture Format` is unchanged.

## Review Addendum

Synthesis result — both consultants' independent positions and both rebuttal addendums are resolved; no user-facing fork remains.

- **Placement map (shared, unchanged from planning).** Move 1 → `## Explanation Rules`; Move 2 → `## Default Output Shape` "Within that structure" list; Move 3 → `## ASCII Mental Model Standard`; plus one matching `## Quality Bar` bullet per move.
- **`## Quality Bar` form — content questions, not yes/no.** Claude's independent draft used yes/no author checks; Claude's own rebuttal conceded to Codex's content-question form. The live preamble is "make sure a first-time reader could **answer** all of these" and every existing item is a reader-answerable content question, so a yes/no gate would clash with the section's grammar. The planning brief's "yes/no reader-check" phrasing (Judge Synthesis) yields here to the live preamble. Adopt the content-question wording above.
- **Move 1 wording — Codex's terser base.** Codex's bullet bakes the DRY guard ("keep this distinct from framework jargon definitions") into the rule while staying compact; Claude conceded its own parenthetical examples were optional, not load-bearing. Adopt Codex's terse form.
- **Move 2 — content requirement with a short in-section placement clause.** Both sides agree it is a hard content requirement with flexible placement, never a heading. Claude's short clause pinning it inside `What the problem is` / `What this issue does about it` is retained to mitigate the highest-rated shape-change risk; Codex accepted keeping it as a content requirement.
- **Move 3 — presence-conditional.** Scoped to "when a before or runtime diagram is included," matching the existing line-177 diagram-existence gate without re-listing its trigger words. Shared by both sides.
- **Execution discipline — pre-edit + structural checks held.** Claude's pre-edit parity check and structural regression check are layered onto Codex's edit→copy→diff→review sequence; Codex's rebuttal explicitly accepted both as required verification.
- **`## Anchor Capture Format` negative guard — folded in.** Codex's explicit "confirm `## Anchor Capture Format` was not changed for domain primitives" check is adopted, turning the planning Move-1-home lock into a verification step.
- **Optional rerun stays optional.** Re-running `explain-issue` on `consent-lifecycle-gap` is useful confidence but is not a blocker for done; both sides agree the acceptance gate is the contract text plus byte parity.
- **Parity command.** `git --no-pager diff --no-index` (POSIX `diff` is not reliably on `PATH` on this win32/PowerShell control root), matching the global terminal rule.
- **QA reviewer pass.** Independent QA found no blocking contract, parity, structure, scope, duplication, or placement issues. The optional `explain-issue` rerun remains unchecked because it was not executed and is not a blocker.

### Review - Claude

- Last review date: 2026-06-06
- Checked by agent: Claude
- Checker LLM: Claude Opus 4.8 (claude-opus-4-8)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: No required fixes. Both `SKILL.md` copies are byte-identical; all six locked additions are present once, in exact wording, and confined to the four planned sections; structure, section order, and `## Anchor Capture Format` are unchanged. The earlier "seven" miscount is already resolved to six throughout the live plan.

#### Fix Checklist
- [x] No required fixes.

### Review - Codex

- Last review date: 2026-06-06
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex
- Addendum authored by: Codex
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Contract review found no required fixes. The six locked skill additions are present once, mirrored byte-identically, and limited to the planned sections.

#### Fix Checklist
- [x] No required fixes.

## Regression Checklist

- [x] Pre-edit: both copies exist and are byte-identical (`git --no-pager diff --no-index`, empty, exit `0`).
- [x] Move 1 bullet added in `## Explanation Rules` after the jargon line; does not restate the jargon rule.
- [x] Move 2 bullet added at the end of the `## Default Output Shape` "Within that structure" list; content requirement with in-section placement, not a new heading.
- [x] Move 3 bullet added at the end of the `## ASCII Mental Model Standard` `Rules:` list; scoped to diagram presence, not a re-listed trigger.
- [x] Three content-question bullets added at the end of the `## Quality Bar` list; none copies its descriptive sentence; all match the reader-answerable form.
- [x] No existing section removed, reordered, renamed, or added as a new top-level section.
- [x] `## Anchor Capture Format` unchanged.
- [x] Codex copy produced by wholesale byte-copy, not a second hand-applied diff.
- [x] Post-edit parity: `git --no-pager diff --no-index` between the two copies is empty, exit code `0`.
- [x] Structural regression: only delta versus baseline is the six added bullets inside existing sections.
- [ ] Optional acceptance: re-run `explain-issue` on `consent-lifecycle-gap` and confirm all three moves are visibly exercised (confidence, not a blocker).

## Rollout Notes

Low risk: documentation-only contract edit to two skill definition files. No runtime code path changes. The change is fully reversible by restoring the prior `SKILL.md` from git history / the pre-edit copy.

## Done Means

Both byte-identical copies of `SKILL.md` carry the three mandatory teaching-move rules plus their three matching `## Quality Bar` content-question checks, integrated inside existing sections, structure and section order unchanged, `## Anchor Capture Format` untouched, and byte-parity verified by an empty `git --no-pager diff --no-index` with exit code `0`.

## Framework Anchors

### Skills

- `~/.claude/skills/explain-issue/SKILL.md` — primary edit target; lines 134-139 (`## Explanation Rules` insertion), 151-169 (`## Default Output Shape` insertion), 177-190 (`## ASCII Mental Model Standard` insertion), and 194-208 (`## Quality Bar` insertions) re-confirmed during check review as the four insertion homes.
- `~/.codex/skills/explain-issue/SKILL.md` — Codex copy; byte-copy target.

### Documentation

- `.claude/docs/reference-index.md` — lookup surface consulted for skill, docs, workflow, and root-artifact anchors.
- `.claude/docs/llm-context.md` — confirmed issue lifecycle vocabulary for control-root state, implementation roots, inert worktree snapshots, and config-grounded issue skills.
- `.claude/docs/framework-overview.md` — confirmed issue worktree flow and verification-safe lifecycle surfaces.

### Workflow

- None consulted this turn.

### Principles

- None consulted this turn.

### Root Artifacts

- `issues/config.yaml` — grounding configuration; confirmed initialized issue lifecycle this turn.
- `issues/.scripts/lifecycle.ts` — lifecycle parser and transition authority; control-root `state.yaml` re-read during check review (`C-ready`).

## Doc/Code Tensions

1. **`## Quality Bar` form: planning phrasing vs live preamble — diverged, resolved.** The planning Judge Synthesis described the matching `## Quality Bar` additions as a "yes/no reader-check," but the live `## Quality Bar` preamble (`~/.claude/skills/explain-issue/SKILL.md`, line 193) is "make sure a first-time reader could **answer** all of these," and every existing item is a reader-answerable content question (lines 195-202). Resolved in favor of the live surface: the three additions use content-question form, not yes/no.
2. **Single skill contract vs duplicated bodies — confirmed latent (carried from planning).** One logical skill exists as two byte-identical `SKILL.md` files with no parity guard; single-source intent is held only by manual lockstep, so the fix is applied once and byte-copied, with pre- and post-edit parity checks standing in for the (out-of-scope) automated guard.
3. **Additive bullet count wording vs locked content — diverged, resolved.** Some synthesis prose said "seven" additive bullets, but the locked wording, done means, and checklist describe three rule bullets plus three `## Quality Bar` questions. Resolved in favor of the concrete locked content: implementation adds six bullets.
4. **Lifecycle control root vs worktree snapshot — confirmed.** The configured docs and lifecycle module agree that `issues/open/<slug>/state.yaml` in the primary checkout is authoritative. Check review confirmed the control-root state is `C-ready`; the managed worktree's `I-ready` copy remains an inert snapshot and is not used as the phase gate.

## Addendum Log

- 2026-06-06: Implementation brief scaffolded during seed import. Awaiting planning approval before implementation planning begins.
- 2026-06-06: Implementation synthesis written after both independent positions and both rebuttal addendums. Locked exact wording for all six additions, the five-step pre-edit→edit→byte-copy→post-edit→structural-check execution sequence, and the regression checklist. Resolved the single wording fork (`## Quality Bar` form) in favor of the live content-question preamble over the planning brief's "yes/no reader-check" phrasing; folded in Codex's terser Move 1 and `## Anchor Capture Format` negative guard; held Claude's pre-edit parity and structural checks and short Move 2 placement clause. No user-facing fork remains. State stays `I-synth` pending operator approval to advance to `I-ready`.
- 2026-06-06: Implementation pass applied the six concrete locked additions, byte-copied the Claude skill body to Codex, verified pre/post parity, and confirmed no section heading or `## Anchor Capture Format` change. The stale "seven additions" count in current checklist/contract text was resolved to six because the locked content is three rule bullets plus three quality questions.
- 2026-06-06: Claude contract review (Claude Opus 4.8). Verified byte-parity (empty `git --no-pager diff --no-index`, exit 0), all six additive bullets against the locked wording, heading/structure integrity (13 headings, none added/removed/reordered), and `## Anchor Capture Format` unchanged. No required fixes; the "seven" miscount was already repaired to six. Composed target merge-ready with the present Codex subsection also clean; held at `C-ready` (no transition).
- 2026-06-06: QA reviewer pass independently verified the six required bullets, byte parity, unchanged headings, unchanged `## Anchor Capture Format`, no overscoped target edits, and accurate checklist state. Optional sample rerun remains unchecked by design.
- 2026-06-06: Codex check review found no required fixes and recorded merge-ready status. Checked by agent: Codex. Checker LLM: GPT-5 Codex. Addendum authored by: Codex.
