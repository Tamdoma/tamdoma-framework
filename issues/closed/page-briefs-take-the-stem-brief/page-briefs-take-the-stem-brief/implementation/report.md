# Implementation report: page-briefs-take-the-stem-brief

Slot A, implement, 2026-11-19. Mode: subagents. Wave 1 held two units (U1, U2), so the run was delegated, not serial-solo.

## Base and head

- Planning base `a8cf0aa87`, test commit `c3938077c`.
- Refresh 1, before units: base `a8cf0aa87` → `122ebe5e5`, head `c3938077c` → `dd5dd683a`. Main's new commits touch only arch-create-ia and one ia-spine stage 4 case, not wireframe surfaces.
- Refresh 2, after units: no move. Base `122ebe5e5`, head `6a637b476`.
- Committed head handed to review: `a7f53662f` (`6a637b476` plus one trailer-only empty commit).

## Commits

- `dd5dd683a` test: `[psb-c1]`, `[psb-c2]`, `[psb-c3]` (planning, rebased).
- `d8cb668a9` lane pick of U1 `afba1c6e2`: `fix(assemble-wireframes): page briefs take the stem brief and filter card sub-points`.
- `6a637b476` lane pick of U2 `ea55521bc`: `docs(arch-create-wireframe): targeted apply-change states what a finalize rerun keeps`.
- `a7f53662f` trailer-only empty commit: 77 `Test-Change:` lines, one per regenerated recorded brief. The `check.review` move refused without them because the fixture paths match `src/test-files.ts`.

## Changed files and reasons

- `.claude/skills/arch-create-wireframe/scripts/assemble-wireframes.ts`
  - D1: `pageSection` sets `resolution_brief: section.resolution_brief`.
  - D2: card sub-points are filtered by `!view.banned.has(text) && !operatorRequired.has(text)`, and each kept one keeps its parent's source.
- 77 recorded page briefs under `.claude/hooks/tests/fixtures/ia-spine/wireframes/{national/run,ecommerce/run,buffalo/run,buffalo/first}/deliverables/architecture/wireframes/<case>/wireframes/briefs/`. D5: assembly regenerated them on the recorded cards and sidecars, with no hand edits. Check: `git diff -U0` over the fixture tree minus `resolution_brief:` lines = 0 lines (727/727 counting the 2 script lines). No recorded sub-point equalled a ban or operator topic, so D2 changed no recording.
- `.claude/skills/arch-create-wireframe/subroutines/targeted/apply-change.md`: one Domain Notes bullet (D6, criterion 4).

Docs: `apply-change.md` is the one doc the plan names. No other doc is made stale: `pool-stems.md:64` already says the sidecar brief holds for every page of the stem.

## Criteria and evidence (all on head `6a637b476` unless stated)

1. Criterion 1, `[psb-c1]`: `check psb-c1: 0 .../implementation/check-psb-c1-1795058051646-800471.log`. Red on base: `check-psb-red-base-1795057728541-530064.log` (plan.md).
2. Criterion 2, `[psb-c2]`: `check psb-c2: 0 .../implementation/check-psb-c2-1795058052093-800722.log`. Red on base: same log. Conditions K4-K7 were shown red at planning (plan.md).
3. Criterion 3, `[psb-c3]` plus the whole suite: `check psb-suite: 0 .../implementation/check-psb-suite-1795058072182-801303.log`, 135 pass, 0 fail, 19.93 s.
4. Criterion 4: the `apply-change.md` bullet, read by the reviewing seat:
   > A finalize rerun rewrites every sidecar, so a sidecar edit lasts only until then. A fix lasts past that rerun only as one of the four `overrides.yaml` fields the operator writes: `required_sections`, `prohibited_sections`, `required_topics` and `prohibited_topics`. These cover section lists, added topics and topic bans. A brief text change has no lasting home, so re-apply it after a finalize rerun.

## Commands

