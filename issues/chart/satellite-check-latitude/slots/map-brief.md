# Opening map brief (chart door, autopilot)

You are a consultant seat in a chart-issues door. Slot letters: A is the door (pane wA:pMT), B is pane wA:pMS, C is pane wA:pTE. Work alone and blind: do not read any other seat's map file, and do not edit any file except your own return file.

## Reading rule

Read process text by named section for the step you answer: locate the section first, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable. The full source stays allowed when the source is the subject of the work (here: the cited checker scripts, skill instructions and tests are the subject, so read them as needed). Reads name sections, never line ranges. Process text for this task, if you need it: `/home/ivan/.claude/skills/chart-issues/assets/questions.md` section `## Blind peer exchange` (note parts) and `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md` (leaf rules) only.

## Intake (handed work, operator words verbatim)

Operator, 2026-10-24, in the door pane: "I've pulled another set of issues. We need to prioritize the recent failures that watch-framework agent (tab here in herdr) seeded just now. Use slot b and slot c consultants (they're already here in this herdr tab). Use autopilot mode."

The handed reports (mirrored, read them in full):
- `/home/ivan/Work/infra/tamdoma/framework/issues/seeds/387-design-satellite-homepage-may-paint-text.md` (Tamdoma/tamdoma-framework#387)
- `/home/ivan/Work/infra/tamdoma/framework/issues/seeds/388-design-satellite-homepage-writes.md` (#388)
- `/home/ivan/Work/infra/tamdoma/framework/issues/seeds/389-satellite-network-checks-halt-llm-output.md` (#389, inventory C1 to C15 plus pinned tests)

## Live surfaces

- Main checkout: `/home/ivan/Work/infra/tamdoma/framework` (branch main). Inspect `main` for the current state of every check.
- Active leaf worktree: `/home/ivan/.akrogon/worktrees/framework/homepage-chain-recording` (leaf `homepage-chain-recording`, phase implement, sources #366 only, running paid run G8 now; do not modify it). Its commits `91bd0edfe` (added then later removed a no-painted-backgrounds rule), `90c106296` (drops C1 margin, C3 unresolved halt to `unmeasured`, C7 primary-family font compare) and `a36b9b21e` (drops C2 pair table from the audit) already change some checks on that branch. They reach main only when that leaf merges.
- Leaf records: `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-homepage-design/homepage-chain-recording/` (brief.md, readiness.yaml, implementation/report.md).
- Lessons: `/home/ivan/Work/infra/tamdoma/framework/learnings/LESSONS.md` (observations, not rules).

## Existing locks

- Operator statement inside #389 (relayed by the watch): "only fail when something real breaks. Colours or values that are somewhat off are not realistic constraints for probabilistic LLM output. Do not constrain the LLM so tightly it cannot breathe."
- Operator, G7 approval relayed verbatim (readiness.yaml): "don't fret with those miniscule rules, add the rule and retest it. It's never gonna be the same, it's probabilistic"
- Operator, G8 approval relayed verbatim: "G7's halt (#388) is resolved on this branch by removing brittle checks, not by adding rules... The operator approves the next paid run (G8): set a new grant literal and run it."
- The door runs under autopilot: A answers rounds by evidence and the operator's values (simplicity, function over form, removing over adding, systems thinking, speed and price). Approvals stay operator-only.

## Task

Write an independent territory map for this handed work, proportional to it:

1. Which checks in the #389 inventory (and any you find that it missed in the same blueprint) are brittle by the operator's rule, and which guard real breakage and must stay. Verify each cited line on main yourself, and note where the inventory is wrong or stale.
2. The material forks: decisions that change the outcome. For each, the options, what each could break or invite later (not only now), and your pick with its reason. Include at least: what replaces a removed check (nothing, a warning, a measured check); whether the deterministic generator's self-check (C2 note) stays; R1 (hover and focus colours no longer checked once the pair table goes); how this work relates to what the active leaf branch already removed (C1, C2, C3, C7) and whether #387 and #388 are delivered by that leaf's merge or need their own leaf; how tests pinning exact output change.
3. Practitioner questions and pitfalls over the work's lifetime, each with what removes it.
4. Your proposed split into leaves: independently checkable outcomes, actual dependencies only (file overlap never orders work), and which GitHub identity each leaf's completion would close.
5. Any external operation (paid run, API call) a leaf would need; say none if none.

Cite every claim with path and function (or path:line on main), and give the tier of each source (operator, practitioner, better-than-training, model-knowledge with the searches that found nothing stronger). Mark low-confidence items.

## Return

Write your map to exactly this path, and nothing else:
- seat B: `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/417fa4a5-0911-4d0d-86eb-6894b207e7e1/scratchpad/map-B.md`
- seat C: `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/417fa4a5-0911-4d0d-86eb-6894b207e7e1/scratchpad/map-C.md`

Keep it compact (under about 250 lines). End your turn when the file is written.
