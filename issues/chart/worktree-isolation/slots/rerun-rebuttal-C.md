# Rerun rebuttal, slot C, 2026-10-10

Disagreements only.

R1 Point 1, command form. Concede to the exact command, with one constraint: cwd is passed relative to the checkout root and the verb resolves it inside the base checkout. check-issue:63 requires "same command, args, and whole-folder or single-file scope, in the corresponding working directory inside the detached base checkout" (T3, 2026-10-10). A named config check cannot express a single-file scope, and an absolute cwd from the seat points at the leaf worktree, not the base. The record keeps the config check name as a derived field when the command text equals a config check, so reuse logic can still match by name.

R2 Point 2, record home. My stated reason was wrong: nothing in akrogon src reads issues/merge-attempts.jsonl, attempts.ts only appends (T2 grep of src, 2026-10-10). The sibling file still wins, on schema alone: attemptRecordSchema (attempts.ts:27-34) has holder, members, built_on, tested_top and a six-value outcome enum, none of which a base run has. Mixing shapes in one file forces every future reader to branch. B E9 "general record not tied to merge attempts" and a sibling file are the same thing.

R3 Point 3, log home. The leaf folder already satisfies B Q5. It is outside every worktree (leaf.path is under repo.root/issues/open, next.ts:750, :1350), its owner is the leaf lifecycle, and its retention is the closed folder: 2486 .log files are tracked under issues/closed today and 13 base-run and repair logs sit untracked under implementation/ in open leaves (T2 git ls-files and status, 2026-10-10). Defining a second owner and retention for base logs creates a second place to look for the same evidence. The verb writes `<leaf.path>/implementation/base-<id>.log` and the record names it.
