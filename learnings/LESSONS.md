# Lessons

- 2026-09-12: a doc rewrite plus a "no edits outside N files" criterion contradicts a blocking selftest that pins the old wording verbatim — mechanism: test-subagentstart-libraries.ts asserted the removed `.libraries.md` instruction and the scope tripwire fails on stale allowlist entries; see learnings/history/2026-09-12-doc-rewrite-verbatim-test-assertions.md.
- 2026-09-12: a done-criterion that says "recorded in the leaf log" needs each named item written verbatim in the report — mechanism: criterion-2 port-difference record shipped as prose summary, not the three named differences; see learnings/history/2026-09-12-injector-and-routes.md.
- Regenerate generated files after rebase, not before — rebase can change generator inputs. See `history/2026-09-12-checksums-after-rebase.md` (2026-09-12).
- 2026-09-12: a test that executes a real hook with cwd = the live worktree commits/merges/resets the tree mid-implementation — mechanism: test-checkpoint-gate-integration.ts ran posttool-agent against the leaf worktree three times, swallowing 51 files into phantom merge commits; see learnings/history/2026-09-12-checkpoint-gate-worktree-destruction.md.
