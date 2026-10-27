# Plan: contact-route

## Scope

New network plans give every site's contact page the route `/contact/` and title `Contact`, drawing no contact slug pool. Update cycles keep the route and title a site's recorded sitemap already holds. The contact slug pool, its discovery collection, its provisioning and its network-wide exclusivity are removed for new plans; contact-pair drawing and exclusivity stay unchanged. Old pool files on disk are ignored and never deleted. Contact body copy, the form and page order are out of scope (other leaves).

## Decisions

- D1: `generate-sitemap` emits `slug: 'contact'` for every contact page unless `input.contact_slug` is given. `input.contact_slug` stops meaning a planner-drawn pool slug and becomes the recorded-slug override the update path feeds. The sitemap slug need for `contact` is removed from `needsFromCounts`, and `titleize('contact')` supplies the title `Contact`.
- D2: The recorded contact slug for an update draw is read once per affected site from `snapshot.tree_root/03-ia/sitemap.json` when a deployed snapshot exists, else from the live `artifactRoot/<site>/03-ia/sitemap.json`, else `'contact'`. The snapshot wins because `checkDrift` binds staged pages to the snapshot bytes. The title for a snapshot-covered site comes from the existing `snapTitles` mechanism; for a non-snapshot site the recorded slug reproduces its recorded title because the old generator titled `titleize(slug)` and the new one does too.
- D3: The whole contact-slug-pool machinery is removed: `CONTACT_POOL_MISSING`/`CONTACT_POOL_TOO_SMALL` halts, `contactPoolSlugs`, `drawContactSlug`, `contactSlugBlacklist`, `reservedContactSlugs`, `PeerPlanState.contactSlugs`, `PeerDrawState.contactSlugs`, the `network-plan` D1/D11 contact block, and `build-pools` `expectedFiles` contact sizing. Old `slug-pools/contact/default.json` files are never read again.
- D4: Contact-pair drawing is untouched: `drawContactPair`, `contactPairBlacklist`, `reservedContactPairs`, `contactPairKeys`, `CONTACT_PAIRS_EXHAUSTED`, `contactPairs()` and the stamped `contact_pair` all stay. The removed exclusivity is the slug pool's; the pair pool still caps network size and differentiates form layouts. `site-nav-e2e-run.ts`'s `plan.contact_pairs_distinct` and `package-pool-size.test.ts` keep passing unchanged.
- D5: `build-pools` `buildFiles` skips `slug_pools` entries with `page_kind === 'contact'`, so recorded observation files that still carry contact entries (fixture-network `pool-observations.json`, `write-satellite-content` fixtures) provision no contact pool instead of halting the build. The exclusion is a provisioning rule, not a schema rejection.
- D6: `search-pools-citations.md` extends the `slug_pools` non-collected list to include `contact` (it already names the record kinds). The observations schema keeps accepting contact entries for backward compatibility of recorded files.
- D7 (design open question resolved): the honest label stays `Contact` in the sitemap title for every new plan; no prep-session chrome voicing is added here. A snapshot-covered site keeps its recorded title through `snapTitles` whatever that title is.
- D8 (other pool-path consumers answered): every consumer of `slug-pools/contact/default.json` and `contactPairs` is enumerated under File map. The only live readers of the contact pool file are `network-plan.ts` and `site-draws.ts`; `contactPairs` is consumed by `drawContactPair`, `generate-sitemap` (`?? contactPairs()[0]` fallback) and `package-pool-size.test.ts`.
- D9: The `fixture-network` spine keeps its recorded `07-build` dists and `04-content` briefs; each recorded contact-page dir and brief file is renamed from its old drawn slug to `contact` (site-1 `helpful-resources`, site-2 `24-7-services`, site-3 `request-service`, site-4 `service-hours`) because `checkLinkPayload` and `sampledPageFiles` require a dist file per live sitemap route. `homepage-chain/seed` sites are never replanned, so their old slugs stay untouched.
- D10: `plumbing-plan-baseline.json` is regenerated after the product change: sitemap/schema/link-plan/dilutor bytes move for every site, while pool and other input bytes stay identical. Regeneration runs `site-draws-preview.test.ts` criterion-1 staging (`stage()`) + `runPlan` + `artifactHashes` and rewrites only the `hashes` map.

