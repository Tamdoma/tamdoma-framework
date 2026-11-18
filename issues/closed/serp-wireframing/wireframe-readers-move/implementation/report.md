# Implementation report: wireframe-readers-move

## Refresh record

| When | Prior base | Prior head | New base | New head | Result |
|---|---|---|---|---|---|
| implement start, 2026-11-17 | e93f59dded | 798662ce51 | 93c15086d7 | d73929a835 | rebased clean; the new main commits (cfd9cded90, 42ff8816e5, 93c15086d7) touch no leaf path |
| before final proofs, 2026-11-17 | 93c15086d7 | 3c7332c7b3 | 57cd18490c | 84d58622bc | 13 new main commits; conflicts in check-candidate-bindings.js (flag allowlist: main's `--coverage-log` plus the leaf's `--compositions`) and composition-validator.md Gate 12 rule list (main's EVIDENCE `unbound-unit` and `binding.outside` text plus the leaf's `id-collision`), both sides kept |

## Base and head

- Base: `57cd18490c` (AKROGON_BASE after the second refresh).
- Committed head: `84d58622bc`.
- Planning-era tests: `e84ccc986d`.

## Waves

Wave 1 was delegated to 3 workers in detached worktrees at `/home/ivan/.akrogon/worktrees/framework/wireframe-readers-move-u{1,2,3}` from d73929a835. The worktrees were removed after the picks.

- U1 write-content carry (`brief-1.md`): picked as `55f21c94d9`, after-pick check `check-pick-u1-1794938906201-3101500.log`.
- U2 compositions (`brief-2.md`): picked as `358e310638`, after-pick check `check-pick-u2-1794938907547-3102090.log`.
- U3 dev and docs (`brief-3.md`): picked as `503efd66b8`, after-pick check `check-pick-u3-1794938913650-3102970.log`.

A did these directly, because the work is fixture and recording paths only and workers edit no tests:

- `skill-dependencies.yaml` (`5bcd99b169`)
- the stages.json trailer (`23e04c7953`)
- U4 composition-spine (`f670375c74`, `6b39113d18`, `8748d5e2c3`)
- U5 client-voice website (`5566baa0e9` through `f5a7577d10`)
- replay corrections (`0a94cfc59f`, `6781b30b00`, `b9d7f24589`, `84d58622bc`)

Each test-path commit carries per-path `Test-Change:` trailers citing criteria 5a/6, D14 and the real run.

## Changed files and reasons

Product files:

- `write-content/scripts/carry-wireframe-briefs.ts` (new, U1). Writes `inputs.sections`, `inputs.page_brief`, `sections.<id>.brief`, `inputs.seo.h1`, `target_word_count: null` and parent lock links into unit specs. It refuses with ROUTE_STEM_*, H1_MISSING and LOCK_UNKNOWN (D1-D6).
- `write-content/subroutines/prep/extract-unit-specs.md` (U1). The Step 2.6 parser is gone. Steps 2.6c/5b call `read-wireframes.ts`, the new Step 5c runs the carry, and the file takes the `page_plan_path` input.
- `write-content/SKILL.md` (U1). Adds the required `page_plan_path` input.
- `write-content/kit/contracts.md` (U1):
  - `sections` is a list for every unit
  - the H1 comes from `inputs.seo.h1`
  - `internal_links[].href` is new
  - page_brief and brief fields are documented
- `write-content/subroutines/units/core-homepage.md` and `custom-page.md` (U1). The fixed outlines are gone, and each unit follows `inputs.sections` (D3).
- `test-verify/scripts/check-writing-pages.ts` (U1). Every unit type needs a string list for `inputs.sections` (D7).
- `write-review-copy/subroutines/lanes/website.md` (U1). Question 4 reads the brief fields from the spec.
- `design-create-compositions/scripts/check-candidate-bindings.js` (U2):
  - a `--compositions` flag
  - consumer-id fragment anchors (D9)
  - an `id-collision` rule (D10)
