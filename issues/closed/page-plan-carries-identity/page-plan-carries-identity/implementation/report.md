---
leaf: page-plan-carries-identity
phase: implement
base: 122ebe5e5ded66ebcc2b62a567ff0c3cbccd49ea
head: d9d6a35dff99915aea8497b8ecd1875f92b48c2f
mode: subagents (U1 + U3 wave 1, U4 wave 2, U2 wave 3)
---

# Implementation report

## Base and head

- Base (`AKROGON_BASE` after the last refresh): `122ebe5e5ded66ebcc2b62a567ff0c3cbccd49ea`
- Committed head: `d9d6a35dff99915aea8497b8ecd1875f92b48c2f`
- `akrogon verify` on the head: `verify leaf d9d6a35dff99915aea8497b8ecd1875f92b48c2f: green` (exit 0, wall 31s)

## Refresh records

| Refresh | Prior base | New base | Prior head | New head |
|---|---|---|---|---|
| R1, implement start | `1b553644eced5c73d531de504bdae29977604141` | `a8cf0aa879f53ae39a8791b62cfa6dd5e9843953` | `c8a49b4df045e2dbdeb747886d581dc85e320e92` | `89722f017ac2a635b746d0d16ab1fa27b15df2bd` |
| R2, after the last unit | `a8cf0aa879f53ae39a8791b62cfa6dd5e9843953` | `122ebe5e5ded66ebcc2b62a567ff0c3cbccd49ea` | `7bca83a5f872e42cd39e5fdb609613460112bb25` | `9f0f360e589cb0d61a01e1a15213284fb2474d6c` |

- R1 brought in status-pages-get-a-writer (`a8cf0aa87`). It maps SECONDARY to custom-page and adds flat-IA map-unit-types cases, which IN2 covers.
- R2 brought in multi-office-home (`725865939..122ebe5e5`). It touches `ia-plan.ts`, `contracts.md`, `local-pages.md` and `ia-spine.test.ts`.
  - Both rebases had no conflicts.
  - Main's new `[mo-c1]` writer built an unstamped hand plan and turned red with `IDENTITY_MISMATCH /: keyword is pest control, the tree says pest control buffalo`. `d9d6a35df` stamps it after the dump, as the other hand writers do.
  - Every proof was rerun on the new head (below).

## Commits

| Commit | What |
|---|---|
| `89722f017` (planning) | criterion tests `page-identity.test.ts` |
| U1 `c867dc893`→rebased | `ia-tree.ts`, `stamp-page-plan.ts`, `ia-plan.ts` identity check, `check-page-plan.ts` header, `check-keyword-duplicates.ts`, arch-create-ia SKILL/contracts/site-tree-diagram |
| U3 `2933f5962`→rebased | compositions page-planner, SKILL and the three blueprints take `page_plan_path` |
| U4 `66b55072f`→rebased | stamped `ia/<case>/run/page-plan.yaml`, five re-cut plan copies, README stage 4 |
| A `60ece6663`→rebased | ia-spine hand writers stamp after dump |
| A `ddec460d0`→rebased | keyword-intent: stamped-plan keyword versus tree |
| U2 `0d4d88576`→rebased | map-unit-types reads the stamped plan, `unit-type-rules.ts`, `business-facts.ts` import, plan-units without `--ia`, `resolveStem` `type`, extract-unit-specs Step 4, plan-units.md, capture-wireframes.ts, the trace seeds |
| A `df5310ca3`, `11c756e36`, `ff7bc5d9c`, `36837e7c4`, `012ad6e97`→rebased | migrations of the map-unit-types, keyword-duplicates, url-rule, ia-spine (`--ia`) and keyword-intent tests, plus the harness `stamped-plan.ts` |
| A `6fb031716`→rebased | trailer-only commit for the U4 fixture paths and `capture-wireframes.ts` |
| A `7bca83a5f`→rebased | url-rule fixture READMEs |
| A `d9d6a35df` | `[mo-c1]` writer stamps after dump (R2) |

Every commit changing a `src/test-files.ts` path carries `Test-Change:` trailers. No commit has a co-author line.

## Changed files and reasons