## Read-first

- `.claude/skills/_shared/scripts/site-draws.ts` — preview draws; contact slug/pair draw, peer state, snapshot reads.
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` — pool gates, `drawContactSlug`-equivalent consumption, `peerState`, comments.
- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` — `buildPages` contact slug/pair stamping, `needsFromCounts`, `expectedByKind` self-check, `SitemapGenerationError`.
- `.claude/skills/arch-discover-providers/scripts/build-pools.ts` — `expectedFiles` contact special-case, `buildFiles` slug groups.
- `.claude/skills/arch-discover-providers/subroutines/discovery/search-pools-citations.md` — `slug_pools` collection rules.
- `.claude/workspaces/seo/satellite-network/lib/satellite-vocabulary.ts` — `ContactPair`, `contactPairs`, `PAGE_KINDS`.
- `.claude/workspaces/seo/satellite-network/lib/deployed-snapshot.ts` — `currentSnapshot`, `deployedSnapshotRoot`, `snapshotTreeHash`, `publishSnapshot` for snapshot fixtures.
- `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` — `setupNetwork`, `pushCycle`, `publishSnapshot`, `renderSiteSchema` reuse for the keep test.
- `.claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts` — preview F1 (contact pool failures) to rewrite; baseline regeneration flow.
- `.claude/skills/dev-render-satellite/test/contact-page-e2e.{ts,fixtures.ts}` — e2e coverage and `CONTACT_POOL_REL` fixtures.
- `.claude/skills/arch-discover-providers/test/build-pools.test.ts` — expected file list.
- `docs/reference-index.md`, `.claude/skills/arch-plan-satellite-network/SKILL.md` (line 92 draw wording), `.claude/skills/arch-differentiate-satellite-anatomy/SKILL.md` (contact_slug doc).

## File map

Owned product code:

1. `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` — D1: default contact slug `contact`, remove contact slug need, update `GenerateInput` doc comment.
2. `.claude/skills/_shared/scripts/site-draws.ts` — D2/D3/D4: recorded-slug resolution, remove slug-pool machinery, keep pair draw.
3. `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` — D3: remove contact pool gate, `contactSlugs` peer field, `contactPoolSlugs`; keep pair cap.
4. `.claude/skills/arch-discover-providers/scripts/build-pools.ts` — D3/D5: drop `expectedFiles` contact sizing, skip contact slug groups in `buildFiles`.
5. `.claude/skills/arch-discover-providers/subroutines/discovery/search-pools-citations.md` — D6.

Owned docs (one line each): `arch-plan-satellite-network/SKILL.md` (draw list drops contact slug), `arch-differentiate-satellite-anatomy/SKILL.md` (`contact_slug` doc reworded to recorded override). No other agent or human doc is affected.

Tests and fixtures:

6. `.claude/skills/dev-render-satellite/test/contact-page-e2e.test.ts` — rewrite asserts `/contact/` for fresh draws; remove obsolete pool-halt tests or repurpose them; update leg keeps byte-identity + reproduction.
7. `.claude/skills/dev-render-satellite/test/contact-page-e2e.fixtures.ts` — `buildNetworkInputs` still replays observations carrying contact entries (D5 makes them inert); `CONTACT_POOL_REL` retained only if a test still names it.
8. `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` — new criterion-4 test (recorded pooled slug + title kept through an update cycle); remove dead `contact` `slugNeeds` branch.
9. `.claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts` — F1 rewritten: absent/short contact pool no longer blocks or fails draws; add `/contact/` assertions (criterion 3).
10. `.claude/skills/arch-discover-providers/test/build-pools.test.ts` — expected file list drops `pools/slug-pools/contact/default.json`; add explicit absence assertion.
11. `.claude/skills/arch-plan-satellite-network/test/fixtures/plumbing-plan-baseline.json` — D10 regenerate.
12. `.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-{1..4}/` — D9 renames.
13. `.claude/skills/arch-plan-satellite-network/test/appended-page-records-e2e.test.ts` — drop the `push('contact', ...)` observation fixture line (dead weight, D5 makes it inert but the fixture should stop asking).

