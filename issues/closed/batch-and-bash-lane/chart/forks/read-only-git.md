# Read-only git

## Question

### Q20 · Should the guard allow read-only git commands (`git status`, `git diff`, `git log`, `git show`) on guarded .spec paths, or keep the current block?

### Carries
- #56 seed item 3 and its expected behaviour: read-only git plumbing should not count as a .spec mutation.
- git-add-policy.md (Q19).
- Lock: issues/chart/hooks-reports-import/forks/bash-scan-crash.md:17 keeps the nested-interpreter block.

## Findings
Round 1 at e12399723: slots/round1-merged.md.
- (F, A verified) `git diff`, `git log` and `git status` on deliverables and logs paths block, because git is not in READ_ONLY_COMMANDS (classify-spec-bash-mutation.ts:61,974-975). The same commands on unguarded .spec paths pass.
- (F) Fix with a read-only git subcommand allowlist, or leave it.
- (B D3) Leave it in this chart. A subcommand name alone does not prove a read (`git diff --output=<file>` writes a file). If wanted, it is a separate policy extension with option-level tests, and `git` never joins READ_ONLY_COMMANDS. Read and Grep do not show revision diffs.
- (A) .spec is gitignored in the framework and in the #56 consumer (it needed `-f`), so git history for these paths is usually empty. Leave it.

## Taken
Operator 2026-09-26: "20a". Taken: keep the current block; no read-only git allowlist in this chart.
