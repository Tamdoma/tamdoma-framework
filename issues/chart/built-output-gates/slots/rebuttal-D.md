# Rebuttal D: built-output-gates

Slot D. Code re-read at head `def6a2465a` on 2026-11-18. Only disagreements are listed.

## F1 orphan-evidence

Q1. The cost line on O2 is wrong on both counts.

- "A new graph walk": `verify-href-gate.js:413-418` already yields every (page, resolved target) pair. Reachability is a queue over those pairs. O1 needs the same pairs.
- "Stricter than either reporter or the audit makes": seed #683 records an empty crawl depth on all 7 missed pages, which is Screaming Frog's own unreachable-from-start signal (reporter, `INTAKE.md` #683 Observation, unverified).
- Missing pitfall on O1, with no removal: the common orphan shape is a cluster, not a single page. A hub that lists its area pages, each with a breadcrumb back to the hub, passes O1 on every page while nothing on the site links into the cluster. #646 had that shape available (`/service-areas/` plus 21 area pages). It failed O1 only because the hub did not link the children (reporter, `INTAKE.md` #646). Tier for "cluster is common": model-knowledge.

Q2. None.

Q3. I drop my O1 for O3. Reason: C's recording cost, plus one pitfall O1 has that the merge does not list. A truncated or filtered link export makes every member an orphan under O1. O3 degrades to the current behavior instead. O3 needs one stated rule: self rows are counted per row, not unique, to match how `Inlinks` counts (C's finding on the real export).

pick: Q1 O2, Q2 O1, Q3 O3

## F2 schema-identity

Q2. "Route tokens still override" is wrong for the three URL tokens, and my own map said it too.

- Seed #660 says the `/` binding sets `current-url`, and plan keys use the trailing-slash form (`INTAKE.md` #660, #655).
- The renderer never reads those plan values. It projects the route onto the Astro `site` (`dev-build-astro/libraries/schema-graph-rendering.md`, Token Resolution table, read 2026-11-18, practitioner).
- So once F2 Q1 unhides the 193 routes, a plan `current-url` of `https://<site>/x/` overrides the record's `https://<site>/x`, and every `[current-url]#webpage` id reports `SCHEMA_MISSING_ID` on a correct build. That is #655 again through the token path.
- Fix inside O1: for `site-url`, `home-url` and `current-url` the build record wins and a route value is ignored. Route tokens override only non-URL tokens. This also removes the need to edit the three producer docs, so no `schema-spine` re-record.

Pitfall with no removal in the merge: `site-url` must be the home URL from `fileUrl('index.html', policy)`, not the raw `site` string. The built ids are `https://<site>/#organization`, and the raw string may lack the slash. Removal: a done-criterion with a fixture whose record `site` has no trailing slash.

O2 and C's optional `plan.token_values`: reject. Same second-owner problem, and it restores the override path above.

O3 (B): reject as the default. It needs a facts file that standalone `build-verify` may not have (5a).

pick: Q1 as merged, Q2 O1 with the record winning for the three URL tokens

## F3 pre-page-gate

I drop my O1. I verified C's claim: `.claude/hooks/tests/internal-gate-function.test.ts:383-393` hashes the whole of `pre-page-gate.md` against `recordings/pre-page/meta.json` `gate_text_sha256`. Any edit forces a paid re-record, and no grant covers it.

Wrong fact in O3: Checks 16 to 18 need no new skip. They already print a skip when no maps path is passed (my scratch run at head: "Composition maps not provided — skipped"). O3's new branch is only the dist assertion and Checks 21 and 29.

Pitfall with no removal: O3 switches behavior on a missing flag, so any caller that drops both flags gets a pass with skips. Removal: a done-criterion that the skip lines are printed and counted in the summary, and that the only blocking binding (`dev-build-astro/verification-gates.json`, `architecture-compliance`) keeps `--strict` and `--dist-root`.

pick: O3

## F4 check-19-layers

F4: none

pick: O1

## F5 lifecycle-target

Q2. C's reason for O2 ("Check 23 is the only check that reads a consumer's own layout") does not hold once Q1 uses the mount function. The consumer layout then holds no listener to read. It holds one import and one call, which O1 keeps checking. The listeners live in the kit-copied `src/scripts/motion-observer.js`.

Pitfall with no removal under O1: a consumer observer file that drifts from the kit. Removal: the e2e imports `kit/pattern-motion-observer.js` itself (A's finding that the fixture copy already differs makes this a done-criterion, not a note). No new byte-parity check, per 3a.

O2 keeps a literal pin and its self-test literal (`verify-astro-architecture.js:424-425`), against 4a.

pick: Q1 as merged with D's mount function, Q2 O1

## F6 page-data-set

C's addition (stop mirroring the sink and `ui/` in `approved-page-data.js`): reject. Other readers resolve paths through `_approved/` (`dev-build-emdash/scripts/build-seed.ts:744`, `fill-local.ts:502`, `lib/route-families.ts:601`, read 2026-11-18, practitioner). Changing the mirror's contents is a second change with its own consumers, and the census fix does not need it.

pick: as merged

## F7 fence-reader

F7: none

pick: as merged, including `extractRenderOrder`
