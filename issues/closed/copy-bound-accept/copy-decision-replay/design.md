# Design: copy-decision-replay

## Binding decisions, verbatim

From issues/chart/copy-bound-accept/forks/verdict-replay.md, Taken:

A's pick (autopilot, 2026-11-03), A and B agree, C withdrew its option:
Q1: when the rerun verdict's findings and `bound_evidence_sha256` equal the stored snapshot's, each finding maps to its own snapshot index before new-finding routing, so `f<i>` decisions bind; the baseline stays advanced. Covers BOUND, RESIDUAL and unanswered RESIDUAL, mixed old and new findings, repeated decisions idempotent, a changed verdict still validated as today.
Q2: no advance-phase change. One regression proves halt, then a newly admitted decision-bearing content-verify dispatch, then completion, then advance-phase succeeds with the failed attempt preserved and an unrelated failure still refusing; verify.md section 5 gains one sentence that the decision rerun runs as a fresh content-verify dispatch, if absent.
Reason: smallest change at the defect; the snapshot already holds what identity needs; the lifecycle path for failed records already exists.
Rejected: halts keep the prior snapshot (breaks decision binding); operator adds `reference` (hand edit of the verdict); matching findings by prose (merges unrelated judgments); clearing failure evidence on pass (erases unrelated failures).

Leaf review 2026-11-03 (slots/leaf-review-{B,C}.md): B no disagreement; C's two corrections adopted (equality test fixed; repair_again criterion limited to the bound halt). No decision change.

Charting note: verify.md has no sentence naming the dispatch (grep "dispatch" over the file, 2026-11-03), so the sentence is added.

## Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.
Interpretation for this leaf: the bug fix shows its test failing before and passing after through the real `verify-network.ts` CLI over the existing copy-cycle fixtures in .claude/skills/write-satellite-content/test/verify-network.test.ts (the judge's verdict is fixture input, no model call); criterion 4 runs the real hook-state completion and `advance-phase.ts` over seeded state with the existing hooks fixtures; no new test machinery.

## Leaf architecture

- Owned: `copyFindingReferences` (or the step before `routeCopyVerdict` that resolves references) in .claude/skills/write-satellite-content/scripts/verify-network.ts; verify.md section 5 sentence; tests for criteria 1-4.
- Reused unchanged: `persistedCycle`/`persist`, `applyCopyDecisions`, `rebaseCopyDecisions`, `routeCopyVerdict` new-finding rules, `recordSuperseded` in .claude/workflow/scripts/advance-phase.ts.
- State altered: none stored; reference resolution for an exact replay. Consumers relying on reference indices: `applyCopyDecisions` (`snapshot_reference = Number(ref.slice(1))`), the accept skip and sent-back checks in `routeCopyVerdict`, `rebaseCopyDecisions`.
- Equality test (C, leaf review): canonical JSON of the verdict's `findings` plus `bound_evidence_sha256`, compared with `verdict_snapshot`; the run's `verdictSha256` cannot stand in (the snapshot stores no whole-verdict hash and it also binds fields outside the replay definition). No state schema change.
- Exclusion: round bound, judge prompts and repair quality are unchanged.
