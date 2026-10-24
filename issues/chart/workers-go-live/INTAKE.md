# Intake: workers-go-live

## Scope

Destination: Bring-up completes when one sitemap root redirects to the other, and go-live on a remotely built site verifies its served CSP and records completed_at, live_commit_sha and evidence, with every missing precondition shown before the domain is attached. Grouped by shared outcome in the autopilot split of #336, #342-#356 (A's pick, see [handback-offer-withdrawn](../handback-offer-withdrawn/CHART.md) Autopilot).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#351
- GitHub: Tamdoma/tamdoma-framework#352
- Operator: 2026-10-21 door pane wA:pMT

## Source: operator 2026-10-21 wA:pMT

Start the new autopilot for all issues. watch-framework tab is the watcher. Consult with both consultants.

## Source: Tamdoma/tamdoma-framework#351

# dev-cf-workers-deploy bring-up halts SITEMAP_MULTIPLE_ARTIFACTS when /sitemap-index.xml 301-redirects to /sitemap.xml, so config_sync_smoke is never recorded and confirmed go_live halts CONFIG_SYNC_SMOKE_REQUIRED

Source: Tamdoma/tamdoma-framework#351
URL: https://github.com/Tamdoma/tamdoma-framework/issues/351

Origin repo: MDConsultingNY/see-beyond

Unverified intake.

## Observation

Non-dry-run `bring_up` halted `SITEMAP_MULTIPLE_ARTIFACTS` at `validation/sitemap-host` after workers.dev liveness passed. The site serves one sitemap: `/sitemap.xml` returns 200 `application/xml` with one `urlset`, and `/sitemap-index.xml` returns 301 `Location: /sitemap.xml` (from `public/_redirects`: `/sitemap-index.xml /sitemap.xml 301`). Because the run halted before `persistConfigSyncSmoke`, `go_live.config_sync_smoke` was never written to `deploy.yaml`.

Two weeks later the `go_live` dry run passed clean. The confirmed `go_live` (`confirm_cutover: true`) then halted `CONFIG_SYNC_SMOKE_REQUIRED` at `validation/preflight`, inside the planned cutover window.

## Location

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
  - `fetchSitemapResource` (line 1179)
  - `classifySitemapRoots` (line ~1230)
  - `verifyDeployedSitemap` (line 1309, called from bring-up at line 3255)
  - `assertConfigSyncSmokeSettled` (line ~1065)
- Routes: `bring_up`, then `go_live`.
- Framework release 2b0ad8e45, Linux.

## Reproduction

1. Use an Astro site with `/sitemap-index.xml /sitemap.xml 301` in `public/_redirects`.
2. Run non-dry-run `bring_up`. It halts `SITEMAP_MULTIPLE_ARTIFACTS`. Seen in run `bring-up-1791287009539-234639` (2026-10-06).
3. Run `go_live` with `dry_run: true`. It passes.
4. Run `go_live` with `dry_run: false, confirm_cutover: true`. It halts `CONFIG_SYNC_SMOKE_REQUIRED`. Seen in run `go-live-1792584855411-1214548` (2026-10-21).

This is deterministic for any site that aliases one sitemap root to the other.

## Expected behavior

- Bring-up treats a sitemap root that redirects to the other root as one served sitemap, completes, and records `go_live.config_sync_smoke`.
- The `go_live` dry run shows a missing `config_sync_smoke` as a blocker, so the operator learns about it before the real cutover.

## Urgency

High for sites that alias their sitemap roots. It blocks the confirmed domain cutover at go-live time, and the dry run gives no warning.

Workaround: the operator hand-records `go_live.config_sync_smoke` in `deploy.yaml` (`durability_model`, `workers_dev_post_go_live`, `smoke_target`, `observed_at`) from a fresh workers.dev liveness GET, then reruns `go_live`.

## Suspected cause

- **Main condition:** `fetchSitemapResource` (deploy-core.ts:1183) calls `fetch(url, { signal })` with no `redirect` option, so the default `follow` applies. `/sitemap-index.xml` resolves to the flat sitemap and reads as 200. `classifySitemapRoots` sees flat 200 and index 200 and halts `SITEMAP_MULTIPLE_ARTIFACTS`. It has no alias case. By contrast, `checkLiveness` (line 1119) uses `redirect: "manual"`.
- **Contributing condition:** `assertConfigSyncSmokeSettled` returns early when `dryRun` is true, so the dry run never surfaces the missing smoke.
- **Whose view:** both reporter and agent.
- **Files read:** `deploy-core.ts` lines 1065–1075, 1100–1135, 1179–1245, 1309–1314, 3255. Also `libraries/contracts.ts` (the `config_sync_smoke` shape) and `SKILL.md` invariants (smoke is recorded only by non-dry-run `bring_up`). These are vendored copies in the consumer repo at release 2b0ad8e45, not the upstream source.
- **Not inspected:** the upstream source at HEAD, which may already differ. Also not checked: whether a manual-redirect fetch would need extra handling for relative `Location` values.
- **Related reports:** Tamdoma/tamdoma-framework#102 is a different sitemap halt (all-noindex sites with no sitemap) on the same check. #270 is related to all-noindex detection, a different defect. Searched Tamdoma/tamdoma-framework, all states: `--author @me created:>=2026-10-19` (limit 20) and `"sitemap bring-up"` (limit 10). Earlier searches for `SITEMAP_MULTIPLE_ARTIFACTS`, `config_sync_smoke` and `sitemap-index.xml` found no covering report.

