# Intake: satellite-build-blockers

## Scope

Destination repo framework. A satellite network build or update cycle does not halt on a wrong verdict: update-cycle draws match the recorded plan, the Maps read starts its browser headed, and a working dilutor source is not reported dead. Grouped by A under full autopilot (split by root mechanism, signpost 7a). Seeds #686 #689 #695.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#686
- GitHub: Tamdoma/tamdoma-framework#689
- GitHub: Tamdoma/tamdoma-framework#695
- Operator: door t1xr 2026-11-18T17:46:05Z, message below

## Source: operator door t1xr 2026-11-18T17:46:05Z

chart all, full autopilot. Don't chart these ones, we'll chart them manually: [Image #3]. These are very important, so we have to go through those together later because I want to be involved in this process. These are the ones that are for fixing the information architecture and wireframing process that we built just recently, yesterday, and in the last seven days.

[Image #3, transcribed by A:]
Framework issues filed today:
- #694: IA v4 output drops the Page Summary and Template Registry, and page-plan.yaml has no TYPE or pageType.
- #696: page keywords keep "near me", hubs get no wider area, and geo service pages have no keyword rule.
- #697: the region is picked by volume alone, and regions that name an office city are refused.
- #703: no service-in-geo-area or commercial pages are planned, and the added ones fail the page plan check.
- #704: the page plan check refuses a homepage that is also the main office's landing page.
- #707: titles and H1s ignore the IA keyword (filed just now).

Context: the operator was answering A's offer "Do you want me to chart #685 to #704? Reply `chart all`, or name the issues to start with. Add `autopilot` if I should run it without asking."

## Source: Tamdoma/tamdoma-framework#686

# Update-cycle plan halts PLAN_DRIFT on a snapshot-covered site: update mode excludes every peer's page records (not just earlier sites') before the redraw, so seeded comparison picks shift off the deployed sitemap

Source: Tamdoma/tamdoma-framework#686
URL: https://github.com/Tamdoma/tamdoma-framework/issues/686

Origin repo: MDConsultingNY/new-beauty-company-aesthetics

Unverified intake.

## Observation

After #631, `network-plan.ts --preview` on a live network with one open update cycle (site-8, a `dilutor_refreshes` idea) halts:

```
HALT: PLAN_DRIFT: site-8: 03-ia/sitemap.json: pulsed-dye-laser-compared-ipl: page entry changed or missing
```

Site-8's recorded `03-ia/sitemap.json` equals its deployed snapshot copy, and its page records in `00-network/pools/page-records.json` are unchanged. The update run still redraws both of site-8's `comparison` pages differently:

- recorded and deployed: `pulsed-dye-laser-compared-ipl` (Rosacea comparisons), `ipl-hair-versus-ipl-skin` (Photofacial comparisons)
- update-run draw: `lip-fillers-against-surgical-augmentation` (Lip filler comparisons), `ipl-against-bbl-photofacial-technology` (Photofacial comparisons)

The drift guard then refuses correctly, so the cycle can never plan.

Calling `previewSiteDraws` (release 43ed1b67) on the same artifacts and ledger seed:

- without the cycle (all 15 sites drawn in config order), site-8 draws the recorded pages: `pulsed-dye-laser-compared-ipl ipl-hair-versus-ipl-skin`
- with the cycle (update mode, site-8 affected, 14 peers), site-8 draws `lip-fillers-against-surgical-augmentation ipl-against-bbl-photofacial-technology`

The plan-time code (9bdb366c2) without the cycle also reproduces the recorded pages, so the generator and seed are stable. Only the update-mode inputs differ.

## Location

- `.claude/skills/_shared/scripts/site-draws.ts` around lines 863-866: in update mode `excludedRecordIds` is seeded from every peer's `recordIds` before any affected site draws.
- That set is passed as `excluded_record_ids` (around line 1138) to `generateSitemap`.
- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` around lines 593-600 drops excluded records from `recordPool` before `jointSelection` draws `topn_list`/`comparison` by seeded index.
- The halt is raised by `checkDrift` in `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`.

## Reproduction

1. Plan and deploy a network where sites later in config order than the affected site hold `topn_list`/`comparison` records (here site-9 holds 8 and site-10 holds 6).
2. Open an update cycle containing only an earlier site, for example via `run-drip-cadence.ts --apply` with one `dilutor_refreshes` idea.
3. Run `bun .claude/skills/arch-plan-satellite-network/scripts/network-plan.ts --config <config> --control-root <control_root> --artifact-root <artifact_root> --preview`.

It fails every time on these inputs.

## Expected behavior

A snapshot-covered affected site redraws exactly its recorded sitemap, as the kept persona and snapshot titles already do, so a dilutor-only cycle plans with no drift.

## Urgency

Any update cycle on a site that is not last in config order can halt `PLAN_DRIFT` whenever later sites hold records from the same pools. This blocks the #624 deployed-dilutor-swap path and the publish-cadence path for those sites. Here it blocks replacing one challenged dilutor on a live network that is waiting to redeploy. No workaround is known.

## Suspected cause

Agent view: at plan time each site's record pool excluded only the records of sites drawn before it in config order. Update mode excludes every peer's records, including those of later sites, before the affected site draws. The filtered pool is smaller, so the seeded `jointSelection` indices land on different records. `generate-sitemap.ts` already notes this effect for URL slugs ("a filtered pool shifts every index and moves sitemaps"), and handles slugs by drawing first and replacing held picks. The record pool still filters before the draw. The snapshot-carry in `site-draws.ts` (around lines 1185-1197) keeps recorded titles but not recorded record picks.

Files read: `site-draws.ts` (`previewSiteDraws`, update-mode peer exclusions, the `generateSitemap` call, snapshot title carry), `generate-sitemap.ts` (record pool filter and joint selection), `network-plan.ts` (`checkDrift`), the network's 15 `03-ia/sitemap.json` files and `pools/page-records.json`. These are the release copies installed in the consumer, not the framework source.

Not inspected: whether the QA question, topic or geo-scope exclusions have the same prefix-vs-all mismatch for `local_qa` sites (by inspection they are seeded from all peers the same way), and the update-mode test fixtures.

Related reports: #631 (fixed; this halt appears right after it), #624 (fixed; its swap path opens the same kind of cycle), #462 (closed; introduced the cross-site exclusions). Searched Tamdoma/tamdoma-framework, all states, limit 10, for "PLAN_DRIFT", "excluded_record_ids" and "update run redraw sitemap snapshot". None cover it.

## Source: Tamdoma/tamdoma-framework#689

# arch-discover-providers Maps read halts PROVIDER_MAPS_READ_FAILED browser_already_running because a pre-launch `blepsis list_tabs` check starts a headless browser itself (twice in one network)

Source: Tamdoma/tamdoma-framework#689
URL: https://github.com/Tamdoma/tamdoma-framework/issues/689

Origin repo: MDConsultingNY/drc360

Unverified intake.

## Observation

Two consecutive `network-research` runs of `arch-discover-providers` for a 10-site satellite network halted before any Maps read:

```
HALT: PROVIDER_MAPS_READ_FAILED: provider DrC 360, city New Providence, operation blepsis launch --headed, error browser_already_running (mode: headless, open pages: 1, port 43581)
```

In both runs the fork first ran `blepsis list_tabs` to check for a running browser. That command started a headless blepsis browser itself. The second run's report gave the pid, with a start time in the same second as the `list_tabs` log event. `blepsis launch --headed` was then refused. The fork's `blepsis quit` was denied by the permission classifier, and the subroutine also says to never quit a browser the invocation did not launch, so the run could only halt. The operator closed the browser (`blepsis quit`: "Closed the blepsis browser (1 pages)") and reran. The second rerun failed the same way. The third run passed only because its handoff objective said in plain words that `blepsis launch --headed` must be the first blepsis command.

## Location

`arch-discover-providers`, route `default`, subroutine `.claude/skills/arch-discover-providers/subroutines/discovery/search-providers.md` (headed Maps read), and the `connectors/browser-automation` op surface listed in `.claude/docs/browser-default.md`.

## Reproduction

1. With no blepsis browser running, dispatch `arch-discover-providers` where provider observations need Maps reads.
2. The worker runs a blepsis status op (`list_tabs`) before `blepsis launch --headed`.
3. The launch fails with `browser_already_running (mode: headless)`, and the run halts `PROVIDER_MAPS_READ_FAILED`.

Frequency: 2 of 2 runs without the extra handoff instruction, 0 of 1 with it.

## Expected behavior

A status check should not start a browser, or the Maps-read step should make the headed launch the first browser op so a self-started headless browser can't block it.

## Urgency

Medium. Each failed run cost 80K to 200K tokens and a manual `blepsis quit`. The workaround is to close the stray browser and add "make `blepsis launch --headed` the first blepsis command; run no list_tabs/status before it" to the handoff objective.

## Suspected cause

Main condition: running a blepsis op such as `list_tabs` with no browser up appears to launch a default headless browser. That is inferred from the pid start time matching the op, and blepsis source was not inspected. Contributing conditions: `search-providers.md` requires `blepsis launch --headed` but doesn't say it must come before any other blepsis op. It halts on `browser_already_running` and forbids quitting a browser this invocation didn't launch, so a browser the worker started by accident through a status op can't be recovered inside the run.
Whose view: agent, from the two fork reports.
Files read: `.claude/skills/arch-discover-providers/subroutines/discovery/search-providers.md` (Maps-read launch paragraph), `.claude/skills/arch-discover-providers/kit/quickref.md`, `.claude/docs/browser-default.md` (op surface) in the consumer checkout at framework release 9c8aae0f4eb315335b450774c6af05394271887b. These are installed consumer copies, not the destination source.
Not inspected: blepsis source (`Tamdoma/blepsis`), which would confirm or disprove that `list_tabs` auto-launches. If it doesn't, the cause lies elsewhere in the fork's first ops.
Related reports: Tamdoma/tamdoma-framework#191 (closed) is about browser-path-policy blocking the blepsis install, which is a different failure. None found for this one. Searched: repo Tamdoma/tamdoma-framework, queries "list_tabs headless", "browser_already_running", "PROVIDER_MAPS_READ_FAILED", "blepsis headless headed", "blepsis list_tabs", "Maps read headed", "browser already running headless", state all, limit 5, plus the filing account's reports since 2026-11-16.

## Source: Tamdoma/tamdoma-framework#695

# Dilutor liveness probe reports a working site as dead (HTTP 500) because the request carries only Bun's default Accept: */*

Source: Tamdoma/tamdoma-framework#695
URL: https://github.com/Tamdoma/tamdoma-framework/issues/695

Origin repo: MDConsultingNY/drc360

Unverified intake.

## Observation

During a satellite-network-v2 `network-build`, the per-site audit's `check-dilutor-liveness` halted `DILUTOR_LIVENESS_FAILED` on one dilutor URL, a professional association's homepage. It reported HTTP 500 on both attempts. Two other sites in the network cite the same URL, and their audits passed earlier in the same run. The page loads normally in a browser and with curl (200).

The probe reproduces with Bun 1.4.4 `fetch` and `redirect: 'manual'`:
- no headers: 500
- `User-Agent: Mozilla/5.0` only: 500
- `Accept: text/html` only: 200
- `User-Agent: Mozilla/5.0` and `Accept: text/html`: 200

## Location

`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`, `fetchDilutorOnce` (dilutor liveness check). This check runs in the `dev-render-satellite` network-build pre-pass and in the per-site audit. The sourcing probe `.claude/skills/arch-discover-providers/scripts/probe-source.ts` uses the same default-header fetch.

## Reproduction

1. Cite a URL whose server returns 5xx for `Accept: */*` in a site's `04-content/dilutors.json`.
2. Run network-build or the per-site audit.
3. The check reports the URL `dead` with `status-500` and the build halts.

Frequency: every probe of that URL in this session. The URL also returned 200 in an earlier audit in the same run, so its server may answer inconsistently.

## Expected behavior

A URL that serves its page to ordinary HTML clients is reported live.

## Urgency

The network build is blocked for every site citing the URL. The documented route is a predeploy dilutor swap plus `--at content-review` re-entry, which replaces a working source. Workaround applied locally: add `Accept: 'text/html,application/xhtml+xml,*/*;q=0.8'` to both `fetchDilutorOnce` and `probe-source.ts`, so the two probes keep identical header sets and neither uses a browser user agent. With that change, `dilutor-liveness.test.ts`, `dilutor-probe-identity.test.ts` and the probe-source tests pass (19 of 19), and `bun run hooks:typecheck` is clean.

## Suspected cause

The probe sends Bun's default request headers, which include `Accept: */*`. Some servers return 500 for that Accept value and 200 for an HTML Accept, so a working page counts as dead (5xx maps to `dead` in `dilutorOutcome` after one retry). A contributing condition is that `dilutor-probe-identity.test.ts` pins both probes to the runtime-default identity, so any header added to the audit probe must also be added to `probe-source.ts`.
Whose view: agent, from the probes above and reading the code.
Files read: `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (`fetchDilutorOnce`, `dilutorRetryable`, `dilutorOutcome`, `checkDilutorLiveness`), `.claude/skills/arch-discover-providers/scripts/probe-source.ts`, `.claude/skills/test-audit-satellite-network/test/dilutor-probe-identity.test.ts`, `.claude/skills/test-audit-satellite-network/subroutines/validation/check-dilutor-liveness.md`, `.claude/skills/dev-render-satellite/scripts/render-sites.ts` (pre-pass). These are installed copies in the consumer repo, not the destination source.
Not inspected: whether the server's 500 also depends on source IP or time. A 500 for an HTML Accept from the same host would disprove the Accept cause.
Related reports: Tamdoma/tamdoma-framework#313 (dilutor liveness vs sourcing probe header mismatch, caused by a fake browser user agent giving 403s; it led to the shared runtime-default identity; a different mechanism, closed). Tamdoma/tamdoma-framework#362 and #624 (no repair route for a dilutor that stops responding; different defect, closed). Searched Tamdoma/tamdoma-framework, all states, queries "dilutor liveness" (limit 10) and "probe Accept header" (limit 10), plus my reports created since 2026-11-16 (limit 20).

## Agent findings

Map by A, B, C, D, E at framework fbc38bcc00 and blepsis 324776f, 2026-11-18 (slots/map-*.md, merged in slots/map-merged.md). All three reports reproduce at head.

- #686: update mode excludes all peers' record ids and QA slugs before any draw (`site-draws.ts:863-874`), and the generator filters pools before seeded draws (`generate-sitemap.ts:585-600`), so a covered site's picks move and checkDrift halts. The QA half is real too, and geo scopes move even with topic ownership bound. Fork: forks/update-draw-replay.md.
- #689: a blepsis command with no running browser launches one headless (`blepsis:scripts/cdp-core.mjs:464-528,737`). This is intended and tested. The framework connector doc teaches `list_tabs` first and claims no auto-spawn (`browser-automation.md:223`), which is false. Fork: forks/headed-launch-order.md.
- #695: both probes fetch with Bun's default `Accept: */*` (`audit-core.ts:1143`, `probe-source.ts:25`). A loopback server rejecting non-HTML Accept reproduces `DILUTOR_LIVENESS_FAILED dead status-500`. The real host is not reproduced because the report names no URL. Fork: forks/probe-accept-header.md.
- No shared code root. Three standalone framework issues.
