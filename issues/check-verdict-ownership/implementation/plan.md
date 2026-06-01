# Implementation Brief

Issue root: `issues/check-verdict-ownership/`
Status: Approved — execution contract finalized from both implementation consultant positions and both rebuttal rounds, and operator-approved. The issue is execution-ready (`I-ready`); execute via `implement-issue`.

## Inherited Intent Snapshot

- **Requested change:** Give each reviewer its own check-verdict surface inside the single canonical `implementation/plan.md`, add a deterministic phase-composition rule, and require fresh-read-before-write, across both `check-issue` trees.
- **Execution outcome sought:** Both reviewers' verdicts survive side by side; the recorded `state.yaml` phase is composed deterministically (any open fix ⇒ `C-fix`; merge-ready only when every present reviewer surface is clean); concurrent edits reconcile instead of clobbering.
- **Why this implementation matters now:** A live `check-issue` run clobbered one verdict and flipped the authoritative phase last-writer-wins; the defect is in the `check-issue` contract and must be repaired in the skill text of both trees.
- **Constraints and exclusions:** No new lifecycle state, no transition changes, no file-locking, no single-agent collapse, no brief-resync, no app-local remediation. Land fresh-read-before-write in lockstep with `stale-state-read`.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger:** Planning synthesis resolved Fork A (owned-section shape) and Fork B (direct two-tree edit) and the operator approved implementation planning. Begin execution once the operator approves this implementation plan (`I-synth -> I-ready`).

## Implementation Scope

- Edit one section family of `check-issue` in both trees: `## Review Addendum Format` and `## Review Standard` steps 6–7, in `~/.claude/skills/check-issue/SKILL.md` and `~/.codex/skills/check-issue/SKILL.md`.
- Target the **section anchors** (`## Review Addendum Format`, `## Review Standard` step 6, `## Review Standard` step 7), not fixed line numbers; line numbers in the consultant files were evidence from the grounding pass and drift as soon as nearby text changes.
- No coordinated downstream edit: Fork A resolved to the preserved-container shape, so `implement-issue` and `consult-issue` readers stay unchanged.

## Non-Goals

- No new phase/transition, no change to `allowedTransitions` or the module writer signatures in `issues/.scripts/lifecycle.ts`.
- No file-locking; fresh-read-before-write is the only concurrency guard.
- No single-agent collapse, no brief-resync, no consumer-app changes.
- No `issues:refresh-init-payload` run: `refresh-init-issues-payload.ts` bundles only `.scripts/` files, and this change is skill-text-only.
- No edit to `implement-issue`, `consult-issue`, or `lifecycle.ts`.

## Deliverables

- A preserved `## Review Addendum` H2 container with owned `### Review - Claude` / `### Review - Codex` subsections (ASCII hyphen) in `## Review Addendum Format`, **both subsections shown in both trees' template**.
- A deterministic phase-composition rule in `## Review Standard` step 6.
- A fresh-read-before-write guard, including the within-subsection two-writer reconcile and the explicit `stale-state-read` lockstep note, in `## Review Standard` step 7.
- Byte-identical wording across both trees except the reviewer-identity lines.
- A walkthrough scenario demonstrating divergent verdicts composing to `C-fix` by rule, not write order.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

