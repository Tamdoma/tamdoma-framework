# Intake: emdash-live-adoption

## Scope
An already-live static site gains EmDash without downtime: a separate candidate Worker is built and accepted, then cut over to the custom domain, with the old Worker kept for a bounded rollback.

Grouping approved by operator 2026-10-15 ("1a | 2a |").

Autopilot split 2026-10-17, A's pick "1a 2a 3a" (not an operator answer), recorded in [sysmap-merged](../framework-update-clean/slots/sysmap-merged.md): no new seed. Scope unchanged.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#232
- Operator: 2026-10-15 chart-issues door, "I want to chart all the pulled issues." Grouping answer "1a | 2a |".
- Operator: 2026-10-17 chart-issues door, autopilot switch-on (verbatim under Source: operator 2026-10-17 autopilot).

## Source: Tamdoma/tamdoma-framework#232
# emdash-cms has no safe path for an already-live site: emdash-launch replaces the production worker in place

Source: Tamdoma/tamdoma-framework#232
URL: https://github.com/Tamdoma/tamdoma-framework/issues/232

Unverified intake.

## Observation
The `emdash-cms` extension has no safe path for a site that is already live, because its launch step replaces the production site in place.

The extension attaches after `site-client-review` in `local-business-website`. That point comes before `deployment-go-live`, when the static worker only serves workers.dev. Once that attach point has passed, `/admin-select-extensions` refuses and points to `/admin-design-mini-blueprint`. The mini-blueprint can only reuse the extension's existing phases.

`.claude/skills/dev-build-emdash/scripts/launch-core.ts` deploys to `config.worker.name` from the workspace `deploy.yaml` (around line 209). It requires that worker to already exist (`LAUNCH_WORKER_NOT_FOUND`, around line 384). On a live site, that worker already serves the custom domain. The domain therefore switches to EmDash at `emdash-launch`, not at `deployment-go-live`.

The following consequences were identified during planning. None of them were run.
1. The access gate is only proven on workers.dev. Either public visitors hit a Cloudflare Access login on the domain, or the unclaimed EmDash admin setup page is public on the domain until launch claims it.
2. Until go-live rebuilds with `SITE` set to the domain, the live domain serves canonical tags and a sitemap that point at workers.dev.
3. The acceptance step's admin edit-and-revert is visible on the live site.
4. EmDash bring-up deploys with an empty routes list. It is unproven whether the custom domains stay attached.
5. Launch-preflight writes `worker.runtime: emdash` into the live `deploy.yaml`. If convert then halts, later static tooling on the workspace takes the EmDash path.

## Location
- Consumer project: Clinique La Roya, `website` workspace.
- Blueprint: `local-business-website`, currently at `url-indexing`. The site is live on cliniquelaroya.com, served by worker `clinique-la-roya-website`.
- Surfaces: the `emdash-cms` extension, `dev-build-emdash` `launch-core.ts`, `/admin-select-extensions` and `/admin-design-mini-blueprint`.
- Planner log: `admin-design-mini-blueprint` run `2026-10-12-emdash-cms`.
- Related: #186 (the seebeyond-medicine EmDash upgrade mini-blueprint, on another live production site). That issue covers convert compatibility, not deploy topology.

## Reproduction
1. Take a `local-business-website` workspace that is past `deployment-go-live`, with its custom domain attached to the worker named in `deploy.yaml`.
2. Plan an `emdash-cms` adoption through `/admin-design-mini-blueprint`.
3. The planned `emdash-launch` deploys EmDash to the same worker that serves the domain.

Seen at planning time. Not executed.

## Expected behavior
A supported way to adopt EmDash after go-live. For example, the reporter suggested:
- Launch EmDash on a second worker with its own workers.dev URL.
- Run the first-boot, acceptance and fleet steps there.
- Pause the static worker's builds.
- Move the custom domains at go-live.

Also, guidance in `admin-select-extensions` and the mini-blueprint for this case.

## Urgency
Blocks a CMS that a client asked for on an already-live production site. The only current option is an in-place launch during a maintenance window, which accepts live-site exposure and SEO risk. Known workaround: none that is safe.

## Source: operator 2026-10-15
I want to chart all the pulled issues. Consolidate them and use slot B and C, they're already active agents, codex and anti-gravity. Find the simplest, easiest solution to implement that don't harm the system, that make it more efficient and faster.

Grouping answer: "1a | 2a |" (eight new charts with #257 in its own chart, four fold-ins into open charts, #244 closed as already delivered).

## Source: operator 2026-10-17 autopilot
Before we continue charting onI pulled another series of issues. I want you to use autopilot mode from now on for these charts. Make sure you consolidate everything and do systemic fixes without changing or the framework or breaking anything. Look at these issues as systemic issues and think like a system stinker. Look at all the reinforcing loops and all of the balancing loops and fix all the issues. What are the wrong inflows and outflows and what actually makes the stock and flow analysis go wrong? Also look at the sensors for balancing loops and look at if the targets are wrong in the balancing loops. Consult with slot B (codex)

## Agent findings
Opening map by A, B and C at 176e96f2d, 2026-10-15, covering seeds #232 to #259: [map-merged](../walk-resume/slots/map-merged.md), [map-A](../walk-resume/slots/map-A.md), [map-B](../walk-resume/slots/map-B.md), [map-C](../walk-resume/slots/map-C.md), rebuttals [B](../walk-resume/slots/map-rebuttal-B.md) and [C](../walk-resume/slots/map-rebuttal-C.md).
- #232 (A,B,C): runLaunchPreflight mutates `deploy.yaml` (`worker.runtime = "emdash"`, `review.mode = "off"`) before conversion is proven (`launch-core.ts:209-220`, C). Launch needs the configured Worker to exist (`:381-387`) and runEmdashBringUp deploys the unseeded EmDash Worker to `config.worker.name` with `routes: []` (`deploy-core.ts:2469-2489`). An unseeded Worker answers 500 on `/` (#237), so in-place adoption takes the live domain down (C).
- Extension attach after go-live (C): admin-select-extensions refuses after the attach point (`admin-select-extensions/SKILL.md:58-72`) and admin-design-mini-blueprint only subsets base blueprint phases (`SKILL.md:96-138`), which lack cms-convert, cms-launch, cms-verify, cms-handover (`extensions/emdash-cms/extension.yaml:6-42`).
- Design all slots agree on: separate candidate Worker, acceptance, explicit domain cutover, old production kept for rollback (A,B,C). The emdash-cms one-Worker, before-go-live lock needs an explicit amendment (B). Domain Access exposure and detachment are unproven hypotheses (B).
- Depends on emdash-launch (first launch working) and #236 trigger creation for its final proof (A,B,C).

Systems map by A and B at ef896529d, 2026-10-17, covering the autopilot handed list (seeds #269 to #298 except #296, and the 17 open charts): [sysmap-merged](../framework-update-clean/slots/sysmap-merged.md), [sysmap-A](../framework-update-clean/slots/sysmap-A.md), [sysmap-B](../framework-update-clean/slots/sysmap-B.md), rebuttal [B](../framework-update-clean/slots/sysmap-rebuttal-B.md), handed list [sysmap-index](../framework-update-clean/slots/sysmap-index.md). The cross-chart rules are in sysmap-merged under `## Cross-chart rules`, as corrected by rebuttal R2 and R3.
- Dependency (A,B): a fresh launch (emdash-launch) comes before the adoption proof, so this chart's leaves are blocked-by emdash-launch's.
