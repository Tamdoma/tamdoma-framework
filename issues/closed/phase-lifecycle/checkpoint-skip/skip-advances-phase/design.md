# Design: skip-advances-phase

## Binding decisions, verbatim
From [checkpoint-skip](/home/ivan/Work/infra/tamdoma/framework/issues/chart/phase-lifecycle/forks/checkpoint-skip.md), Taken, operator 2026-10-12: "1a | 2a | 3a" (after a plain walkthrough of where SKIP lives and the bug).
1. 1a: `CHECKPOINT OVERRIDE: SKIP` advances the current phase once through approval's checked transition (gate bound to blueprint, phase, entry; clear gate, advance, arm the next manual gate). A durable `skipped` record outlives the gate and is never recorded as approval. Approve's deliverable and intake refusals and STOP still apply. Success is reported only after the transition. A completed worker's step commit uses the frozen list from step-commit-ownership. Binding: SKIP with a stale or missing gate, or while stopped, refuses and changes nothing. A replayed SKIP never resolves a newly armed gate. Docs calling checkpoints non-skippable (`interaction-checkpoints.md:15,32-40`) are aligned to the explicit operator waiver.
2. 2a: forward fix only. No adoption of old runs, no backdating, no manual advance, no paid rerun. Recovering old runs, if wanted, is a separate chart using the operator's retained records.
3. 3a: a skipped review never authorizes approval-only actions such as backlink curated promotion (`backlink-portfolio-audit.md:132-136,190-193`).

(A,B) Leaf review, operator 2026-10-12: "1a | 2a" (question 2a): SKIP is refused at the backlink review. A blueprint phase field marks a checkpoint as approval required, and the SKIP handler refuses there with a reason naming approve or stop. `backlink-review` gets the mark. This removes the stall a skip there would cause and realizes 3a in code rather than worker prose.

(A,B) Replay rule narrowed, operator 2026-10-12: "1a" (after the leaf review showed no prompt identity exists): the UserPromptSubmit payload carries no prompt identity (`userprompt-controls.ts:338-372`, one registration in `.claude/settings.json`), so a duplicate SKIP cannot be told apart from a new one. The rule is met by resolving only the gate live when the command arrives and by deleting the override flag that outlived the command. A new SKIP at the next gate is a new operator command.

Foreclosed: staying at the checkpoint while allowing work, aliasing SKIP to approve, removing SKIP, recovery tooling in this leaf.

(A,B) Cross-leaf note: "uses the frozen list from step-commit-ownership" is owned by step-commit-baseline, which changes the shared commit entry and its caller in `hook-state-checkpoint.ts` (~:333-385). This leaf is blocked by step-commit-baseline and calls the changed entry the way approval does (criterion 6), without changing commit selection.

Excluded binding decisions: step-commit-ownership (step-commit-baseline), promotion-ignored-state (promotion-without-git), manual-checkpoint-residual (off route).

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md, read as: criteria are hook behavior proven at the real user-prompt boundary (the UserPromptSubmit control handler) and the completion boundary, with real hook-state and `state.md` in a temporary workspace through the existing test helpers. Criterion 1 is the bug fix, red on base and green on head. Criteria 2-7 each show one deliberate break. (A,B) Criterion 5 is proven at the UserPromptSubmit boundary against the real `backlink-portfolio-audit` blueprint front matter. No live run, no outside call. Proof runs in the blocking `selftest` check.

## Leaf architecture
Owned surfaces:
- `.claude/hooks/userprompt/userprompt-controls.ts`: SKIP handler runs the same pre-checks as approve (~:112-124,150-160) and replies after the transition.
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts`: a skip resolution sharing approval's checked advancement (~:257-385) with its own outcome, an entry-bound durable `skipped` record, replay protection. Remove the bare override flag path (~:450-457) and its admission bypass in `.claude/hooks/infrastructure/enforcement/rules/checkpoint-gate.ts` (~:60-71) once SKIP advances, since the gate is gone after the transition.
- `.claude/hooks/infrastructure/hook-state-core.ts`: record type for the skipped outcome.
- (A,B) The approval-required phase field: `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` front matter (mark `backlink-review`), the parsed phase type `ParsedPhase` and its `normalizePhase` in `.claude/hooks/infrastructure/phase-actor.ts` (~:47,271), which drop unlisted fields today, and wherever blueprint phase fields are validated, so an unknown or misspelled value fails.
- Docs: `.claude/workflow/orchestrator/interaction-checkpoints.md` (~:15,32-40) and `invoke-contract.md` (~:87,119) describing SKIP as the explicit operator waiver that advances.
- Tests under `.claude/hooks/tests/` (`userprompt-controls.test.ts`, `blueprint-checkpoint-cadence.test.ts` as needed).
- (A,B) Docs for the field where blueprint phase fields are documented.

Exclusions: no recovery of old stuck runs, no change to `advance-phase.ts` refusal of checkpoint phases, no change to approve semantics, no change to step-commit selection.
