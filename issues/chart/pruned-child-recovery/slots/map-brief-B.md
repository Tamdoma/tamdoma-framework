# Opening map brief, slot B

You are consultant slot B for a chart door (slot A). Produce an independent territory map. Do not edit any repo file. Write only the return file below.

Repo: /home/ivan/Work/infra/tamdoma/framework (registered key `framework`, default branch main).

## Intake (read these three files in full)

- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/378-after-the-361-fix-a-parent-stop-recorded.md
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/379-satellite-hero-background-photos.md
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/380-write-satellite-content-info-or-blog-and.md

Each is unverified intake from an agent in a consumer repo. Verify claims against the source in this repo, not the report.

## Live surfaces to inspect (start here, go wider as needed)

- #378: .claude/hooks/infrastructure/hook-state-tracking.ts (pruneAgentLifecycle, evaluateAgentStopBefore), .claude/hooks/scripts/recheck-completion.ts (ledgerRefusal), .claude/hooks/tests/lifecycle-prune.test.ts, .claude/hooks/AREA.md
- #379: .claude/skills/dev-render-satellite/scripts/render-page.ts (heroModule), .claude/skills/dev-render-satellite/templates/styles.ts, frozen renderers under .claude/skills/dev-render-satellite/renderers/, the photo gate, the rendered-review batch (test-rendered-satellite-batch). Also the in-flight leaves under issues/open/satellite-homepage-design/ (read their brief.md and design.md) for overlap with the hero.
- #380: .claude/skills/write-satellite-content/kit/quickref.md, scripts/content-weaver-contract.ts (SuppliedFacts), scripts/prepare-briefs.ts, write-satellite-batch, arch-discover-providers citations.json producer, and the #187 origin of the no-facts rule if you can find it.

## Existing locks

- learnings/LESSONS.md lines are observations, not rules.
- Six other mirrored seeds (#112, #149, #232, #269, #300, #366) already have owners and are out of this map.

## What to return

For each of #378, #379, #380 separately:

1. Destination: the observable outcome in one or two sentences, and whether it is one chart or should split.
2. Verified facts: each claim from the report you confirmed or refuted, with path and function name.
3. Material forks: each question whose answer changes the outcome, with the options, what each option could break or invite later (not only now), and your pick with its reason.
4. Practitioner questions an experienced engineer would ask.
5. Pitfalls over the work's lifetime and what removes each.
6. External operations (API calls, CLI commands, live runs) any likely leaf would need.
7. Anything surprising or contradictory.

Cite path and function, never line ranges alone. Mark low-confidence items.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges. You still choose your own evidence and may locate other needed sections under the same rule.

## Return path

Write your map to exactly: /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/97d61765-b28e-4301-872a-626a31813802/scratchpad/map/map-B.md
