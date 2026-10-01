# grant, merged A+B

Sources: A's own research, slots/grant-B.md. Main 9ceee637c, 2026-10-01.

## Q1 · Origin
- UserPromptSubmit is the only hook that sees operator text before the model; a grant is created there, never from prose inside pasted material, checkpoint APPROVE, Skill args or an agent-written flag (A,B) (`userprompt-controls.ts:87-112,288-296`).
- The grant record lives in a dedicated file that agent Write/Edit and recognized Bash writes cannot touch, checked before the orchestrator-owned allow branch (`validate-orchestrator-work.ts:297-310`) (A,B). Proposed `.spec/orchestrator/business-write-grant.json` (A) / `.business-write-grants.json` (B).
- Limit: protects against normal tool routes, not arbitrary same-user code (A,B). A stronger boundary needs an external authority (B 1b); not recommended by either.
- Disagreement on prompt form:
  - (A) First line exactly `GRANT BUSINESS WRITE`, the rest of the prompt is the plain instruction. Nothing to fill in.
  - (B) Control word plus a JSON block listing destinations, operations, copy source and task. Rejects surrounding prose.

## Q2 · Scope
- `from-client/` stays read-only; copies preserve originals; no delete or rename (A,B).
- Binary media needs Bash copy: literal `cp` and `mkdir -p` into the business root, no recursive copy, globbing or compound commands; resolve real paths, reject symlinks and prefix lookalikes (A,B).
- Main session only; subagents and other sessions do not inherit (A,B).
- Disagreement on breadth:
  - (A) Whole business root except `from-client/`. The operator's instruction is the scope.
  - (B) Only destinations listed in the JSON control; existing differing media not overwritten without `replace-copy`.

## Q3 · Lifetime
- One turn, bound to session and the workspace/blueprint/phase occurrence; a failed protected operation does not roll back earlier writes (A,B).
- Disagreement on ending:
  - (A) The next UserPromptSubmit clears it before any other handler. A resumed session starts with a prompt, so it is cleared too. No timer, no new hooks.
  - (B) Also a 15-minute cap, a `BUSINESS WRITE REVOKE` control, and new Stop, SessionStart and SessionEnd handlers.

## Q4 · Phases
- Disagreement:
  - (A) Any phase. Default deny stays everywhere; the explicit grant is the authority. Facts change later too (new phone number during development) and a phase limit brings back the sentinel workaround.
  - (B) Only `info-gathering` with actor user, as the report says.
