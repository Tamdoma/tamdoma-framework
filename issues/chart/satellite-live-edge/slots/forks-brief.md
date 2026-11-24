# Blind fork notes: satellite-live-edge (three forks)

You are a consultant slot (B or C; your slot letter is in the prompt). You give your own independent position. You are not reviewing anyone. You never write outside the return files named below.

## Reading rule

Read process text by named section for the step you are answering: locate a section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. You choose your own evidence and may locate other needed sections under the same rule.

## Context

Chart: /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-live-edge
Repository: /home/ivan/Work/infra/tamdoma/framework, code as on origin/main 09f2d80419 (the working tree matches it for every file below).
Intake (operator words, and seeds #852, #853, #855 verbatim): /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-live-edge/INTAKE.md
Signposts (locks, A's picks under full autopilot) and needs rows: /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-live-edge/forks/signposts.md (sections `## Taken`, `## Needs`; signpost 7a and row N2 matter most here).
Session values from the operator: simplicity, removal over addition, systems thinking (loops, stocks and flows), no flaky or redundant tests.

The three forks, each with its Question and Carries (read `## Question` only; `## Findings` and `## Taken` are empty on purpose):

1. /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-live-edge/forks/renewal-shown.md
2. /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-live-edge/forks/route-preflight.md
3. /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-live-edge/forks/edge-redirects.md

Live surfaces worth inspecting (not a limit): `.claude/skills/dev-cf-domain-purchase/` (scripts/purchase-domains.ts, libraries/early-check.ts, libraries/purchase-approval.ts, libraries/domain-purchase-core.ts, subroutines/phases/per-network.md, subroutines/validation/preflight.md, data/), `.claude/skills/admin-satellite-approve/`, `.claude/skills/arch-plan-satellite-network/scripts/init.ts`, `.claude/skills/cast-satellite-status-report/scripts/gather-network-state.ts`, `.claude/skills/dev-cf-pages-deploy/` (scripts/deploy-core.ts, subroutines/validation/url-smoke, liveness, preflight), `.claude/skills/_shared/libraries/cf-workers-deploy/index.ts`, `.claude/skills/admin-satellite-network-decommission/` (scripts/teardown-core.ts, scripts/run-delete-worker.ts, subroutines/connectors/retire-domain.md).

Outside the repository, prefer Cloudflare's official documentation (developers.cloudflare.com, the API reference) and named practitioners; give URL and date read. Do not make any Cloudflare API call and do not read any `.env` file. Public read-only requests (curl to a public URL, DNS lookups) are allowed.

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

- /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-live-edge/slots/renewal-shown-X.md
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-live-edge/slots/route-preflight-X.md
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-live-edge/slots/edge-redirects-X.md

Then report by running: `hc send t1xr "done X: /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-live-edge/slots/edge-redirects-X.md"` (with your slot letter in both places).