Untouched verifications: `contact-page-e2e` pair-exhaustion tests, `package-pool-size.test.ts`, `site-nav-e2e-run.ts`, `validate-handoff-schema.test.ts` (`contact_slug`/`contact_pair` handoff keys stay valid optional inputs).

## Waves

Every unit shares test files with no other unit but product changes in U1–U2 feed the test behavior U4 asserts, and U4's fixture renames must see final product behavior. The work is small; a serial-solo run is expected because U4 must land after U1–U3.

- Wave 1
  - U1: `generate-sitemap.ts`, `site-draws.ts`, `network-plan.ts` (D1–D4). Owns draw mechanics end to end.
  - U2: `build-pools.ts`, `search-pools-citations.md` (D5, D6). Owns provisioning + search instructions. Disjoint paths from U1/U3.
  - U3: `arch-plan-satellite-network/SKILL.md`, `arch-differentiate-satellite-anatomy/SKILL.md` doc lines. Disjoint paths.
- Wave 2
  - U4: all test edits and fixtures (files 6–13). Depends on U1–U3 so rewritten tests assert final behavior and the regenerated baseline hashes land once.

## Criterion proofs

### C1. Planning a fresh hand-written network with no contact slug pool succeeds; every site's contact page gets `/contact/` + `Contact`

- Boundary: `runPlan` over a fixture network whose `00-network/pools/` contains no `slug-pools/contact/` entry.
- Observation: written `03-ia/sitemap.json` contact entries — `slug === 'contact'`, `url_path === '/contact'`, `display_title === 'Contact'` — plus a completed `network-plan` phase-log entry.
- Proves: fresh planning no longer requires, reads or draws from the contact slug pool.
- Command: `akrogon run-check --name contact-e2e -- bun test ./.claude/skills/dev-render-satellite/test/contact-page-e2e.test.ts` (first test, rewritten assertions). Size: minutes. Rerun: on any change to files 1–4, 6, 7.
- Red at planning: pre-change `runPlan` halts `CONTACT_POOL_MISSING` when the file is deleted (or draws a pooled slug when the file exists), so the `/contact/` assertions fail. Recorded: `check c1-e2e: 1 implementation/check-c1-e2e-1793035383971-3960926.log` — `Expected: "contact", Received: "our-service-areas"`.

### C2. Pools session instructions no longer ask for contact-area pages; `build-pools` provisions no contact slugs

- Boundary: `build-pools.ts` build over `observations-pools.json`, which carries `slug_pools` contact entries.
- Observation: output tree file list has no `pools/slug-pools/contact/` path; `search-pools-citations.md` `slug_pools` line names `contact` as non-collected.
- Proves: no contact pool file is ever written, even from observation files that still list contact entries.
- Command: `akrogon run-check --name build-pools -- bun test ./.claude/skills/arch-discover-providers/test/build-pools.test.ts` (updated expected file list + explicit absence assertion). Size: seconds. Rerun: on any change to `build-pools.ts` or the test fixture.
- Red at planning: pre-change build writes `pools/slug-pools/contact/default.json`, so the absence assertion fails. Recorded: `check c2-build-pools: 1 implementation/check-c2-build-pools-1793035371449-3957774.log` — file list diff shows `+ "pools/slug-pools/contact/default.json"`.

### C3. The site-draws preview shows `/contact/` for each new site's contact page

- Boundary: `previewSiteDraws` over the staged plumbing fixture network.
- Observation: every drawn `SiteDrawResult.sitemap` contact entry has `url_path === '/contact'`; a deleted or shortened contact pool produces no failure and no blocked site.
- Proves: the preview the planner and pool-check share reports the fixed route and no longer diagnoses contact pool state.
- Command: `akrogon run-check --name site-draws-preview -- bun test ./.claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts` (F1 rewritten + `/contact/` assertions). Size: seconds to ~1 minute. Rerun: on any change to files 1–4 or the preview test.
- Red at planning: pre-change preview reports `CONTACT_POOL_MISSING`/`CONTACT_POOL_TOO_SMALL` and blocks every site; contact entries carry pooled url paths. Recorded: `check c3-preview: 1 implementation/check-c3-preview-1793035371478-3957780.log` — `site-1 contact slug Expected: "contact", Received: "helpful-resources"`.

