# hook-work, merged notes (A, B, C)

Sources: hook-work-B.md, hook-work-C.md, A's own research 2026-10-29 at HEAD 4561e7959c.

## Q1. Learning of host denials

- Pick: keep one reconcile at admission with today's semantics, but read only bytes appended since the record's admission. Store a byte checkpoint per record/claim at admission; advance only to the last complete newline; bind it to the resolved transcript path and reset on shrink/replacement (B,C). Narrow the wanted set to records with no receipt, completion or claim evidence, because `denialConflict` keeps those anyway (A,C). Substring-filter lines for wanted ids before JSON.parse (C). The slot-collision scan in `claimSlotDispatch` (808046af4b) uses the same reader (B,C). Read outside the state lock, re-validate inside (B,C).
- Rejected: event-time hook as the only source. Docs: PostToolUseFailure excludes permission denials; PermissionDenied fires only in auto mode; PermissionRequest has no tool_use_id (B,C; A via docs agent, code.claude.com/docs/en/hooks, 2026-10-29). Move to phase close: too late for retry, slot and cap checks (A,B,C). Filtering alone: still reads to EOF while any call is open; C measured about 3x saving, not removal (B,C). Timeout raise (A,B,C).
- Differ: records written before the fix. B: bootstrap outside the hook through an existing reconcile/close command, never a 132 MB first scan inside the hook. C: one substring-filtered full scan inside the hook, then cursors.
- C's open question: why does a dispatch record exist before the host confirms the call ran, when only the declared-output window is needed during the run? If no reader needs the record during the run, the denied-record class could be deleted.

## Q2. Other growing admission costs

- In (A,B,C): `sessionTranscriptEnded` reads a bounded tail, growing until a complete line (B,C). `latestVersionStamp` and `findInlineInterval` (residuals named by denied-dispatch-scan) read backward/toward the needed boundary (B,C).
- Registry: B removes the recursive walk into skill bodies; direct catalog discovery found the same 94 files in 0.29 ms vs 17 ms, full build 25.6 ms warm, no persistent cache. C persists a registry JSON cache keyed by path/size/mtime fingerprints. Differ.
- Baseline: keep SHA-256 proof (B,C). B narrows roots through the existing `resolveStepOutputs` work.items selection and profiles before changing more. C reuses the prior baseline sha when git status, size and mtime match. Differ.
- State: no attempt_records pruning here; retention waits on phase-validity (A,B,C). Transcript reading moves outside `mutateHookStateStrict` (C).
- C's open question: no per-admission timing sensor exists, so the next growing cost is invisible until it blocks. Emit one structured timing line through the hook logger when admission crosses a threshold.
- B's open question: who owns the retention implementation once phase-validity sets the rule?

## Q3. Where declared gates run

- B: keep gates in the shared completion path and raise PostToolUse Skill and SubagentStop timeouts to about 900 s (worst declared allowance 740 s, dev-build-astro); needs a paid live fork proof of the host honouring it.
- C: the worker runs the shared gate runner as its last step through a script taking the recheck selector; `completeDispatch` consumes a complete, attempt-bound, build-current record set, else records unrun and names the `recheck-completion.ts` command; recheck keeps running gates itself.
- A: gates leave all hooks; an explicit command runs them.
- A's finding (source, 2026-10-29): `pretool-skill.ts` reconciles pending inline completions through `completeDispatch` (lines 113-192), and `skill-completion.ts:333-335` runs `runVerificationGates` on every completion path. Inline gates therefore run inside the 8 s fail-closed admission hook. Raising only the completion-hook timeouts leaves this path. Raising pretool's timeout to 900 s would make every admission wait on gate runs.
- The 8 s values date to 2026-04 (`1b47c6a21b`, compacted history); no recorded rationale. Docs: command-hook default timeout 600 s; async hooks exist but cannot block (A).
- Pitfalls (C): attempt binding on records; post-run rebuild reads as unrun via build binding; same triage identity from worker-run and recheck-run findings; prove one inline and one forked completion. (B): Bash tool limit for a long worker step; recheck's 5-minute claim-live rule and lease lock.
- C's open question: completion is not atomic when a hook is killed; should completion write started/finished markers?
