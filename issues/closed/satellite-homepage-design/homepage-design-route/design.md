# Design: homepage-design-route

## Binding decisions, verbatim

### Model scope (`issues/chart/satellite-homepage-design/forks/model-scope.md`)

A's pick (autopilot, 2026-10-23): O1, O3, O5.

Reason: O1 keeps one writer and one verification path for all copy, so a headline cannot carry an unchecked claim. O3 gives the model the palette #366 asks for while keeping the one schema that tokens-css and the contrast check already read. O5 gives 14 families plus system stacks, enough for clear difference between ten sites, with no new licence or delivery machinery.

Rejected: O2 duplicates copy verification. O4 leaves the colour unchosen, against the operator's direction. O6 adds licence and delivery work no current need asks for.

Operator correction 2026-10-23: fonts take O6 over O5 (D9). The O5 reason and the O6 rejection above no longer bind; the operator's words make font choice part of the unconstrained design.

- D7. Headline and short display lines are written by a new content-lane route, run at the start of the design phase for each site entering design, into a sidecar file beside the home body (not front matter, so `subroutines/targeted/page-kind-home.md:5` and `:14` stay as they are). It is verified with the content lane's existing proper-noun and claim checks. The h1 binds to the headline, never to the page title. Sites that do not enter design never need the file. (B rebuttal B1)
- D9. Reopened by the operator correction 2026-10-23 ("they should not have any con constrictions or constraints when it comes to the actual design"): the design may choose any openly licensed font family (for example from Google Fonts or Fontsource). The design step fetches the woff2 files and licence once, saves them with the site's design, and records their source, so render stays offline and reproducible. The 14-family manifest stays for sites without a design. (O6 taken over O5)

Excluded here: D8 (owners named in split D26).

Consultant rebuttal: B1 (`../slots/forks-rebuttal-B.md`) showed legacy sites have no way to get a headline without rewriting the home body. A accepted and D7 now runs a bounded display-copy route inside the design phase.
Consultant dissent: none. B allowed either headline owner under copy verification (map D2) and accepted no specific font rule (rebuttal B1 left it open).

### Design step (`issues/chart/satellite-homepage-design/forks/design-step.md`)

Operator answer 2026-10-23 removed the supplied-pick options (O6, O7) and separated satellite work from the client-website design skills. A's pick under autopilot after that correction: O1, O5.

Reason: O1 is the first point where verified copy and the site's photos both exist, and nothing after it re-runs the model. O5 follows the operator's split between satellite work and the client-website blueprints: a satellite design skill has its own loose instructions, changes to the client mockup skill never reach satellites, and satellites never inherit the client site's design process. A's earlier O4 rested on picks sharing the mockup skill's form, and that reason is gone.

Rejected: O4 ties satellites to a client-website skill the operator separated from them.

- D10. The blueprint gains a homepage design phase between `network-photo-gate` and `network-build`, parallel by site, listed in `entry_phases`.
- D11. A new satellite homepage design skill makes exactly one design per site in the design-form shape, running on `claude-opus-5-5`. Its instructions give the industry and the site's verified copy and photos, and set no layout, style or catalog. The only rules are the functional ones in design-form (bindings, renderer-owned head and chrome, semantic contrast classes, no script).
- D13. A site that already has a saved design skips its unit on re-entry unless the operator names it, a review repair names it (variety-gate D16), or a binding-repair request names it. A build that halts on a broken binding writes that request with the site, the binding and the failed evidence. The design phase's prep reads the requests and, when the missing input is copy or a photo, sends the site to the display-copy route or the photo gate before the design unit. The existing `assignment` repair never edits a saved design. (B rebuttal B3)
- D13a. Acceptance is the existing `network-review-verify` gate passing for the build that rendered the design, recorded in the design manifest with the design's hash. There is no separate candidate state: the saved design renders on build, and publication is already held by the review lanes and `network-human-gate` before any deploy, so an unreviewed design never ships. A site still blocked after its repair bound (cost-budget D24) stays before the human gate, where the operator's existing reject and discard actions apply, and the published site is untouched. (B rebuttal B2)

