# Plan: local-capture-inputs-stamped

Base `c3a9d03704` (capture-inputs-stamped is on main). Test commit `4d5bb126ca`. No live run, no paid call, no grant used. `akrogon status` prints no `Missing:` line and the design names no credential.

## Read first

- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-local.ts:229-326` (seed copies `local/inputs` to `.temp/local-inputs`, `localPrepHandoff`, `localRewritePrepHandoff`) and `:553-571` (`prepRewrite` picks the sports-injury unit id)
- `.claude/hooks/tests/fixtures/client-voice-spine/website/inputs/rewrite/wireframes/**` (the shape to copy)
- `.claude/hooks/tests/fixtures/client-voice-spine/local/inputs/wireframes/{service,location}.md` (the old local deltas, wording source)
- `.claude/skills/_shared/libraries/wireframe/wireframe.ts:140-230,317,371` (`readWireframes` schema, `sectionBriefs`)
- `.claude/skills/write-content/scripts/carry-wireframe-briefs.ts` (Step 5c)
- `.claude/hooks/tests/recording-driver-inputs.test.ts` (capture-inputs-stamped's prep-step test and the new local case)
- `issues/chart/local-capture-inputs/forks/charting-proofs.md` P1, P2

Gaps: the repo config sets no `grounding.index`, so no index or AREA file was read. `learnings/LESSONS.md` holds no lesson on wireframe sets or capture inputs.

## Decisions

- D1. The test is one new `test()` in `.claude/hooks/tests/recording-driver-inputs.test.ts`, beside capture-inputs-stamped's prep-step test. It builds both handoffs with the exported builders and maps consumer paths back to the repo through the two mounts `seed()` creates (`/<INPUTS_REL>/` to `website/inputs/`, `/.temp/local-inputs/` to `local/inputs/`). The `.temp/local-inputs` literal is repeated in the test because the design limits the exports to the two builders.
- D2. `capture-local.ts` changes only by adding `export` to `localPrepHandoff` and `localRewritePrepHandoff` (done in `4d5bb126ca`).
- D3. The S7 unit id is chosen with `capture-local.ts` `prepRewrite`'s rule (`sports-injury` or `*-sports-injury`) over the mapped units, and the test asserts exactly one match. The mapped id today is `sports-injury`.
- D4. The new local set is a copy of `website/inputs/rewrite/wireframes/` at base: `overrides.yaml`, `_section-source-map/{home,location,secondary-contact,service}.yaml`, `wireframes/{home,location,secondary-contact,service}.md`, `wireframes/briefs/{home,location,secondary-contact,service}.yaml`, `wireframes/briefs/service/services/{sports-injury,pelvic-floor,post-surgical-rehab}.yaml`. The old `home.md`, `service.md`, `location.md`, `contact.md` at the set root are deleted.
- D5. `local-context` delta (P2 shape): inserted after `what-to-expect` in `wireframes/service.md` (section list renumbered), in `wireframes/briefs/service.yaml`, in each of the three page briefs, and in `_section-source-map/service.yaml`. Section entry: `source: {kind: client_fact, ref: facts/local.md}`, `required_topics: []`, a `resolution_brief` that asks for one short paragraph tying the service to a nearby town from the page's assigned area facts (old `local/inputs/wireframes/service.md:23` wording), `word_ceiling: 90`. Source map entry: `source_tier: client_fact`, `source_name: facts/local.md`, `topics: []`, the same `resolution_brief`.
- D6. `areas-served` delta: the location brief (`wireframes/briefs/location.yaml`) and source map entry keep the rewrite source (`locations/summit/geo-areas.md`) and topic, and the `resolution_brief` says to name the nearby towns patients come from, using the page's assigned area facts (old `local/inputs/wireframes/location.md:20` wording).
  - Note for review: the design says the leaf changes this brief "only if the reviewing seat's reading needs it". The brief's What requires the location `areas-served` section to ask for nearby towns from the page's assigned area facts, and the rewrite wording does not mention assigned area facts. A applies the old local wording now so the reviewing seat reads the brief the What names. B may judge this against the design.
- D7. `local/README.md`: the `inputs/wireframes/` bullet is rewritten to say the set is a copy of `../website/inputs/rewrite/wireframes/` (stems, stem and page briefs, section-source maps, `overrides.yaml`), that the service stem, stem brief, all three service page briefs and the service source map add `local-context` from `facts/local.md`, and that the location brief's `areas-served` uses the page's assigned area facts. The reuse bullet adds `rewrite/page-plan.yaml`. Nothing else in the README changes.
- D8. The SAB set (`local/sab-inputs/`) is not touched (design Off route).

## Units and waves

Serial-solo: one unit, so A implements the plan itself with no workers.

- Wave 1, U1. Owns `.claude/hooks/tests/fixtures/client-voice-spine/local/inputs/wireframes/**` and `.claude/hooks/tests/fixtures/client-voice-spine/local/README.md`. Shared test resource: none (offline scripts over committed files). Prerequisite: the test commit `4d5bb126ca`, already landed. Work: D4, D5, D6, D7. Commit with one `Test-Change` trailer per changed, added or deleted fixture file, as capture-inputs-stamped's `68672ed325` did.

Docs: `local/README.md` (D7) is the only doc affected. No agent doc changes.

## Criteria, proof and observations

All proofs are seconds long. Rerun trigger for every row: any change under `local/inputs/wireframes/`, `website/inputs/rewrite/`, `capture-local.ts`, `capture-website.ts` `prepHandoff`, `map-unit-types.ts`, `carry-wireframe-briefs.ts` or `_shared/libraries/wireframe/`.

### Criterion 1: Step 4 and Step 5c exit 0 for S4 and S7, red on the base set

- Boundary: the real `map-unit-types.ts` and `carry-wireframe-briefs.ts` processes, fed the paths `localPrepHandoff()` and `localRewritePrepHandoff([sports-injury])` return.
- Before: map exits 0, both carries exit 1 in `readWireframes` (ENOENT on `local/inputs/wireframes/wireframes`). After: all three exit 0.
- Product failure caught: the S4 or S7 paid session halting at Step 5c on the local set, as in local-recording-tie-rerecord's operator blocker.
- Test: `recording-driver-inputs.test.ts` › `local capture inputs pass the scripted prep steps for the S4 create and S7 rewrite handoffs`.
- Command: `akrogon run-check --name c1 -- bun test --isolate ./.claude/hooks/tests/recording-driver-inputs.test.ts -t 'local capture inputs'`
- Red at planning (test commit, base inputs): `check c1-red-base: 1 .../implementation/check-c1-red-base-1795177537776-1917523.log`. Map step passed. Received `local carry create 1`, `local carry rewrite sports-injury 1`, stack at `readWireframes (wireframe.ts:317)`.
- Conditions:
  - Uses the handoff's own `page_plan_path`, `wireframes_path`, `meta_mapping_path` (D1). The test reads every path from the builders, and asserts the create `wireframes_path` maps to `local/inputs/wireframes`. Traced: no leaf decision changes these values.
  - Create mode carries every mapped unit. The test writes one spec per mapped page and passes no unit id, so the carrier takes every spec (`carry-wireframe-briefs.ts:11-12`). Traced.
  - Rewrite mode carries sports-injury only (D3). The test asserts exactly one id matches and passes only it. Traced: the selection rule is `prepRewrite`'s, and an unknown id would make the carry exit 1.
  - Red on the base set with the exports and test in place: shown above.

### Criterion 2: per-page `local-context` and `areas-served` with non-empty briefs

- Boundary: the spec files `carry-wireframe-briefs.ts` writes in create mode.
- Before: no `local-context` on any service spec. After: each of `sports-injury`, `pelvic-floor`, `post-surgical-rehab` holds `sections.local-context.brief.resolution_brief` non-blank and `summit` holds `sections.areas-served.brief.resolution_brief` non-blank.
- Product failure caught: S5 writers getting no section for the assigned area facts on a service page.
- Test and command: same as criterion 1.
- Conditions:
  - Checked per page, not per stem (P2: a page brief without the section still passes both scripts). Case: temporary edit adding `local-context` to the stem, stem brief, source map and two page briefs but not `sports-injury`'s. Red: `check c2-red-one-page-missing: 1 .../implementation/check-c2-red-one-page-missing-1795177552147-1918798.log`, received `sports-injury local-context false` only, criterion 1 rows green.
  - Section present at all. Case: temporary copy of the rewrite set with no `local-context`. Red: `check c2-red-no-local-context: 1 .../implementation/check-c2-red-no-local-context-1795177543664-1918074.log`, all three service rows false, `summit areas-served true`.
  - Brief non-blank. Traced: `readWireframes` parses `resolution_brief` as `text` (`wireframe.ts:146,207`), and the test also checks `trim() !== ''`.
  - Both temporary sets were removed and the base set restored before the test commit (`git status` clean apart from the two committed files).
- Model-choice part: whether each brief "asks for local area content from the page's assigned area facts" is a model reading (design, standing-design model-choice line). No test holds wording. The reviewing seat reads `resolution_brief` of `local-context` in `local/inputs/wireframes/wireframes/briefs/service/services/{sports-injury,pelvic-floor,post-surgical-rehab}.yaml` and of `areas-served` in `local/inputs/wireframes/wireframes/briefs/location.yaml`, and records its verdict with a reason in its review file. Unproven here: whether S4's Step 5b and S5's writers use those briefs as intended. That is local-recording-tie-rerecord's paid run.

### Criterion 3: rewrite inputs and local recording untouched, capture-inputs-stamped's test green

- Command 1: `akrogon run-check --name c3-diff -- sh -c 'test -z "$(git diff --name-only "$AKROGON_BASE"...HEAD -- .claude/hooks/tests/fixtures/client-voice-spine/website/ .claude/hooks/tests/fixtures/client-voice-spine/local/recording/)"'`. Catches an edit to the shared rewrite set or the replayed recording.
- Command 2: `akrogon run-check --name c3-file -- bun test --isolate ./.claude/hooks/tests/recording-driver-inputs.test.ts`. `website capture inputs pass the scripted prep steps ...` must pass. At the test commit it passed (6 pass, only the new local case failing): `check c3-file-at-test-commit: 1 .../implementation/check-c3-file-at-test-commit-1795177563487-1919845.log`.
- Head must show the whole file green and command 1 exit 0.

### Other checks

- `bun run hooks:typecheck` passed at the test commit: `check typecheck: 0 .../implementation/check-typecheck-1795177571548-1920181.log`.
- The configured `cheap` check runs at implement end as usual. No `merge_checks` or whole-suite requirement is added.

## Open limitations

- The SAB set keeps the old shape (design Off route). `capture-local.ts --case sab` will halt at Step 5c the same way until a later leaf moves it.
- The `areas-served` wording change (D6) is open to B's judgment against the design.

## Implementation notes

- 2026-11-20 (check.fix, review-B F1, refines D3 and criterion 1's conditions). The S7 run uses the handoff's own `inputs.rewrite_unit_ids` and `inputs.page_plan_path`. The ids must equal the single sports-injury selection, Step 4 runs on the S7 plan, and that plan must map the same as S4's. The "rewrite mode carries sports-injury only" condition is now a case instead of a traced reason. Reds: `c1-break-no-rewrite-ids` (builder sends `[]`) and `c1-break-s7-plan` (builder sends `website/inputs/page-plan.yaml`).
