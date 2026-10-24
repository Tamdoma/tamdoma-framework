# Admission rule for effort-failure reruns

## Question

Q1. When two or more pinned mismatch failures are open, which Skill spawn does the effort-failure rule admit?

### Carries

- Intake #324 Expected behavior: "The rerun that the block message asks for can run, at least for a handoff named by one of the open failures, so the failures can be cleared one at a time."
- Original design `issues/closed/opus-effort-tiers/effort-dispatch-guard/design.md:102`: "A Skill spawn is blocked while any effort failure exists, unless it is a re-run of the failed dispatch's skill and phase (and handoff path, when present)."
- No operator corrections.

## Findings

- Cause confirmed (A,B,C): `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts:106` admits only when every pinned mismatch matches; one spawn carries one handoff, so two failures on different handoffs or skills block every rerun. Tier better-than-training, read 2026-10-21.
- Reconcile does not target standalone mismatch failures, so it is no recovery path for this deadlock (`effort-evidence-reconcile.ts:269`, B rebuttal wording, C F2).
- Once entries clear, `advance-phase.ts:691-698` stops refusing per entry; full close still needs the usual completion coverage (`advance-phase.ts:844-880`) (B F4, C F5).
- Options: 1a admit when the spawn reruns at least one open pinned mismatch (A,B,C); 1b coarsen to skill+phase (rejected A,C: a same-skill spawn on a new handoff bypasses); 1c clear all same skill/phase on one verified rerun (rejected A,B: erases evidence for work never rerun); 1d operator clear command or per-skill scoping (rejected C: weakens the veto with no need).
- Slot-rendered reruns stay off route: #324's block message is built from `failure.skill` (`verification-gate-failure.ts:113`) and named `write-satellite-batch`, so the reported failures stored the worker skill (A, C D3).
- Return files: slots/map-A.md, map-B.md, map-C.md, map-merged.md, map-rebuttal-B.md, map-rebuttal-C.md.

## Taken

A's pick under autopilot, 2026-10-21: 1a. Admit a Skill spawn when it reruns at least one open pinned mismatch failure under the shared rerun identity (fork rerun-identity); otherwise block and list every open failure. Reason: it is the original design's per-failure intent, the smallest change, and the others keep blocking unrelated spawns and phase close, so nothing builds on unretried work. Rejected: 1b (bypass for new same-skill handoffs), 1c (erases evidence), 1d (weakens the veto). No consultant dissent.
