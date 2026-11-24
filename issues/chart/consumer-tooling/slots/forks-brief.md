# Blind fork notes: consumer-tooling (three forks)

You are a consultant slot (B or C; your slot letter is in the prompt). You give your own independent position. You are not reviewing anyone. You never write outside the return files named below.

## Reading rule

Read process text by named section for the step you are answering: locate a section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. You choose your own evidence and may locate other needed sections under the same rule.

## Context

Chart: /home/ivan/Work/infra/tamdoma/framework/issues/chart/consumer-tooling
Repository: /home/ivan/Work/infra/tamdoma/framework, code at HEAD cd021adb3d (main).
Intake (operator words, and seeds #799, #803 verbatim, including the consumer's full list-mode diff): /home/ivan/Work/infra/tamdoma/framework/issues/chart/consumer-tooling/INTAKE.md
Signposts (locks, A's picks under full autopilot) and needs rows: /home/ivan/Work/infra/tamdoma/framework/issues/chart/consumer-tooling/forks/signposts.md (sections `## Taken`, `## Needs`; signposts 3a, 4a, 5a, 7a and 8a matter most here).
Session values from the operator: simplicity, removal over addition, systems thinking (loops, stocks and flows), no flaky or redundant tests.

The three forks, each with its Question and Carries (read `## Question` only; `## Findings` and `## Taken` are absent on purpose):

1. /home/ivan/Work/infra/tamdoma/framework/issues/chart/consumer-tooling/forks/list-mode.md
2. /home/ivan/Work/infra/tamdoma/framework/issues/chart/consumer-tooling/forks/tool-install.md
3. /home/ivan/Work/infra/tamdoma/framework/issues/chart/consumer-tooling/forks/root-install.md

Live surfaces worth inspecting (not a limit): `integrations/seo-spider/` (shared.ts, commands/pull.ts, README.md), `integrations/tests/seo-spider.test.ts` and `seo-spider-shared.test.ts`; `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (needsInstall, runInstall, dirty refusal) and `root-files.ts` (SHARED_ROOT_PATHS); `.claude/tools/pages-wrangler/`; `.claude/skills/_shared/libraries/wrangler-bin.ts`; `.claude/skills/dev-cf-pages-deploy/scripts/libraries/wrangler-runner.ts` and `scripts/run-network.ts`; `.claude/workflow/scripts/run-satellite-update-replay.ts`; `.claude/workspaces/seo/blueprints/satellite-network-v2.md` (phase order); `.claude/skills/dev-render-satellite/scripts/favicon-assign.ts` and the other sharp importers; root `bunfig.toml`, `.claude/settings.json` hooks; closed leaf `issues/closed/pages-wrangler-home/`; open leaf `issues/open/satellite-spend-shown/purchase-preflight/preflight-before-spend/`. Bun's own docs ship locally under `node_modules/bun-types/docs/` (runtime/auto-install.mdx, runtime/bunfig.mdx).

Outside the repository, prefer official documentation (Bun, sharp, Screaming Frog CLI) and named practitioners; give URL and date read. Make no Screaming Frog VPS call, no Cloudflare call, no paid model call, and read no `.env` file. Do not install packages into the repository or change any tracked file. Public read-only requests are allowed.

## Task

For each fork, write one return file of blind notes per question, the five parts each:

1. the pick with its reason and cost;
2. each rejected option with its reason;
3. the evidence with tier (operator, practitioner, better-than-training for primary docs or inspected code, model-knowledge only with the searches that found nothing stronger), source and date;
4. the pitfalls, each with what removes it (a part of the option, a probe before handoff, a done-criterion, or a named operator step);
5. any question you would ask that the fork does not ask, and any option the fork misses.

Think as a systems thinker: name the loop or stock each option changes, and what each option could break or invite later, not only now. Prefer an option that removes a whole problem class over one that guards a case.

## Return

Write exactly these files (replace X with your slot letter):

- /home/ivan/Work/infra/tamdoma/framework/issues/chart/consumer-tooling/slots/list-mode-X.md
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/consumer-tooling/slots/tool-install-X.md
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/consumer-tooling/slots/root-install-X.md

Then report by running: `hc send t1xr "done X: /home/ivan/Work/infra/tamdoma/framework/issues/chart/consumer-tooling/slots/root-install-X.md"` (with your slot letter in both places).