- **Cross-tree drift (largest surface).** Three edits across two trees is the biggest drift risk. Mitigation: author each section's text **once** on the Claude tree, paste it verbatim into the Codex tree changing only the one identity line, then diff. Per-tree "update each tree independently" working order is rejected precisely because it manufactures drift; author-once-then-mirror collapses the divergence surface to one line by construction.
- **Heading-depth regression.** `#### Fix Checklist` nests under `### Review - <reviewer>`. Safe only because `implement-issue` reads checklists level-agnostically ("its … sub-checklists as mandatory repair inputs", `~/.claude/skills/implement-issue/SKILL.md`). Verify against the live reader text rather than assuming it; confirmed this pass that the reader references the heading generically, not by a literal `### Fix Checklist` depth.
- **Composition rule overreaching into `## Issue Root State`.** The rename/merge-commit machinery already encodes the `D-merge` approval-and-commit path. The step-6 edit must stay inside the target-phase decision and not duplicate or contradict that machinery.
- **Single-reviewer false-negative.** If composition reads as "merge-ready only when *both* subsections are clean," a solo clean review never reaches merge-ready. Wording must compose over **present** subsections, so one present-and-clean subsection composes as merge-ready.
- **Verification is prose, not code.** `check-issue` is skill text with no test harness, so the walkthrough is a documented scenario run mentally against the exact post-edit wording and the live `allowedTransitions` (`issues/.scripts/lifecycle.ts`), not an executable test.
- **Hidden characters in sample fences.** The consultant draft of the Format block carried a zero-width/fence-protecting character before its inner code fences. The execution edit must use plain ASCII markdown fences with no hidden characters in `SKILL.md`.

## Ordered Execution Structure

Finalized. Working order is **section-keyed author-once-then-mirror**: author each section once on the Claude tree, mirror to the Codex tree, diff last. The brief rewrite is not an execution step — it was performed by this implementation synthesis pass; `implement-issue` performs only the three skill edits plus verification.

### Edit 1 — `## Review Addendum Format` → container + two owned subsections (byte-identical in both trees)

Replace the current single field-block + `### Fix Checklist` template with one `## Review Addendum` container that shows **both** owned subsections. Showing both subsections in both trees is the byte-alignment move: the current Format block already differs between trees on `Checked by agent` / `Addendum authored by`, so own-subsection-only would differ by a whole subsection; both-subsections makes the Format block identical in both trees and leaves step 7's imperative identity line as the only divergence. Use plain ASCII fences, no hidden characters. Target replacement text:

````markdown
## Review Addendum Format

Use this active structure in `implementation/plan.md`. Maintain exactly one `## Review Addendum` container; inside it, each reviewer owns one subsection and creates or refreshes only its own — a review pass never edits the peer's subsection. The container is the implementer's repair source of truth: every unchecked required-fix item across all present reviewer subsections is a mandatory repair input until it is verified-and-checked. The implementer/QA repair pass may check a verified fix item inside a reviewer subsection without altering that subsection's verdict prose, metadata, or the peer subsection.

```markdown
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
```

Use the same reviewer identity fields in each `## Addendum Log` entry so later readers can see which agent and which LLM performed every check. The active `## Review Addendum` container is the implementer's checklist source of truth. `## Addendum Log` is the history trail.
````

`Fix Checklist` drops to `####` because it now nests under `### Review - <reviewer>`; `implement-issue` reads checklists level-agnostically, so the depth still resolves.

### Edit 2 — `## Review Standard` step 7 → ownership + read-aggregation + fresh-read-before-write

Rewrite the step-7 bullets so the single-surface mandate becomes the container/subsection contract and add the concurrency guard:

- maintain exactly one `## Review Addendum` container in the implementation `plan.md`; inside it create or refresh only your own `### Review - <reviewer>` subsection and never edit the peer's
- the container is the repair source of truth: every unchecked required-fix item across all present reviewer subsections is mandatory until it is verified-and-checked; no clean peer subsection and no write order retires another subsection's open item (no free-standing "superseded")
- the implementer/QA pass may check a verified fix item inside a reviewer subsection without altering its verdict prose, metadata, or the peer subsection
- keep the existing identity/summary/sub-checklist/uncheck-on-recheck bullets, retaining the per-tree "record the checking agent and addendum author explicitly as `Claude`" (Codex tree: `Codex`) line as the one allowed divergence
- immediately before writing your own subsection or the phase, re-read the live `plan.md` and `state.yaml`; if a peer wrote since you started, reconcile against current content (recompute composition over the now-present subsections) instead of overwriting; reconcile the within-subsection two-writer case — owner-reviewer writes vs. implementer verified-checkbox flips — at field/checkbox granularity so neither reverts the other; **this fresh-read-before-write rule lands in lockstep with `stale-state-read`**

