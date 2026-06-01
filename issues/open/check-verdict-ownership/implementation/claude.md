# Position

The inherited planning decision is settled and execution-ready: a stable `## Review Addendum` container with owned `### Review - Claude` / `### Review - Codex` subsections, a deterministic phase-composition rule, all-subsection read aggregation (mandatory until verified-and-checked), an implementer verified-checkbox write exception, fresh-read-before-write with a within-subsection two-writer reconcile, and a direct two-tree skill-text edit with no init-issues payload refresh (`planning/plan.md`). The implementation phase is purely about *how* to land that in the live skill text, so this position is an execution plan, not a re-litigation.

The whole change is three contiguous edits inside one section family of `check-issue`, applied byte-identically to both trees: `## Review Addendum Format` (lines 139-159) and `## Review Standard` steps 6-7 (lines 123-137) in `~/.claude/skills/check-issue/SKILL.md` and `~/.codex/skills/check-issue/SKILL.md`. Nothing outside those line ranges needs to move. I verified against the live files this pass:

- The current contract literally mandates the defect: step 7 says "maintain exactly one active `## Review Addendum` section" and the Format block shows a single field-block + `### Fix Checklist` (`~/.claude/skills/check-issue/SKILL.md`). That single shared surface is exactly what two reviewers clobber.
- Step 6 carries `C-fix -> C-fix` as if it were a writer transition (line 125), but `allowedTransitions` rejects that self-loop, so the line is already wrong against the live writer and must be reworded to a no-write hold (`issues/.scripts/lifecycle.ts`).
- The downstream reader is already container-safe: `implement-issue` anchors on the literal `## Review Addendum` heading and treats "its open checklist items and sub-checklists as mandatory repair inputs" (`~/.claude/skills/implement-issue/SKILL.md` line 76), updates "the active `## Review Addendum` checklist and sub-checklists" after verification (line 120), and is told to "leave unchecked items untouched if they were not verified" (line 121). So per-reviewer subsections register as sub-checklists with no `implement-issue` edit, the implementer verified-checkbox write the decision carves out already exists, and read-aggregation is already enforced downstream.
- The Codex tree matches the Claude tree across the entire in-scope region except three reviewer-identity lines (`~/.codex/skills/check-issue/SKILL.md`): step 7's "record the checking agent and addendum author explicitly as `Codex`", and the Format block's `Checked by agent: Codex` / `Addendum authored by: Codex`.

# Recommended Direction

Land the three edits in this order, Claude tree first, then mirror to the Codex tree, then diff.

**Edit 1 — `## Review Addendum Format` → container + two owned subsections (byte-identical in both trees).** Replace the single field-block template with one `## Review Addendum` container that shows *both* owned subsections. Putting both subsections in both trees' template is the key byte-alignment move: it actually *reduces* cross-tree divergence versus today, because the current Format block already differs between trees on `Checked by agent` / `Addendum authored by` (`~/.claude/skills/check-issue/SKILL.md`, `~/.codex/skills/check-issue/SKILL.md`). With both subsections shown, the Format block becomes identical in both trees and the only surviving divergence is step 7's imperative identity line. Proposed block:

```markdown
## Review Addendum Format

Use this active structure in `implementation/plan.md`. Maintain exactly one `## Review Addendum` container; inside it, each reviewer owns one subsection and creates or refreshes only its own — a review pass never edits the peer's subsection. The container is the implementer's repair source of truth: every unchecked required-fix item across all present reviewer subsections is a mandatory repair input until it is verified-and-checked. The implementer/QA repair pass may check a verified fix item inside a reviewer subsection without altering that subsection's verdict prose, metadata, or the peer subsection.

​```markdown
## Review Addendum

### Review - Claude

- Last review date: YYYY-MM-DD
- Checked by agent: Claude
- Checker LLM: [verified model/session label]
- Addendum authored by: Claude
- Issue state: C-ready | C-fix | D-merge
- Merge readiness: merge-ready, awaiting operator approval | not yet merge-ready
- Summary: [1-2 lines]

#### Fix Checklist
- [ ] Finding or required fix
  - [ ] Sub-step or verification

### Review - Codex

- Last review date: YYYY-MM-DD
- Checked by agent: Codex
- Checker LLM: [verified model/session label]
- Addendum authored by: Codex
- Issue state: C-ready | C-fix | D-merge
- Merge readiness: merge-ready, awaiting operator approval | not yet merge-ready
- Summary: [1-2 lines]

#### Fix Checklist
- [ ] Finding or required fix
  - [ ] Sub-step or verification
​```

