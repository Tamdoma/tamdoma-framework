---
slug: serp-wireframe-e2e
slot: B
phase: check.review
date: 2026-11-17
base: d7797f48acdb6e4e0058dd5237e7d25f1629b242
head: 27d00880397b34e250006a66b526b8d3cc1b7179
verdict: ready
---

# Review B

No Fixes, Nits or operator actions. Reviewed the whole three-file diff against the brief, design, plan and implementation report. The worktree is clean. No product behavior or documented product contract changed.

## Criteria and contracts

- C1: the final-head spine runs records through write-content prep on Buffalo, national and e-commerce fixtures. Its complete log reports 126 pass, 0 fail, including all three joined-run cases.
- C2: the test starts with completed first-round writer outcomes, inserts the recorded withheld cockroach routes, rebuilds evidence from saved parses, checks replay unit inputs against the recordings, and runs both real inventory reconciles plus assembly and selective carry. It derives changed inputs from the before/after joined views, verifies both changed and untouched pages exist, checks the exact unfinished set, and checks each added route's brief and carried spec.
- C3: the copy has old-tier sidecars, no homepage wireframe, no brief directory, uncarried specs and complete outcomes. Reader and carry refuse it without spec writes. Real assembly overlays the recorded new format, the gate and every route join pass, and carry voids every outcome on the unchanged writer manifest through changed spec inputs.
- C4: the hand split set has two stems with the same template type. Separate spec files retain each route's independently expected stem and section list through real assembly, reader and carry.

Read the changed fixture README and stages table, their reference-index entry, and the unchanged assembly, write-content rewrite and selected-page rewrite instructions. The new documentation describes the exercised scripts accurately. No AREA.md is changed or deleted.

The recorded round-2 cards are appropriate for C2's bounded replay: the edited page plan and regenerated unit inputs equal their recorded inputs. The brief allows recorded model stages, and the plan explicitly explains this substitution for its hand-card wording. C4 proves the mechanics of a supplied split, not whether finalize should choose a split.

Read the Buffalo round-2 card, first/final service sidecars and capture log as the recorded-choice evidence named by the plan. The added cockroach topics are mapped into the existing stem sections. The comparison of first/final carried values measures changed inputs, not model quality. Snapshot and carry equalities check deterministic transformations and literal propagation of recorded values. No new gate decides model quality, wording or sufficiency, and this leaf changes no model-facing input requiring a fresh capture.

## Verification evidence

Read the kept logs through `akrogon log` and checked their entries in `issues/timings.jsonl`:

- `check spine-final: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/serp-wireframing/serp-wireframe-e2e/implementation/check-spine-final-1794946829763-2376178.log`: the exact planned whole-spine command, unfiltered, 126 pass and 0 fail. Started at 20:20:14Z, after final commit `27d0088039` at 20:20:10Z. No tested file, helper, fixture or runner changed afterward.
- `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/serp-wireframing/serp-wireframe-e2e/implementation/check-cheap-1794946855456-2393973.log`: configured checks ran through `akrogon verify`. Receipt `529bb169-e429-4c2a-bcad-8a29fb2a23f1` in `issues/verify-runs.jsonl` names the reviewed SHA, scope `leaf`, setup exit 0 and cheap exit 0, ending 20:20:55Z. No configured check was blocked or covered as known-red.
- `check e2e-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/serp-wireframing/serp-wireframe-e2e/implementation/check-e2e-green-1794946656373-2303509.log`: all three new cases passed during planning. This focused run is supplemented by the later unfiltered final-head run.

Read all five deliberate-break logs. C2a over-dispatches 26 untouched units; C2b omits changed unit `ants`; C2c omits added unit `cockroaches`; C3 leaves 41 units current; C4 gives `/ants/buffalo-ny` the seasonal stem. Each fails the intended mechanical observation, and all three cases pass afterward in the final-head log:

- `check red-c2a: 1 implementation/check-red-c2a-1794946657450-2304340.log`
- `check red-c2b: 1 implementation/check-red-c2b-1794946672333-2310800.log`
- `check red-c2c: 1 implementation/check-red-c2c-1794946673609-2311418.log`
- `check red-c3: 1 implementation/check-red-c3-1794946674418-2311982.log`
- `check red-c4: 1 implementation/check-red-c4-1794946682453-2314620.log`

