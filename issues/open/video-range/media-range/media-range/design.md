# Design: media-range

## Binding decisions, verbatim

### Media delivery
Verbatim from [media-delivery](../../../../chart/video-range/forks/media-delivery.md) `## Taken`:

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

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Real stage: the production kit module and renderers run in the existing Miniflare boot with a real MP4 file. Miniflare's local assets may answer Range on their own, so a controlled full-200 stub proves the module's own windowing (criterion 3). Edge behavior is the held leaf's proof.
- Routing needs no inventory. The checker's list is `public/` at the deployed commit, so an absent local build never becomes `media: none`. Hashed media imported from elsewhere is routed but not checked, a recorded limit. (A; B F1)
- The checker's local good and bad cases are a local server, labelled synthetic. Its real good case is the held deployed run.
- Existing harness: `bun run test:cf-workers-deploy` (`package.json:51`).

## Leaf architecture
Owned surfaces: `.claude/skills/dev-cf-workers-deploy/kit/media-range.mjs` (new), `.claude/skills/dev-cf-workers-deploy/kit/media-worker.mjs` (new), `.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs`, `.claude/skills/dev-cf-workers-deploy/kit/upload-worker.mjs`, `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (pattern constant, checker media list, installers, commit lists, renderers, review-off assertions, kit-byte checks, checker calls at the four phases), `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`, `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts`, `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json`, `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json`, `.claude/skills/dev-cf-workers-deploy/kit/quickref.md`, the skill's tests.

Literal interfaces: HTTP `Range`, `Content-Range`, `Accept-Ranges`, `If-Range`, status 206 and 416, Wrangler `main`, `assets.binding`, `assets.run_worker_first` as a glob pattern list.

States and their consumers: evidence `media` results are read by deploy completion. `media: none` is a valid recorded state, not a pass of a check that did not run.

Exclusions: R2 media origin, Cache API, codec and autoplay policy, CSP writer ownership (workers-deploy-run), #270, EmDash Workers.

Dependencies: none. The upload capability exists on main.

Open for the plan: the extension list (at least mp4, webm, mov, m4v, mp3, m4a, ogg, wav, lower and upper case), the checker's halt code name, the evidence key names.