Use the same reviewer identity fields in each `## Addendum Log` entry so later readers can see which agent and which LLM performed every check. The active `## Review Addendum` container is the implementer's checklist source of truth. `## Addendum Log` is the history trail.
```

The `Fix Checklist` drops one heading level to `####` because it now nests under `### Review - <reviewer>`. That is safe: `implement-issue` reads checklists level-agnostically ("its ... sub-checklists as mandatory repair inputs", `~/.claude/skills/implement-issue/SKILL.md` line 76), so the `####` depth still resolves.

**Edit 2 — `## Review Standard` step 7 → ownership + read-aggregation + fresh-read-before-write.** Rewrite the bullets so the single-surface mandate becomes the container/subsection contract and add the concurrency guard:

- maintain exactly one `## Review Addendum` container in the implementation `plan.md`; inside it create or refresh only your own `### Review - <reviewer>` subsection and never edit the peer's
- the container is the repair source of truth: every unchecked required-fix item across all present reviewer subsections is mandatory until it is verified-and-checked; no clean peer subsection and no write order retires another subsection's open item (no free-standing "superseded")
- the implementer/QA pass may check a verified fix item inside a reviewer subsection without altering its verdict prose, metadata, or the peer subsection
- keep the existing identity/summary/sub-checklist/uncheck-on-recheck bullets, retaining the per-tree "record the checking agent and addendum author explicitly as `Claude`" (Codex tree: `Codex`) line as the one allowed divergence
- immediately before writing your own subsection or the phase, re-read the live `plan.md` and `state.yaml`; if a peer wrote since you started, reconcile against current content (recompute composition over the now-present subsections) instead of overwriting; reconcile the within-subsection two-writer case — owner-reviewer writes vs. implementer verified-checkbox flips — at field/checkbox granularity so neither reverts the other; this fresh-read-before-write rule lands in lockstep with `stale-state-read`

**Edit 3 — `## Review Standard` step 6 → deterministic composition + no-write-hold + explicit D-merge guard.** Replace the bare transition list with composition over present subsections:

- compose the target phase over the present reviewer subsections: any present subsection with an open required-fix item ⇒ target `C-fix`; merge-ready only when every present subsection is clean; "present" means the subsections that exist on disk, so a single clean reviewer composes as merge-ready
- if currently `C-ready` and the composed target is `C-fix`, write `C-ready -> C-fix` through the module writer in both the main checkout and the active worktree copy (`issues/.scripts/lifecycle.ts`)
- if the composed target equals the current phase, hold without calling the writer — the module writer rejects self-loop transitions such as `C-fix -> C-fix`, so same-phase is a no-write hold (replaces the current literal `C-fix -> C-fix` line at `~/.claude/skills/check-issue/SKILL.md` line 125)
- if merge-ready, record `merge-ready, awaiting operator approval` and hold in `C-ready` or `C-fix`
- a normal review never advances to `D-merge`; that terminal move requires a separate explicitly approved operator invocation (explicit guard, consistent with `## Issue Root State` line 65)

Net effect: the only writer call a normal review ever makes is `C-ready -> C-fix`; every other outcome is a no-write hold. That is the concrete invariant the walkthrough should demonstrate.

**Edit 4 — mirror to the Codex tree, then diff.** Apply Edits 1-3 verbatim to `~/.codex/skills/check-issue/SKILL.md`, changing only the step-7 imperative identity line to `Codex`. Then diff the two files across the edited region to prove the only differences are reviewer-identity lines.

# Risks

- **Heading-depth regression.** Nesting `#### Fix Checklist` under `### Review - <reviewer>` is safe only because `implement-issue` reads checklists level-agnostically (`~/.claude/skills/implement-issue/SKILL.md` lines 76, 120). Verify that assumption holds in the live reader text rather than assuming it; if any reader keyed on a literal `### Fix Checklist` depth, this would silently drop repair items. (Confirmed this pass: the reader references the heading generically, not by depth.)
- **Cross-tree drift.** Three edits across two trees is the largest drift surface in this change. The mitigation is to author the Claude-tree block once and paste it into the Codex tree, touching only the single identity line, then diff. Skipping the diff is the most likely way this regresses.
- **Composition rule overreaching into `## Issue Root State`.** The rename/merge-commit machinery (`~/.claude/skills/check-issue/SKILL.md` lines 57-78) already encodes the `D-merge` approval-and-commit path. The composition edit must stay inside step 6's target decision and not duplicate or contradict that machinery; touching it would expand scope past the issue.
- **Single-reviewer false-negative.** If the composition wording reads as "merge-ready only when both subsections are clean," a solo clean review would never reach merge-ready. The wording must compose over *present* subsections so one present-and-clean subsection composes as merge-ready (`planning/plan.md` Decision step 6).
- **Verification is prose, not code.** `check-issue` is skill text with no test harness, so the "walkthrough fixture" is a documented scenario, not an executable test. The risk is treating a written walkthrough as proof; it should be run mentally against the exact post-edit wording and the live `allowedTransitions` (`issues/.scripts/lifecycle.ts`), not against intent.

