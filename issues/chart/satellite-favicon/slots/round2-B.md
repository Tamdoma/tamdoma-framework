# Satellite favicon: Slot B, round 2

Research only, checked 2026-10-13. Framework baseline: `origin/main` `d09a6f323f6fd3d36db9597d9adc1625ebd13cc5`. Reference catalog: `Tamdoma/robert-b-payne@901adf18`. Consumer inventory also checked at the current `satellite-content-weave` branch, `b1211db7e7d31d3ed5a4e587f27ebab978ef1330` (2026-10-10). No other slot's notes were read.

Q1 and Q2 are taken: recoloring does not create a distinct mark, records must agree with linked assets, identical shipped bytes also fail, and live assignments change only by operator decision.

Recommend an independent favicon container/accent choice, with identity defined by container category, accent and actual brand initial. Retain the site's palette and typography without counting them as extra identities. Permit specific duplicate repairs only by explicit operator decision. Halt before writes when no unused identity remains.

## Catalog evidence and counts

1. **F1: eight logo families do not imply 32 or 64 favicon marks per initial.** Framework `.claude/shared/logo-templates/index.mjs:10-19` lists eight families. `.claude/skills/design-bootstrap-image-slots/scripts/generate-logo.mjs:8-15` selects four compositions and two temperaments independently. The reference favicon selector uses only the logo-family decision and its mapped style, not composition or temperament (`.claude/skills/design-bootstrap-image-slots/libraries/favicon-model.mjs:11-22`). This framework baseline has neither `family-styles.mjs` nor `favicon-marks`; the following mapping belongs to the reference, not the current framework library.
2. **F2: the reference has eight identities per initial, but sixteen container-geometry/accent variants.** Its hash contains container family, accent and monogram (`favicon-model.mjs:25-36`). Rounded squares choose four radii (`.claude/shared/favicon-marks/rounded-square.mjs:7-8`), and chamfers choose three cut sizes (`chamfer.mjs:7-18`). The hash omits these choices. This is a material difference between a container category and its exact geometry.
3. **F3: initials come from the persona, not the working title or domain.** Framework `libraries/build-image-model.mjs:15-18` passes `persona.business_name` as `brand_name`; framework `.claude/shared/logo-templates/_lib/logo-model.mjs:15` and reference `.claude/shared/favicon-marks/_lib/render-mark.mjs:15-16` use `brand_name.slice(0, 1).toUpperCase()`. Counts below use those monogram strings where available. Do not assume every business produces one of 26 ASCII letters. A Unicode uppercase expansion or leading space changes the result under the existing rule.

Reference mapping from `.claude/shared/logo-templates/_lib/family-styles.mjs:12-130`:

| Logo family | Container category | Accent | Container geometries |
| --- | --- | --- | ---: |
| precision | roundel | tick | 1 |
| industrial | hexagon | bar | 1 |
| heritage | shield | dot | 1 |
| premium | diamond | dot | 1 |
| civic | rounded-square | bar | 4 |
| editorial | chamfer | dot | 3 |
| playful | roundel | dot | 1 |
| wellness | rounded-square | ring | 4 |

The six container categories are exported at reference `favicon-marks/index.mjs:8-15`. Four named accent treatments are rendered at `_lib/render-mark.mjs:19-33`: ring, dot, bar and tick. All six containers accept the shared accent renderer. There are eleven concrete container geometries: four fixed containers, four rounded-square radii and three chamfer sizes. The renderer can also omit the accent (`:35`), but the existing selector does not expose a named no-accent choice. Do not silently count arbitrary unrecognized strings as new catalog entries.

Let `L` be the number of distinct monogram strings represented by a network. Counts below exclude color and font changes and were enumerated from the template choices without writing generated files.

## Q5 options

| Option | Identity and coupling | Capacity and later failure |
| --- | --- | --- |
| **O1** | Keep the reference coupling. Identity is container category + mapped accent + brand initial. | Eight identities per initial, or `8L` pooled. **A site with a fixed logo family has only one candidate**, not eight. Two sites with the same family and initial collide even when the other seven identities are unused. Fixing that can require changing a logo. If exact radius/chamfer variants count instead, the tied pool is `16L`, but each family offers only 1, 3 or 4 choices. |
| **O2** | Allocate container category and accent independently of the logo family. Identity includes category + accent + brand initial. | Six categories × four existing named accents = **24 identities per initial**, `24L` pooled. Each site can choose any of its initial's 24 entries. No new drawing primitives are needed, but the selector must expose the combinations. If exact geometry variants count, the pool becomes `44L`. Independence can weaken the logo's container correspondence, while palette and typography can remain consistent. |
| **O3** | Require a different container category, regardless of accent or initial. Allocate independently. | **Six marks per network**, not per initial. Every network larger than six must halt or add shapes. Counting exact radius/chamfer variants instead yields eleven, still below the supported fifteen-site package. A shared category with a genuinely different glyph would be rejected. |