- `design-create-compositions/subroutines/finalize/composition-validator.md` (U2). Gates 12 and 13 pass `--compositions` and list `id-collision`. The rebase merge keeps main's EVIDENCE and coverage-log text.
- `design-create-compositions/subroutines/prep/page-planner.md` and `SKILL.md` (U2). The planner sets `wireframe_path` from `read-wireframes.ts`, splits units per stem, and declares the `wireframes_path` input (D8).
- `dev-build-astro/kit/pattern-section-container.astro` (new), `scripts/verify-mockup-fidelity.js`, and `subroutines/phases/component-build.md` and `page-assembly.md` (U3). A section root renders `id={sectionId}`, and the fidelity check accepts that dynamic id (D11).
- `test-audit-deliverable/libraries/rules/architecture.md` (U3). The rule pack follows the live wireframe contract (D15).
- `.claude/workflow/skill-dependencies.yaml` (A). The `wireframes_path` note names the W layout, the shared reader and its consumers.
- `.claude/workflow/scripts/record-composition-spine.ts` (A, U4). The writer handoff gets `page_plan_path` and `no_customer_words_approval`, and the planner handoff gets `wireframes_path`.

Fixtures and tests:

- `composition-spine/live/{wireframes,meta-mapping.md,page-plan.yaml}`. W layout, H1 column and page plan (D14). The `/about/` stem is `about` per `resolveStem`.
- `composition-spine/recordings/*`. Real re-record (criterion 5a).
- `client-voice-spine/website/inputs/{wireframes,meta-mapping.md,page-plan.yaml}` and `scripts/capture-website.ts`. W layout, H1 column and page plan, with `page_plan_path` wired into the prep handoff (D14, criterion 6).
- `client-voice-spine/review-plants.ts`. The website plant anchors are re-pointed at the new happy pages. The old anchors occur 0 times in them, and the kinds and expect checks are kept.
- `client-voice-spine/website/inputs/refine/{variant-01-plain.html,annotations.json,summary.json}`. Rebuilt from the new happy homepage. The repair inputs needed no change, because they quote only hb-a1's unchanged literal.
- `client-voice-spine/{website/happy,website/refine,website/repair,review/website,verify/website}`. Real re-records (criterion 6).
- `receiving-contract-draft.test.ts`. `stageDeliverables` stages the wireframe set the planner now requires (D8). No expectation changed.
- `family-membership-spine.test.ts`:
  - "H1-only writer source" now uses `toContainEqual`. The re-recorded hero binds a sourced CTA, so two correct `hero-cta-missing` findings join the display finding.
  - Removal under the proxy exception: the case "recorded composer reports the missing CTA instead of inventing one" and the about-hero rationale regex `/disagrees|not bound/`. Both refused the real re-record 8748d5e2c3: the service hero binds `ctaText`/`ctaHref` to the writer's `[Call (440) 555-0164](tel:...)` link, and the about rationale reads "Conflict: ... The CTA props are left unfilled". The cited line is standing-design.md line 11. "recorded service hero resolves on every member with no findings" still catches an unsourced CTA binding.
- `client-voice-spine.test.ts` `expectWebsitePages`:
  - custom pages check their markers against `inputs.sections` (was `toBeNull` plus the fixed outline)
  - the custom H1 checks against `inputs.seo.h1` (was `page_title`)
  - the verify-log `HALT: MISSING_INPUT` expectation is deleted

  All three are contradicted by D1-D7 and the real happy re-record.

## Done-criteria and evidence

All proofs ran on the committed head `84d58622bc` in one run, unless a line says otherwise. Result: 829 pass, 0 fail (`check-final-proofs-1794941143852-4175091.log`).

