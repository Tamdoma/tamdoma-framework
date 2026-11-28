---
unit: page-data-spine-rerecord
phase: implement
slot: A
head: e8be7aa1d729f8bb25a85c29804035280296b24c
---

# Implement report — page-data-spine-rerecord

## Waves

- W1 (parallel, 3 workers, worktrees `-u1/-u2/-u3`, commits `5458da181c`, `db4700005d`, `2ea973d469`, cherry-picked):
  - U1: model-facing guidance to `normalizePage` + typed props at derived `src/data/<family>/` / `src/data/pages/`; Step 8 names `homeHref`, `block` optional; vocabulary docs (rules 13/14, Gate 8 item 6, `images[].alt`, `SectionImage.source`, `consumes_shape` member-reader rule).
  - U2: `alt` carried through singular-image normalization; `section-shape-contract.md` deleted; `section-contract.js` pointers to `.ts`.
  - U3: `data-extraction-prep` route gains `prep/derive-page-data`; new subroutine doc; website lane emits `units: []` manifests; `checkManifestRule` advances zero-unit manifests; `family-membership check` gains the `status` bucket via `statusKindForRoute`; three blueprints bind `meta_mapping_path` on `development-data-extraction-prep`.
- W2 (worker `-u4`, commit `669c20ef`, cherry-picked): spine stage 6 runs `extract-template-family.ts` in-process (output byte-equals committed stage-10 inputs); stage 7 runs `--check`; `recordings/stage-6/` deleted (checker regression corpus rehomed to `fixtures/extracted-entries/`); `stages.json`, `capture.ts`, `.page-bindings.json`, `recording-driver-inputs`, `extracted-entries-regressions`, `conditional-consumer-ts-binding` repointed.
- A-side paid step: one granted `capture.ts --stage 10` launch (`check spine-capture-10: 0`) re-recorded the assembly stage on derived page data. A then repaired the stage-11 scaffold (slot-only shells → prop-rendering `SectionContent`/`SectionStats`/`SectionCta`) and updated stage-12 skip/matched expectations for the derived item projection (`28b3b17c3`).

## A-side pin updates

- `inject-context.test.ts` route pin gains `prep/derive-page-data` (`bb12f13458`).
- `validate-handoff-schema.test.ts` artifact-root sweep gains `derive-page-data.inputs.required.output_path` (`e8be7aa1d`).

## Criteria coverage

1. Spine runs the derivation: stage 6/7 real, stage-6 recording gone, stage-10 inputs = derived TEMPLATE envelope — green.
2. Guidance reads typed props at derived paths; no `_approved` page-data read-model — green.
3. Vocabulary/validator/contract surfaces — green.
4. Step 8 `homeHref`/optional `block` — green.
5. Route/blueprint/`units: []`/zero-unit advance — green.
6. Status units get a `status` bucket — green.
7. Consumers bound through `normalizePage`; spine stage-12 coverage passes over the rebuilt dist — green.

## Proof

- `check pds-all: 0 .../check-pds-all-1795557177124-3447170.log` — 439 pass / 0 fail across the 15 touched test files.
- `check pds-spine: 0 .../check-pds-spine-1795557158838-3446369.log` — 105/105 spine green after re-record.
- `check cheap: 0 .../check-cheap-1795557243534-3478003.log` — printed checks command green.
- `akrogon verify`: `verify leaf e8be7aa1d729f8bb25a85c29804035280296b24c: green`.
- Paid grant used exactly once: `check spine-capture-10: 0` (one `--stage 10` launch, no relaunch).

## Known limitations

- `units: []` manifest alongside a record naming a different manifest still advances (recorded in plan).
- Worker deviation adopted: `extract-template-family.ts --members` takes a JSON array of unit_id strings; routes resolve from the writer manifest.
- Stage-12 `skipped` now contains sub-12-char item scalars (`$50`, `Hydro-jet`) — inherent to the item-shaped projection; assertion bounded to that reason.
- The stage-10 recording is model output: asserts cover paths/normalizePage/consumer IDs, not markup text.

## check.fix — slot B repairs (review head `0de428eec` → repair head `96a72737c`)