- `.claude/skills/arch-create-ia/scripts/ia-tree.ts` (new, D1/D2): the only IA row parser. It reads `## Page Hierarchy` only, refuses a flat `## Page Inventory`, a missing heading, a prefix with no branch, an orphan row and a short row, and computes `pageIdentities`.
- `.claude/skills/arch-create-ia/scripts/stamp-page-plan.ts` (new, D2): the `--ia --plan` CLI and `stampPlan`. It writes the five identity keys after `route`, keeps the other keys, and refuses `STAMP_ROUTE_UNKNOWN`.
- `.claude/skills/arch-create-ia/scripts/ia-plan.ts` (D3, N1): optional identity keys in the shape, `readStampedPlan` (`PAGE_PLAN_UNSTAMPED`), and `identityProblems` (`IDENTITY_MISMATCH`) in `checkPagePlan`. `runIaCli` catches `IaTreeError`.
- `.claude/skills/arch-create-ia/scripts/check-page-plan.ts`: the header codes.
- `.claude/skills/arch-create-ia/scripts/check-keyword-duplicates.ts` (D7): imports `ia-tree`, and its CLI prints `IA_TREE_INVALID`.
- `.claude/skills/arch-create-ia/SKILL.md`, `kit/contracts.md`, `subroutines/output/site-tree-diagram.md` (D10): the stamp step, the stamped-key rows, the tree-only format, and that the model never writes the keys.
- `.claude/skills/write-content/scripts/unit-type-rules.ts` (new, IN3): the unit-type rule tables with no imports. This breaks the cycle keyword-research → business-facts → map-unit-types → ia-plan → competition-reads → keyword-research.
- `.claude/skills/write-content/scripts/map-unit-types.ts` (D4): `<page_plan_path>` CLI, `mapEntries`. `page_title` comes from `name` and `has_child_pages` from `tree_parent`. It re-exports `PAGE_TYPES`.
- `.claude/skills/admin-add-business-records/scripts/business-facts.ts` (IN3): one import line, now `unit-type-rules`.
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` (D9): Step 4 command and wording, and `page_title` source.
- `.claude/skills/arch-create-wireframe/scripts/plan-units.ts`, `subroutines/prep/plan-units.md` (D5): no `--ia`. Type comes from the stamped plan.
- `.claude/skills/_shared/libraries/wireframe/wireframe.ts` (D6): `resolveStem` reads `type`.
- `.claude/workflow/scripts/run-batch-lane-trace.ts` (D12): the ia.md seed is a `## Page Hierarchy` tree, it seeds a stamped `page-plan.yaml`, and the prep handoff has `page_plan_path`.
- `.claude/skills/design-create-compositions/subroutines/prep/page-planner.md`, `SKILL.md`, `.claude/workspaces/website/blueprints/{local-business,ecommerce,national-brand}-website.md` (D8): `page_plan_path`. Step 1 reads the plan entries and Step 2 classifies on `page_type`.
- `.claude/hooks/tests/fixtures/ia-spine/...` (D11): stamped recorded plans, five re-cut copies, README stage 4. `scripts/capture-wireframes.ts` drops `--ia`.
- Tests (A, IN1): `ia-spine`, `map-unit-types`, `keyword-duplicates`, `url-rule` and `keyword-intent` are migrated, plus `harness/stamped-plan.ts`. The `url-rule-{local,national}/README.md` prose is updated.

## Criterion proofs on the head

All runs below were on the tree of `d9d6a35df` (pre-commit runs of the same content are noted).

| Criterion | Proof | Commit | Result |
|---|---|---|---|
| 1 stamp writes the recorded plans exactly, copies re-cut, full ia-spine passes | `akrogon run-check --name final-page-identity -- bun test ./.claude/hooks/tests/page-identity.test.ts` ([pci-c1]) and `akrogon run-check --name final-ia-spine-2 -- bun test ./.claude/hooks/tests/ia-spine.test.ts` | `9f0f360e5` + the mo-c1 edit, committed as `d9d6a35df` | `check final-page-identity: 0 .../check-final-page-identity-1795057831308-662247.log` (35 pass), `check final-ia-spine-2: 0 .../check-final-ia-spine-2-1795057889733-681798.log` (132 pass, 0 fail) |
| 2 check-page-plan refuses a differing or missing field and names the stamp | same page-identity run ([pci-c2], 15 cases) | `9f0f360e5` | green within the 35 |
| 3 scramble invariance, no parser importer outside arch-create-ia, migrated tests and trace | same page-identity run ([pci-c3]). Migrated suites: `final-map-unit-types` (19 pass), `final-keyword-duplicates` (7), `final-url-rule` (20), `final-keyword-intent` (17), `final-custom-page-registration` (7), `final-wireframe` (6) | `9f0f360e5` | all exit 0, logs `implementation/check-final-*-17950578*.log` |
| 4 the stamp refuses Page Inventory and names the tree form | same page-identity run ([pci-c4]) | `9f0f360e5` | green within the 35 |
| 5 page-planner, SKILL and blueprints carry `page_plan_path` | reviewer reads `design-create-compositions/subroutines/prep/page-planner.md`, `design-create-compositions/SKILL.md`, and the three blueprints' `composition-maps-prep` step | `d9d6a35df` | reviewer-read |
| 6 IA SKILL stamp step and contracts list the stamped keys | reviewer reads `arch-create-ia/SKILL.md` "Page Identity Stamp", `kit/contracts.md` "## Page Plan" and Site Tree Format | `d9d6a35df` | reviewer-read |