Excluded here: D12 (owners named in split D26).

Consultant rebuttal: B1, B2, B3 (`../slots/forks-rebuttal-B.md`) accepted into D13 and D13a. B4 lapsed with D12.
Consultant dissent: none. B's map D1 holds the same placement and left the skill choice open.

### Variety gate (`issues/chart/satellite-homepage-design/forks/variety-gate.md`)

A's pick (autopilot, 2026-10-23): O1.

Reason: variety is made before the paid units run, so repairs are rare, and it is judged by a thinking reviewer on what people actually see, which no current metric measures. No new threshold to calibrate or game.

Rejected: O2 measures a proxy that a wrapper change can pass while the pages still look alike. O3 spends paid repairs on avoidable sameness.

- D14. Directions relate only to the site's industry, never to the client's real website or brand (operator correction 2026-10-23). The design phase starts with one network plan that gives each site a distinct direction, recorded in the network's files and passed to each site's unit.
- D16. A named pair sends one of its sites back to the design step with the reviewer's reasons. Re-review includes the unchanged sites. (B rebuttal B4)

Excluded here: D15, D17 (owners named in split D26).

Consultant rebuttal: B4 (`../slots/forks-rebuttal-B.md`) lapsed with the operator correction 2026-10-23 removing supplied picks.
Consultant dissent: none. B's map D4 holds the same recommendation.

### Cost budget (`issues/chart/satellite-homepage-design/forks/cost-budget.md`)

A's pick (autopilot, 2026-10-23): O1.

Reason: cost lands only on first design and on named repairs, and a single repair round bounds spend while a site that still fails goes to a person instead of looping. O3 triples spend and adds a human step the operator did not ask for.

Rejected: O2 has no spend bound. O3 as above.

