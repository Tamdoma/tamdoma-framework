# Position

The implementation should treat the synthesized planning decision as binding, but tighten the execution contract in two places before anyone starts editing live skill files.

First, the cure is the `check-issue` behavior change, not the transition-table change. `issues/.scripts/lifecycle.ts` already allows `C-ready -> D-merge`, so the observed bug can happen before any law edit; the law edit only reconciles the already-documented-but-illegal `C-fix -> D-merge` approval lane. That makes the implementation order load-bearing: skill wording must land with or before the law edit, never after it. This matches the lifecycle authority split in `.claude/docs/reference-index.md` and the issue-state vocabulary in `.claude/docs/llm-context.md`.

Second, the implementation plan should avoid creating a hidden pseudo-state while updating the `## Review Addendum` format. The planning synthesis asks the line-148 area to carry "merge-ready, awaiting operator approval" alongside `C-ready | C-fix | D-merge`; implemented literally as an `Issue state` enum value, that would look like a new lifecycle state. The safer shape is to keep `Issue state` as the actual lifecycle phase and add or reword a separate verdict/status field, for example `Review verdict: merge-ready, awaiting operator approval`. That preserves the "no new lifecycle state" constraint while still giving the operator the clean verdict and reviewer identity that G3 requires. Issue lifecycle phase remains authoritative in `state.yaml`, not in path names or prose labels (`.claude/docs/llm-context.md`).

# Recommended Direction

Use a two-track implementation with an explicit sequencing gate:

1. **Normal path, after leaf 06 settles:** edit both `check-issue` skill trees, edit `issues/.scripts/lifecycle.ts`, then refresh both `init-issues` payload copies from the settled source. The five implementation surfaces are:
   - `C:\Users\ijura\.codex\skills\check-issue\SKILL.md`
   - `C:\Users\ijura\.claude\skills\check-issue\SKILL.md`
   - `issues/.scripts/lifecycle.ts`
   - `C:\Users\ijura\.codex\skills\init-issues\payload\issues\.scripts\lifecycle.ts`
   - `C:\Users\ijura\.claude\skills\init-issues\payload\issues\.scripts\lifecycle.ts`

2. **Skill wording first:** update the `check-issue` frontmatter, `## Issue Root State`, terminal-transition bullets, `## Review Standard`, and `## Review Addendum Format` so a clean review records "merge-ready, awaiting operator approval" and holds in `C-ready` or `C-fix`. The separate explicit approval invocation writes `D-merge` through `writeIssuePhase` or `transitionSeriesLeaf`, in the main checkout and active worktree copy, when the operator has approved it. The check phase supports repeated review/fix rounds and does not machine-count dual review; reviewer identity is recorded for the operator's judgment. `merge-issue` remains a `D-merge` finalizer, not the approval writer (`C:\Users\ijura\.codex\skills\merge-issue\SKILL.md`).

3. **Law reconciliation second or same pass:** change only `allowedTransitions['C-fix']` to `['C-ready', 'D-merge']`; leave `C-ready` and `D-merge` unchanged. Extend `runSelfTest()` with explicit positive assertions for `C-ready -> D-merge` and `C-fix -> D-merge`, plus a negative writer assertion that an unrelated skipped transition to `D-merge` still throws `Illegal series transition`.

4. **Payload refresh last:** after leaf 06 has created/settled the payload chain, copy the final repo `issues/.scripts/lifecycle.ts` into both `init-issues` payloads and assert SHA-256 identity across those three `lifecycle.ts` copies. Do not assert whole-file identity between the Claude and Codex `check-issue` files; their checked-by agent labels legitimately differ. Assert behavior parity instead, and target-diff parity for the edited prose blocks.

If leaf 06 remains stalled and the operator declares an urgent split-first fix, land only the `check-issue` wording. In that interim version, approval from `C-fix` must be explicitly described as blocked until the law edit lands; only already-legal `C-ready -> D-merge` approval may be offered.

# Risks

