# Brief for slot B: focused final-shape check, fork raster-rule (round 1, A's autopilot pick 1a 2a)

Reading rule: as in your first brief (named sections, bounded output, at most once per session; full source allowed when it is the subject).

Proposed final shape (corrections from A's pick marked [C]):

1. Owner: `scripts/verify-astro-architecture.js`, new check in `scripts/lib/architecture/`, run on `--dist-root` inside the existing blocking architecture-compliance gate; fails in normal and strict modes, no waiver; each finding names page, URL and fix.
2. Rule: every `<img src>`, `<img srcset>` and `<picture><source srcset>` URL in built HTML that resolves (after stripping query/hash and the build-origin `base`) to a same-site raster file (png, jpg, jpeg, webp, avif, gif) passes only when it is either
   a. a `url` or `candidates[].url` of the published `site-media-map.json`, including bound offer maps; or
   b. [C] a build-emitted file: no file at the same path under the project's `public/`, and format webp or avif (so an imported raw `x.png` used as `<img src={x.src}>`, which Astro emits unprocessed, fails). No assets-directory prefix test.
   SVG and remote URLs are outside the rule.
3. Text: SKILL.md row and prohibitions.md Prohibition 0 reworded to this output rule; the "without explicit width/height" blocking claim removed; no claim that the wrapper enforces dimensions universally.
4. Proof: the verifier's own self-test over dist fixtures through the real CLI: fails on a public/ PNG in `<img>`, a `srcset` PNG candidate, a public/_astro/ PNG [C], an emitted unprocessed `/_astro/*.png` [C], a wrapper string `/images/x.webp` not in the map; passes on emitted `/_astro/*.webp`, a map-kept logo PNG, a map webp candidate, SVG, a remote Shopify URL.

Check only: does [C] hold against the Astro build behavior and the publisher as you know them, and does anything in 1-4 contradict what you accepted? Return "none" or each defect with evidence.

Return file: /home/ivan/Work/infra/tamdoma/framework/issues/chart/astro-output-gates/slots/raster-rule-final-check-B.md

When the return file is written, run: hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/astro-output-gates/slots/raster-rule-final-check-B.md"