# Simpler Alternative

Show only the *own* subsection in each tree's Format block (Claude tree shows `### Review - Claude`, Codex tree shows `### Review - Codex`). This is a smaller-looking edit per tree, but I do not recommend it: it preserves cross-tree divergence in the Format block, and a reviewer reading only its own tree never sees the container's two-subsection shape, which invites a reviewer to recreate the container as a single subsection and silently reintroduce the clobber. Showing both subsections in both trees is the lower-net-complexity end state because it collapses the divergence surface to one line and makes the ownership contract self-evident from either tree.

A second, smaller alternative is to skip the explicit within-subsection two-writer reconcile bullet and rely on the generic fresh-read. I do not recommend dropping it: the owner-reviewer-vs-implementer-checkbox conflict is the one concurrency case the generic "don't overwrite the peer's subsection" rule does not name, and it is exactly where a stale reviewer rewrite could revert a checkmark the implementer just earned (`~/.claude/skills/implement-issue/SKILL.md` line 120).

# Checklist

- [ ] Edit 1: replace `## Review Addendum Format` (lines 139-159) in the Claude tree with the container + `### Review - Claude` / `### Review - Codex` subsections, `#### Fix Checklist` under each, and the container intro paragraph (ownership + read-aggregation + implementer exception).
- [ ] Edit 2: rewrite `## Review Standard` step 7 bullets in the Claude tree — container/subsection ownership, mandatory-until-verified-and-checked aggregation (no "superseded"), implementer verified-checkbox exception, fresh-read-before-write + within-subsection reconcile, lockstep note with `stale-state-read`; keep the per-tree identity line.
- [ ] Edit 3: rewrite `## Review Standard` step 6 in the Claude tree — composition over present subsections, `C-ready -> C-fix` is the only writer call, same-phase no-write hold replacing the literal `C-fix -> C-fix` line, explicit `D-merge` guard, write routed through the module writer in both checkouts.
- [ ] Edit 4: apply Edits 1-3 verbatim to `~/.codex/skills/check-issue/SKILL.md`, changing only step 7's identity imperative to `Codex`.
- [ ] Diff the two `check-issue` trees over the edited region; confirm the only differences are reviewer-identity lines.
- [ ] Do not touch `## Issue Root State` (lines 57-78), `## Review Contract`, or any other section.
- [ ] Do not run `issues:refresh-init-payload`; no `.scripts/` file changes in this issue (`.claude/workflow/scripts/refresh-init-issues-payload.ts`).
- [ ] Confirm downstream readers resolve unchanged: `implement-issue` lines 76 / 100 / 120 / 145 still find `## Review Addendum` and its sub-checklists; `consult-issue` Attach Flow step 11 still preserves the heading on brief rewrite.
- [ ] Document the walkthrough scenario: `C-ready` issue, `### Review - Claude` reports an open fix, `### Review - Codex` reports clean → both subsections survive, composition targets `C-fix`, writer applies `C-ready -> C-fix`; on re-check with Claude's item still open while in `C-fix` → same-phase no-write hold; both subsections clean → merge-ready hold, no `D-merge`.
- [ ] Confirm no illegal transition: trace `C-ready`/`C-fix`/`D-merge` outcomes against `allowedTransitions` (`issues/.scripts/lifecycle.ts`) and confirm every same-phase outcome is a no-write hold.

## Rebuttal Addendum

Codex's independent position and mine converge on the load-bearing decisions: a skill-text-only repair to both `check-issue` trees, one preserved `## Review Addendum` H2 container with owned `### Review - Claude` / `### Review - Codex` subsections, all-subsection read aggregation that stays mandatory until verified-and-checked, deterministic phase composition, fresh-read-before-write, same-phase outcomes as no-write holds because `allowedTransitions` rejects the self-loops (`issues/.scripts/lifecycle.ts`), and no edit to `lifecycle.ts`, the init-issues payload, `implement-issue`, or `consult-issue`. Codex also covers the implementer-checkbox-vs-stale-reviewer conflict in its Risks ("Checklist ownership confusion"), the same concurrency case I carry as a wording bullet. Those are settled. My rebuttal targets four places where Codex's independent execution plan is mis-phased or under-specified against the inherited decision.

