# Leaf shape

## Question

### Q27 · Do the C2 leaves use Fable's smaller design plus B's six fixes?
### Q28 · Is per-agent scratch with a same-session guarantee enough (amends 25a)?
### Q29 · Does switching the active workspace require the session lease?
### Q30 · Are the three live verification scripts dropped?

### Carries
- Two implementer reviews found 20 gaps in the merged leaves (slots/leaf-review-B.md, slots/leaf-review-final-check-B.md).
- Operator 2026-09-25: "6a - but if the bugs are a result of bad design, fix the core bad design. Discuss with consultants"
- Operator 2026-09-23: "Simplicity, clarity, elegance, not just bashing through every bug. Systemic fixes that make the framework work more elegant, cheaper, faster and overall with less bugs."

## Findings
- (F) Four draft choices caused most gaps: the scanned advance-phase evidence contract (a second terminal engine, against Q18 "18a"), CLI session identity, scratch keyed by session_id plus tool_use_id, and no block-message delivery. The host's SubagentStart input has no Skill tool_use_id, so two forks in one message are ambiguous. slots/leaf-review-fable.md.
- (B) Six gaps the smaller shape would reopen, each with a fix inside that shape: failure reasons persisted by completeDispatch, same-handoff overlap refused and records kept through phase close, caller evidence bound to the current phase's dispatches after phase_entered_at, blueprint selection through the checked writer with the whole progression tuple protected from Write/Edit, lease writes locked and re-read, and the foreign-scratch scope. slots/leaf-review-rebuttal-B.md.
- (F) admin-activate-workspace is positional (SKILL.md:19), so the lease does not cover a workspace switch.

## Taken
Operator 2026-09-26: "All a, lets go".
- Q27 A: Fable's smaller design plus B1-B5, phase_entered_at kept. advance-phase checks signals hook state holds plus the passed manifest or gate handoff bound to the current phase. No CLI session identity, takeover is a release command. No lease_scoped field. No SubagentStart hook.
- Q28 A: amends 25a. Each fork's scratch is `<scratchpad_dir>/<agent_id>/`, enforced by the existing Write/Edit hook and delivered by the block message. The guarantee covers forks in the same session. Cross-session scratch in the takeover window and Bash writes are stated as not covered.
- Q29 A: admin-activate-workspace is lease-scoped. An unowned lease is taken, so first setup works.
- Q30 A: no live verification scripts. Proof is hook replays of recorded current-host payloads through the real entry points.
Reason: the smaller shape removes the causes of the gaps instead of guarding each one. The session lease already excludes a second workflow session, so same-session scratch isolation is the remaining case.

### Q31 · Is the strict scratch rule kept although it blocks every subagent from shared scratch?
- (B) Skill forks and delegated helpers both report `agent_type: general-purpose` (hooks/tests/fixtures/window-caller-identity/worker-interactive.json:9). No stateless rule on these payload fields permits intentional sharing and still isolates same-session forks. A collision-only ownership rule needs new state and an ownership-transfer contract. slots/leaf-review-rewrite-check-B.md item 8.

Operator 2026-09-26: "31a". The rule stays strict. Parent-named shared scratch outputs and a later subagent editing an earlier subagent's scratch file are refused by design. Shared deliverables go outside scratch, or the main session copies results between private directories.
Reason: #51 was silent data loss. The block is loud and names the fix, and needs no stored state.