**D1: recommend O2 with the conservative 24-per-initial count.** Count category, accent and actual monogram, and group radius/chamfer variants within their container category. Record the chosen geometry and typography for reproducible asset generation, but do not use small parameter or font changes to inflate uniqueness. Four named accents already exist, and the framework supports package sizes 5, 10 and 15 (`.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json:67-73`). Thus even fifteen sites sharing one initial fit without changing logos. The taken Q2 assign-once rule, rather than changing the seed, must preserve existing assignments.

If the operator chooses exact geometry as identity, use the 16/44/11 counts explicitly. The current fork's “about 8” applies to the reference signature, not every rendered variant.

## Network sizes and initials

**F4: names cluster by initial, and configuration labels can differ from rendered brands.** The recorded four-site fixture's actual SVGs and home-page titles yield `T:2, D:1, F:1`. Its control config's working titles yield `V,T,R,A`, which would give the wrong catalog calculation. Sources: `.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-{1,2,3,4}/07-build/dist/index.html:1` and each site's `dist/assets/logo.*.svg:1`. Rendered brands are Tucson Az Atelier Birch Team, Tucson Az Drain Guide, District Crown Ledger and Field Ledger Fieldbook. `test/fixture-network/README.md:3-8` identifies this as a recorded fixture, not a deployed network. Its package label says five although it declares four sites (`control/satellite-network-config.json:5`, `:133-214`), so the count uses actual sites.

| Observed set | Sites and initial spread | O1 pooled identities | O2 identities | O3 identities | Structural exhaustion |
| --- | --- | ---: | ---: | ---: | --- |
| Recorded build fixture | 4: T2, D1, F1 | 24 | 72 | 6 | None from pool size. O1 fixed-family collisions still require evidence. |
| Drip fixture, all declared site personas | 9: F9 | 8 | 24 | 6 | O1 and O3 if all nine require assignments. |
| Consumer Fredericksburg network | 10: S2, V2, F2, K1, C1, N1, B1 | 56 | 168 | 6 | O3. O1 has no pooled exhaustion, but fixed-family collisions are unknown. |

Drip evidence: `.claude/skills/write-satellite-publish-cadence/test/fixtures/satellite-network/drip-cadence-fixture/seo/satellite-network/fixture-drip-2026-q2/site-{1..9}/01-persona/persona.json:4` names each `Fixture site-N`. Its `network/ledger.json:10-130` marks only sites 1–4 live. The others are halted, tearing_down, archived, aborted or handed_off. The four live sites alone have F4 and do not structurally exhaust any option. Counting every historical site as a permanent reservation is a separate lifecycle policy.

Consumer evidence: at branch `b1211db7`, `seo/satellite-network/fredericksburg-hvac-2026-q3/site-{1..10}/01-persona/persona.json:4` contains, in site order: Spotsylvania Home Comfort Journal, Stafford Home Air, King George Home Comfort, Culpeper Comfort Systems, Northern Virginia Home Comfort, Virginia HVAC Advisor, Fredericksburg Energy Guide, Best HVAC Contractors Fredericksburg, Virginia Heating Reviews, Fredericksburg HVAC Q&A. These are committed persona initials, not proof of today's deployed asset choices. `00-network/persona-seeds.json:3-14` at `901adf18` also lists ten sites.

Additional planning examples: both Chicago examples contain five working titles with N1, C2, B1, S1 (`examples/satellite-network-config.example.json:164-250` and the local-QA example). All three options fit those initials, but no generated personas establish their final monograms. The two blueprint-integration configs have a five-site package label and no site list, so they cannot establish initial spread.

**F5: exhaustion frequency is conditional, not a measured production rate.** Across the three complete declared-name sets in the table, O3 cannot allocate two of three; O1's pooled eight-per-initial rule cannot allocate one of three; O2 cannot be exhausted by any of them. Those counts assume every listed site needs a reservation. They are not observed failures, independent production samples or collision rates. Under exact-geometry variants none of these sets exceeds the 16-per-initial tied pool, 44-per-initial independent pool or eleven-shape pool. O1 can still fail earlier because families are fixed. Current supported ten- and fifteen-site packages necessarily exceed O3's six-category capacity, independent of their names.

