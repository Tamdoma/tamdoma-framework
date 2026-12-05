# Wrong-stops notes A (2026-12-04), written before reading B, C, D

## 1 Checkout guard

- Origin: leaf `worktree-isolation/root-influence` (commit 94f5c39e2d, 2026-10-10). Why: "A CLAUDE_PROJECT_DIR inherited from another checkout points hooks at the wrong repo" (brief `## Why`). The protected effect: a process running in a leaf worktree must not read or write the main checkout's state through an inherited env.
- The false stops: hooks run with the session's cwd. When an agent's shell has moved to another repo, `detectRepoRoot` throws even though Claude Code set CLAUDE_PROJECT_DIR for this session on purpose (`.claude/skills/_shared/libraries/repo-paths/index.ts` `detectRepoRoot`).
- View: a hook's root is the session project. The hook entry binds it explicitly (the existing `setRepoRootOverride` path: "a named caller choosing a root is not ambient state"), so the env-versus-cwd check keeps guarding scripts and worker processes. Protection kept, cause removed. A design detail for the leaf, not an operator choice: there is no option where the operator would pick differently once the protected effect is named. Show as a settled line, not a question.
- Proof: the same hook payload with cwd in another git checkout allows a normal write (was blocked), and a script started from a worktree with a foreign CLAUDE_PROJECT_DIR still refuses (repo-paths test already covers it). Unit level.

## 2 fork-scratch

- Origin: leaf `phase-completion/dispatch-scratch` (commit 30eb2e894c, 2026-09-26). Real case #51: parallel forks wrote the same relative name in the shared session scratch and overwrote each other.
- Rule today: any fork write under scratchpad_dir outside `<scratch>/<agent_id>/` blocks (`validate-fork-scratch.ts`). It blocks new unique files and parent-named shared outputs too, which is most of the 26 of 30 wrong samples.
- Options: (a, rec) refuse only a write or edit to an existing file under the scratch root outside the caller's own folder; new files anywhere are allowed. Keeps #51's case (second writer of the same name is refused), drops new-file stops. Cost: a later fork asked to edit an earlier fork's scratch file is still refused (it can copy). (b) cut it: scratch is throwaway, #51 comes back silently. (c) keep as is.
- Not an N3 row: it protects work between forks, not identity, secrets, client originals or public effects. Open row in N3 proposal; recommend removing it from the open rows.

## 3 spec-path malformed lane

- `validate-spec-path.ts` `protectedCoreViolation` returns `spec-path-malformed` for structured-family paths that match no known pattern, known typos and category-first layout. These are working files in `.spec/` context, logs, qa.
- Options: (a, rec) allow any path inside the active workspace unless a program reads that lane by a fixed pattern; where a reader exists, the refusal stays and names the reader. Traversal, cross-workspace, no-active-workspace and framework-owned stay (N3). (b) record only. (c) keep.
- Pitfall: a file written to a misspelt lane that a script later fails to find. Removed by keeping the refusal exactly where a script reads by pattern (the leaf lists each reader by path).

## 4 selection-writer

- `pretool/pretool-bash-lease.ts` blocks any forked Bash command whose text matches `(select-mockup|approve-checkpoint)\.ts`, so `git log -- select-mockup.ts` or `grep` stops. The scripts themselves cannot see agent_id, so this hook is the only fork check (`workflow/scripts/select-mockup.ts`, `approve-checkpoint.ts` refuse on missing words and stamps, never on caller).
- Lock: operator 2026-11-13 "1a | 2b" kept the match, message changed only; the guard stops accidents, not a bypassing helper.
- Options: (a, rec) match an execution of the script (bun, node or direct run of that file) instead of any mention; read and git commands pass. Same accident protection. (b) keep as decided. (c) allow listed read and git commands only (a list that grows).
- N3 row: approval. The protected effect stays in every option.

## Research

None beyond map-merged yet; consultants asked.