## Source: Tamdoma/tamdoma-framework#352

# dev-cf-workers-deploy go_live halts GO_LIVE_CSP_IDENTITY_MISSING after the domain is attached on an EmDash site built by Cloudflare Workers Builds, so completed_at, live_commit_sha and go-live evidence are never written

Source: Tamdoma/tamdoma-framework#352
URL: https://github.com/Tamdoma/tamdoma-framework/issues/352

Origin repo: MDConsultingNY/see-beyond

Unverified intake.

## Observation

A confirmed `go_live` (`confirm_cutover: true`) for an EmDash site (`worker.runtime: emdash`) ran the Workers Build (succeeded), attached the custom domain and passed custom-domain readiness. It then halted:

```
DeployHalt: GO_LIVE_CSP_IDENTITY_MISSING: published build identity is absent or malformed
phase: "phases/go-live"
context: { identity_path: "<repo>/website/.build-published.json" }
  at deploy-core.ts:3629 (readPublishedCspHeader)
  at deploy-core.ts:3897
```

The site was already live on the new Worker when the halt fired. The halt code is not restored by `shouldRestoreAfter`, so the domain stayed attached (correct for visitors). Everything after line 3897 was skipped: `verifyServedCsp`, the upload probe, the `writeYamlAtomic` that sets `go_live.completed_at`, `live_commit_sha` and `live_commit_at`, and `writeGoLiveEvidence`. Only `workers-deploy-error.json` was written to the go-live log folder. `deploy.yaml` kept the previous site's `live_commit_sha`.

A manual comparison found the served header identical to the policy declared in `public/_headers` (served as `Content-Security-Policy-Report-Only`).

## Location

`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`, `readPublishedCspHeader` (~3622) called from the go-live phase (~3897). Framework commit of deploy-core.ts: 1518fe4da. Run id `go-live-1792585977265-1241563`, 2026-10-21T12:34:50Z, Linux, Bun 1.4.3.

## Reproduction

1. EmDash site whose production build runs in Cloudflare Workers Builds (`builds.provisioned: true`, `worker.runtime: emdash`), with no local build in the project root.
2. Run `run-go-live.ts` with `deploy_action: go_live`, `confirm_cutover: true`.
3. Build succeeds, domain attaches, readiness passes, then halt `GO_LIVE_CSP_IDENTITY_MISSING`.

Seen once, deterministic given the missing file.

## Expected behavior

Go-live for a Cloudflare-built site finishes its post-cutover steps: verifies the served CSP against an expected policy that exists for remote builds, and records `completed_at`, `live_commit_sha` and the go-live evidence. Missing preconditions should surface before the domain is attached (in the dry run or preflight), not after cutover.

## Urgency

Medium. Visitors are unaffected because the cutover itself succeeds. The operator loses the CSP verification and the go-live record, and must hand-record `go_live.completed_at`, `live_commit_sha` and `live_commit_at` in deploy.yaml and compare the CSP by hand. Workaround: that manual record plus a manual header compare against `public/_headers`.

## Suspected cause

Agent view. Supported hypothesis: `readPublishedCspHeader` reads `<project_root>/.build-published.json`, a file produced only by a local build (`dev-build-astro/kit/pattern-build-origin.cjs`, `dev-build-astro/scripts/lib/dist-dir.js`, read through `.claude/hooks/infrastructure/published-build.ts`). An EmDash site built remotely by Workers Builds never produces that file in the operator's checkout, so the check cannot pass for that deploy shape. Contributing condition: the read happens after `assertReadyCustomDomain`, so the halt lands after the irreversible cutover step, and `GO_LIVE_CSP_IDENTITY_MISSING` is not in `shouldRestoreAfter`, leaving the run half-recorded. The dry run did not report this gap.

Files read: deploy-core.ts 3609-3640 and 3895-3940, the `.build-published.json` writer list via grep in dev-build-astro and dev-build-emdash. Installed copies in the consumer repo, synced from this framework.

Not inspected: whether the dry-run path reaches `readPublishedCspHeader`, and whether any EmDash flow is meant to write `.build-published.json` from the remote build. A remote-build path that writes the file into the checkout would disprove the hypothesis.

Related reports: Tamdoma/tamdoma-framework#351 (same go-live run sequence, different defect: sitemap smoke halt before cutover). Searched Tamdoma/tamdoma-framework, all states, "build-published CSP identity" and "GO_LIVE_CSP_IDENTITY_MISSING", limit 8, plus own reports since 2026-10-19: no other match.

## Agent findings

Opening map (A, B, C, 2026-10-21, main bdf91be0b): every suspected cause holds at main; details in [handback-offer-withdrawn/slots/map-merged.md](../handback-offer-withdrawn/slots/map-merged.md).
