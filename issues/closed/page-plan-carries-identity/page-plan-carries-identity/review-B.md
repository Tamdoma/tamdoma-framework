---
leaf: page-plan-carries-identity
slot: B
phase: check.review
base: 122ebe5e5ded66ebcc2b62a567ff0c3cbccd49ea
head: d9d6a35dff99915aea8497b8ecd1875f92b48c2f
verdict: fix
---

# Slot B review

## Fixes

- **F1. Stamp before the checks on the targeted IA route.** `.claude/skills/arch-create-ia/subroutines/targeted/apply-change.md:39–43,45–51` is the shipped route for accepting a title suggestion or adding a first article. After the article and its hub are added, its Checks step requires `check-page-plan.ts` to pass before the subroutine returns. The step omits the stamp, and the new entries lack identity by design. The checker therefore rejects the new entries before the route's return condition is met. The accepted-title path also invokes the checker directly. Put the stamp between the final tree/plan edit and that check, including edits made to resolve a keyword duplicate. The parent skill currently places the Keyword Duplicate Check after the Page Plan Check and its repair instructions rerun only the duplicate check (`SKILL.md:314–354`). The recorded Buffalo tree-edit case in `check-final-page-identity-1795057831308-662247.log` demonstrates that a keyword edit leaves a mismatch until a restamp. This is a criterion 6 ordering defect in the shipped instructions.
- **F2. Supply a stamped plan to the composition-spine recorder's writer and planner.** The capture command in `fixtures/composition-spine/recordings/write-content/meta.json` runs `.claude/workflow/scripts/record-composition-spine.ts`. Its materializer copies `live/page-plan.yaml` as-is (lines 182–203), which the writer handoff passes to Step 4 (lines 328–360). On that exact committed input, `map-unit-types.ts` exits 1 with `PAGE_PLAN_UNSTAMPED` for `/plumbing-repair/`. Its paired `live/ia/ia.md` is a flat inventory, so stamping the existing inputs exits 1 with `IA_TREE_INVALID`. The same recorder's planner handoff (lines 488–509) has no `page_plan_path` and still asks for IA `pageType`. The stage-2 recapture command documented in `fixtures/composition-spine/recordings/README.md` also dispatches the website planner without `page_plan_path` from `fixtures/composition-spine/scripts/capture.ts:205–249`. These real input paths break writer prep and omit the source the planner now requires. Migrate the inputs for future captures and pass the plan in the handoffs. This hits the criterion 3 consumer migration and the criterion 5 planner contract. Offline CLI evidence is in `implementation/check-review-b-identity-diagnostics-1795058161542-861554.log`. The related parent SKILL input prose and Step 2 still direct the model to read classifications from `ia_path` (`.claude/skills/design-create-compositions/SKILL.md:158–168,211–214`).
- **F3. Name the stamp when a hand edit blanks an identity value.** Criterion 2 requires the stamp script to be named for a differing or missing identity value. The plan names hand-edited identity as the source. On a copy of the recorded Buffalo plan with just its first `keyword` changed to YAML null, the checker exits 1 with `PAGE_PLAN_INVALID` and tells the operator to rerun the entire IA. `PLAN_ENTRY_SHAPE` rejects the value before `identityProblems` can name the stamp, although the stamp replaces that field. Keep shape rejection and give the stamp instruction for invalid identity fields too. The existing missing and different cases only delete a key or substitute nonblank strings, so this path escapes them. See `implementation/check-review-b-identity-diagnostics-1795058161542-861554.log`.

## Verification

- The final recorded `akrogon verify` cheap check is green. Read back `implementation/check-cheap-1795057958213-722981.log` and confirmed the exit in `issues/timings.jsonl`. The diff passes `git diff --check`.
- Criteria 1–4 use the planned Bun test files. The implementation ran the full unfiltered `page-identity.test.ts`, which contains every selected pci-c1 through pci-c4 case and produced 35 passes. The final IA-spine run has 132 passes and includes the last hand-plan writer edit. Read back `implementation/check-final-page-identity-1795057831308-662247.log` and `implementation/check-final-ia-spine-2-1795057889733-681798.log`. The planning red logs cover 35 cases across the four selectors, with the three expected recorded-plan guards green. There is no changed verification config or filter that skips a planned case. No proof command correction was claimed. The later hand-plan writer edit is confined to the IA-spine suite and its current run includes it.
- Criterion 5's page-planner frontmatter and Steps 1–2 read the plan and the website variant declares the input. All three website blueprints explicitly bind it in `composition-maps-prep`. The extra handoff schema run passed 298 tests, including shipped phase handoff encoding. See `implementation/check-review-b-handoff-schema-1795058163232-861556.log` for that result and F2 for the manual recording dispatches outside the blueprint resolver.
- Criterion 6's parent IA skill includes stamp instructions after writing and before the plan check. The Page Plan table and tree-output instructions agree that the script writes all five fields, with `tree_parent` absent on roots. The targeted ordering gap is F1. Read the linked area and reference index, the changed producer and consumer docs and the audit rule that invokes the checker. The diff changes no `AREA.md`.
- Grant count is zero. The implementation record, kept check names and leaf timings agree. The review ran the two local checks above and launched no paid session or live operation.

