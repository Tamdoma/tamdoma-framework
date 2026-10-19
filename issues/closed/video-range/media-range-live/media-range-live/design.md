# Design: media-range-live

## Binding decisions, verbatim

### Media delivery
Verbatim from [media-delivery](../../../../chart/video-range/forks/media-delivery.md) `## Taken` and Proof records:

A's pick in autopilot (not an operator answer), 2026-10-18. Sources: [forks-merged](../../../../chart/video-range/slots/forks-merged.md), [forks-rebuttal-B](../../../../chart/video-range/slots/forks-rebuttal-B.md) R1-R3.

- Probe, 2026-10-18T00:05Z, anonymous GET, no mutation: `https://flexadur.withered-silence-050f.workers.dev/images/portfolio-ober.jpg`, a site whose `wrangler.jsonc` has assets only and no `main`. `Range: bytes=0-1023`, `bytes=99999999-`, `bytes=-500` and a cache-busting query all returned 200, the full 377,388 bytes, no Content-Range, no Accept-Ranges, `cf-cache-status: HIT`. Limits: one jpeg, HIT only, deployed config inferred from the local file. With the seed's review-path MP4, the observed review MP4 and presumed assets-only JPEG returned full 200 responses. Routing around the wrapper is not an evidenced fix. A verified assets-only audio/video baseline is part of the held live proof. (A; B R3 wording)
- Q1: a narrow media Worker kept after go-live (O2). One shared range module answers a single satisfiable Range by fetching the asset without Range and streaming only the requested window, never buffering, cancelling after the window. It is used by the review wrapper for non-HTML, by the upload Worker, and by a minimal media entry for plain static sites. Worker-first rules are a fixed list of media extension patterns such as `/*.mp4` and `/*.MP4`, so the Worker runs only for media and pages stay assets-first. (A; B conceded O2 over R2 in R1)
- Prefix cost is bounded by the 25 MiB static asset limit (https://developers.cloudflare.com/workers/platform/limits/, B). Repeated seeks repeat it. (B R1)
- Lock amendment, narrow: every static site gets the kit media entry, the ASSETS binding and the fixed pattern list, with or without media today, so adding a first video later needs no config change. The static review-off assertion (`deploy-core.ts:3108-3119`) accepts exactly that entry and list and halts on anything else. Upload sites add the patterns to their list. (A; B leaf final F1)
- No path inventory for routing: a list of built paths copied into config drifts when a later commit adds media, and Workers Builds deploys the committed config (`deploy-core.ts:2984-2995`, B leaf final F1). The asset router turns each `*` into `.*` anywhere in a rule (`workers-shared/asset-worker/src/utils/rules-engine.ts` `generateGlobOnlyRuleRegExp`, read in miniflare 5.20260926.1-alpha's source map, 2026-10-18), so extension patterns match at any depth. Production acceptance is part of the held live proof. The checker reads audio and video under `public/` at the deployed commit and compares each window with a full GET of the same URL and the committed file. Hashed media imported from elsewhere is routed but not checked, a recorded limit. (A; B leaf review F1, F3)
- Target: satisfiable single-range GETs for shipped audio and video, checked from `public/` at the deployed commit. No media is a recorded empty scope, not a pass. Images, fonts and CSS are out. (A,B)
- Sensor: one shared media-range checker at review deploy (`deploy-core.ts:2544-2555`), bring-up and review-off (`:3028-3032`, `:3210-3222`) and go-live (`:3641-3672`), persisted in the existing evidence types (`libraries/contracts.ts:469,503,583,599`). A failure blocks that phase's success write and reports the live state truthfully. Media does not join HTML liveness (`deploy-core.ts:1021,1038`). (B)
- Split: local leaf media-range transfers now. Held leaf media-range-live: disposable Worker, review on and off, cold and warm, the assets-only audio/video baseline before the handler, acceptance and matching of the extension pattern list, and planted 200-for-Range. Needs a new operator grant (the form-upload grant ended 2026-10-16, `issues/chart/form-uploads/forks/deploy-shape.md:22,26`). Byte delivery is the promised outcome. iOS playback is claimed only if a real device plays and seeks. (A,B)

Rejected: R2 media origin (needs a separate media custom domain, publication, URL and CSP mapping, B conceded). Cache API put-then-match (O3): a cache miss after put still needs the streaming path, so O3 is O2 plus a cache (A; B R2 corrected the workers.dev claim, the rejection stands on this ground). Routing media around the wrapper (no evidence assets honor Range). Buffering the file to slice it (A,B,C).

## Proof records
G3 charting proof, 2026-10-18T06:28Z, operator grant G3 (2026-10-18 "G3 yes"), script `../slots/media-range-probe.ts`:
- Identity: `TAMDOMA_CF_ACCOUNT_ID`, `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN` (framework `.env`), account tamdoma-primary. Wrangler 4.143.1 (the Workers deploy pin). Worker `probe-20261018-mediarange` on workers.dev, compatibility date 2026-10-01. Media: the committed fixture `.claude/hooks/tests/fixtures/mockup-video/delivery/assets/videos/tour/intro-clip-f91f0815.mp4` (624,577 bytes) served at `/media/videos/tour/intro-clip.mp4`, plus two HTML pages.
- Assets-only baseline (no `main`, version 2b5e9f03-f668-4876-9b43-9680b86b4f56): no Range, `bytes=0-1023` twice, `bytes=-500`, `bytes=1000-` and `bytes=99999999-` all answered 200 with the full 624,577 bytes, no Content-Range, no Accept-Ranges, `cf-cache-status: HIT`. Assets ignore Range for MP4.
- Worker first (`main` a marker Worker returning `env.ASSETS.fetch(request)` with an `x-probe-worker` header, `run_worker_first: ["/*.mp4", "/*.MP4"]`, version 8c9de7db-b82b-40e5-861b-b9f9f5d56194): production accepted the list. The nested MP4 carried the marker on every request, and `/` and `/about/` did not. `env.ASSETS.fetch` with a Range header also returned the full 200 with no Content-Range, so the handler must slice the window itself.
- Cleanup: `wrangler delete` exit 0, then authenticated script read 404 code 10007. Nothing retained.
- Limits: a cold MISS was not observed (the readiness HEAD warmed the cache, so every MP4 read was HIT). The marker Worker stands in for the review wrapper and the media entry. The real range handler is not on main yet (media-range is at merge). iOS playback is not tested.
- Consequence: the held leaf media-range-live needs live runs of the merged handler during implementation (review on and off, cold and warm). G3 covered this one charting run only, so the leaf needs a new operator grant for those runs.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Real stages: everything. Real Cloudflare Workers deploys on tamdoma-primary under grant G3b, the merged kit files, the real fixture, the merged checker.
- The script is modeled on the charting probe `issues/chart/video-range/slots/media-range-probe.ts` (pre-absence read, deploy, readiness wait, GETs, finally-block delete and absence read).
- Session estimate: one pass deploys about four versions and sends about 60 requests. The charting probe took about 2 minutes. Worst case is bounded by the readiness wait (24 tries at 5 s per configuration, about 8 minutes). Estimate, not a timeout.
- Deliberate break: run the checker against the assets-only baseline (it must fail there). For criterion 3, removing a pattern from the list must drop the marker from that media path.

## Leaf architecture
Owned surfaces: a new live proof script, its probe entry (delegating to the unchanged kit entry, adding only the marker and fetch-header recording) and its README line under `.claude/skills/dev-cf-workers-deploy/test/live/`, the leaf's implementation report. No product code changes. A product defect found live goes back as a finding for media-range's owner path, not a fix here.

Literal interfaces: Worker name rule `probe-<YYYYMMDD>-mediarange-<n>`, `TAMDOMA_CF_ACCOUNT_ID` and `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN` loaded with `bun --env-file`, Wrangler pin 4.143.1, API `GET /accounts/<id>/workers/scripts/<name>` for absence.

States and their consumers: none persisted. Evidence lives in the report.

Exclusions: iOS device playback, custom domains, R2 media, upload and download storage behavior (the upload config omits R2 and rate-limit bindings).

Dependencies: media-range (the handler, entries, renderers and checker must be on main).

Open for the plan: none.
