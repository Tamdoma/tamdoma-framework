# Opening map brief, slot C

You are consultant slot C for a chart door (A) charting 26 open framework reports on autopilot. Work blind: do not read any other file in /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/db276aa6-045c-47f3-b845-d0b785cac07d/scratchpad/open-map/ except this brief.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once. Sections not yet read, changed content and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges.

## Operator's words (verbatim, 2026-10-29, door pane wA:pMT)

"Ok, let's chart these all out. Be a systems thinker: see if there are redundant parts of the system that will reduce the amount of code, and not just stack new code so that the complexity is increased. Look at inputs and outputs and all types of feedback loops that make these issues continue happening and being reported. Use slot b and c consultants (active in this tab now in herdr), and use autopilot."

Operator values for picks: simplicity, function over form, removing over adding, systems thinking (loops, targets, sensors, inputs, outputs), speed and price.

## Intake

The 26 mirrored reports, each unverified intake filed from consumer repos or merge runs, at /home/ivan/Work/infra/tamdoma/framework/issues/seeds/: #434 and #471 to #495 (one file each, name starts with the number). Reports often cite a vendored consumer release; check each against current framework source (HEAD on main at /home/ivan/Work/infra/tamdoma/framework).

## Live surfaces and history

- Framework source under /home/ivan/Work/infra/tamdoma/framework/.claude/ (skills, hooks, workflow, workspaces/seo/satellite-network), entry points in docs/reference-index.md.
- History of earlier charts and their decisions: /home/ivan/Work/infra/tamdoma/framework/issues/chart/*/CHART.md (all handed off or closed), delivered leaves under issues/closed/, git log on main. Use these to see which areas keep producing reports and whether earlier fixes stacked code rather than removed a cause.
- /home/ivan/Work/infra/tamdoma/framework/learnings/LESSONS.md
- /home/ivan/.claude/skills/chart-issues/assets/standing-design.md

## Locks

None. Destination repo: framework. Route: lifecycle. Edits under issues/ are the door's, never a leaf's.

## Task

Your own territory map, proportional to 26 reports:

1. Per report: does the defect still exist on HEAD, its mechanism with evidence (tier, source, date), and whether a merged fix already covers it.
2. System view: group reports by the shared cause, not by symptom. For each group name the inputs and outputs, the feedback loops that keep producing these reports (for example: a rule implemented twice that drifts, a writer and checker that disagree, frozen copies that do not receive fixes, state that grows without bound, sensors that cannot tell done from stuck, tests timed by wall clock under load, discovery only at consumer run time), and the redundant parts whose removal would fix the group with less code.
3. Material forks with options, your pick, and what each option could break or invite later.
4. Pitfalls and what removes each.
5. Proposed split: charts (one per destination outcome) and leaves inside each; only real dependencies order work. Name reports to record only (no fix justified) with the reason.

Do not change any repo file; measurements in a scratch copy only.

Return: write your map to exactly /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/db276aa6-045c-47f3-b845-d0b785cac07d/scratchpad/open-map/map-C.md and end your turn.