- **Law-before-skill regression:** Changing `allowedTransitions['C-fix']` before the skill wording widens the auto-advance bug from `C-ready` to `C-fix`. This is the highest-risk implementation ordering error.
- **Pseudo-state drift:** Putting `merge-ready, awaiting operator approval` directly into the `Issue state:` enum can read like a ninth lifecycle state. Keep lifecycle phase and review verdict separate.
- **Payload fork:** Updating repo `lifecycle.ts` without refreshing both `init-issues` payload copies leaves new project initialization behind the live repo law.
- **Over-cleanup:** The terminal-transition bullets need current state-writer wording, but the broader legacy prefix/rename cluster is out of scope. Touching it here risks absorbing a separate cleanup issue.
- **Parity false positive:** A whole-file hash comparison across Claude and Codex `check-issue` will fail because those files intentionally differ in reviewer identity text. Verify parity on the behavior-bearing blocks, not on the entire file.
- **Execution blocker:** Implementation execution remains blocked until leaf 06 settles and merges. Implementation planning may proceed, but edits should not start from the current leaf-06-unstable base.

# Simpler Alternative

The smallest emergency alternative is a skill-only patch: remove mechanical clean-review advancement from both `check-issue` trees and require explicit operator approval while restricting interim approval to the already-legal `C-ready -> D-merge` lane. This fixes the live auto-advance failure without touching `lifecycle.ts`, but it intentionally does not resolve the `C-fix -> D-merge` skill/law contradiction. It should be used only if the operator chooses urgency over full reconciliation before leaf 06 settles.

# Checklist

## Preconditions

- [ ] Confirm `issues/issue-state-refactor/state.yaml` still has `merge-approval-gate: I-draft`.
- [ ] Confirm leaf `06-init-issues-skill` has settled and merged before execution begins; if not, keep this as planning-only unless the operator declares the emergency skill-only path.
- [ ] Confirm no active `merge-approval-gate` worktree exists; if one appears later, perform edits in that worktree per the consult workflow.

## Workstream B - `check-issue` approval gate

- [ ] In both `C:\Users\ijura\.codex\skills\check-issue\SKILL.md` and `C:\Users\ijura\.claude\skills\check-issue\SKILL.md`, rewrite frontmatter line 3 so clean review reports merge-ready-pending-approval instead of promising unconditional `D-merge`.
- [ ] Rewrite `## Issue Root State` so a clean review records its verdict and holds in `C-ready` or `C-fix`; only an explicit operator approval invocation writes `D-merge`.
- [ ] Rewrite the terminal-transition bullets to remove staged-rename framing from the touched lines while preserving the branch-ahead-of-main requirement where it still matters.
- [ ] Rewrite `## Review Standard` so the review result records findings or clean verdict first, then separately describes operator approval as the only `D-merge` trigger.
- [ ] Rewrite `## Review Addendum Format` to keep `Issue state` as the actual lifecycle phase and record "merge-ready, awaiting operator approval" as a verdict/status field with reviewer identity.
- [ ] Verify no surviving wording says a clean review itself advances to `D-merge`.
- [ ] Compare the edited behavior blocks across the Claude and Codex trees; allow only intentional agent-label differences.

## Workstream A - lifecycle law

- [ ] Change `allowedTransitions['C-fix']` in `issues/.scripts/lifecycle.ts` to `['C-ready', 'D-merge']`.
- [ ] Leave `allowedTransitions['C-ready']` and `allowedTransitions['D-merge']` unchanged.
- [ ] Add self-test assertions that `isAllowedTransition('C-ready', 'D-merge')` and `isAllowedTransition('C-fix', 'D-merge')` are both true.
- [ ] Add a writer-level negative assertion that an illegal skipped merge transition still throws `Illegal series transition`.
- [ ] Run `bun issues/.scripts/lifecycle.ts --self-test`.

## Workstream C - payload refresh

- [ ] Copy the final `issues/.scripts/lifecycle.ts` into both `init-issues` payload locations after leaf 06 settles.
- [ ] Assert SHA-256 identity for repo lifecycle law and both payload lifecycle copies.
- [ ] Do not copy or normalize the entire `check-issue` files across trees; preserve their intentional agent-label differences.

## Verification

