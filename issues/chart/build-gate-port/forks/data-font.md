# `data:` embed sources

## Question

Q1 · Buffalo's embed note `website/csp-embed-elfsight-fonts.json` is `{"source": "data:", "kind": "font"}`. After embed discovery lands, `urlOrigin` rejects `data:` and every compile of that site exits 1. Does csp-embed-notes accept `data:`, and for which kinds?

### Carries

- Seed decision #810 (forks/seed-810.md); signposts 2a, 6a (forks/signposts.md).
- Map: issues/chart/parked-needs/slots/map-merged.md M2; map-rebuttal-B.md M2; map-rebuttal-C.md M2.

## Findings

- better-than-training · Buffalo `website/csp-embed-*.json`, read 2026-12-03: ten notes; one `data:` source, kind `font`; the others are https origins of kinds fetch, image, script, iframe.
- better-than-training · `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts` `embedContributions`: `source` goes through `urlOrigin`, which fails on `data:`. `csp/directive-model.ts` `REQUEST_KINDS` names `image` and `stylesheet`, not `img`/`style` (C).
- M2a font only (B, then C conceded): the only measured case is a font; `data:` in `style-src` lets inline-encoded stylesheets load (B). M2b font, image, stylesheet (C, withdrawn). M2c off route (A, before B's reason that the new leaf itself causes Buffalo's break).

## Taken

A's pick under Full autopilot, 2026-12-03, settled at the shared map exchange (A, B, C). Not operator words.

`data:` is accepted as an embed source for kind `font` only, mapped to `font-src data:`, proven by a test; `data:` on any other kind fails naming the file. Reason: signpost 2a (the port would otherwise break the one site it came from) with the smallest grant the evidence supports. Rejected: more kinds (no case; widens `style-src`), off route (the leaf would cause the break). No standing dissent.
