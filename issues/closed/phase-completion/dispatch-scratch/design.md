# Design: dispatch-scratch

## Binding decisions, verbatim

### Chart decision (phase-completion, fork private-scratch)
Taken: Operator 2026-09-26: "25a". At dispatch the framework allocates a scratch directory keyed by the dispatch identity (session_id plus tool_use_id), stores it on the dispatch record and delivers it to every supported fork. A fork's Write or Edit into the shared session scratchpad or another dispatch's directory is blocked. Bash writes are not covered, and the guarantee says so.
Reason: #51 shows forks do not coordinate, so steering alone leaves the class (A, B, F). Foreclosed: path-only injection (25b) and documentation only. The leaf measures on the installed host that the path reaches the fork before its first write.

Amended 2026-09-26 by Q28 "All a" (leaf-shape.md): the directory is keyed by agent_id under the session scratchpad and delivered by the block message. It is not stored on the dispatch record. The guarantee covers forks in the same session.

### Chart decision (phase-completion, fork leaf-shape)
Operator 2026-09-26: "All a, lets go".
- Q27 A: Fable's smaller design plus B1-B5, phase_entered_at kept. advance-phase checks signals hook state holds plus the passed manifest or gate handoff bound to the current phase. No CLI session identity, takeover is a release command. No lease_scoped field. No SubagentStart hook.
- Q28 A: amends 25a. Each fork's scratch is `<scratchpad_dir>/<agent_id>/`, enforced by the existing Write/Edit hook and delivered by the block message. The guarantee covers forks in the same session. Cross-session scratch in the takeover window and Bash writes are stated as not covered.
- Q30 A: no live verification scripts. Proof is hook replays of recorded current-host payloads through the real entry points.
- Operator 2026-09-26: "31a". The rule stays strict. Parent-named shared scratch outputs and a later subagent editing an earlier subagent's scratch file are refused by design. Shared deliverables go outside scratch, or the main session copies results between private directories.
Reason: the smaller shape removes the causes of the gaps instead of guarding each one. The session lease already excludes a second workflow session, so same-session scratch isolation is the remaining case.

### Operator constraints
- 2026-09-23: "Simplicity, clarity, elegance, not just bashing through every bug. Systemic fixes that make the framework work more elegant, cheaper, faster and overall with less bugs."
- 2026-09-25: "The machinery has to stay the way it is for the entire framework, so optimize around that. We're not moving over to api pricing."
- 2026-09-25 Q6: "6a - but if the bugs are a result of bad design, fix the core bad design. Discuss with consultants"

### Excluded here
- Phase advance: phase-advance. One live session per checkout: session-lease.
- (F) No allocation at dispatch, no stored directory on any record or map, no dispatch correlation, no new hook registration, no framework-owned temp namespace.
- (both) No cross-session containment. A fork of a session that lost the lease can still write into the new owner's scratch during the takeover window. No OS sandbox and no Bash write interception.
- No cleanup of fork directories. They live and die with the host session scratchpad.
- Declared-output windows and isolated-variant-workers briefs stay as they are.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. No auth, secrets or user-visible flow beyond the block message. (F) Proof is replay R6 through the real Write/Edit hook entry point on a temp repo with recorded host payloads (Q30). The negative cases are the blocked shared-root and sibling writes for Write and Edit across path aliases, and the stated Bash gap.

## Recorded payloads (Q30)
- Uses `.claude/hooks/tests/fixtures/window-caller-identity/worker-interactive.json` (fork Write with `agent_id` and `scratchpad_dir`), `main-interactive.json` (main-session Write) and `worker-print.json` (fork Write without `scratchpad_dir`). They were recorded 2026-09-19 and are already replayed by `.claude/hooks/tests/declared-output-window.test.ts`.
- (F) Records one fork Edit: one interactive session on the installed Claude Code with `TAMDOMA_CAPTURE_HOOK_STDIN=1` (`captureHookStdin`, `.claude/hooks/posttool/dispatch-costs.ts:15-27`, called for Write/Edit at `.claude/hooks/index.ts:227`) runs one fork that Edits a file under the scratchpad. The capture is added as `window-caller-identity/worker-edit.json`. The implementation report records the Claude Code version and whether `worker-interactive.json` still has the same field set. A differing fixture is replaced by the capture.
- Sibling forks are the recorded payloads with only `agent_id` replaced, and the test says so. Targets are rewritten onto the temp scratchpad.

## Leaf architecture
- Owned:
  - (F) A new `.claude/hooks/validation/validate-fork-scratch.ts` exporting `validateForkScratch(filePath: string, caller: WriteCaller): { allowed: boolean; message?: string }`. It holds the rule in brief criteria 1-3 and the scope statement in criterion 4.
  - (B) Path containment inside it: resolve the target against `cwd`, `realpath` its nearest existing ancestor, `realpath` `scratchpad_dir`, and compare with a trailing separator.
  - (F) `WriteCaller` (`.claude/hooks/validation/validate-orchestrator-work.ts:62-64`) gains `scratchpadDir: string | null` and `cwd: string | null`. The Write/Edit entry (`index.ts:241`) fills them from `stdinResult.data.raw.scratchpad_dir` and `stdinResult.data.cwd`. `preWriteValidation` (`index.ts:136-156`) calls `validateForkScratch` before the orchestrator-work check.
  - Replay R6, the fork Edit capture and its fixture.
- Interface: `<scratchpad_dir>/<agent_id>/` is computed from the payload on every call. Nothing stores it.
- Exclusions: dispatch records, declared-output windows (`matchDeclaredOutputWindow`, validate-orchestrator-work.ts:315) and inject-context stay unchanged.
- Dependencies: none.