- [ ] Run `bun issues/.scripts/lifecycle.ts --self-test`.
- [ ] Run `bun run hooks:typecheck`.
- [ ] Run `bun run framework:verify`.
- [ ] Run `git --no-pager diff --check`.
- [ ] Demonstrate the behavioral path in prose or a small dry run: clean review holds at `C-ready`/`C-fix`; explicit approval writes `D-merge`; `merge-issue` starts only after `D-merge`.

## Rebuttal Addendum

Claude's implementation position is directionally aligned with mine and adds three execution details the synthesis should preserve.

First, Claude's reachability point is correct and useful: from `C-fix`, the current executable law can already reach `D-merge` through two legal writes, `C-fix -> C-ready -> D-merge`. That does not weaken the case for adding direct `C-fix -> D-merge`; it sharpens the reason. The one-line law edit is not a new capability gate. It prevents the approval path from needing a misleading intermediate `C-ready` bounce and makes the skill's documented direct approval lane match the writer law. The cure remains the skill trigger rewrite, because `C-ready -> D-merge` is already legal today.

Second, I agree with Claude's implementation detail for `## Review Addendum`: keep `Issue state` as the real lifecycle phase and add a separate readiness/verdict line such as `Merge readiness: merge-ready, awaiting operator approval`. That is the cleanest way to satisfy the planning decision without smuggling a ninth lifecycle state into prose. It also fits the framework vocabulary that lifecycle phase lives in `state.yaml`, while the addendum records review evidence (`.claude/docs/llm-context.md`).

Third, Claude's self-test fixture caution should be promoted into the execution plan. A writer-level negative test for an illegal `-> D-merge` transition must target a fixture leaf still in a phase that rejects `D-merge`; using the mutated `sample` leaf after it reaches `C-ready` would accidentally test a legal transition. This is exactly the kind of small test-shape mistake that can make a lifecycle law change look covered when it is not.

The main place I would push back is the simpler alternative. Claude describes a possible final skill-only path that relies on `C-fix -> C-ready -> D-merge` for from-fix approval. I would not keep that as an acceptable final design because the planning decision already rejected the contradiction: the skill would still describe a direct approval lane that the writer rejects, or it would need to document a transient state bounce that misrepresents the operator's action. Skill-only remains valid only as the emergency leaf-06-stall fallback, and in that fallback the skill should either restrict approval to already-legal `C-ready -> D-merge` or explicitly say that direct approval from `C-fix` is blocked until the law edit lands.

I also agree with Claude that the final implementation plan should say "confirm exact script names from `package.json`" before running the verification battery. In this repo, `hooks:typecheck` and `framework:verify` are present, and `framework:verify` already includes `issues/.scripts/lifecycle.ts --self-test`; the execution checklist should still run the lifecycle self-test directly first so failures localize to the law change.

## Addendum Log

- 2026-06-01: Placeholder file created during leaf `07-merge-approval-gate` materialization. The implementation phase has not started; planning is still `P-draft`.
- 2026-06-01: Wrote Codex's independent implementation position after planning synthesis advanced the leaf to `I-draft`. Grounded against the implementation scaffold, synthesized planning brief, configured grounding docs, live `lifecycle.ts`, both `check-issue` trees, `merge-issue`, and both `init-issues` payload locations. Rebuttal remains pending until Claude's independent implementation position exists.
- 2026-06-01: Wrote Codex's implementation rebuttal addendum against Claude's independent implementation position only. Accepted Claude's reachability, addendum-field, self-test-fixture, and script-name cautions; pushed back on treating the two-step `C-fix -> C-ready -> D-merge` path as an acceptable final design rather than an emergency fallback constraint.
- 2026-06-01: Noted the operator-directed deterministic approved-advance update now recorded in `implementation/plan.md`: the execution contract includes a leaf-scoped `C-ready/C-fix -> D-merge` approval command that writes the main checkout and active worktree copy idempotently, validates only the transitioning leaf, and skips whole-series `assertSeriesMatchesPhysical` reconciliation on that approval path so unrelated untracked sibling leaves cannot abort or slow the approved merge-state transition. This supersedes Codex's earlier generic "write through `writeIssuePhase` or `transitionSeriesLeaf`" wording for the approved-advance mechanism; the core position remains unchanged that skill wording is the cure and direct `C-fix -> D-merge` is the honest approved transition rather than a `C-ready` bounce.
