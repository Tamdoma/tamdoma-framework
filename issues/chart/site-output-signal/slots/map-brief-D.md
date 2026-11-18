# Map brief: site-output-signal, slot D

You are slot D, a consultant to the chart door (slot A). Write an independent territory map for this chart. Do not read other seats' map files (`map-*.md` in this folder other than your own) until you have written yours.

## Input

- Intake (read in full, it is the subject): /home/ivan/Work/infra/tamdoma/framework/issues/chart/site-output-signal/INTAKE.md. Five seeds about built-site output and audit signal: #632 satellite full-width home hero photos upscale the 1536 px source (renderer srcset tops out at the source width, `sizes="100vw"`); #648 analytics-config-v1 has no field to opt the consent banner's accept into the three ad signals; #679 `pagespeed collect` keeps only metrics and top opportunity ids, dropping the LCP element and LCP breakdown; #681 generated `_headers` has no Cache-Control rules, so hashed assets get `max-age=0, must-revalidate`; #682 technical SEO `schema-values.json` flags miss JSON-LD on a foreign host and bracketed template placeholders like "[Email]".
- Session signposts (locks, already taken; read sections `## Taken` and `## Needs`): /home/ivan/Work/infra/tamdoma/framework/issues/chart/site-output-signal/forks/signposts.md. Key locks: 2a delete a gate, check, copy or test that cannot prove its claim or restates a contract owned elsewhere, and name what still catches the failure; 3a a new check only with owner, evidence it reads, a failure that matters and the recovery the user runs, reading the one source instead of a copy; 4a gate self-tests are one good case passing and one broken case failing, never literal pins; 5a a check runs only on evidence the site can have, writers own a marked region of shared files and keep foreign lines; 6a reproduce each seed at framework head (fixture or inspection) during the map, a seed already fixed at head is closed with what fixed it; 7a one leaf per root mechanism, seeds are its proof cases. Hard limits: read-only on client repos, no live client writes or deploys, no paid calls; committed fixtures use scrubbed synthetic domains. Needs N3 (no PSI key, use a recorded PSI v5 response) and N4 (no Screaming Frog licence, use saved crawl exports) apply here.
- Session instruction (operator message 4, verbatim, applies to every map): "Make the consultants and yourself check if there are systemic issues and if something needs to be simplified Or cut down so that the system could work better. Think about it as a system stinker. Look at all the reinforcing and balancing loops and all of the stock and flow analysis to find the actual problems so the essence gets fixed and these don't pose future problems."
- Live surface (framework repo at /home/ivan/Work/infra/tamdoma/framework, branch main, read only): `.claude/skills/dev-render-satellite/` (renderers, head is `renderers/1.18.0/render.js`; `scripts/photo-gate.ts`, `subroutines/phases/photo-gate.md`, the image generator call and its width limit); `.claude/skills/arch-create-analytics-config/kit/config-schema.yaml` and `contracts.md`; `.claude/skills/dev-build-astro/subroutines/analytics/{consent-lifecycle,apply-config,gtm}.md` and any analytics verify script; `integrations/pagespeed/commands/collect.ts`, `.claude/skills/test-audit-technical-seo/scripts/rank-pagespeed.ts`, `subroutines/validation/spider-findings-triage.md`; `.claude/skills/_shared/libraries/csp/scripts/{write-policy,check-effective-policy}.ts`, `.claude/skills/dev-build-astro/scripts/verify-csp-freshness.ts`, `.claude/skills/dev-build-astro/subroutines/phases/setup.md`, `.claude/skills/dev-cf-workers-deploy/` and `dev-cf-pages-deploy/`; `.claude/skills/test-audit-technical-seo/data/schema-value-rules.yaml`, `scripts/extract-schema-values.ts`, and the ingest that turns `flags[]` into findings; `learnings/LESSONS.md`. Plus whatever else you find relevant. Official docs for outside behavior: Cloudflare Workers static assets headers and caching, Google Consent Mode v2, PageSpeed Insights v5 / Lighthouse audit ids, HTML `srcset`/`sizes`.
- Related earlier charts (read their CHART.md Destination and last marker only): issues/chart/csp-authority, issues/chart/hsts-header, issues/chart/analytics-setup, issues/chart/satellite-page-fit, issues/chart/emdash-speed. Check `akrogon status` or issues/open/ for open leaves touching the same files.

## Task

Write the territory map for this chart:

1. For each seed: does it reproduce at head? Give the command or path:line you used and what you saw. Mark seeds already fixed at head with what fixed them.
2. Root mechanisms: group the seeds by the mechanism that let the gap exist. Say where seeds do not share a mechanism. This intake was grouped loosely ("built-site output and audit signal"), so say plainly if it is really several independent point defects.
3. Systems view per the operator's message 4: stocks, flows, reinforcing and balancing loops behind these gaps; what to remove or simplify so the class cannot recur, preferring removal over a new check (locks 2a, 3a).
4. Material forks: the decisions the chart must take, each with options, what each option could break or invite later, and your pick with its reason.
5. Pitfalls over the work's lifetime and what removes each, including outside facts (e.g. whether Workers static assets honour `_headers` Cache-Control, what the image generator can output, which PSI audit ids are stable).
6. Proposed split: leaves by root mechanism, each with an observable outcome, and any real dependency between them. Name any operation a leaf brief would call that needs a charting proof (outside API, CLI, provider behaviour).
7. Practitioner questions the chart should answer, and anything surprising.

Cite every claim with path:line, a command and its output, or a source with URL and date. Mark low-confidence items.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work (the intake and the seeds' code are the subject here). Reads name sections and never line ranges.

## Return

Write your map to /home/ivan/Work/infra/tamdoma/framework/issues/chart/site-output-signal/slots/map-D.md, then run:

hc send t1xr "done D: /home/ivan/Work/infra/tamdoma/framework/issues/chart/site-output-signal/slots/map-D.md"