| Criterion | Test or evidence |
|---|---|
| 1 prep carries briefs, ceilings, sections, null target, H1, lock links | `ia-spine.test.ts` `[wcp-c1]` buffalo, national, ecommerce |
| 2 homepage from `home` stem, no null path | `[wcp-c1]` home block; `check-writing-pages.test.ts` null-sections cases for service-page, custom-page, core-homepage |
| 3 lock fragments and id collisions | `wireframe-readers-move.test.ts` `[c3-accept]`, `[c3-refuse-sliced/multi/renamed]`, `[c3-collision]` |
| 4 section root `id = sectionId` | `[c4-build]` (real astro build), `[c4-fidelity]`; `internal-gate-function.test.ts` green |
| 5 `## Sections` parsed only in the shared reader and hook | `[c5-search]` |
| 5a composition-spine re-recorded | record run `check-u4-record-1794939533489-3254653.log` at f261f9b3d5 (pre-rebase id of 6b39113d18); replay `family-membership-spine.test.ts` (incl. the record check "wireframe briefs: ...") and `receiving-contract-draft.test.ts` |
| 6 client-voice website re-recorded | happy `check-u5-happy-1794940254431-3604305.log`, review `check-u5-review-1794940653088-3831187.log`, verify `check-u5-verify-1794940768197-4039064.log`, refine+repair `check-u5-refine-repair-1794940962366-4087564.log`; record check "website wireframe briefs > website/happy prep specs carry ..." (`check-c6-happy-check-1794940263253-3805877.log`); replay `client-voice-spine`, `website-writer-voice`, `website-rewrite` |
| 7 IA spine stage 8 | `[wcp-c1]` x3, `[wcp-c2]`, `[wcp-c7]` |

Model-choice criteria have their record checked by function only, as the plan's model-choice readings state. The choices themselves (composer CTA binding, review edits, writer copy) are read from the recordings and not tested. The reviewing seat reads them in:

- `composition-spine/recordings/design-compose-batch/artifacts/compositions/`
- `client-voice-spine/review/website/`

## Commands and results

| Command | Head | Result | Log | Wall |
|---|---|---|---|---|
| `checks.cheap` (install, guard own-modules, `framework:verify:cheap`) | pre-recording head | 0 | `check-cheap-1794939113502-3144046.log` | 20s |
| `bun run contracts:verify` | after picks | 0 | `check-contracts-1794938930281-3106327.log` | seconds |
| proofs c3/c4/c5, c2, c1/c7 | f261f9b3d5 (pre-rebase) | 0 (8, 40 and 123 pass) | `check-proof-c3c4c5-...`, `check-proof-c2-...`, `check-proof-c1c7-1794939133424-3157673.log` | 15s for c1/c7 |
| `record-composition-spine.ts` case 1 | 9e0f685dc5 | 1, NO_CUSTOMER_WORDS | `check-u4-record-1794939173245-3167551.log` | 31s |
| `record-composition-spine.ts` case 2 | f261f9b3d5 | 0 | `check-u4-record-1794939533489-3254653.log` | 303s |
| `capture-website.ts --case happy` | 066d4dad59 | 0 | `check-u5-happy-1794940254431-3604305.log` | 358s |
| `capture-review.ts --case record --lanes website` try 1 | 6c4fb37ee3 | 1, plant anchor missing, no session | `check-u5-review-1794940280801-3806905.log` | seconds |
| `capture-review.ts --case record --lanes website` try 2 | 7c31947fb5 (pre-rebase) | 0 | `check-u5-review-1794940653088-3831187.log` | 180s |
| `capture-verify.ts --case record` | 7c31947fb5 (pre-rebase) | 0 | `check-u5-verify-1794940768197-4039064.log` | about 99s |
| `capture-website.ts --case refine+repair` | pre-rebase id of 89b484b1d1 | 0 | `check-u5-refine-repair-1794940962366-4087564.log` | 149s |
| final proofs, 12 test files `--isolate` | 84d58622bc | 0, 829 pass | `check-final-proofs-1794941143852-4175091.log` | about 60s |
| `bun run hooks:typecheck` | 84d58622bc | 0 | `check-typecheck-1794941150937-4184245.log` | seconds |

