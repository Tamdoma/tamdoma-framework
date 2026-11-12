# Rebuttal, chart link-final-url, slot D

Read 2026-11-12: map-merged.md only, plus the source lines named below.

## Fork final-url-rule

- R1, tag misstates my position on the website record. I did not propose "the path the host serves each built file at". I proposed the pathname `fileUrl(rel, policy)` already gives, from `dist/.build-origin.json` (my K1 O1).
  - The merged wording writes Cloudflare's default `html_handling` table into a new set builder. That is a slash rule in code, against the line "no slash rule written anywhere", and it is a second record beside the one canonicals and sitemap `<loc>` use (`verify-sitemap.js` and the layout both go through the policy). Signpost 7a wants one.
  - The builder already exists: `dev-build-astro/scripts/verify-href-gate.js` `builtRouteKeys` calls `fileUrl`. The change is to stop folding its result through `routeKey`. Cost is one set builder (satellite), not two.
  - Under the kit shape (`never`+`file`) both readings give the same set (O1: `/about` 200), so the gate result does not differ today. They differ for `directory`+`never`, where `fileUrl` gives `/x` and the host serves `/x/`. That gap is what my K6 closes, so K6 is the follow-up that makes the record and host agree, not only "recorded".
  - Evidence: tier 2 source, `_shared/libraries/file-route/index.js` `fileUrl` and `verify-href-gate.js` `builtRouteKeys`, read 2026-11-12.
- R2, O3 contradicts the claim that the website host is "default `auto-trailing-slash`". `www.marcepsteincosmeticmd.com/contact/` answered 308. Workers static assets answer 307 in every mode (O1, and the Cloudflare html-handling page: all redirects 307, tier 1, read 2026-11-12). So that live site is not served by Workers static assets with the default. My guess is Cloudflare Pages, not verified.
  - Effect: the website lane has more than one host rule in the field. A gate that codes one host's table is wrong for the others. A gate that uses the build record is right for any host that serves the canonical form. This supports R1.
  - The conclusion in the Observations section stands either way: slashed links redirect on live website hosts.
- Otherwise no disagreement with option a over b.

## Fork satellite-body-links

- No disagreement. I hold a.

## Fork website-links

- R3, I withdraw my own "Existing sites" pick as written, on A's O2. I said the repair "edits content and nav JSON" and to check `migrate-to-baseline.js` as the forward path. I checked: the script has no href handling (grep `href` in `dev-build-astro/scripts/migrate-to-baseline.js` returns nothing, tier 2, 2026-11-12), and the kit README "Existing-site canonical repair" covers only the head tags and the build-origin record.
  - O2 shows 597 slashed hrefs in one site and the same in most consumers. With the stricter gate, the next build of nearly every existing website halts with hundreds of findings and no existing path forward. That is the late halt without a way forward signpost 7a rules out.
  - Correction: the website leaf must ship the forward step with the gate. Each finding already names the href and its exact final route, so the repair is a deterministic rewrite of the source data files (content and nav JSON), run by the existing-site setup path B names. Slash-form findings are safe to rewrite mechanically. Redirect-source findings change where a link points, so they stay a listed finding for the agent.
  - This is one more part. I see no way to remove the mask on existing sites without it, short of leaving the mask.
- R4, pitfall list is satellite-only on absolute self-links. On websites `verify-href-gate.js` `hrefTarget` skips any href whose host differs from the policy host (`url.host !== host`). O3 shows a live site on `www.`. An absolute link to the apex, or `http://`, is skipped by the gate and redirects live. Add it as a website pitfall: either treat apex and `www.` of the policy host as internal, or state it as a limit beside splats. Tier 2 source, read 2026-11-12.
- Same-host source redirecting to an external host: no disagreement with my tag (fail, naming the external URL). O1 `/go` 302 confirms it is a redirected internal link.
- A 200 rule source is final: no disagreement.

## Split

- No disagreement with two parallel leaves. With R1, B's shared-policy leaf has nothing left to build for the gate. R3 adds work inside the website leaf, not a new leaf.
- C's separate audit-unmask leaf: not needed. The strip removal is safe only once assembly refuses non-exact links, so it belongs in the same satellite leaf.

## Overlap, Kept

- No disagreement.