- Worker U1: `check u1-psb-hand: 0 .../check-u1-psb-hand-1795057997676-768320.log` (2 pass), `check u1-stage6: 0 .../check-u1-stage6-1795058014644-778789.log` (28 pass).
- After the U1 pick, on the lane: `check pick-u1-stage6: 0 .../check-pick-u1-stage6-1795058042089-792607.log` (28 pass). U2 is prose only, so no changed-tests command ran after its pick. `cheap` covers its `skills:scan`.
- `akrogon verify` on `6a637b476`: `verify leaf 6a637b476a95f26bb6134e48ba689c1284041270: green`, wall 33 s. On `a7f53662f` (same tree): `reuse receipt 454b4924-63aa-4bcf-bd75-4b714e95ec64 tree=efcc43b6831b8f1050e839794d8a6608b22cca8b`. The proofs above hold, since the empty commit changes no file.

## Worker returns

- U1 (`brief-1.md`): commit `afba1c6e2`, all four report fields filled, no mismatch.
- U2 (`brief-2.md`): commit `ea55521bc`, all four report fields filled, no mismatch.
- Both worker worktrees were removed after the picks.

## Grants and paid runs

None. No paid or live call ran.

## Known limitations

- Stage 6 is formally stale by the README's literal prose trigger (`apply-change.md`). The re-record belongs to claims-need-a-record (plan N1).
- Stage 7 is formally stale because its re-record trigger names "the case recorded wireframes", whose brief text changed. Its replays pass (plan N2). No re-record ran in this leaf.

## Unverified criteria

None.

## check.fix — 2026-11-19

Input: the `Handed to A` list from review-B's `check.repair` entry. One item, F1: criterion 1's split-stem case.

### Refresh

- Prior reviewed base `122ebe5e5`, prior reviewed head `a7f53662f`.
- Refresh: base `122ebe5e5` → `4f6f3cd83`, head `a7f53662f` → `6cb3ee7bb`. Main's ten commits touch write-content and test-verify, not wireframe surfaces (`git diff --stat 122ebe5e5 origin/main` over the arch-create-wireframe, shared wireframe and ia-spine paths is empty).
- Refresh after the repair commit: no move.
- Handed-off base `4f6f3cd83`, handed-off head `91fd968ef`.

### F1 repair

- Commit `91fd968ef` `test(ia-spine): psb-c1 split stem resolves service-intro in its own words`. The check.fix case exception applies: the criterion was handed over as missing a case, written on the existing `writeSidecars`/`editYaml`/`assemble` helpers B named. The commit carries a `Test-Change:` trailer citing review-B F1 and brief criterion 1.
- Change: after `writeSidecars(set, split)`, the split sidecar (`service-location-seasonal`) gets its own `service-intro` brief. The case asserts the base sidecar's text differs, and that `/mosquitoes/buffalo-ny`'s page brief takes the split text. The all-sections loop then compares every page to its own sidecar.
- Green on current assembly: `check f1-psb-c1-green: 0 .../implementation/check-f1-psb-c1-green-1795058443306-970697.log`.
- Red under a deliberate break, with `pageSection` reading the brief from `sidecars.get(sidecar.base_stem ?? stem)` (discarded, never committed): `check f1-psb-c1-break-base-text: 1 .../implementation/check-f1-psb-c1-break-base-text-1795058444138-971311.log`, `error: /mosquitoes/buffalo-ny takes its own sidecar`, Expected `"Say what changes for this pest in the warm months first."`, Received `"Open the service-intro section with what this visitor checks first."`.
- No product code changed.

### Proofs on `91fd968ef`

The test file changed, so all three proofs reran.

- `check fix1-psb-c1: 0 .../implementation/check-fix1-psb-c1-1795058456416-986769.log`
- `check fix1-psb-c2: 0 .../implementation/check-fix1-psb-c2-1795058456917-987136.log`
- `check fix1-psb-suite: 0 .../implementation/check-fix1-psb-suite-1795058485796-987820.log` (135 pass, 0 fail, 28.71 s)
- `akrogon verify`: `verify leaf 91fd968ef2a4e43eb836f50b845c739ca1fcc178: green`

Repair before and after commits: `6cb3ee7bb` → `91fd968ef`.
