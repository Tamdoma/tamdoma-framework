# Intake: satellite-layout-spread

## Scope

Destination: photo placements and per-site variant assignments spread across a satellite network without halting the photo gate or failing rendered review on a repeated placement mix (#321, #326, #340). Part of the autopilot handed list (#313-#341). The handed list names this chart without its seeds; A grouped these three by title on 2026-10-21 (photo gate variant assignment and placement-mix spread), and the chart's opening map confirms or regroups.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#321
- GitHub: Tamdoma/tamdoma-framework#326
- GitHub: Tamdoma/tamdoma-framework#340
- Operator: 2026-10-21 door pane wA:pMT

## Source: operator 2026-10-21 wA:pMT

A new set of issues was pulled. Give me the overview of all of them and What they are all about and if we already tackled them, remove all the issues that were already tackled in the recent merges. Then I will decide whether we go to autopilot mode.

Let's do everything. Continue using slot b and slot c consultants. Do it all on autopilot.

bring them back
it's a must

And consult with them across all charts.

## Source: Tamdoma/tamdoma-framework#321

# Photo gate writes per-site seeded variant assignments before the network spread runs, so satellite sites share layout and chrome pairs

Source: Tamdoma/tamdoma-framework#321
URL: https://github.com/Tamdoma/tamdoma-framework/issues/321

Unverified intake.

## Observation
In a 10-site satellite network, every `07-build/variant-assignment.json` has `source: "seed"` and the sites repeat (hero, columns) and (header_nav, footer) pairs. Examples: sites 1, 3 and 10 are all `hero-lede|two-col`; sites 1, 8 and 9 are all `nav-minimal|grid`; sites 3 and 7 are both `brand-left|single-line`. `hero-plain` is never used. Rendered review then found only 4 visible main-layout groups across 10 sites, and sites 1 to 9 share a footer layout.

The files were written during the photo gate, before the build. `photo-gate.ts` runs the frozen bundle's prepare mode per site (`prepareSite`), which reaches `resolveVariantAssignment` in `site-dist.ts`. That function writes `seededAssignment` (an independent per-site hash) when no file exists. Later, `ensureNetworkAssignments` in `render-sites.ts` only writes missing files and never touches recorded ones, so the network spread (`assignNetworkPairs`) never runs for these sites.

Separately, renderer 1.8.4's module table gives 3 x 2 = 6 pairs for hero x columns and 6 for header_nav x footer. `ensureNetworkAssignments` halts `VARIANT_SPREAD_EXHAUSTED` when uncovered sites exceed the free pairs, so a 10-site network cannot get distinct pairs even when the spread does run. The review also reported that `hero-plain` and `hero-lede` look the same in screenshots.

## Location
dev-render-satellite: `scripts/photo-gate.ts` (`prepareSite`), `scripts/site-dist.ts` (`resolveVariantAssignment` call), `scripts/variant-assignment.ts` (`seededAssignment`, `ensureNetworkAssignments`, `assignNetworkPairs`), `renderers/1.8.4/modules.json`. Blueprint satellite-network-v2, found at network-rendered-review.

## Reproduction
1. Run the photo gate for a 10-site network before any build.
2. Run the network build.
3. Compare `07-build/variant-assignment.json` across sites. Pairs repeat and all files say `source: "seed"`.

## Expected behavior
Every site's first assignment comes from the network spread, so no two sites share a (hero, columns) or (header_nav, footer) pair. The module pool is large enough for the network sizes the blueprint supports, and each module looks different when rendered.

## Urgency
Sibling satellite sites look alike, which makes the network easier to detect, and rendered review fails P2 on most sites. Repairing assignments per site through review cannot succeed past 6 sites with the current pool. Workaround: Not provided.

## Source: Tamdoma/tamdoma-framework#326

# Photo gate halts VARIANT_ASSIGNMENT_INVALID after a renderer_upgrade request, so content hashes for pages edited after the gate cannot be re-recorded and network-build halts PHOTO_PLACEMENT_STALE

Source: Tamdoma/tamdoma-framework#326
URL: https://github.com/Tamdoma/tamdoma-framework/issues/326

Origin repo: MDConsultingNY/apollo-house

Unverified intake.

## Observation

Network `apollo-house-nyc-2026-q4`, framework release `f6b0f0b4937b30e7a9dfcb8356a785674bc7c632`, observed 2026-10-20.

1. `network-photo-gate` completed with renderer 1.7.0. It wrote `06-images/photos.json` per site with `_content_hashes` for each placed page (`photo-gate.ts:338`).
2. A renderer_upgrade request to 1.8.4 was filed (`renderer-upgrade-1.8.4.json` at the network root).
3. Review edits then changed 6 placed pages: site-3 `book-appointment`, 4 site-6 pages, site-7 `book-now`.
4. Re-running the photo gate to re-record hashes:
   `bun .claude/skills/dev-render-satellite/scripts/photo-gate.ts --network apollo-house-nyc-2026-q4 --reply done --placements <file>`
   halts in prepare mode with:
   `VARIANT_ASSIGNMENT_INVALID variant-assignment.json renderer_version 1.7.0 does not match renderer 1.8.4 ... (pin the old renderer or request renderer_upgrade)`
5. network-build cannot be used instead, because it halts `PHOTO_PLACEMENT_STALE` (`site-dist.ts:581-616`) for the edited pages before any migration helps.

## Location

`dev-render-satellite`: `scripts/photo-gate.ts` (prepare mode), `scripts/variant-assignment.ts` (`resolveVariantAssignment`), `scripts/render-sites.ts` (`migrateVariantAssignment`), `scripts/site-dist.ts` (photo placement hash check). Workflow: satellite-network-v2, edits made after network-photo-gate while a renderer_upgrade is pending.

## Reproduction

1. Complete network-photo-gate with placements on renderer N.
2. File a renderer_upgrade request to renderer N+1 for the placed sites.
3. Edit the body of any placed page.
4. Run `photo-gate.ts --reply done --placements <file>` to refresh hashes: halts VARIANT_ASSIGNMENT_INVALID.
5. Run network-build: halts PHOTO_PLACEMENT_STALE.

Seen once, on 3 sites (6 pages).

## Expected behavior

A framework path exists to refresh `_content_hashes` for pages edited after the photo gate when a renderer_upgrade is pending. Not provided which path.

## Urgency

Blocks network-build for any network that edits placed pages after the photo gate while an upgrade is pending. Workaround used: a one-off script that recomputed sha256 of each page body (same frontmatter split and `sha256` as photo-gate) and replaced only the stale values in `photos.json` by hand. This bypasses the gate.

## Suspected cause

The photo gate's prepare step runs the frozen bundle for the site's target renderer version (`prepareSite`, `photo-gate.ts:190`, called at `:414`). That bundle calls `resolveVariantAssignment` (`site-dist.ts:750` -> `variant-assignment.ts:210-226`), which halts when the stored assignment's `renderer_version` differs from the running renderer. The only code that migrates the assignment is `migrateVariantAssignment` (`render-sites.ts:367`), called at `render-sites.ts:554` only inside network-build when `upgrade.site_ids` includes the site. The photo gate does not read the pending upgrade, and network-build checks photo hashes in the same run, so neither command can get past the other's halt.

Whose view: both.

Files read: `.claude/skills/dev-render-satellite/scripts/photo-gate.ts`, `variant-assignment.ts`, `render-sites.ts`, `site-dist.ts` in the consumer's installed copy at the release above (vendored, not the destination source).

Not inspected: whether network-build's migration runs before or after the per-site photo check in every code path (only the observed halt order is known), and whether `--sites` limits prepare to unedited sites.

Related reports: #321 (photo gate writes seeded variant assignments before the network spread runs; different defect, same gate and file). #320 (photo width; unrelated mechanism). Searched Tamdoma/tamdoma-framework: `--author @me created:>=2026-10-18` (all states, limit 20) and "photo-gate content hashes" (all states, limit 10, no results).

## Source: Tamdoma/tamdoma-framework#340

# Rendered review fails every satellite site whose photo placement-type set matches a peer, while the photo-gate placement rule tells the agent to use all four types on every site

Source: Tamdoma/tamdoma-framework#340
URL: https://github.com/Tamdoma/tamdoma-framework/issues/340

Origin repo: MDConsultingNY/see-beyond-beauty

Unverified intake.

## Observation

Network `sbb-scarsdale-ny-2026-q4` (5 info_or_blog sites, satellite-network-v2, renderer 1.8.5, Linux). The rendered review (test-rendered-satellite-batch, round 2) failed all 5 sites with a P2 `photo` finding: "site-level placement mix {hero-background, hero-image, inline, section-background} repeats identically on site-2, site-3, site-4, site-5; entry 0 lands in home main".

Each site had 6 photos and used all 4 placement types. The counts per type and the pages differed between sites:

- site-1: hero-background 1, inline 2, section-background 1, hero-image 2
- site-2: hero-image 2, section-background 2, inline 1, hero-background 1
- site-3: hero-background 1, inline 2, hero-image 1, section-background 2
- site-4: hero-image 1, inline 2, hero-background 1, section-background 2
- site-5: hero-background 1, section-background 2, hero-image 1, inline 2

The network-review-verify gate halts `PHOTO_REPAIR_REQUIRED: site=<id> photos=<path> entry=<n>`. Photo findings produce no repair entries, so the gate's repair round cannot fix the finding.

## Location

- Reviewer rule: `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md:94` and the `photo` finding row at line 109.
- Producer rule: `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md`, section "Placement agent instructions".
- Gate merge: `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md` step 5, `scripts/verify-rendered-review.ts`.

## Reproduction

1. Run network-photo-gate on a multi-site network with about 6 photos per site, following the photo-gate placement instructions.
2. Build, run review-prep, then run network-rendered-review.
3. Every site whose set of `entries[].placement` values equals a peer's set fails P2, and the gate halts PHOTO_REPAIR_REQUIRED.

Seen once, on all 5 sites.

## Expected behavior

Following the photo-gate placement instructions should produce placements that the rendered review accepts. Not provided beyond that.

## Urgency

It blocks network-review-verify for any network where the placement agent uses every type on every site, which is the likely result once a site has 4 or more photos. The only route out is to go back to network-photo-gate, re-run the placements by hand so each site uses a different type set, then rebuild, recapture and review again. Workaround used: photo-gate r2 with site-1 keeping all 4 types and sites 2 to 5 each dropping a different type.

## Suspected cause

The two rules disagree on what counts as variety. photo-gate.md tells the placement agent: "Vary placements so the network does not repeat one site's mix; mix `hero-background`, `hero-image`, `section-background` and `inline` across pages and sites rather than landing on a pattern." The review rule compares only the set of placement values per site: "compare the site-level placement mix (the set of `entries[].placement` values). An identical mix repeated across sites is concrete overlap". It ignores counts and pages. When the agent follows the producer rule and mixes all 4 types on each site, every site ends with the same full set and fails. A contributing condition is that there are only 4 placement types, so only 15 distinct non-empty sets exist. A network with more than 15 sites with photos cannot pass this rule.
Whose view: both (reporter observation, agent read of the rule text).
Files read: rendered-satellite-review.md (lines 66, 94, 109), photo-gate.md, rendered-review-verify.md step 5, the site-1 site-review.json finding. These are the consumer's installed framework copies, not the destination source.
Not inspected: the reviewer's handling of networks whose sites have fewer than 4 photos. A disproof would be a source rule that also counts pages or per-type counts.
Related reports: Tamdoma/tamdoma-framework#321 (photo gate seeds variant assignments before the network spread, so sites share layout pairs). It is a different distinctness defect at the same gate. Searched Tamdoma/tamdoma-framework, state all: "placement mix" limit 10, "photo placement repeats" limit 10, "PHOTO_REPAIR_REQUIRED" limit 10, "photo-gate placement" limit 10, and the filing account's reports since 2026-10-18 limit 30. None covers this.
