# Brief: block-ledger

## What
Every refusal leaves one line in one ledger file shared by every worktree of the repo:
- Each hook block appends one JSON line at the block site: time, rule id and diagnostic code, skill, session and attempt (tool use) reference, the file the block names, a pointer to the full diagnostic or artifact (when no artifact exists, the full diagnostic before the hook shortens it for printing, and for a block with an empty message, a diagnostic naming the site and code), and a test-run marker. (B) This covers enforcement-engine rules and every block raised outside the engine (handoff admission in the Skill hook, write validation, the artifact read guard, the bash lease, invalid input and fail-closed errors).
- Each contracts-verify finding appends one line: kind, file, commit sha and the test-run marker.
- The ledger file sits in the repo's Git common directory (`git rev-parse --git-common-dir`), resolved once by the writer, so the registered checkout and every leaf worktree write the same file and worktree cleanup never deletes it. In a disposable consumer with its own `.git`, such as a live replay consumer, the lines land in that consumer's common directory.
- A failed ledger write is printed with the path and error, and the refusal still happens with its original diagnostic. Nothing reads the ledger to decide anything.
- The effort-guard decision record stays as it is. An effort-guard or host-version block gets its ledger line like any block, pointing to that record instead of copying its fields.
pilot-trials reads these lines to fill its run ledger.

## Why
Hook blocks are only printed today, so the largest blocking surface keeps no history, and 150 of the 151 verify logs that `issues/verify-runs.jsonl` pointed to were gone on 2026-10-16. Without a record, no check can be reviewed on evidence, a block on valid work cannot be confirmed later, and the pilot cannot count blocked dispatches.

## Done-criteria
1. A tool call refused by a hook in a leaf worktree appends exactly one line to the ledger in the repo's Git common directory, holding time, rule id, diagnostic code, skill, session and attempt reference, the file the block names where it names one, and the diagnostic pointer or, when no artifact exists, the full unshortened diagnostic, which names the site and code when the block's message is empty. (B) The same refusal from the registered checkout appends to the same file. An allowed call appends nothing.
2. A block raised outside the enforcement engine, such as a refused write or an admission refusal with an empty message, appends its line with a rule id and code naming the site, just as an engine rule's block does.
3. A contracts-verify run with findings appends one line per finding with kind, file and commit sha to the same ledger. A run with no findings appends nothing.
4. When the ledger cannot be written, the call is still refused with its original diagnostic, and the hook's output names the ledger path and the write error.
5. A run with the test-run marker set writes lines carrying it. Running the hook and contracts-verify test suites adds no unmarked line to the repository's ledger.
6. An effort-guard block writes its ledger line with a pointer to its effort-guard record, and the effort-guard record is unchanged.
