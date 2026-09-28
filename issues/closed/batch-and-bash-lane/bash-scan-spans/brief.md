# Brief: bash-scan-spans

## What
The Bash guard's separator scanner in `.claude/hooks/validation/classify-spec-bash-mutation.ts` stops re-deriving segment offsets after splitting (:781-790, null-match dereference at :786). The splitter returns the original spans and separators, and the scanner uses them. A command holding a `.spec/` path plus a separator inside a process or command substitution returns a normal policy decision instead of throwing.

## Why
#43: the PreToolUse Bash hook fails closed with `null is not an object (evaluating 'command.slice(offset).match(...)')` on such commands, blocking legitimate reads and hiding the real policy decision.

## Done-criteria
1. A regression test in `.claude/hooks/tests/` calls `classifySpecBashMutation` with a command holding a guarded `.spec/workspaces/<ws>/deliverables/` path and a `;` or `|` inside `<(...)` or `$(...)`. It returns a result object and does not throw.
2. A negative test: the same nested substitution followed by a guarded write (for example `> .spec/workspaces/<ws>/deliverables/x.md`) still returns `allowed: false`.
3. A test confirms the nested-interpreter block is unchanged: a pipe into `python3 -c` with a `.spec/` path still returns `spec-bash-write-unresolved`.
4. (B) Existing callers of `splitShellSegments` (browser-policy.ts:643, integration-write-non-canonical.ts:237) receive the same strings as before. Their existing tests pass unchanged.
5. `bun run hooks:typecheck` and `bun run hooks:verify` pass.
