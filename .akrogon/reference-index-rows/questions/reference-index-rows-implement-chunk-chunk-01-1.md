# Question: implementation-diff acceptance pathset

## Question
The required implementation-diff check includes the two pre-existing item setup files `.akrogon/reference-index-rows/brief.md` and `.akrogon/reference-index-rows/design.md` because both were committed before this chunk. How should the check be satisfied without changing the owned documentation scope or discarding the item contract files?

## Options
1. Amend the acceptance command to exclude the item directory, then verify that the only non-item implementation path is `.claude/docs/reference-index.md`.
2. Rewrite the branch history to remove the setup commits, leaving the brief and design uncommitted. This would discard their committed item state.
3. Treat the exact check as blocked until the packet or branch baseline is corrected.

## Recommendation
Choose option 1. Excluding `.akrogon/reference-index-rows/` matches the stated implementation-scope check while preserving the committed brief, design, and eventual completion record. The current exact command cannot pass from merge base `main` because those two files are already in the branch diff.
