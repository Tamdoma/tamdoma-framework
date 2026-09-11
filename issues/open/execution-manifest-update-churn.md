# Seeded Issue

## Observed Behavior

Each page took 2 to 5 turns instead of one, and most of the extra turns were manifest bookkeeping. `batch-writer.md` requires a manifest status update before (`in_progress`) and after (`complete`) every unit. Every worker invented its own way to do it, and none was cheap:

| worker | manifest method | extra calls |
|---|---|---|
| r1-b1 | python3 script in scratchpad, blocked by `spec-bash-write-unresolved`, then repeated Bash with a sed helper | 24 Bash |
| r1-b2 | 10 separate `sed -i` Bash calls on the manifest | 21 Bash |
| r1-b3 | one Read of the 4,867-word manifest, then 19 Edit calls | 19 Edit |
| r1-b4 | Read + 19 Edit, plus python3 (blocked), plus humanizer-validator runs, plus 5 Edits on already written pages | 19 Edit, 20 Bash |
| r1-b5 | wrote its own `mstat.sh` helper in scratchpad and called it 8 times | 17 Bash |

Every one of those turns replays the full context (130k average). The manifest Read alone puts 4,867 words into context that the worker never needs, since it only touches its own 15 entries. Two workers were blocked by the Bash policy for using python to edit the manifest (`[BLOCK][spec-bash-write-unresolved] Opaque nested interpreter references .spec/`) and had to retry with another method, which cost a further turn each.

Unit subroutines repeat the same requirement (Step 2 "Update manifest (in_progress)", Step 14 "Update manifest (complete)"), so a worker reading both files sees the instruction twice.

The manifest is also the only progress signal the orchestrator has, and it is written by five parallel agents to the same file.

## Expected Behavior

One turn per page: read the spec, write the page. Status tracking should not cost the worker context or turns.

## Where It Happened

Consumer project D & R Maintenance, `content-writing-execution` round 1, all five batch-writers.

## Reproduction Context

Dispatch batch-writer and count tool calls between two consecutive deliverable Writes.

## Urgency

High. Directly multiplies the per-page cost described in `execution-worker-context-load.md`.

## Grounding Anchors

- `.claude/skills/write-content/subroutines/batch/batch-writer.md` — Step 2.3, 2.5, 2.6; "Manifest sync: Update manifest after each unit completes"
- `.claude/skills/write-content/subroutines/units/service-page.md` — Step 2 and Step 14
- `.claude/hooks/pretool/pretool-bash-astro-init.ts` and `classify-spec-bash-mutation.ts` — `spec-bash-write-unresolved`
- `issues/open/2026-09-08/learnings/analytics/tool-calls.tsv`