Red replays found on the way, with their fixes:

- `check-c5a-family-1794939545774-3447421.log`: 3 fail, fixed by the hero corrections and removals.
- `check-c5a-comp-*`: 3 draft fail, fixed by the staged wireframes.
- `check-c6-replay-1794940993582-4144780.log`: 3 fail, fixed by the custom-page corrections.

All are green in the final run.

Worker logs (cited in the worker returns):

- U1: `check-u1-stage8-1794938862648-3085866.log`, `check-u1-cwp-1794938863110-3086520.log`, `check-u1-c5-1794938863341-3086948.log`, `check-u1-cv-26b-1794938864060-3087205.log`, `check-u1-typecheck-1794938868551-3087859.log`
- U2: `check-u2-c3-1794938824191-3065369.log`, `check-u2-checker-1794938826912-3065677.log`, `check-u2-family-1794938827212-3067676.log` (the planned `wireframe briefs` case was red as expected before the re-record)
- U3: `check-u3-c4-final-1794938711254-3015411.log`, `check-u3-gate-final-1794938711824-3015789.log`

`akrogon verify` in the leaf worktree on `84d58622bc`: `verify leaf 84d58622bc0e4f285fd41016215b1cdcb1346719: green`, exit 0, wall 25s (19:45:56 to 19:46:21).

## Known limitations

- L1-L5 from plan.md stand:
  - L1: the local, ecommerce and website `rewrite` recordings keep the old wireframe inputs. The website rewrite case still reads the flat `inputs/wireframes` path in `capture-website.ts` and was not re-run.
  - L2: no dev-build recording.
  - L3: EmDash is out of scope.
  - L4: no fixture splits a template across stems or has a member id collision.
  - L5: the build subroutines read `wireframe_path` in model hands.
- U1:
  - `carry-wireframe-briefs.ts` re-dumps specs with js-yaml, so YAML comments in specs are lost.
  - An unknown unit id gives ENOENT, not a coded refusal.
  - The custom-page contract still requires `page_title`.
- U2: a rendered route now always offers its consumer-id anchors. Biome ignores the checker file.
- U3:
  - `{sectionId}` is accepted even when the mockup root has no id.
  - A `class:list` class reads as empty, which is a warning only.
  - The architecture.md landing lines are untouched.
- The fixture section ids are not all in the producer section-id vocabulary. The reader does not check vocabulary.
- The verify case wall time is bounded from the commit time to the log time, so it is approximate.

## Unverified criteria

None. Every done-criterion has a green proof on `84d58622bc`. The recorded model choices (composer bindings, review edits, writer wording) are read, not tested, per the model-choice line.

## Grant count lines

- `grants[0] recorded capture case, bound 12, used 0 before this launch, unit U4 composition-spine re-record (record-composition-spine.ts: writer prep, write-batch, page-planner, design-compose-batch in one case), head 9e0f685dc5`
  - after: used 1. Run 45316150, wall 31s, exit 1 (`check-u4-record-1794939173245-3167551.log`). The writer prep session halted `NO_CUSTOMER_WORDS` at Step 0b: the recorder predates the VoC gate on main. No later stage launched. Fixed in the U4 recorder by passing `no_customer_words_approval` (capture-website convention). The same commit renames the `/about/` stem to `about` per `resolveStem`.
- `grants[0] recorded capture case, bound 12, used 1 before this launch, unit U4 composition-spine re-record (retry after the Step 0b fix), head f261f9b3d5`
  - after: used 2. Run at f261f9b3d5, wall 303s, exit 0 (`check-u4-record-1794939533489-3254653.log`). Prep session 32230d16, planner 3e8e4dab, one composer batch. Recordings committed in 774d25aa56.
