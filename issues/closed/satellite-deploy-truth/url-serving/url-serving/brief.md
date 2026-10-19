# Brief: url-serving

## What
The satellite callers of the shared Workers assets config writer pass `html_handling: "drop-trailing-slash"`: Pages first deploy and redeploy and shutdown. Pitch and the Workers deploy skill keep their current config. After deploy, a smoke derives the deduplicated canonical, og:url, sitemap and internal page URL set from the real render, requests each with redirects off, and requires a direct 200 and a self-canonical on indexable pages (A,B).

## Why
Pages render as `<path>/index.html` (`.claude/skills/dev-render-satellite/scripts/site-dist.ts:355`) while every emitted URL is slashless (`render-page.ts:463,495,498`, `site-dist.ts:359,906`). The config sets no `html_handling` (`.claude/skills/_shared/libraries/cf-workers-deploy/index.ts:94-114`), so Cloudflare's default answers 307 to the slash form. 181 of 191 indexable URLs redirected on a live network (#193). Deploy liveness checks the home page and follows redirects (`.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts:557`, `subroutines/validation/liveness/index.ts:51`), so nothing saw it.

## Done-criteria
1. The config written for a satellite first deploy, redeploy and shutdown carries `html_handling: "drop-trailing-slash"`. The configs written for pitch and the Workers skill are byte-identical to before.
2. Routing: the charting proof (`proofs`, 2026-10-18 under G6) deployed real renderer output with the shared config writer plus `html_handling: "drop-trailing-slash"` on Wrangler 4.54.0 and saw slashless 200, slash form 307 to slashless, unknown route 404, then deletion and an absence read. The leaf proves locally that the satellite config it writes has the same `assets` fields as that proof's config. No live run in this leaf. (A,B F1; B url-serving final F1)
3. The smoke covers every emitted page URL once (canonical, og:url, sitemap `<loc>`, internal page links), excluding mailto, fragments and asset files by role.
4. An emitted URL answering 3xx, or a page whose canonical is not itself, turns the smoke red with the URL and status (deliberate break: drop the config value).
5. A failing smoke stops every satellite success path from reaching `live` or successful completion: per-site deploy (`deploy-core.ts:557`), network first deploy and redeploy (`finishActivatedDeploy`, `:438`), reconcile and the liveness follow-up (`finishLivenessFollowUp`, `:372`). A saved receipt without URL-smoke evidence is not reused as passing (`:445`). Proven on the existing offline deployment harness with the real smoke and local HTTP answers. Disconnecting the production smoke call turns it red. (A,B F2)