**1. "Rewrite `implementation/plan.md`" is a synthesis deliverable, not an execution step.** Codex makes plan catch-up its Workstream 1 and its first checklist item — rewriting the stale scaffold into the execution contract. I agree the scaffold is stale and must be rewritten; I disagree that it belongs in the *implementation execution* contract. Rewriting `implementation/plan.md` into a current execution brief is exactly what the implementation synthesis pass does before `I-ready` (`~/.claude/skills/consult-issue/SKILL.md` Standard Review Sequence step 5; Attach Flow step 13 `I-synth -> I-ready`). The execution checklist that synthesis *produces* should not contain "rewrite the execution checklist" as a step inside itself — that is self-referential, and it risks `implement-issue` being handed "rewrite your own contract" as task one. The executable change `implement-issue` performs is the three contiguous skill edits; the brief rewrite happens one phase earlier, by the synthesizer.

**2. Per-tree workstreams are a weaker drift guard than author-once-then-mirror.** Codex decomposes the edit into a whole-Codex-tree workstream and a whole-Claude-tree workstream, then flags cross-tree drift as a top risk. Those two pull against each other: independently "updating" each tree as its own workstream is how the wording drifts, which is the risk Codex names. The mitigation Codex's own risk bullet implies — author the section text once, paste it verbatim into the second tree, change only the identity line, then diff — is a section-keyed edit order with the mirror as the final step, not two per-tree workstreams. Keep the decomposition by section (`## Review Addendum Format`, step 7, step 6) authored once, then a single mirror+diff pass, so the drift surface is one identity line by construction (`~/.claude/skills/check-issue/SKILL.md`; `~/.codex/skills/check-issue/SKILL.md`).

**3. Codex's byte-alignment goal is unreachable unless both subsections appear in both trees' Format block — which Codex leaves unspecified.** Codex states the two trees should differ "only where the current tree's reviewer identity must say `Claude` instead of `Codex`," but does not say whether each tree's `## Review Addendum Format` template shows one subsection or both. That single unstated choice decides whether the goal is achievable at all. The live Format block already differs across trees by more than identity — the Codex tree carries `Checked by agent: Codex` / `Addendum authored by: Codex` (`~/.codex/skills/check-issue/SKILL.md`). If each tree shows only its own subsection, the two Format blocks differ by an entire subsection, not one line, and Codex's stated goal fails. Showing both `### Review - Claude` and `### Review - Codex` in both trees' template is the move that actually delivers Codex's "differs only by identity" target; Codex's position requires it without naming it.

**4. The execution plan must carry the explicit `stale-state-read` lockstep.** Codex's fresh-read-before-write workstream is correct in substance but drops the coordination the inherited decision mandates: fresh-read-before-write lands in lockstep with `stale-state-read` (`issues/check-verdict-ownership/planning/plan.md` Decision step 7 and Inherited Intent Snapshot). An execution contract that adds the fresh-read wording without that paired-issue note satisfies the local edit while silently dropping a stated constraint. The lockstep note belongs in the step-7 wording, not just in the synthesizer's memory.

None of these four is a fork needing operator escalation: points 1, 2, and 4 sharpen *how* Codex's own plan should be phased and worded, and point 3 resolves an ambiguity in Codex's text in the direction Codex's own goal demands. Both positions land on the same three-edit, two-tree, skill-text-only change.

## Addendum Log

- 2026-06-01 — Scaffold created during issue import. Awaiting implementation phase.
- 2026-06-01 — Claude independent implementation position written against `implementation/plan.md` and the inherited `planning/plan.md` decision, grounded on the live `check-issue` trees (both), `implement-issue` reader references, and `lifecycle.ts` transitions; peer consultant position intentionally not read during this pass.
- 2026-06-01 — Claude rebuttal addendum written against Codex's independent implementation position only (Codex's pending rebuttal not read), grounded on the inherited `planning/plan.md` decision and the live `check-issue` / `implement-issue` / `lifecycle.ts` surfaces scanned for the independent position. Four points: plan-rewrite is a synthesis deliverable not an execution step; section-keyed author-once-then-mirror beats per-tree workstreams for drift; both subsections must appear in both Format blocks for Codex's byte-alignment goal to hold; the `stale-state-read` lockstep must be in the step-7 wording.