The diff skips, filters and disables no planned test or runner configuration. No proof-command correction was needed. Existing final-head evidence is complete, so this review reran no checks and launched no covered operation. The implementation log inventory and timing records contain only local proof/setup/check runs, consistent with the plan/report's zero paid or live launches. Grant count: 0 recorded capture cases against grants[0]'s bound of 8; no grant drawn on in this review.

## Test-Change trailers

All three changed paths match the installed akrogon `src/test-files.ts` path rule.

- `a00803b1c67d0d11476ec2ebacdb2bf6b9072667`: `Test-Change: .claude/hooks/tests/ia-spine.test.ts adds a joined-run describe block with three new cases and imports for the shared reader, unit outcomes and the scratch repo; no existing case or expectation changed`. Accurate against the diff and brief criteria 2–4 / plan U1. Only the existing import list changes outside the added block.
- `27d00880397b34e250006a66b526b8d3cc1b7179`: `Test-Change: .claude/hooks/tests/fixtures/ia-spine/README.md adds the Stage 9 joined-run section named in plan.md Docs; no existing text or expectation changed`. Accurate against the additive diff and plan Docs.
- `27d00880397b34e250006a66b526b8d3cc1b7179`: `Test-Change: .claude/hooks/tests/fixtures/ia-spine/stages.json adds the stage 9 joined-run row named in plan.md Docs; no existing row or expectation changed`. Accurate against the additive diff and plan Docs.

No existing assertion, fixture or recorded output was changed or deleted. No lesson line was removed, and this review holds no reusable Nit to record.

## Phase result

`akrogon phase serp-wireframe-e2e merge --slot B --verdict ready` returned `moved merge` on the unchanged reviewed head.

## Merge attempt 7dc8a89d-f362-4b9a-8a84-91225e7d68e1

Applied top and tested head: `27d00880397b34e250006a66b526b8d3cc1b7179`. Recorded rebase target/base: `d7797f48acdb6e4e0058dd5237e7d25f1629b242`. HEAD and the clean worktree match the handed-off top, with no rebase conflict or new commit.

Land's merge verify receipt `632e0092-57a8-43f3-9da1-16766cb2d123` records setup exit 0 and command `bun run framework:verify` exit 1. Read its kept output with `akrogon log`: `implementation/check-verify-1794948996342-3057140.log`.

The two failures are in unchanged `.claude/skills/test-verify/test/storefront-evidence.test.ts`, under `test:meta-content-coverage`:

- `image evidence records size, srcset choice, lazy state, bytes and remote flags`: line 173, `srcset image not recorded`, received undefined.
- `scroll-0 evidence is identical with and without card measurement`: line 266, images differ between visits (seven expected/received fields differ).

The command ended with its own test and script verdicts, not a killed run. The leaf diff touches only the IA-spine test and its fixture README/stage table. These new cases run local scripts and filesystem copies, not storefront capture, image fixtures or its browser code. No plausible causal change was found. Under the shared red-check rule, retrying `akrogon verify --attempt 7dc8a89d-f362-4b9a-8a84-91225e7d68e1` once on the unchanged head before any repair. This pass has launched no paid/live operation.

Retry receipt `d50c873c-4d45-4dfb-8ba2-eb5d3950ad4a`: `verify verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/serp-wireframing/serp-wireframe-e2e/implementation/check-verify-1794949675022-3381760.log`, followed by `verify merge 27d00880397b34e250006a66b526b8d3cc1b7179: green`. Read the kept retry log with `akrogon log`; both previously failing storefront tests and all three joined-run cases pass. The first failure's image diff shows the gallery unloaded on one visit and loaded on the other. Disposition: inconsistent, with the original and retry logs above. No known-red cover, base run, repair or new commit was needed. The unchanged head retains its final-head done-criteria proof, and the merge suite also runs its joined cases.

Gathered the completion owner's seven leaf briefs from `issues/open/serp-wireframing/` before landing: trust-facts-record, ia-page-detail-drop, wireframe-evidence, wireframe-skill-revamp, seo-planning-narrow, wireframe-readers-move and serp-wireframe-e2e.

`akrogon phase serp-wireframe-e2e merged --slot B --check --attempt 7dc8a89d-f362-4b9a-8a84-91225e7d68e1` returned `ok` for this tested head.
