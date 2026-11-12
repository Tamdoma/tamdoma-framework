# Slot B leaf review

### F10. Criterion 6 contradicts the retained no-ledger recovery route

Evidence: `brief.md`:24 says an unknown agent is refused by replay. `recheck-completion.ts`, `replayForkAttempt`:671–687 deliberately uses `legacyTerminalEvidence` when no ledger entry exists. `lost-receipt-replay.test.ts`:915 requires a no-ledger fork to complete. `design.md`:8 and :85 preserve those recovery rules.
Proposed wording: “A launched child with no events remains child-not-terminal. The ended-session close refuses a missing worker ledger. Replay retains its existing distinction between a known worker's authoritative ledger and the permitted no-ledger transcript recovery.”

### F11. Criterion 5 promises deletion even when the settled claim rule skips cleanup

Evidence: `brief.md`:23 requires every eligible session's files gone whenever a recorder creates a session folder. `design.md`:21 requires a losing cleaner to skip and permits taking a turn only after the newest claim exceeds the grace. A session can cross the one-hour threshold after one sweep but before that claim expires; the next new-session recorder must skip, leaving that now-eligible session on disk.
Proposed wording: “Creating a session folder attempts cleanup without the state lock. A recorder that wins the cleanup claim removes the sessions its listing judges eligible. A recorder that cannot claim skips cleanup and still publishes its fact. Concurrent cleanup/publication preserves every later-published fact.” Keep the retention assertions.

### F12. The missing-hint path contradicts converted recorders' unconditional lock freedom

Evidence: `design.md`:15 sends a process with no hint through the state lock. C3c permits a crash after the converted flag's atomic commit but before hint creation. That root is converted, yet its next recorder waits on the lock, contradicting `design.md`:27 and `brief.md`:20. My earlier C3c agreement concerned atomic authority, not an unconditional lock-free missing-hint path.
Proposed wording: “Without a hint, read the authoritative flag fresh without the lock. If converted, use the files and recreate the hint without taking the state lock. Otherwise take the lock and recheck mode before mutating.” Preserve the atomic flag/key-removal commit.

### F13. D1b must not treat an unresolved relative script argument as proof of irrelevance

Evidence: `design.md`:16 includes scripts addressed relative to cwd, but :18 says a command line naming no path under `.claude/` proves irrelevance even when cwd cannot be read. `bun recheck-completion.ts` started in this checkout's `.claude/hooks/scripts/` is a covered command; its raw argv contains no `.claude/` component. Without cwd, that absence proves nothing. This qualification was not in my F9 correction.
Proposed wording: “Only a positively resolved path or other conclusive readable information proves irrelevance. A relative script argument with unreadable cwd counts unless the available information independently excludes this checkout. Absence of a literal .claude component in argv is insufficient.”

### F14. State metadata must survive the legacy snapshot writer

Evidence: `design.md`:15 places the converted flag in the state file, but owned core work at :45 mentions only retaining the old ledger field/preservation line and adding diagnostics. `hook-state-core.ts`, `writeHookState`:1002–1003 passes the caller's possibly stale snapshot to `preserveStrictOwnedState`:925. That helper starts from the caller's object and copies only named strict-owned fields. Unless the new flag is preserved too, a snapshot taken before conversion can drop it on a later write. The hint can then disagree with the authoritative flag.
Proposed wording: “The converted flag, and any transition metadata stored in hook state, are strict-owned fields preserved from current disk state by preserveStrictOwnedState. Verify a stale legacy snapshot write cannot erase or revert them.” Include that work in the owned core surface.

### F15. The assumed new source module has no owned path

Evidence: `design.md`:48 assumes “the new ledger module,” but :42–48 owns only existing source files and tests. `Open for the plan:` lists the data-folder layout and API shape, not ownership of a new source module.
Proposed wording: “Own one new ledger implementation module under .claude/hooks/infrastructure/, with its path chosen in the plan, and its test under .claude/hooks/tests/.” Alternatively state that implementation stays in the existing owned files and remove the new-module assumption.

## What I did not check

I reviewed all three drafts, the newly added D1a/D1b and operator acceptance, and the cited code/consumers. No implementation, real hooks, repository tests, probes, `.spec` writes, git writes, network, paid calls or other agents. I did not edit the drafts. Only this return file was written.