## Test-Change trailers

Checked `122ebe5e5..d9d6a35df` against `src/test-files.ts`. These are the paths named by each trailer and the result of checking its cited source.

| Commit | Path | Source judgment |
| --- | --- | --- |
| `d9d6a35df` | `.claude/hooks/tests/ia-spine.test.ts` | Criterion 2 and D12 apply to the refreshed multi-office writer. The reported first red is an identity mismatch on its home entry. The final replay restores the check without altering expected output. |
| `9f0f360e5` | `.claude/hooks/tests/fixtures/url-rule-national/README.md` | Matches the new parser import and stamped-plan mapping in the replay. |
| `9f0f360e5` | `.claude/hooks/tests/fixtures/url-rule-local/README.md` | Matches the same replay implementation. |
| `ef31d1fc5` | `.claude/hooks/tests/fixtures/ia-spine/ia/buffalo/run/page-plan.yaml` | Criterion 1 and D11 require the stamp. The fixture equality test covers the regenerated Buffalo plan. |
| `ef31d1fc5` | `.claude/hooks/tests/fixtures/ia-spine/ia/national/run/page-plan.yaml` | Same criterion and equality proof for national. |
| `ef31d1fc5` | `.claude/hooks/tests/fixtures/ia-spine/ia/ecommerce/run/page-plan.yaml` | Same criterion and equality proof for ecommerce. |
| `ef31d1fc5` | `.claude/hooks/tests/fixtures/ia-spine/evidence/buffalo/scope.yaml` | Criterion 1 and D11 require re-cutting. The five-copy test reconstructs this from the stamped plan. |
| `ef31d1fc5` | `.claude/hooks/tests/fixtures/ia-spine/evidence/national/scope.yaml` | Same criterion and reconstruction for national. |
| `ef31d1fc5` | `.claude/hooks/tests/fixtures/ia-spine/evidence/ecommerce/scope.yaml` | Same criterion and reconstruction for ecommerce. |
| `ef31d1fc5` | `.claude/hooks/tests/fixtures/ia-spine/wireframes/buffalo/inputs/scope.yaml` | Criterion 1 and D11 require the office-lock edit. The five-copy test reapplies it. |
| `ef31d1fc5` | `.claude/hooks/tests/fixtures/ia-spine/wireframes/buffalo/inputs/scope-first.yaml` | Criterion 1 and D11 require omitting the two cockroach routes. The five-copy test verifies the subset. |
| `ef31d1fc5` | `.claude/hooks/tests/fixtures/ia-spine/README.md` | D11 calls for the stage 4 stamp note, now present. |
| `ef31d1fc5` | `.claude/hooks/tests/fixtures/ia-spine/scripts/capture-wireframes.ts` | Criterion 3 and D5 drop `--ia` from the CLI, and the capture argv matches. |
| `0c1e56c86` | `.claude/hooks/tests/keyword-intent.test.ts` | The operands of strict equality trade places for the compiler overload. The keyword expectation holds. |
| `6e3df810c` | `.claude/hooks/tests/ia-spine.test.ts` | Criterion 3 and D5/D12 require dropping `--ia`. The helper matches the new CLI and replay expectations stay. |
| `282310d3c` | `.claude/hooks/tests/url-rule.test.ts` | D12 moves the test imports and the child flag's source. The nesting expectations are preserved. |
| `88008c43b` | `.claude/hooks/tests/keyword-duplicates.test.ts` | Criteria 3–4 invalidate the flat IA fixture as a mapper input and tree-plus-inventory acceptance. Normalization and seven output keys retain tests. |
| `0602b4fe0` | `.claude/hooks/tests/map-unit-types.test.ts` | Criteria 3–4 invalidate mapping from a flat or noncanonical tree. Existing classification and ID assertions run on stamped copies. |
| `0602b4fe0` | `.claude/hooks/tests/harness/stamped-plan.ts` | D12 uses a shared temp-plan writer that calls the real stamp. |
| `8f6397787` | `.claude/hooks/tests/keyword-intent.test.ts` | Criteria 3–4 and N5 remove the old inventory as input. The replacement reads the recorded keyword cells independently of the stamp. |
| `9c4ac1576` | `.claude/hooks/tests/ia-spine.test.ts` | Criterion 2 and D12 require the current writer output before the plan check. The earlier replay expectations stay. |

The fixture and capture citations sit in the later trailer-only commit `ef31d1fc5`, as allowed by the phase guard. The implementation report's statement that every touching commit has a trailer is imprecise. The source citations cover the affected paths.

## 2026-11-19 check.repair

Repaired the findings from both initial reviews of `d9d6a35d`. The committed repair head is `ab03ad733b8fe75655813d7c66202a0bafe881d0`.

