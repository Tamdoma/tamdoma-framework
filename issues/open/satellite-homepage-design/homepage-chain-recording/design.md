# Design: homepage-chain-recording

## Binding decisions, verbatim

### Design step (`issues/chart/satellite-homepage-design/forks/design-step.md`)

Operator answer 2026-10-23 removed the supplied-pick options (O6, O7) and separated satellite work from the client-website design skills. A's pick under autopilot after that correction: O1, O5.

Reason: O1 is the first point where verified copy and the site's photos both exist, and nothing after it re-runs the model. O5 follows the operator's split between satellite work and the client-website blueprints: a satellite design skill has its own loose instructions, changes to the client mockup skill never reach satellites, and satellites never inherit the client site's design process. A's earlier O4 rested on picks sharing the mockup skill's form, and that reason is gone.

Rejected: O4 ties satellites to a client-website skill the operator separated from them.

- D13a. Acceptance is the existing `network-review-verify` gate passing for the build that rendered the design, recorded in the design manifest with the design's hash. There is no separate candidate state: the saved design renders on build, and publication is already held by the review lanes and `network-human-gate` before any deploy, so an unreviewed design never ships. A site still blocked after its repair bound (cost-budget D24) stays before the human gate, where the operator's existing reject and discard actions apply, and the published site is untouched. (B rebuttal B2)

Excluded here: D10, D11, D12, D13 (owners named in split D26).

Consultant rebuttal: B1, B2, B3 (`../slots/forks-rebuttal-B.md`) accepted into D13 and D13a. B4 lapsed with D12.
Consultant dissent: none. B's map D1 holds the same placement and left the skill choice open.

### Variety gate (`issues/chart/satellite-homepage-design/forks/variety-gate.md`)

A's pick (autopilot, 2026-10-23): O1.

Reason: variety is made before the paid units run, so repairs are rare, and it is judged by a thinking reviewer on what people actually see, which no current metric measures. No new threshold to calibrate or game.

Rejected: O2 measures a proxy that a wrapper change can pass while the pages still look alike. O3 spends paid repairs on avoidable sameness.

- D15. The rendered-review lane gains one network unit that compares all homepages' desktop and phone screenshots together and names each pair that reads as the same design, with reasons tied to composition, type, colour and imagery.
- D16. A named pair sends one of its sites back to the design step with the reviewer's reasons. Re-review includes the unchanged sites. (B rebuttal B4)

Excluded here: D14, D17 (owners named in split D26).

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

- This leaf is proof machinery plus the one paid run. Its known-good case is the paid run (criterion 3). Its deliberate breaks are the dirty worktree, the missing grant literal and the spend line (criterion 2). (A,B)
- Existing machinery it calls: `launchSkillSessionAsync` and `checkChildTier` (`.claude/workflow/scripts/lib/session-trace.ts:179`), `createReplayConsumer` and `seedFixtureNetwork` (`lib/satellite-replay-consumer.ts:179`), `captureSite`. The existing recorder `record-satellite-write-stage.ts` covers the writer stage only (`:3`, `:211`, `:321`), so the round sequence, root transfers, planted input, spend line and cleanup are new and owned here. (A,B)
- Recorded-output rule: the paid run is the one fresh run. Its recordings back S1, S2, S3 and S5. A later model-facing change re-records under a new grant.
- Hand-written negative input: the planted look-alike on site-2: site-1's `home.html`, `home.css`, fonts and direction bound to site-2's content, with a palette distinct from site-1's so token identity differs and the unchanged design-system uniqueness audit (`audit-core.ts:634`, `:1923`) and build (`render-sites.ts:742`) pass. It is placed by the command, not launched, and kept as evidence. If it cannot reach visual review through the existing gates, the run stops and reports, never bypassing a gate. Removing the planted pair from the S5 findings turns the spine red. (A,B)
- Group-size check: one known-unacceptable case (the planted pair) and one known-acceptable case (site-1 with site-2's repaired design) at size two. The 10-site target size stays unproven and the report says so. Narrowed by A at the autopilot handoff review because the operator allowed one paid test and a target-size run needs a new operator grant (cost-budget handoff note). B dissents (final check B8): B holds that only the operator can narrow it. Operator confirmed 2026-10-23 (O1): one two-site test, the 10-site size stays unproven.
- Live run: rounds in order, sessions side by side within a round. Session timeout basis: `SESSION_TIMEOUT_MS = 1_800_000` (`lib/session-trace.ts:14`).
- Held disagreement (B10, rejected by A): screenshots come from the product's existing `captureSite`, and no criterion asks for an end-to-end browser artifact, so no Playwright trace proof is added. (A; B dissents)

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
- The capture command under `.claude/workflow/scripts/` (name open for the plan), in the `record-satellite-write-stage.ts` style:
  - refuses a dirty worktree or a missing grant literal before any launch;
  - creates the run root with `mkdtemp` (`homepage-variety-run-<random>`) and seeds two fixture sites through `seedFixtureNetwork`;
  - runs the rounds: R1 display copy ×2 and network plan; R2 site-1 design; then the planted look-alike, build, audit and capture (no launch); R3 review, then the real verify issuing site-2's repair request; R4 site-2 repair; then rebuild, audit and recapture of both homepages (no launch); R5 re-review, then the real verify accepting both; (A,B)
  - sums recorded `total_cost_usd` before each round and stops past USD 15;
  - writes recordings with `meta.json` (source revision, date, command, `total_cost_usd`) under `test/fixture-network/`;
  - removes the run root and its trust entries on success and failure, then checks they are gone.
- Spine steps S1 to S5 in `run-fixture-network.ts` `buildSteps()`, following the D17 swap rule in `test/fixture-network/README.md`, with the planted pair kept as negative input.

State changes and consumers:
- Recordings: consumed by the spine's replay consumers. Each stage's real consumer is named in the spine table.
- Grant: one run under this leaf's `readiness.yaml` grant. A second run needs new operator approval.

Exclusions:
- Product code of the four other leaves. Repairs to it follow the brief's repair scope only.
- Any change to DOM or token thresholds (D17).
- Any browser trace machinery (B10 held).