Checks on the head: `check final-cheap: 0 .../check-final-cheap-1795057924173-699941.log` (`framework:verify:cheap`, wall 28s), and `akrogon verify` green (wall 31s). The proof batch took 27s wall and the ia-spine suite 31s wall.

Pick-time targeted runs (earlier heads, superseded by the table):
- `pick-u1-c4` 0 and `pick-u1-c2` 1 (the 3 recorded-plan cases were red before U4, as planned). `pick-u1-typecheck` 0.
- `pick-u3-cheap` 0.
- `pick-u4-c12` 0.
- `a-*` runs after U2.

## Worker returns folded in

- U1: complete. It also typechecked `arch-create-ia/scripts` with a temporary tsconfig, because `tsconfig.hooks.json` does not include them. The temp file was deleted. It ran a read-only `git stash list` once, which changed nothing.
- U3: complete. It renamed the Step 1 heading "Parse IA Page List" to "Read the Page List". The old heading appears only in composition-spine recorded transcripts.
- U4: complete. The stamp's dump rewrote flow lists such as `pages: [home]` in block style. With the five keys stripped, the values equal the base.
- U2: first return was a mismatch (the import cycle), resolved by IN3 through a revised brief. Second return complete.

## Test changes and removals

- Expectation changes are listed in the `Test-Change:` trailers. The ones beyond imports and stamping:
  - map-unit-types: "a tree under any heading decides by nesting" now expects the `IA_TREE_INVALID` refusal (criterion 4).
  - keyword-duplicates criterion 2: the tree alone passes, and the same rows under another heading are refused. The planned form, a tree plus an appended `## Page Inventory`, cannot be written, because the locked [pci-c3] scan forbids the literal `Page Inventory` in that file. The refusal of the flat form itself is proven by [pci-c4].
  - keyword-duplicates criterion 4: the schema-spine flat-IA `pages: []` case is deleted, because the CLI no longer reads an IA. The seven-keys case runs on a stamped plan of the e-commerce template.
  - keyword-intent: the schema-spine table-versus-tree comparison is replaced by stamped-plan-versus-tree on the keyword-intent recording (N5).
- No check, gate, test or driver step was removed under the model-choice proxy exception.
- No proof command was corrected.

## Paid sessions

None run. No capture driver ran, the trace `main` did not run, and no live launcher ran. Grant count: 0.

## Known limitations

- `arch-create-wireframe/subroutines/prep/plan-units.md` still declares `ia_path` as required, though plan-units no longer reads it. It was left so handoff and input checks stay unchanged.
- Other compositions subroutines (`composition-validator.md:102`, `page-composition.md`, `template-composition.md`, `missing-slots.md`) and design-create-components contracts still say "pageType" (plan Q1, open limitation).
- `identityProblems` keys routes with ia-plan's local `routeKey`, while `pageIdentities` uses the shared one. They differ only for slash-only routes such as `//`.
- `url-rule.test.ts` `nestedUnder` still reads tree prefixes. Its `has_child_pages` expectations come from `tree_parent` through `mapEntries`.
- The trace seed home keyword `"facility services"` is the U2 worker's choice. The trace is not run (paid), and its proof is the pure `generateTraceSeeds` case in [pci-c3] plus typecheck.
- N2/N3 (plan): the stage 6, write-content and composition recordings are formally stale prose and are not re-recorded.

## Unverified criteria

- Criteria 5 and 6 are read by the reviewing seat. No test holds them.