B repaired F1/F2/F4/F5/F7/F9 (commits `51c8625f2`–`a2b165717`); A repaired the three handed items:

- **F3** (`2e3891a3c` test, `84b26579a` fix): the prep phase's close now sweeps the route's `outputs_written` declarations via the deliverable-verification collector; `derive-page-data` declares `[output_path]/src/data/`. P7 in `phase-close-commit.test.ts` shown red on the unfixed product (`check pds-f3-red: 1`, `.../check-pds-f3-red-1795558508813-3606754.log`) and green after (`check pds-f3-green: 0`, `.../check-pds-f3-green-1795558511237-3606883.log`).
- **F8** (`445f7162f`, removal exception): stage-10 asserts no longer require `sections[` / `params: { service: }` / literal routes; literal contracts kept (normalizePage import, `../data/services/`, no `_approved`, scaffold components, `getStaticPaths`, handoff output path, input bytes). Removed because recorded model output is judged by consumers, never source shape. `check pds-spine-f8: 0`.
- **F6** (`d979bc8ea` driver/proof pair, `96a72737c` recording): the typed-prop composition now commits at `recordings/stage-10/inputs/composition.json`, proven byte-equal to the migrated stage-2 recording by a new stage-6 case; `capture.ts` stages it as `composition_path`; stages 6/7/11 consume the same bytes. Free reproduction over the typed input passed first (`check pds-spine-typed-comp: 0`, includes the real astro build and render coverage), then the grant's second and final launch re-recorded stage 10 (`check spine-capture-10-typed: 0`, claude-sonnet-5-5 medium, `meta.launch` confirmed). Spine suite on the new recording: `check pds-spine-rerecorded: 0` (106 tests).

Repair proof:
- `check pds-all-fix: 0 .../check-pds-all-fix-1795558710785-3630158.log` — 770 pass / 0 fail across the touched suites including close-commit, resolver, deliverable-verification and spine.
- `akrogon verify`: `verify leaf 96a72737cc7d203c92e9744252267da0761bdfc9: green`.
- Paid grant: two `--stage 10` launches total; the second ran only after the free reproduction over the corrected input passed (fresh-call trigger, model-facing input change).

### Removals listed for review

- `composition-spine.test.ts` stage-10 asserts: removed `sections[` token, `params: { service: }` regex, literal member route strings, template-literal prohibition. Cites the refusal this caused (recorded output read `page.sections['service-body']` per-member imports and computed `params` from writer routes — lawful model choices the literals would have rejected) and standing-design's model-choice line. Function checks kept.

### Known limitation update

- Prior note "`units: []` manifest beside a record naming a different manifest still advances" is stale per B's re-read: the different-record refusal runs before the zero-unit branch.

## check.fix — round 2 (repair head `a506beca0`)

B's re-check closed F8's remainder itself (namespace-import-safe reader-call proof, `09e6f9e67`) and handed one item:

- **F10** (`f879b1fef` test, `90ebb16ea` + `a506beca0` fix): the first F3 mechanism swept route `outputs_written` as `commitPhaseClose` roots, committing every dirty path under them — including a project-authored `robots.txt` override `page-assembly-finalize` never writes. P8 on the same harness mirrors the real route's conditional declaration: red on the sweep head (`check pds-f10-red: 1`, `.../check-pds-f10-red-1795559314808-3703485.log`). The sweep is back to `deliverable_dir` only; route-declared written paths now join `resolveStepOutputs`, so the admission baseline records their pre-phase state and the freeze diff commits only dispatch-changed paths — the phase-authored file commits (P7 green), the unmoved override stays dirty (P8 green). `check pds-f10-green: 0`. A follow-on commit keeps `resolveStepOutputs` never-throwing on a malformed non-string `blueprint` field (caught by the blueprint-identity suite: `check pds-all-fix2: 1` → `check pds-all-fix3: 0`, 771 pass).

Repair proof:
- `check pds-all-fix3: 0 .../check-pds-all-fix3-1795559429918-3711418.log` — 771 pass / 0 fail.
- `akrogon verify`: `verify leaf a506beca0d8b240542683a177c1921b462259f1d: green`.
- No paid launch this round.