- `grants[0] recorded capture case, bound 12, used 2 before this launch, unit U5 client-voice website happy (capture-website.ts --case happy: write-content prep, write-batch), head 066d4dad59`
  - after: used 3. Run 78528cb4, wall 358s (prep 172s, write 113s, verify 72s), exit 0 (`check-u5-happy-1794940254431-3604305.log`), cost $2.00.
- `grants[0] recorded capture case, bound 12, used 3 before this launch, unit U5 client-voice website review (capture-review.ts --case record --lanes website: write-review-copy), head 6c4fb37ee3`
  - after: used 3 (no session launched). Run 3a14a1d6, exit 1 (`check-u5-review-1794940280801-3806905.log`): plant sense find occurs 0 times in the new sports-injury page. Plants re-anchored in 784d0fda1f.
- `grants[0] recorded capture case, bound 12, used 3 before this launch, unit U5 client-voice website review (retry after the plant re-anchor), head 784d0fda1f`
  - after: used 4. Run e54258a4, wall 180s, exit 0 (`check-u5-review-1794940653088-3831187.log`), plants 7/7, edits 6/6, approved 1/1, cost $0.97. Evidence root cleared with `--case cleanup`.
- `grants[0] recorded capture case, bound 12, used 4 before this launch, unit U5 client-voice website verify (capture-verify.ts --case record: test-verify), head 7c31947fb5`
  - after: used 5. Run ef432d1a, wall about 99s (committed 19:37:49, exit 19:39:28), exit 0 (`check-u5-verify-1794940768197-4039064.log`). Evidence root cleared with `--case cleanup`.
- `grants[0] recorded capture case, bound 12, used 5 before this launch, unit U5 client-voice website refine+repair (capture-website.ts --case refine+repair: design-create-mockup refine, write-content sync, write-batch repair), head fdeaf8e778`
  - after: used 7 (two cases). Exit 0 (`check-u5-refine-repair-1794940962366-4087564.log`): refine wall 118s (refine 95s, sync 23s, cost $1.06, coverage pass matched=29 missing=0 invented=6), repair wall 31s (cost $0.24). Absence check clean.

## check.fix round 1 (2026-11-17)

- Refresh: rebased onto `origin/main`. Prior reviewed base `57cd18490c`, prior reviewed head `84d58622bc`. B's check.repair head before refresh `4107a79823`. New base `10f779e460`, rebased B repair head `ac300329c2`. No conflicts.
- Input: review-B `Handed to A` lists only F2. A's review has no Fixes. No operator actions.
- F2 repair: `0a5b337e04` (before `ac300329c2`, after `0a5b337e04`). The website `brief_miss` plant's `present "Saturday"` expectation is removed from the capture and replay verdict. It becomes expect kind `judged`. `plantResults` skips it, and `editsLogged` still requires a complete Edits row on `location-pages/summit.md`. Cited output: the recorded review restores the hours with a source and a reason (`review/website/log.md:28`). The reviewing seat judges coverage from that row, the before/after pages and the spec (standing-design.md line 11, design L1). No paid launch. Grant use stays 7/12.
- Proofs on `0a5b337e04`:
  - `check fix-a-f2-typecheck: 0 implementation/check-fix-a-f2-typecheck-1794942136782-590542.log`
  - `check fix-a-final-proofs: 0 implementation/check-fix-a-final-proofs-1794942183091-598296.log`: 830 pass, 0 fail, 12 files, 32.77s. These are the same 12 files as B's final proof.
- Handed-off base `10f779e460`, handed-off head `0a5b337e04`.
- `verify leaf 0a5b337e043156afa026643bdfbb41506acd5140: green`, exit 0.

## check.fix round 2: merge red, attempt 6a3a5ca7 (2026-11-17)

