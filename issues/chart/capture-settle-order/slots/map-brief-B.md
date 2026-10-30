# Opening map brief, slot B

You are consultant slot B for a chart door (slot A is the door). Produce an independent territory map. Do not read other slots' maps; none exist yet.

Return path (write your whole answer here, nothing else): /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/c581b406-d9ce-45e3-b4e5-9d1d036849cb/scratchpad/open-map/map-B.md

## Reading rule
Read process text by named section for the step you answer: locate the section first, batch independent reads in one call with bounded output, read content you already hold at most once per session. Sections you have not read, content that changed since you read it, and content lost to compaction stay readable. The full source stays allowed when the source is the subject of the work (here: the code, logs and docs the reports name). Name sections, never line ranges, when citing process text. You choose your own evidence.

## Intake (read each in full; copy nothing back)
/home/ivan/Work/infra/tamdoma/framework/issues/seeds/434-parallel-design-satellite-homepage-forks.md
/home/ivan/Work/infra/tamdoma/framework/issues/seeds/495-test-cf-workers-deploy-capture-settle.md
/home/ivan/Work/infra/tamdoma/framework/issues/seeds/505-content-verify-cross-site-copy-judgment.md
Reports are unverified. Verify against this repo (/home/ivan/Work/infra/tamdoma/framework, HEAD be6bb957cf).

## Live surfaces (start points, not limits)
- #434: /home/ivan/Work/infra/tamdoma/framework/.claude/skills/design-satellite-homepage/ (SKILL.md, subroutines), /home/ivan/Work/infra/tamdoma/framework/.claude/hooks/validation/validate-fork-scratch.ts and its tests (fork-scratch.test.ts, scratch-*.test.ts), /home/ivan/Work/infra/tamdoma/framework/.claude/hooks/pretool/pretool-bash-lease.ts. Fork transcripts for the consumer session may exist under ~/.claude/projects/ (the report says the deleting command was never found).
- #495: /home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts (captureSite), /home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts (the two capture-settle cases), commits 48237645d3 and 8f093c9246 (the latter landed 2026-10-29T01:08Z as a covering repair), /home/ivan/Work/infra/tamdoma/framework/issues/verify-runs.jsonl and the logs it names, `akrogon flaky` output (it lists 8 reds of "capture waits for the current document load after a previous document loads during goto", latest 2026-10-29T19:44Z, i.e. after 8f093c9246).
- #505: /home/ivan/Work/infra/tamdoma/framework/.claude/skills/write-satellite-content/subroutines/phases/verify.md, scripts/verify-network.ts (copy verdict load and gate), subroutines/shared/cross-site-copy-rule.md, /home/ivan/Work/infra/tamdoma/framework/.claude/skills/_shared/scripts/batch-lane.ts (repair), /home/ivan/Work/infra/tamdoma/framework/.claude/skills/write-satellite-batch/.

## Existing locks and history (observations, not rules)
- /home/ivan/Work/infra/tamdoma/framework/learnings/LESSONS.md (search for scratch, capture, copy judgment, verdict, repair).
- #434 was recorded only twice before: /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-design-lane/CHART.md and satellite-content-output/INTAKE.md Agent findings ("no deleting actor identified, Write/Edit fork scratch already private (validate-fork-scratch.ts, 30eb2e894c), Bash is the stated gap").
- #495 was recorded only once: /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-package-seams/INTAKE.md Agent findings ("covering repair 8f093c9246 landed ... no red recorded after landing, loaded recurrence unproven"). Check whether that still holds.
- #505 overlaps the handed-off chart /home/ivan/Work/infra/tamdoma/framework/issues/chart/archetype-templates (fork heading-repeats: identical heading text became a deterministic floor finding; convergence was left to #505). Read its Destination, Forks taken and Off route.
- Operator values for this autopilot run: simplicity, function over form, removing over adding, systems thinking (find the feedback loop that keeps these reports coming and redundant parts that can be removed, not stacked code), speed and price.

## What to return (markdown, compact)
1. Per report: confirmed / partly / disproved against this repo, with file:function evidence.
2. Proposed charts: group reports by destination (an observable outcome). Name each chart slug, its reports, and why grouped or split. Say which outcomes are independent. A report may also be recorded only, with the reason.
3. Per chart: the material forks (one-line question each, with the options you see and what each could break or invite later), practitioner questions, pitfalls and what removes each.
4. The feedback loop: why each class keeps being reported, and whether one mechanism removes the class (name what already exists that could carry it).
5. Anything surprising or contradicting the reports.
Evidence lines carry tier (better-than-training for inspected code/docs/logs, practitioner, model-knowledge with the searches run), source and date.