Handoff review 2026-10-23 (A's pick, autopilot, after B leaf review B7 and B8 in `../slots/leaves-review-B.md`): the run stays on two sites with the approved launches. Site-1 is designed by the model, site-2 first carries a planted look-alike (site-1's design bound to site-2's content, hand-written negative input, no launch), the review should name the pair, site-2 gets the one repair as the second design, and the re-review covers both. This gives one known-unacceptable and one known-acceptable case at size two. The review's judgement at the 10-site target size stays unproven and is reported, narrowed here because the operator allowed one paid test. The run moves to a fifth leaf, `homepage-chain-recording` (split D26 note).

- D23. Spend and elapsed time for the plan, each site unit and each repair are recorded in the network's files.
- D24. The design manifest carries a revision number. A site gets one paid repair per revision: the repair raises the revision once, and its re-review, a resume or a re-entry spends nothing new. A site still named after that repair is reported to the operator as blocked with the reviewer's reasons, and only the operator naming the site for redesign opens a new allowance. (B rebuttal B5)
- D25. Operator 2026-10-23: "how much will these tests cost? just do one test". One paid test in total: a single real run on a throwaway two-site network (display copy, network plan, two designs, build, network review), done in `network-variety-review` after the other leaves land. Every other leaf proves its work with recorded fixtures and no paid launch. Charting adds one short `claude -p --model claude-opus-5-5` call to prove the launch command. Estimate at $4/$20 per million input/output tokens (claude-api skill pricing table, cached 2026-10-06): about $3 to $10 for the run, up to about $15 if a repair round runs, and cents for the charting call. Labelled an estimate; no measured case exists.

Consultant rebuttal: B5 (`../slots/forks-rebuttal-B.md`) accepted into D24.
Consultant dissent: none. B asked what budget should end repairs (map D6) and gave no number.

### Split (`issues/chart/satellite-homepage-design/forks/split.md`)

A's pick (autopilot, 2026-10-23): O1.

Reason: each leaf has one owning skill and an independently checkable outcome, and the order follows real input dependencies, not file overlap.

Rejected: O2 too large to review. O3 splits one destination.

Handoff review 2026-10-23 (A's pick, autopilot, after B leaf review B1 and B9 in `../slots/leaves-review-B.md`): a fifth leaf `homepage-chain-recording`, blocked by `network-variety-review`, owns the capture command (proof machinery, so no product leaf builds it for its own proof), the one paid run (D25) and every homepage stage in the satellite fixture spine. The four product leaves prove their code with their own tests on hand-written inputs and claim no spine stage, because one real recording run can only happen after all product code exists. `network-variety-review` keeps D15 to D17 and the D13a acceptance record.

- D26. Epic `satellite-homepage-design` with leaves:
  - `home-display-copy` (D7): content-lane route and sidecar schema. No blocker.
  - `design-render-path` (D1 to D6, D8, D9, D13 request write, D13a manifest field, D18 to D22): new frozen renderer version. Blocked by `satellite-renderer-1-10-3/satellite-renderer-1-10-3` and `home-display-copy`.
  - `homepage-design-route` (D9 font fetch, D10, D11, D13, D14, D23, D24): new satellite homepage design skill, network plan, blueprint phase. Blocked by `design-render-path`.
  - `network-variety-review` (D15 to D17, D13a acceptance record, D25 first two-homepage proof): rendered-review network unit. Blocked by `homepage-design-route`.

Handoff review 2026-10-23 (A's pick, autopilot, after B leaf review B1 and B9 in `../slots/leaves-review-B.md`): a fifth leaf `homepage-chain-recording`, blocked by `network-variety-review`, owns the capture command (proof machinery, so no product leaf builds it for its own proof), the one paid run (D25) and every homepage stage in the satellite fixture spine. The four product leaves prove their code with their own tests on hand-written inputs and claim no spine stage, because one real recording run can only happen after all product code exists. `network-variety-review` keeps D15 to D17 and the D13a acceptance record.

Consultant dissent: none recorded.

## Standing design

`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`

- D7 here is calling the display-copy route from phase prep. D13a here is that the saved design renders on build with no candidate state. D16 here is accepting a review repair request as a dispatch trigger. network-variety-review writes the request.
- Recorded-output rule: no paid launch and no spine stage in this leaf (D25). Plan and design validation are tested on hand-written boundary inputs, never labelled as recordings. The real S2 and S3 recordings come from homepage-chain-recording. Fontsource calls in tests replay recorded responses with source and date (proof P2). (A,B)
- External API rule: the font fetch retries with warnings and then raises the last error with URL, status and body.
- Writer and checker share one rule: the unit's instructions read the functional rules from design-render-path's rule definition, and a drift check compares the two.
- Negative cases written at charting:
  - a plan naming the client or duplicating a direction
  - a font with a non-open licence
  - a second paid repair at one revision
  - an unchanged resume launching nothing

## Chain spine

Spine: `bun run test:satellite-fixture-network` (`.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`, run inside the repo's full verify). New steps follow the fixture README's D17 swap rule (`test/fixture-network/README.md`). One leaf, `homepage-chain-recording`, places every homepage stage, because the one real recording run (cost-budget D25) can only happen after all product code exists. The four product leaves prove their code with their own tests on hand-written inputs and claim no spine stage. Their code is each stage's writer or consumer, and homepage-chain-recording is the stage owner that puts every stage in the spine. (A; B dissents in final check B1: B reads each writer leaf as a stage owner needing its own spine criterion. A holds that one real recording cannot precede the code it records, and no leaf's completion waits on a later leaf.)

| Stage | Step | Kind | Writer code (leaf) | Real consumer code (leaf) | Stage owner, in spine |
| --- | --- | --- | --- | --- | --- |
| S1 | per-site-display-copy | model | display-copy route (home-display-copy) | sidecar verification (home-display-copy), h1 binding (design-render-path) | recorded, homepage-chain-recording |
| S2 | network-design-plan | model | network-plan route (homepage-design-route) | plan validation (homepage-design-route) | recorded, homepage-chain-recording |
| S3 | per-site-homepage-design | model | design unit (homepage-design-route), plus the planted site-2 look-alike (site-1's composition with a distinct palette) as hand-written negative input | design checks and render (design-render-path) | recorded, homepage-chain-recording |
| S4 | per-site-homepage-render | script | renderer 1.11.0 (design-render-path) | capture and review (network-variety-review) | real, homepage-chain-recording |
| S5 | network-variety-review | model | homepage-variety unit (network-variety-review), replayed in order: the negative review over the planted pair, then the re-review over the rebuilt and recaptured repair | network-review-verify (network-variety-review): repair request, then acceptance | recorded, homepage-chain-recording |

Rule owners where writer and checker sit in different leaves:
- The design's functional rules (binding kinds, no script, renderer-owned head and chrome, semantic classes) are owned by design-render-path. homepage-design-route's instructions state them from design-render-path's rule definition, with a drift check.
- The design hash is owned by design-render-path, and network-variety-review imports it.
- The display-copy rule and the look-alike finding schema each sit in one leaf.

## Leaf architecture

Owned surfaces:
- New skill `.claude/skills/design-satellite-homepage/` with `SKILL.md` front matter pinning `model: claude-opus-5-5`, like `test-rendered-satellite-batch`. Routes are `network-plan` and `default` (one site), and its repair entry reuses `default` with the reviewer's reasons (D16). Instructions give the industry, the site's verified copy, the sidecar, photo slots and direction, plus the renderer's functional rules. They give no layout, style or catalog (D11).
- Blueprint `.claude/workspaces/seo/blueprints/satellite-network-v2.md`: the phase `network-homepage-design` goes between `network-photo-gate` (dev-render-satellite, route photo-gate) and `network-build`. It is parallel by site like `network-rendered-review`, and `entry_phases` (now `[content-review, network-photo-gate, network-build, review-prep]`) gains it (D10). The order line under the phase list changes with it.
- Network plan output `00-network/homepage-directions.json`: `[{site_id, direction}]` and the validation that refuses client names, brand, domain and duplicates (D14).
- Phase prep: reads `binding-repair.json`, review repair requests and operator-named sites. It routes to the `display-copy` route or the photo gate first, and skips other sites with a saved design (D13).
- Font fetch script: Fontsource API metadata, then woff2 and licence. Allowed licences are OFL-1.1 and Apache-2.0. Files are saved into the design folder and the manifest `fonts[]` entry is filled (D9).
- Log `00-network/homepage-design-log.jsonl` (D23). Revision bound through manifest `revision` and `repairs_used` (D24).

State changes and consumers:
- New phase in the blueprint. Consumers:
  - The blueprint validator and its tests (`.claude/workflow/scripts/test-satellite-network-blueprint.ts`, `satellite-network/test/v2-entry-phases.test.ts`).
  - The live driver `run-satellite-live-replay.ts`, whose phase walk now meets the new phase.
  - Open for the plan: how `run-satellite-live-replay.ts` handles the new phase on a network with no designs (it must not launch design sessions unasked).
- Phase dispatch reuses the blueprint's existing parallel dispatch. Open for the plan: whether the per-site unit needs a forked batch writer like `design-variant-batch` or runs as `network-rendered-review` units do.
- Manifest written per design-render-path's schema. Its consumer is the renderer.

Exclusions:
- Rendering and binding checks belong to design-render-path.
- The sidecar route belongs to home-display-copy.
- The review unit, repair request writing and acceptance belong to network-variety-review.
- The paid run and spine stages belong to homepage-chain-recording. (A,B)
- design-create-mockup and design-variant-batch stay untouched, because they serve the client website (design-step O4 rejected).