### C4. An update cycle over a fixture site whose sitemap already holds a pooled contact slug keeps that route and title

- Boundary: `runPlan` update cycle over a site whose deployed snapshot sitemap holds contact slug `parking` with title `Parking`.
- Observation: last phase-log entry `completed` (no `PLAN_DRIFT`); written `03-ia/sitemap.json` contact entry keeps `slug === 'parking'`, `url_path === '/parking'`, `display_title === 'Parking'`.
- Proves: recorded routes survive — the keep rule, not the pool redraw, preserves built sites' routes when the pool is gone.
- Command: `akrogon run-check --name network-plan -- bun test ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts -t 'pooled contact slug'`. Size: ~1 minute. Rerun: on any change to files 1–3, 8.
- Red at planning: pre-change the run halts `PLAN_DRIFT` because the pool redraw cannot produce `parking`. Recorded: `check c4-keep-test: 1 implementation/check-c4-keep-test-1793035346978-3944371.log` — `HALT: PLAN_DRIFT: site-1: 03-ia/sitemap.json: parking: page entry changed or missing`.

### Condition trace (decisions × criterion states)

- D1 default slug: a code path that still requires `input.contact_slug` would fail C1's fresh draw → C1 test covers it (fresh sites pass no `contact_slug`).
- D2 keep order (snapshot wins over artifact): an update that drew `'contact'` or the wrong source breaks the recorded route → C4 test covers it; temp-edit red removes the feed.
- D2 live-file leg: an affected site without a snapshot but with an artifact sitemap holding a pooled slug must keep it — exercised inside the rewritten e2e update leg only if a fixture plants one; the snapshot leg is the locked proof, and the live-file read exists to keep byte-identity on planned-but-undeployed sites (existing e2e byte-identity assertions cover the `'contact'` case; a planted non-snapshot pooled slug is added to the criterion-4 test as a second site when cheap — default plan: cover snapshot leg in `network-plan.test.ts`, artifact leg folded into the same test by leaving site-2's artifact sitemap edited without a snapshot).
- D3 removal: any live reader of the removed pool file would make C1/C3 fail when the file is absent → covered by C1 and C3.
- D5 skip: contact entries in observations must not produce a contact pool file → C2.
- D4 kept pair exclusivity: `CONTACT_PAIRS_EXHAUSTED` and distinct-pair behavior are preserved → existing `contact-page-e2e` pair tests stay green (rerun under the same contact-e2e command).

## Verification summary

| Criterion | Test file | Command |
|---|---|---|
| C1 (+ C4 byte-identity leg) | `contact-page-e2e.test.ts` | `bun test ./.claude/skills/dev-render-satellite/test/contact-page-e2e.test.ts` |
| C2 | `build-pools.test.ts` | `bun test ./.claude/skills/arch-discover-providers/test/build-pools.test.ts` |
| C3 | `site-draws-preview.test.ts` | `bun test ./.claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts` |
| C4 | `network-plan.test.ts` | `bun test ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts -t 'pooled contact slug'` |

Merge-facing note: `test:satellite-fixture-network` (verify, not cheap) depends on D9 renames + D10 baseline regeneration; `test:satellite-network-plan`, `test:provider-discovery`, `test:satellite-anatomy` and the dev-render suites cover the touched tests.

## Open limitation

Contact-pair exclusivity (`CONTACT_PAIRS_EXHAUSTED`, 16-pair cap) is kept, not removed: the brief removes the slug pool's exclusivity, and the pair pool still sizes the network and differentiates form layouts. Networks larger than 16 sites still halt on the pair cap — recorded for review.