- **Review A F1** `a2bd3da68` reproduces four extra mapped pages through the actual writer mapper. `83296ffff` scopes the trace's stamped plan to its service units and keeps the IA tree's navigation rows. The red run adds homepage, services, locations and contact to the 40 expected IDs (`implementation/check-repair-b-trace-red-1795058401605-914792.log`, exit 1). The same test passes on the fix (`implementation/check-repair-b-trace-green-1795058416020-935061.log`, exit 0). The planned pci-c3 case also passes.
- **Review B F1** `ab03ad733` corrects the whole-skill and targeted check order. Before, targeted Checks said “run the Keyword Duplicate Check and the Page Plan Check”, and the parent ran keyword repairs after the plan check. After, targeted Checks says “Run the Keyword Duplicate Check, then the Page Identity Stamp, then the Page Plan Check.” The parent orders the same steps and repeats them after a tree or plan edit. The accepted-title path now runs only the selection command before its edits. The targeted First Article path uses the common ordered check. Criterion 6 was verified by reading the final instructions and the existing five-key contract.
- **Review B F2** `c7ef4a87b` reproduces `PAGE_PLAN_UNSTAMPED` for the live writer seed and `PLAN_MISSING` for the staged family seed (`implementation/check-repair-b-composition-red-1795058453168-983549.log`, exit 1). `4ed9c264c` converts both input trees, stamps seven live and four family entries with the real script (`implementation/check-repair-b-stamp-composition-seeds-1795058493914-1024946.log`), and passes the staged plans to both planner dispatches. The writer already points to the live seed plan. Both real mapper calls pass (`implementation/check-repair-b-composition-green-1795058499211-1031234.log`, exit 0). In `e1560a7d5` the parent skill's context step stops asking for classifiers from the IA and its website planning step now says “Read the website page list from `page_plan_path` and classify it by `page_type`.” Checked the three blueprint bindings and the subroutine input against that instruction. The existing capture commands retain their launch scope and historical outputs.
- **Review B F3** `49b937793` reproduces a blank stamped keyword on the recorded Buffalo plan (`implementation/check-repair-b-blank-red-1795058367752-892508.log`, exit 1). `1748886cd` keeps strict schema rejection and names the stamp for bad route identity fields. The same CLI regression now passes (`implementation/check-repair-b-blank-green-1795058392015-905523.log`, exit 0). The planned pci-c2 cases also pass.

### Final proof results

All below ran on the committed repair head.

| Proof | Result | Kept log under `implementation/` |
| --- | --- | --- |
| pci-c1 | 6 pass | `check-pci-c1-1795058564455-1126281.log` |
| pci-c2 | 16 pass | `check-pci-c2-1795058565395-1126285.log` |
| pci-c3 | 8 pass | `check-pci-c3-1795058564848-1126283.log` |
| pci-c4 | 7 pass | `check-pci-c4-1795058564504-1126286.log` |
| Full IA spine | 132 pass | `check-ia-spine-1795058587565-1126282.log` |
| Composition and recorder replays | 395 pass | `check-repair-b-composition-replays-1795058569380-1126287.log` |
| Identity consumers and handoff schema | 368 pass, 5 existing skips | `check-repair-b-identity-readers-1795058567790-1126284.log` |

No grant use, paid session or live capture in this pass. Recorder verification used local seeds and existing offline replays.

`akrogon verify` reported green on `ab03ad733b8fe75655813d7c66202a0bafe881d0`. The configured cheap check exited 0 and its kept output is `implementation/check-cheap-1795058615833-1145071.log`.

## 2026-11-19 solo merge

Attempt `c677a5a3-7389-4a38-a488-94eac394cd7d`. Rebased the reviewed and repaired head `ab03ad733b8fe75655813d7c66202a0bafe881d0` from `122ebe5e5ded66ebcc2b62a567ff0c3cbccd49ea` onto `2847ab445836ee0cc4be3ae17166e9e9a1a19ce1`. The resolved head is `682e96b9eb1065277f01bd0f5a49a66662b37e51`.

The three IA conflicts preserve both the stamp's checks and main's `UNMAPPED_IA_PAGE` check. Main's e-commerce add-on rule in writer prep also survived. The integration commit applies the design's ordering for segment-pages-are-services. The plan checker and writer mapper now use the same classifier over stamped entries, with the classifier beside its tables to avoid a circular import. The incoming IA-spine cases now stamp their appended entry and call the new mapper CLI. Their assertions are unchanged. The retired-lesson check returned `none`.

Recorded `git range-diff 122ebe5e5ded66ebcc2b62a567ff0c3cbccd49ea..ab03ad733b8fe75655813d7c66202a0bafe881d0 2847ab445836ee0cc4be3ae17166e9e9a1a19ce1..682e96b9eb1065277f01bd0f5a49a66662b37e51` in `implementation/check-merge-range-diff-1795059249941-1307966.log` (exit 0).

The rebased IA-spine, page-identity and unit-mapper suites passed 193 tests, including all five incoming writer compatibility cases. Kept output `implementation/check-merge-ia-integration-1795059296320-1314608.log` (exit 0).

`akrogon verify --attempt c677a5a3-7389-4a38-a488-94eac394cd7d` was green on `682e96b9eb1065277f01bd0f5a49a66662b37e51`. The configured merge check exited 0. Kept output `implementation/check-verify-1795059959011-1314775.log`. No advisory commands are configured.
