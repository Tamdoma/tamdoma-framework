# Brief: dispatch-scratch

## What
(F) Each fork's working scratch is `<scratchpad_dir>/<agent_id>/`. The existing Write/Edit hook blocks a fork's Write or Edit that resolves under its session `scratchpad_dir` but outside that directory. The block message names the directory, which is how the fork learns it. (both) The guarantee covers forks in the same session. Cross-session scratch during the lease takeover window and Bash writes are not covered, and the leaf says so.

## Why
Harness scratch is per session. Main and fork payloads carry the same `scratchpad_dir` (`.claude/hooks/tests/fixtures/window-caller-identity/main-interactive.json:5`, `worker-interactive.json:5`). Forks write the same relative names there and overwrite each other (#51). Steering alone leaves the class because forks do not coordinate. (F) Every fork tool payload carries `agent_id` next to `scratchpad_dir` (`worker-interactive.json:5,8`), and the Write/Edit hook already parses both (`agentId` and `raw`, `.claude/hooks/infrastructure/hook-logger.ts:154-156`), so no dispatch correlation is needed. (F) A fork cannot learn its `agent_id` any other way, so the block message is the one delivery that reaches every fork before a shared-scratch write lands.

## Done-criteria
1. (F) A Write or Edit whose payload carries both `agent_id` and `scratchpad_dir`, and whose target resolves under `scratchpad_dir` but not under `<scratchpad_dir>/<agent_id>/`, is blocked. The message names `<scratchpad_dir>/<agent_id>/` and says to write scratch there.
2. (B) Containment compares resolved directories. Relative paths resolve against the payload `cwd`. `..` and symlink aliases resolve through `realpath`, applied to `scratchpad_dir` and to the target. A target that does not exist yet resolves through its nearest existing ancestor. A prefix-sibling name (`<dir>-x`) is not inside `<dir>`.
3. (F) A payload without `agent_id` (main session) or without `scratchpad_dir` (print-mode fixtures carry none, `worker-print.json`) is not checked by this rule. A target outside `scratchpad_dir`, including every repo path and declared output, is not checked by this rule.
4. (both) The leaf states the covered scope in the block rule's module doc and the implementation report: same-session forks only. Cross-session scratch during the session-lease takeover window and Bash writes are named as not covered. (B) It also states that the rule applies to every subagent, because Skill forks and delegated helpers both report `agent_type: general-purpose` (`worker-interactive.json:9`). A parent-named shared scratch output and a later subagent editing an earlier subagent's scratch file are refused by design (operator "31a"). Shared deliverables go outside scratch, or the main session copies results between private directories.
5. Replay R6 through the real Write/Edit hook entry point (`.claude/hooks/index.ts`) on a temp repo, using the recorded payloads named in design.md:
   - Two forks with the same `agent_type` and two with different ones, in one session, each write the same relative name under their own directory. Both writes are allowed and both files survive with their own hashes.
   - (B) Write and Edit are each blocked for the shared scratchpad root and for a sibling fork's directory, and allowed for the fork's own directory, across a relative path, `..`, a symlink alias and a prefix-sibling name.
   - The block message names the writing fork's own directory.
   - (B) A subagent Write to a parent-named shared path under `scratchpad_dir` is blocked. A second subagent's Edit of a file the first subagent wrote in its own directory is blocked.
   - A main-session Write and Edit to `scratchpad_dir` are allowed. A fork write to a repo path passes this rule.
   - A fork Bash write under `scratchpad_dir` is not blocked, and the test names that as the stated gap.
6. `bun run hooks:typecheck` and `bun run hooks:verify` pass.

## Needs
- A logged-in Claude Code subscription for the one fork Edit capture in design.md "Recorded payloads". No API key.
