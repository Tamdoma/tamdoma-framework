# Brief: review-profile-teeth

## What

The rendered review fails a site whose design profile did not apply, or that looks like a named peer, and the look-alike failure is repaired by a new profile.

1. Measured: `page-measure.mjs` records computed heading and body font family, spacing and radius. A value that differs from the site's recorded profile halts the review as a renderer defect, like `module_defect`, naming the site, page and field.
2. Judged: rubric P2 (`rendered-satellite-review.md`) lets the reviewer fail a pair of sites it names, with page kind, region and both capture paths. It adds no standalone per-site plainness verdict.
3. Repair: an `assignment` finding can carry `profile` (`satellite-review-records.ts` `ReviewFinding`). `apply-review-repair.ts` passes it to the occupancy-aware profile spreader from `design-profiles`, which picks the replacement. The reviewer only fails.
4. Bound: one judgment repair round per site per review cycle. A second judged fail of the same site in one cycle halts `network-review-verify` with a named code, keeping the failed review, so the operator decides. It never reads as acceptance (B, A correction).
5. Proof: two committed fifteen-site review cases, recorded under this leaf's grant through the `review-case-recorder` seeding. One is a distinct network that passes. The other has one pair with distinct recorded profile and module ids whose pages look alike, and it fails on that named pair. The existing rendered-review case is re-recorded for the rubric change.
6. Spine: this leaf owns the chart's spine test under `bun run hooks:selftest`.

Blocked by `phone-chrome-fit`: this leaf's cases are captured and recorded once, on the final measured shape and rubric Step 2 that leaf ships (C). Blocked by `design-profiles`: this leaf consumes its recorded per-site profile, its profile values and its occupancy-aware spreader. Blocked by `review-case-recorder`: this leaf consumes its case-directory seeding and expected-result replay.

## Why

Tamdoma/tamdoma-framework#344: every check passed while sites looked alike. P2 fails only when both slots of a pair are shared, styling overlap never fails, and the network audit compares content, DOM, slugs and a tokens hash. Distinctness belongs to the rendered pair, because colours, content, photos and modules vary per site, so pool checks alone cannot see it.

## Done-criteria

1. A built site whose computed heading font, body font, spacing or radius differs from its recorded profile halts the review, naming site, page and field, and creates no repair.
2. A judged P2 fail naming a peer, page kind, region and both capture paths becomes an `assignment` repair carrying `profile`. Applying it gives the site a profile no other site in the network holds and leaves its other slots unchanged.
3. A second judged fail of the same site in one review cycle halts review verify with a named code naming the site, keeps the failed review, creates no second repair and does not advance the network to the human gate (B).
4. A judged fail that lacks the peer, page kind, region or either capture path is refused by the review record parser.
5. The recorded review of the distinct fifteen-site case passes, and the recorded review of the look-alike fifteen-site case fails on the named pair with P1 passing. Both replays check that result.
6. The existing rendered-review case is re-recorded for the rubric change and its replay passes.
7. The chart's spine stages (profile assignment and render, recorded case captures, recorded review, verify and repair apply) run in `bun run hooks:selftest`, with the profile spreader and verify running real.
