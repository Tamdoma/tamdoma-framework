# Seeded Issue

## Observed Behavior

Batch-writers spent their first 10 to 20 turns discovering what to read rather than reading it. Observed in the round-1 transcripts:

- `cat` of the handoff twice in every worker.
- `ls -R .spec/shared/business/ | head -60` and `find .spec/shared/business -iname '*testimonial*' -o -iname '*review*'` in four of five workers.
- `grep -rl -i 'vaccaro' .spec/shared` (searching for a reviewer name across the whole shared tree).
- `wc -l` over all unit subroutines, then `cat` of several, to decide which ones apply.
- `ls .claude/skills/_shared/libraries/humanizer-validator/scripts/` then `head` of the script, then running it.
- `which python3`, then a python script, then the hook block, then a rewrite in sed.
- `sed -n '/^## Process/,$p'` over unit subroutines to trim them after having already catted them in full.

None of this is in the handoff or the subroutine. The handoff names directories (`business_data_path`, `spec_output_path`) rather than files, and the objective text repeats business facts that are already in every unit spec, which signals to the worker that facts live outside the spec.

## Expected Behavior

The worker opens exactly the files it is told to open and nothing else. The dispatch contract should make the read set explicit enough that exploration is unnecessary.

## Where It Happened

Consumer project D & R Maintenance, `content-writing-execution` round 1, handoffs r1-b1..b5.

## Reproduction Context

Dispatch batch-writer with directory-valued inputs and an objective that restates business facts. Inspect the Bash calls before the first Write.

## Urgency

Medium. Contributes to the context-load problem but is the cheapest part of it.

## Grounding Anchors

- `.spec/workspaces/website/orchestrator/handoffs/2026-09-08T18-10-00Z__content-writing-execution-r1-b1.json` (consumer project) — inputs block
- `.claude/skills/write-content/subroutines/batch/batch-writer.md` — Input section, "Derived" and "From Kit (pre-loaded)"
- `.claude/skills/_shared/common-boilerplate.md#dispatch-contract`
