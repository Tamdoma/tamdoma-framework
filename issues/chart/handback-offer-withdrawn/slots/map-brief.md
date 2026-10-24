# Opening map brief: autopilot batch #336, #342-#356

You are a consultant slot (B or C, named in your prompt) for the chart door (slot A) of the framework repo /home/ivan/Work/infra/tamdoma/framework. Map independently. Do not read any other slot's map file.

## Intake

Sixteen mirrored GitHub reports (Tamdoma/tamdoma-framework), the work handed to this door:

- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/336-built-astro-sites-hide-hero-headlines.md
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/342-background-child-stays-not-yet-terminal.md
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/343-satellite-pages-show-two-h1-titles-65-of.md
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/344-satellite-network-passes-every-check-and.md
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/345-prepare-rendered-review-ts-prints-each.md
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/346-satellite-404-page-shows-its-message.md
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/347-satellite-network-at-network-human-gate.md
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/348-satellite-topn-list-page-with-a-ranked.md
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/349-rendered-review-verify-merges-findings.md
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/350-satellite-network-build-halts-favicon.md
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/351-dev-cf-workers-deploy-bring-up-halts.md
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/352-dev-cf-workers-deploy-go-live-halts-go.md
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/353-emdash-sites-built-from-the-dev-build.md
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/354-emdash-admin-passkeys-registered-before.md
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/355-rendered-review-focus-order-capture.md
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/356-hooks-verify-fails-with-enoent-when-an.md

Live surface: the repository at main. Each report names its own files. Reports are agent-written and unverified: check each suspected cause against the code before relying on it.

## Existing locks (handed-off charts, all merged; read a chart's CHART.md Destination and Forks taken sections only when a report touches it)

- /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-page-titles (home page H1 not "Home"; touches #343)
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-favicon (per-site favicon, audit rule; touches #344, #350)
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/completion-evidence-gate and /home/ivan/Work/infra/tamdoma/framework/issues/chart/resumed-agent-completion (handback offer signals; touch #342)
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/test-paths-with-spaces and /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-fleet-unattended (paths with spaces; touch #345, #356)
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-launch, /home/ivan/Work/infra/tamdoma/framework/issues/chart/csp-authority, /home/ivan/Work/infra/tamdoma/framework/issues/chart/workers-deploy-run (EmDash and Workers deploy; touch #351-#354)
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/mockup-delivery (motion checks on reveal mechanisms; touches #336)
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-network-simplify (one human gate; touches #347)

## Task

Write one territory map covering all sixteen reports:

1. For each report: whether its suspected cause holds at main (cite file and function), whether a merged chart above already fixed it, and the material forks (decisions an implementer must not guess), with what each option could break or invite later.
2. Practitioner questions and pitfalls over the work's lifetime.
3. Every external operation (API call, CLI command, deploy, model launch) the fixes would need proven with a real call before handoff, and every login, key or file the operator would have to supply.
4. A proposed split into charts by shared outcome: which reports share one destination (one observable outcome), which stand alone, and any real dependency between them. Never group by file overlap alone.

Mark each claim with evidence tier (operator, practitioner, better-than-training, model-knowledge), source and date read. Keep it under 150 lines.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges, when you read process text.

## Return

Write your map to exactly this path, and nothing else (X is your slot letter):
/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/4eb938ea-18f4-4289-a7f4-25e8d521e006/scratchpad/open-map/map-X.md
Write it in one short write so it is not truncated. Do not edit any other file.