## Current live duplicate check

**F6: no current live v2 duplicate could be verified from the available evidence.** GitHub's recursive trees returned `truncated: false`. Consumer `main` (`a6ca03fe`) has no `seo/satellite-network/` inventory; current `satellite-content-weave` has the ten personas above and only site-8's deployment records. It has no production ledger, tokens, image manifests, renderer build records, logo SVGs or favicon SVGs. Site-8's `09-deploy/deploy_log.json:19-23` records `tophvacfredericksburg.com` and a real 2026-09-12 deployment, but its log schema 1.1.0 is not a ledger or blueprint version. A current GET on 2026-10-13 returned HTTP 403; the web tool also could not access [the recorded URL](https://tophvacfredericksburg.com/). This does not prove that the network is absent or duplicate-free.

Local inspected production artifact locations (`.spec/workspaces/seo/satellite-network/`, `seo/satellite-network/`) supplied no production network. The checked-in build and drip fixtures are test evidence. The drip ledger's `live` labels and `.example` domains do not establish live deployment.

**F7: family + composition is not sufficient to identify the taken Q1 duplicate case.** Under the reference, equal family with different initials produces different signatures, while composition is absent from the signature (`favicon-model.mjs:25-36`). In the framework, `logo-templates/_lib/compositions/roundel-icon-only.mjs:6-12` uses only palette and monogram: different logo families can produce the same recolored geometry with the same initial. Conversely, wordmarks include full brand text and seeded parameters (`wordmark-stacked.mjs:8-10`). A family/composition match is a useful candidate to inspect, not proof of identical underlying marks. Missing design-token names also prevent safely re-deriving remote seeded family/composition choices (`build-image-model.mjs:10-13`). No seed guess or simulated collision is presented as a live finding.

## Q4 options

| Option | Existing duplicates | Exhaustion | Later failure |
| --- | --- | --- | --- |
| **O4** | Preserve every live assignment and block the network until an operator separately resolves duplicates. | Halt. | Maximizes stability, but the declared failing gate can prevent maintenance of an already affected network. |
| **O5** | An explicit operator decision names the live site or sites allowed to change. Allocate unused identities to those sites and preserve every other assignment. | Halt before writes, reporting blocked sites and remaining capacity. A reviewed catalog extension can be a subsequent action. | Needs specific repair scope and fresh downstream evidence. A tied catalog may still force a logo change, which is why O2 is preferable. |
| **O6** | Use the same explicit, scoped repair decision as O5. | Pause and request new artwork as part of the run, then validate and register the approved marks before continuing. | Adds an external design dependency and an imported-art identity contract. Missing or unverifiable artwork must remain blocked. It is more work than allocating the existing templates. |

**D2: recommend O5.** The taken Q2 rule already requires operator authority to change a live mark. Make that decision specific to the repair set, retain one existing assignment per duplicate group, and change only authorized sites. If a group cannot be repaired within that authorization, halt. Validate reservations and capacity before changing any live site's artifacts, following shared-contracts Taken 4a. Do not recolor, reseed, change a logo or register a new nominal ID to manufacture distinctness. Exhaustion is a clear halt, with no automatic new-artwork workflow. The available four-accent independent pool covers every currently supported package size even with one shared initial.

Legacy 0.3.0 networks remain shutdown-only (`.claude/workspaces/seo/satellite-network/runbook.md:91`). Q4 repair permission must not override that carried boundary. Which eligible v2 sites adopt a new renderer remains the separate migration fork.

## Other material questions

1. **Q8: does “shape” mean container category or every radius/chamfer variant?** This changes the tied/independent/shape-only counts from 8/24/6 to 16/44/11. Recommend category-level uniqueness and record exact geometry for asset verification.
2. **Q9: which lifecycle states retain reservations?** The drip fixture has nine personas but four live sites. Pending sites should not compete independently for the same future mark, while permanently archived or handed-off sites raise a policy question about reuse. State the reservation set before claiming capacity.
3. **Q10: what production evidence will support the migration and repair inventory?** The consumer's ignored ledger, tokens and actual linked assets are required to classify it as eligible v2 and establish duplicates. Without them the implementation must report unknown evidence, not infer assignments from titles or seed guesses.

Implementer details: derive the monogram once using the existing persona rule, store the actual selected geometry and font, bind them to the generated and linked asset, and pair producer/reader schemas under shared-contracts Taken 2a. Any change to the monogram normalization policy or support for custom artwork must be explicitly scoped because it can change existing identities and the capacity calculation.