- Refresh: the branch was already at the rejected head `a983ca4dc1` on `origin/main` `e8ba3d4cd9`. AKROGON_BASE is `e8ba3d4cd9`. The post-repair refresh also found main unmoved.
- Rejected run: merge verify `ba128361`, command `bun run framework:verify`, base `e8ba3d4cd9`, head `a983ca4dc1`. `hooks:selftest` had 8 failures (review-B F4-F7). The same log also shows `framework:verify:rest-c` red in `test:action-check` with 8 cases. Five landing cases hit the F7 id-collision. Three template-anchor cases had `ownHref=#details` unresolved.
- Reproducing command (red on `a983ca4dc1`): `bun test --isolate ./.claude/hooks/tests/{validate-handoff-schema,thin-admission,business-record-lane-resume,review-copy-edit,landing-label-coverage}.test.ts`. Result: `check fix-merge-red-repro: 1 implementation/check-fix-merge-red-repro-1794944055125-1341872.log`, 313 pass, 8 fail. These are the same 8 tests the merge reported. `test:action-check` was red on the same head, 8 [FAIL] cases.
- Repairs, from before `a983ca4dc1` to after `90ce3d5eb9`:
  - F4, `ec417cfab4` (product): `design-create-compositions/SKILL.md` declares `wireframes_path` as required on the website blueprints, the same `when` as `prep/page-planner`. It is no longer optional-only. `check fix-f4: 0 implementation/check-fix-f4-1794944090795-1345266.log`.
  - F5, `9808dbedb3` (test fixtures): the three write-content prep handoffs carry `page_plan_path`, the input `extract-unit-specs.md` requires. `check fix-f5: 0 implementation/check-fix-f5-1794944114391-1355289.log`.
  - F6, `d640f1752a` (test fixtures): the website review-edit anchors quote sentences of the re-recorded refine homepage. The cases still cover a clean prose edit, a refused approved-text change and a clean note edit. `check fix-f6: 0 implementation/check-fix-f6-1794944137372-1358307.log`.
  - F7 and action-check, `90ce3d5eb9` (test fixtures):
    - The five landing mockups get `data-section` on each `<section>` root, per `design-create-mockup/kit/contracts.md:42`. Recorded mockups already carry it. `id-collision` exempts only `data-section` roots.
    - Three template-anchor cases change `ownHref` from `#details`, a writer heading slug that is no longer rendered (D10, F1), to `#links`, the rendered consumer id.
    - No expectation changed. `check fix-f7: 0 implementation/check-fix-f7-1794944243558-1365234.log`.
- Unrelated reds in the same merge log. The leaf has no diff in their areas, and each was green on a single retry:
  - `test:offer-tracking`: `check fix-retry-offer-tracking: 0 implementation/check-fix-retry-offer-tracking-1794944308104-1367803.log`
  - `test:variant-parity`: `check fix-retry-variant-parity: 0 implementation/check-fix-retry-variant-parity-1794944395251-1370031.log`
  - `test:remote-image`: `check fix-retry-remote-image: 0 implementation/check-fix-retry-remote-image-1794944397844-1375862.log`
- Rerun on `90ce3d5eb9`:
  - Reproducing command: `check fix-merge-red-rerun: 0 implementation/check-fix-merge-red-rerun-1794944414572-1377065.log`, 321 pass, 0 fail.
  - `bun run test:action-check`: `check fix-action-check: 0 implementation/check-fix-action-check-1794944415887-1377922.log`.
  - Leaf proof set (the same 12 files): `check fix-final-proofs: 0 implementation/check-fix-final-proofs-1794944443085-1378958.log`, 831 pass, 0 fail.
  - Typecheck: `check fix-typecheck: 0 implementation/check-fix-typecheck-1794944446755-1387888.log`.
- No paid launch. Grant use stays 7/12.
- `verify leaf 90ce3d5eb9c9ece0e054c21fa18850f18e66b236: green`, exit 0. Handed-off base `e8ba3d4cd9`, head `90ce3d5eb9`.
