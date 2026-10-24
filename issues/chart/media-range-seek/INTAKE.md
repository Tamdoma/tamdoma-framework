# Intake: media-range-seek

## Scope

dev-cf-workers-deploy kit/media-range.mjs range serving regression after the video-range chart.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#311
- Operator: 2026-10-19 autopilot switch-on (door pane wA:pMT)

## Source: Tamdoma/tamdoma-framework#311

# dev-cf-workers-deploy media range worker returns empty 206 or 502 for ranges past the start of a media file

Source: Tamdoma/tamdoma-framework#311
URL: https://github.com/Tamdoma/tamdoma-framework/issues/311

Unverified intake.

## Observation
The media byte-range worker rendered from `dev-cf-workers-deploy/kit/media-range.mjs` (served as `media-worker.mjs` on static deploys) fails any `Range` request whose start lies beyond the first streamed chunk of the asset. The response is a `206` with a 0-byte body or a `502`. `wrangler dev` logs: "The Workers runtime canceled this request because it detected that your Worker's code had hung and would never generate a response."

Ranges that start inside the first chunk (`bytes=0-`, `bytes=1-`) return the correct bytes.

On a deployed site this stopped a Bricks lazy background video (`.mov`) from ever loading in the browser, and media seeking fails for `.mp4` files on the same Worker.

## Location
`.claude/skills/dev-cf-workers-deploy/kit/media-range.mjs`, `windowStream()` / `serveMediaRange()`; static-profile deploys (`prep` renders `media-worker.mjs`, media patterns routed worker-first). Observed on the `newbeautycompany` Worker (workers.dev) and locally under `wrangler dev` 4.143.1.

## Reproduction
Every time, for any media file larger than one stream chunk:

```bash
curl -s -o /dev/null -w '%{http_code} %{size_download}\n' -H 'Range: bytes=5000000-' https://<worker>.workers.dev/<path>/video.mp4        # 206 0 or 502
curl -s -o /dev/null -w '%{http_code} %{size_download}\n' -H 'Range: bytes=5000000-5000999' https://<worker>.workers.dev/<path>/video.mp4 # 206 0
curl -s -o /dev/null -w '%{http_code} %{size_download}\n' -H 'Range: bytes=-1000' https://<worker>.workers.dev/<path>/video.mp4           # 206 0
curl -s -o /dev/null -w '%{http_code} %{size_download}\n' -H 'Range: bytes=1-' https://<worker>.workers.dev/<path>/video.mp4             # 206 full length minus 1 (works)
```

The `bring_up` media verification probes only `bytes=1-`, so it passes while mid-file and suffix ranges fail.

## Expected behavior
Any satisfiable range (mid-file, end-of-file, suffix) returns `206` with exactly the requested bytes, as the origin WordPress host does for the same files, so browsers can load moov-at-end videos and seek.

## Urgency
High for any site with video or audio on the static profile: such media can fail to load or seek in production while deploy verification reports success. Workaround: a locally patched `media-range.mjs` (kit and site copy kept byte-equal), which the next framework update will flag as a local edit.

## Source: operator 2026-10-19 autopilot

d3 yes | d4 check first | For all the rest, tell me exactly what you need, so I can turn on autopilot mode after I give you what you need.

d1 - yes, slot B (already active pane here in your tab in herdr) | d2 - your order | d5 - skip | 2 - you have it in .env, email = ijuras@gmail.com, formspark = what do you need from formspark, exactly? | botpoison = It's in .env | client stuck = i don't know, test | project stuck = none, I don't think but find out | 3 |

d6 yes | d7 drop | autopilot on

"your order" refers to A's proposed order: C1 (#306-309), C4 (#303, #305), C2 (#302, #304), C6 (#311), C5 (#300), C9 (#299), C7 (#301), C8 (#312), C3 (#310), C10 (#296). Consultant B resolved by A to pane wA:pMS (codex), the active consultant pane in A's tab used as B in earlier charts.

## Agent findings

- Shared opening map (A,B): cause at `.claude/skills/dev-cf-workers-deploy/kit/media-range.mjs:71`, `pull` returns after a pre-window chunk without enqueuing; smallest streaming repair, no whole-file buffering. [map-merged](../satellite-audit-blockers/slots/map-merged.md) `## C6 media-range-seek`, B rebuttal: no disagreement.
- Reproduced locally 2026-10-19 (A): Miniflare with a 3,145,851-byte asset hangs on `bytes=1500000-1500999`, `bytes=-1000` and `bytes=2000000-` with the intake's workerd text; a looping `pull` serves all exactly. Details in [range-check](forks/range-check.md).
- Deploy check probes only `bytes=1-` (`scripts/deploy-core.ts:1392`).
