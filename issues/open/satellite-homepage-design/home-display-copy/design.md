# Design: home-display-copy

## Binding decisions, verbatim

### Model scope (`issues/chart/satellite-homepage-design/forks/model-scope.md`)

A's pick (autopilot, 2026-10-23): O1, O3, O5.

Reason: O1 keeps one writer and one verification path for all copy, so a headline cannot carry an unchecked claim. O3 gives the model the palette #366 asks for while keeping the one schema that tokens-css and the contrast check already read. O5 gives 14 families plus system stacks, enough for clear difference between ten sites, with no new licence or delivery machinery.

Rejected: O2 duplicates copy verification. O4 leaves the colour unchosen, against the operator's direction. O6 adds licence and delivery work no current need asks for.

Operator correction 2026-10-23: fonts take O6 over O5 (D9). The O5 reason and the O6 rejection above no longer bind; the operator's words make font choice part of the unconstrained design.

- D7. Headline and short display lines are written by a new content-lane route, run at the start of the design phase for each site entering design, into a sidecar file beside the home body (not front matter, so `subroutines/targeted/page-kind-home.md:5` and `:14` stay as they are). It is verified with the content lane's existing proper-noun and claim checks. The h1 binds to the headline, never to the page title. Sites that do not enter design never need the file. (B rebuttal B1)

Excluded here: D8, D9 (owners named in split D26).

Consultant rebuttal: B1 (`../slots/forks-rebuttal-B.md`) showed legacy sites have no way to get a headline without rewriting the home body. A accepted and D7 now runs a bounded display-copy route inside the design phase.
Consultant dissent: none. B allowed either headline owner under copy verification (map D2) and accepted no specific font rule (rebuttal B1 left it open).

### Cost budget (`issues/chart/satellite-homepage-design/forks/cost-budget.md`)

A's pick (autopilot, 2026-10-23): O1.

Reason: cost lands only on first design and on named repairs, and a single repair round bounds spend while a site that still fails goes to a person instead of looping. O3 triples spend and adds a human step the operator did not ask for.

Rejected: O2 has no spend bound. O3 as above.

Handoff review 2026-10-23 (A's pick, autopilot, after B leaf review B7 and B8 in `../slots/leaves-review-B.md`): the run stays on two sites with the approved launches. Site-1 is designed by the model, site-2 first carries a planted look-alike (site-1's design bound to site-2's content, hand-written negative input, no launch), the review should name the pair, site-2 gets the one repair as the second design, and the re-review covers both. This gives one known-unacceptable and one known-acceptable case at size two. The review's judgement at the 10-site target size stays unproven and is reported, narrowed here because the operator allowed one paid test. The run moves to a fifth leaf, `homepage-chain-recording` (split D26 note).

- D25. Operator 2026-10-23: "how much will these tests cost? just do one test". One paid test in total: a single real run on a throwaway two-site network (display copy, network plan, two designs, build, network review), done in `network-variety-review` after the other leaves land. Every other leaf proves its work with recorded fixtures and no paid launch. Charting adds one short `claude -p --model claude-opus-5-5` call to prove the launch command. Estimate at $4/$20 per million input/output tokens (claude-api skill pricing table, cached 2026-10-06): about $3 to $10 for the run, up to about $15 if a repair round runs, and cents for the charting call. Labelled an estimate; no measured case exists.

Excluded here: D23, D24 (owners named in split D26).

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

- No vanity tests: the criteria are the route's output, the shared rule's refusal and acceptance, and the unchanged path for sites without a sidecar.
- Recorded-output rule: this leaf makes no paid launch (cost-budget D25) and places no spine stage. Its tests use hand-written sidecars as boundary inputs, never labelled as recordings. The real S1 recording comes from homepage-chain-recording. (A,B)
- Writer and checker share one rule: the route's instructions state the proper-noun and claim rule, and the field check calls the same implementation the page bodies use, so no second copy exists. (A,B)
- Negative cases written at charting: an unknown proper noun in the headline, and a numeric claim with a missing binding (criterion 2).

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
- `.claude/skills/write-satellite-content/SKILL.md` route table (routes today: default, prep, finalize, verify): a new `display-copy` route and its subroutine file.
- The sidecar `sites/<site>/04-content/home-display.json`: `{ "schema_version": 1, "headline": {"text", "claims"}, "lines": [{"text", "claims"}] }`, `lines` of length 0 to 3, `claims` as the content lane's `ClaimBinding[]` (`scripts/content-weaver-contract.ts`). The schema is parsed once at its boundary by a module the consumers import. (A,B)
- The field check: one shared implementation of the proper-noun rule (`unknownProperNoun`, `scripts/assemble-page.ts`) and the claim rule (`assertClaimBindings`, `content-weaver-contract.ts:886`), split so the field boundary runs it without the page-only dilutor link checks (`:954`). Page bodies keep the link checks. The numeric scan only covers dossier numbers (`:1006`), so the check claims no more than that. (A,B)
- Factual context comes from the same inputs `verify-network.ts` reads before `checkPage` (`:574`, `:605`). (A,B)

Interfaces:
- Route invocation: `write-satellite-content` route `display-copy` with the site id. homepage-design-route's phase prep calls it (design-step D13, model-scope D7).
- Output: the sidecar file above. design-render-path binds the h1 to `headline.text` and `display.line.<n>` to `lines[n].text`. (A,B)

State changes and consumers:
- New file under `04-content/`: `verify-network.ts` `main` walks content for verification. Open for the plan: whether its walk treats an unknown JSON file under `04-content/` as an error, and how the sidecar joins or bypasses that walk without changing results for sites without it.
- Build freshness: design-render-path's design hash covers the sidecar (its criterion 6). This leaf adds no hash key. (A,B)

Exclusions: rendering the headline (design-render-path), calling the route from the blueprint (homepage-design-route), the real recording and spine stage (homepage-chain-recording), any edit to `page-kind-home.md` or the home body (D7).
