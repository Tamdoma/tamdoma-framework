# Implementation report: remote-image-pattern

Serial-solo run (plan.md: every wave held one unit). Base `38985e4ad`, head `3597d40f4`.

## Changed files and reasons

- `kit/pattern-optimized-image-template.astro` (8fb20b7f4) — remote form: absolute-URL `src` emits a literal `<img>`; Shopify CDN URLs (`cdn.shopify.com` host or `/cdn/shop/` path) get `srcset` candidates via `searchParams.set('width', N)` over `[400,800,1200,1600,2048]` and `src` set to the rendered-width rendition; other hosts emit the URL unchanged. Local sources pass explicit `widths` ([400,800,1200,rendered,2x-rendered] capped at source width) so `<Image>` emits `srcset`. Doc comment updated for both forms.
- `libraries/performance-checklist.md` (3597d40f4) — raw remote `<img>` example replaced by the remote form (Shopify + other-host examples).
- `kit/README.md` (3597d40f4) — optimized-image section documents the remote form.
- `test/remote-image/` + `package.json` scripts (0491dd9c6, test-first at planning) — fixture site + `run.js` + `bun.lock`; `test:remote-image` in `framework:verify:rest-b`; `test:remote-image:live` outside verify chains.

## Commands run

- `akrogon run-check --name remote-image-u1 -- node .claude/skills/dev-build-astro/test/remote-image/run.js` on 8fb20b7f4 → 144 PASS, 2 FAIL (the two checklist assertions, expected pre-U2). Log: `implementation/check-remote-image-u1-1792167774167-3489118.log`.
- `akrogon run-check --name remote-image-full -- node ...run.js` on 3597d40f4 → all assertions passed incl. zero-attempt proxy log. Log: `implementation/check-remote-image-full-1792167794113-3490254.log`. Wall time ~1 min.
- `akrogon run-check --name remote-image-live -- env REMOTE_IMAGE_LIVE=1 node ...run.js` on 3597d40f4 → all passed; live record `{"url":"https://cdn.shopify.com/mock-shop-production-media/_seeds/demostore/2b6e548b7deeed36367218be099c91d2366145fdac845fa32455c6ee502cdaea.jpg?width=400","status":200,"contentType":"image/jpeg","measured":"400x400"}`. Log: `implementation/check-remote-image-live-1792167798319-3490570.log`. Wall time ~1 min.
- `akrogon verify` on 3597d40f4 → `verify cheap: 0`, leaf green. Log: `implementation/check-cheap-1792167832840-3491363.log`. Wall time ~1 min.

## Proof results per criterion

| criterion | command | commit | result |
|---|---|---|---|
| 1 Shopify srcset/params/dims/loading/priority | `bun run test:remote-image` | 3597d40f4 | green (check-remote-image-full) |
| 2 non-CDN bare src | same | 3597d40f4 | green |
| 3 real rendition request | `bun run test:remote-image:live` | 3597d40f4 | green; 200 image/jpeg 400x400 recorded above |
| 4 local candidates | `bun run test:remote-image` | 3597d40f4 | green; baseline evidence at planning showed one size |
| 5 no build requests | same (proxy log assertion) | 3597d40f4 | green, zero CONNECT/REQ entries |
| 6 checklist example | same (doc assertions) | 3597d40f4 | green |

## Refresh

Fetch + rebase ran before units and before verify; no upstream movement (base unchanged at 38985e4ad).

## Limitations / unverified

- Remote form detects Shopify by host/path only; a non-Shopify site serving `/cdn/shop/…` paths would get width params it may ignore. Accepted per design (no provider registry).
- Live request uses the proven mock.shop demo-store CDN URL, not a merchant `/s/files/` or `/cdn/shop/` path — same anonymous identity as the charting proof.
- Local `widths` adds 2x-rendered candidates; very small sources emit only the widths ≤ source width.
