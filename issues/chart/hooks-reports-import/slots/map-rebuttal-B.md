# Slot B disagreement-only rebuttal

## MF1 — Do not treat synchronous Skill completion as established

The merged map states that the Skill tool returns only when the skill finishes and that no `isAsync` receipt exists. The map supplies no current runtime trace or authoritative contract supporting that assertion. My source checks establish an implemented async branch, not whether the platform emits its input. Synthetic fixtures at `.claude/hooks/tests/declared-output-window.test.ts:710` do not establish platform behavior either.

Keep this unresolved until evidence establishes the supported Skill lifecycle. If returns are always terminal, removing the obsolete branch is justified. If launch receipts occur, treating them as terminal would restore premature window closure and skipped completion work. The operator can choose supported behavior, but cannot settle what the platform emits by preference.

Also, removing that branch alone does not settle the H04 lifetime residual already carried by MF1. `.claude/hooks/infrastructure/hook-state-tracking.ts:19` sets an absolute one-hour TTL, and line 69 rejects expired authority independently of completion. The final contract must address whether a valid run may exceed that limit before calling the combined completion/lifetime scope complete.