### Edit 3 — `## Review Standard` step 6 → deterministic composition + no-write-hold + explicit `D-merge` guard

Replace the bare transition list with composition over present subsections:

- compose the target phase over the present reviewer subsections: any present subsection with an open required-fix item ⇒ target `C-fix`; merge-ready only when every present subsection is clean; "present" means the subsections that exist on disk, so a single clean reviewer composes as merge-ready
- if currently `C-ready` and the composed target is `C-fix`, write `C-ready -> C-fix` through the module writer in both the main checkout and the active worktree copy (`issues/.scripts/lifecycle.ts`)
- if the composed target equals the current phase, hold without calling the writer — the module writer rejects self-loop transitions such as `C-fix -> C-fix`, so same-phase is a no-write hold (replaces the current literal `C-fix -> C-fix` line)
- if merge-ready, record `merge-ready, awaiting operator approval` and hold in `C-ready` or `C-fix`
- a normal review never advances to `D-merge`; that terminal move requires a separate explicitly approved operator invocation (explicit guard, consistent with `## Issue Root State`)

Net invariant: the only writer call a normal review ever makes is `C-ready -> C-fix`; every other outcome is a no-write hold.

### Edit 4 — mirror to the Codex tree, then diff

Apply Edits 1–3 verbatim to `~/.codex/skills/check-issue/SKILL.md`, changing only step 7's imperative identity line to `Codex`. Then diff the two files across the edited region to prove the only differences are reviewer-identity lines.

## Review Addendum

### Review - Claude

- Last review date: 2026-06-02
- Checked by agent: Claude
- Checker LLM: claude-opus-4-8 (Claude Opus 4.8)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Verified all five deliverables and seven regression items against both live `check-issue` trees — cross-tree diff clean except the two required reviewer-identity lines, non-ASCII/zero-width scan empty, downstream readers (`implement-issue`, `consult-issue`) still resolve the literal `## Review Addendum`, and the divergent-verdict composition walkthrough holds against live `allowedTransitions`. No blocking findings.

#### Fix Checklist
- [x] No required fixes — implementation matches the contract; see Summary for verification coverage.

### Review - Codex

- Last review date: 2026-06-02
- Checked by agent: Codex
- Checker LLM: GPT-5 (Codex session)
- Addendum authored by: Codex
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: No contract findings. The implementation satisfies the owned-reviewer addendum, deterministic composition, fresh-read-before-write, downstream-reader, and lifecycle non-change requirements.

#### Fix Checklist
- [x] No required fixes identified.

## Regression Checklist

- [x] Both trees identical across the edited region except the reviewer-identity lines.
- [x] No change to `allowedTransitions` / module writer signatures (`issues/.scripts/lifecycle.ts`).
- [x] `implement-issue` repair-checklist read still resolves the literal `## Review Addendum` and its sub-checklists (verify lines that reference the heading and sub-checklists; `~/.claude/skills/implement-issue/SKILL.md`).
- [x] `consult-issue` Attach Flow step 11 still preserves `## Review Addendum` on brief rewrite.
- [x] No illegal `state.yaml` transition produced by the composition rule: trace `C-ready` / `C-fix` / `D-merge` outcomes against `allowedTransitions` and confirm every same-phase outcome is a no-write hold.
- [x] No hidden/zero-width characters in the edited `SKILL.md` regions; plain ASCII fences only.
- [x] No `issues:refresh-init-payload` run; no `.scripts/` change in this issue.

## Rollout Notes

Skill-text change in two trees, distributed by direct edit to both `check-issue` `SKILL.md` files (reviewer-identity lines excepted). No init-issues payload refresh: `refresh-init-issues-payload.ts` bundles only `.scripts/` files and never skill `SKILL.md` text.

## Done Means

