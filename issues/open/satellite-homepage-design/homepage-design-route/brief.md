# Brief: homepage-design-route

## What

Add the step where the model designs each satellite homepage.

- A new skill, `design-satellite-homepage`, pinned to `claude-opus-5-5`. It has a `network-plan` route and a per-site `default` route.
- A new blueprint phase, `network-homepage-design`, between `network-photo-gate` and `network-build` in `satellite-network-v2`. It is parallel by site and listed in `entry_phases`.
- The phase first writes one network plan. The plan gives each site a distinct direction drawn only from the industry.
- Then one unit per site writes that site's saved design in the format `design-render-path` renders. The unit uses the site's verified copy, display sidecar, photos and direction.
- The skill fetches any openly licensed font it picks from Fontsource once and saves it with the design.
- The skill records spend and time.
- The skill bounds paid repairs to one per design revision.

Consumes: the saved-design format, binding kinds, binding-repair request file and renderer rules from `design-render-path`, and the `display-copy` route from `home-display-copy`.

## Why

#366 and the operator (2026-10-23): satellite homepages relate only to the industry, carry no design constraints, and are designed by the model so no two sites in a network look alike. Nothing in the satellite workflow designs a homepage today.

## Done-criteria

1. `satellite-network-v2` lists `network-homepage-design` (skill `design-satellite-homepage`) after `network-photo-gate` and before `network-build`, parallel by site, and in `entry_phases`. The blueprint's own validation accepts it. A run entering at `network-homepage-design` reaches `network-build`.
2. The skill's instructions give the unit only:
   - the industry
   - the site's verified copy and sidecar
   - its photo slots
   - its direction
   - the functional rules the renderer enforces, read from `design-render-path`'s rule definition
   They give no layout, style, section list or catalog. A check fails when the instructions' functional rules drift from the renderer's rule definition.
3. The `network-plan` route writes `00-network/homepage-directions.json` with one direction per site, each naming only industry-derived ideas. A plan naming the client's site, brand or domain, or giving two sites the same direction, is refused by its validation.
4. Phase prep does the following:
   - It sends a site with no `home-display.json` to the `display-copy` route before its unit.
   - It sends a site whose binding-repair request names a missing photo to the photo gate before its unit.
   - It skips a site that already has a saved design, unless the operator names it, a review repair names it, or a binding-repair request names it.
5. A chosen font with an open licence (OFL-1.1 or Apache-2.0) is fetched once through the Fontsource API, and its woff2 files and licence text are saved under the site's design. The manifest records family, Fontsource `version`, licence and file hashes. A family whose licence is not open is refused before any file is saved. A design re-render makes no font fetch.
6. Each plan, unit and repair appends a row to `00-network/homepage-design-log.jsonl`. Each row holds site, step, revision, `total_cost_usd`, elapsed ms and session id.
7. Paid repair is bounded per manifest revision:
   - A repair raises the revision once.
   - A second paid repair at the same revision is refused.
   - A resume or re-entry over an unchanged design launches nothing.
   - A site still named after its repair is written as blocked with the reviewer's reasons.
   - Only an operator-named redesign opens a new allowance.
