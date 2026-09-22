# Gates

## Question
Q4 When does the updater ask, and when does it refuse?

## Findings
run-factory-update.ts:551-566 checks concurrent HEAD/index changes; merge-candidate.fixtures.ts:53-82 proves ignored and untracked byte preservation; SKILL.md:28-48 lists five prompts; 13 of 14 schema halts in the AACC run carried no decision. (B rebuttal B4) ignored/untracked collisions and wrong-source resolution are deterministic errors, not prompts.

## Proposed shape (pending)
Zero prompts. Exits: uncommitted changes under owned paths, non-empty index, merge or rebase in progress, release ref missing, untracked or ignored file where an incoming file lands, tamdomasource URL not the canonical framework URL. Unrelated unstaged project work allowed. Never stash, reset or clean.

## Taken
Q4: "4a" (2026-09-21). Zero prompts, six deterministic exits, unrelated unstaged work untouched, never stash, reset or clean. Foreclosed: any interactive confirm.