Both `check-issue` trees carry the preserved `## Review Addendum` container with owned `### Review - Claude` / `### Review - Codex` subsections, all-subsection read aggregation (mandatory until verified-and-checked), the implementer verified-checkbox write exception, a deterministic phase-composition rule routed through the existing module writer with an explicit `D-merge` guard, and a fresh-read-before-write guard that also reconciles the within-subsection two-writer case and notes the `stale-state-read` lockstep; the container shape leaves `implement-issue` / `consult-issue` readers unchanged; the two trees differ only on reviewer-identity lines; and the walkthrough demonstrates two divergent verdicts coexisting with a composition-derived `C-fix`.

## Framework Anchors

### Skills

- `~/.claude/skills/check-issue/SKILL.md` and `~/.codex/skills/check-issue/SKILL.md` — the `## Review Addendum Format` and `## Review Standard` steps 6–7 surfaces all three edits target; confirmed identical except reviewer-identity lines.
- `~/.claude/skills/implement-issue/SKILL.md` — downstream reader of the active `## Review Addendum` and its sub-checklists; the preserved-container shape leaves it unchanged.
- `~/.claude/skills/consult-issue/SKILL.md` — Attach Flow step 11 preserves `## Review Addendum` on brief rewrite.

### Documentation

- `.claude/docs/llm-context.md`, `.claude/docs/reference-index.md` — consulted during the planning grounding pass (not re-read this synthesis turn).

### Workflow

- `.claude/workflow/scripts/refresh-init-issues-payload.ts` — `PAYLOAD_FILES` is scripts-only; grounds the no-payload-refresh decision.

### Principles

- None consulted this turn.

### Root Artifacts

- `issues/.scripts/lifecycle.ts` — `allowedTransitions` (`I-draft -> I-synth`, `C-ready -> C-fix`, `C-fix -> C-ready`), `writeIssuePhase`, and self-loop rejection; verified live this synthesis pass.
- `issues/check-verdict-ownership/state.yaml` and `issues/check-verdict-ownership/planning/plan.md` — the inherited decision context.

## Doc/Code Tensions

None observed during the implementation grounding pass. The two planning tensions — the seed's incorrect "re-bundle through the init-issues payload" claim, and the downstream reader dependency on the literal `## Review Addendum` heading — are resolved in `planning/plan.md` `## Decision` (Fork B and Fork A) and carried into this execution contract.

## Addendum Log

- 2026-06-01 — Implementation scaffold seeded during issue import. Held pending planning synthesis and approval.
- 2026-06-01 — Implementation synthesis: rewrote the pending scaffold into the finalized execution contract from both implementation consultant positions and both rebuttal rounds. No user fork remained. Folded in the converged decisions: three section-anchored edits (`## Review Addendum Format`, `## Review Standard` steps 6–7) to both `check-issue` trees; both `### Review - Claude` / `### Review - Codex` subsections shown in both trees' Format block; section-keyed author-once-then-mirror working order (not per-tree workstreams) as the drift guard; the `stale-state-read` lockstep stated in the step-7 wording; section anchors rather than line numbers as the edit target; plain ASCII fences with no hidden characters. The plan-rewrite was performed here by synthesis, not deferred into the `implement-issue` execution checklist. Advanced `I-draft -> I-synth` through `writeIssuePhase`; awaiting operator approval to execute.
- 2026-06-01 — Operator approved the implementation plan. Advanced `I-synth -> I-ready` through `writeIssuePhase`; execution via `implement-issue` is next.
- 2026-06-02 - Codex / GPT-5 (Codex session): clean check-issue review. Recorded merge-ready, awaiting operator approval; no required fixes.
- 2026-06-02 — Claude review (checker LLM claude-opus-4-8) at `C-ready`. Verified all five deliverables and seven regression items against both live `check-issue` trees: cross-tree diff clean except the two reviewer-identity lines, non-ASCII/zero-width scan empty, downstream readers intact, composition walkthrough holds against live `allowedTransitions`. Reconciled against Codex's already-present `### Review - Codex` subsection (added my own subsection, left the peer's untouched). Verdict: merge-ready, awaiting operator approval; both present subsections clean compose as merge-ready, so no writer call (held in `C-ready`).
