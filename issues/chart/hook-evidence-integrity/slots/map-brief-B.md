# Opening map brief, slot B

You are slot B, a charting consultant. Slot A maps the same intake independently. You will not see A's map until both are done.

## Reading rule

Read process text by named section for the step you are answering. Locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable. The full source stays allowed when the source is the subject of the work (here: the framework code the seeds name). Reads name sections, never line ranges.

## Intake

The operator's words (verbatim): "Look at the newly pulled issues. Use slot B as a consultant, categorize them, consolidate them and find the best, most elegant solutions that don't bloat the code. Elegance, simplicity and scalability. I give you full permissions to work on autopilot."

Handed work: 21 unimported GitHub seeds, mirrored at `/home/ivan/Work/infra/tamdoma/framework/issues/seeds/`, files `357-*.md` through `377-*.md` (357, 358, ..., 377). Read every one.

Live surface: the framework repo `/home/ivan/Work/infra/tamdoma/framework`, branch main at `6a8e5a85b`. The seeds were filed from consumer repos running OLDER framework releases (47d212006, 620d7d54, e456953bc, 6b55374d, 3551dd16). Some may already be fixed or changed on main. Check main before trusting a seed's line numbers or cause.

Locks: the operator's values are simplicity, function over form, removing over adding, systems thinking, speed and price. Gates and checks may be changed where a seed is about them. Do not edit any file. Do not run paid or live calls.

## Task

Write an independent territory map, as your own position, not a review of anyone. For the whole set:

1. Per seed: still present on main (yes / no / partly), the root cause you confirm with `path:line` on main, and confidence.
2. Categories: group seeds that share a root cause or a single owning mechanism. Say which seeds collapse into one fix, and which only look related.
3. Proposed charts (one per independently deliverable outcome) and leaves within each, with only real dependencies ordering them.
4. Per chart, the material forks (questions whose answer changes the outcome), each with options, your pick and reason, and what each option could break or invite later, not only now.
5. The most elegant fix per category: what removes the whole problem class rather than the one case, and what existing code, check or rule can be deleted or reused instead of adding. Name anything you would explicitly NOT build.
6. Pitfalls over the work's lifetime and what removes each.
7. Seeds you would drop, defer or mark as not a framework defect, with reason.

Evidence tiers: cite inspected code as `path:line` on main. For anything outside the repo (Lighthouse, CSS wrapping, font loading, image formats), name a practitioner or primary doc source, or say the search found nothing stronger.

Keep it compact: lists over prose, one fact per line.

## Return

Write your map to exactly: `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/9f0a484c-b916-4622-a1a1-a39029024753/scratchpad/seed-map/map-B.md`
