# Brief 2: U2 skill definition and subroutines

## 1. Goal

Write the `arch-research-keywords` skill definition (SKILL.md and route subroutines) so a forked Opus session can run the keyword research pipeline from a handoff, and register it in the generated and routing docs. Plan decisions D1, D2, IN9 in `/home/ivan/Work/infra/tamdoma/framework/issues/open/ia-revamp/keyword-research-skill/plan.md`. Read its Decisions D1-D3, D8, D11, D12, Interfaces and Implementation notes.

## 2. Acceptance criteria

1. `.claude/skills/arch-research-keywords/SKILL.md` frontmatter: `name: arch-research-keywords`, `version: "1.0.0"`, `_schema_version: "3.0.2"`, description 200-600 characters, `model: claude-opus-5-5`, `effort: medium`, `context: fork`, `allowed-tools: [Read, Write, Glob, Grep, Bash]`, `argument-kind: handoff`, `output-type: artifact`, `workspace: architecture`, the ten `!` page lines calling `inject-context.ts` exactly as the contract requires, `produces: phrases_path` (in whatever form the contract and sibling skills use), and `routes` with exactly the keys `default`, `national-brand`, `ecommerce`, `targeted` (D2). Inputs: `business_data_path` (default `/.spec/shared/business/`), `serp_list` (default `/.spec/shared/dataforseo/locations-us.json`), `ads_list` (default `/.spec/shared/dataforseo/locations-ads-us.json`), optional `office` (targeted). Outputs: `deliverable_dir`, `log_path`.
2. Body has a `## Subroutines` catalog listing every subroutine file, and the local-planning block the contract requires. Every route entry resolves to a file.
3. `bun run contracts:verify` passes, including route resolution and the model and effort pins (medium needs no EFFORT_ORACLE row; confirm in `contracts-verify.ts`).
4. `bun run generate:deps` regenerated `.claude/workflow/skill-dependencies.yaml`, and `bun .claude/hooks/tests/scan-context-loading.ts` regenerated `.claude/hooks/tests/context-loading-coverage.md`. Both are committed.
5. `bun run skills:scan` passes.
6. The planned test case `the keyword-research phase sits after ...` in `.claude/hooks/tests/ia-spine.test.ts` reads this SKILL.md's `model` and `routes` keys. Its first two expectations (model, route keys) must hold. The rest of that case needs the blueprints (another unit, later wave) and stays red.

## 3. Read first

- `.claude/workflow/skill-shape-contract.md` (whole: routes, `default` required, subroutine rules, page lines, leaf-executor rule: a forked skill cannot invoke `Skill`)
- `.claude/skills/arch-create-ia/SKILL.md` and one of its subroutines (pattern to copy: frontmatter, routes, catalog, planning block)
- `.claude/workflow/scripts/contracts-verify.ts` (search `model`, `effort`, `EFFORT_ORACLE`, `routes`, `produces`)
- `.claude/workflow/orchestrator/input-manifest.md` (how `outputs.deliverable_dir`, `log_path`, `produces` are declared)
- `.claude/skills/_shared/common-boilerplate.md#halt-protocol` (HALT format)
- `.claude/workflow/orchestrator.md:46` and `.claude/workflow/orchestrator/domain-routing.md:10-16`
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

Owned paths: `.claude/skills/arch-research-keywords/SKILL.md`, `.claude/skills/arch-research-keywords/subroutines/**`, `.claude/workflow/skill-dependencies.yaml` (generated), `.claude/hooks/tests/context-loading-coverage.md` (generated), `.claude/workflow/orchestrator.md` line 46 (add `arch-research-keywords` to the arch Example Skills cell), `.claude/workflow/orchestrator/domain-routing.md` (one domain row: keyword research, owning `arch-research-keywords`, signals "search phrases, keyword volume, head terms per service and place, phrases.yaml", discriminator "before IA; finds search terms, not site structure").

Prerequisites: none. Shared test resource: none. U1 writes the scripts and `data/settings.yaml` in parallel. They will not exist in your worktree, so write against these interfaces exactly (`S` = `.claude/skills/arch-research-keywords/scripts`, run as `bun <S>/<script>.ts`):

- `plan-keywords.ts --business <dir> --route local|national|ecommerce --serp-list <f> --ads-list <f> --out <run> [--office <name>]` writes `<run>/plan.yaml` and `<run>/ideas-tasks.json`. Stdout line 1 is `area: <name> <code>`. Exit 1 prints `plan-keywords: <CODE>: <detail>` (codes `MISSING_BUSINESS_DATA`, `PLACE_NOT_IN_LIST`, `UULE_NAME_TOO_LONG`, `YAML_INVALID`, `FIELD_INVALID`).
- `bun run integration dataforseo keyword-ideas --input <run>/ideas-tasks.json --out <run>/answers --max-cost <settings max_cost_usd_per_call.value>`. Saved answers are reused at $0 on a rerun.
- `cut-ideas.ts --plan <run>/plan.yaml --answers <run>/answers --out <run>` writes `candidates.yaml` `{terms}` and `volume-tasks.json`.
- When `volume-tasks.json` is not `[]`: `bun run integration dataforseo search-volume --input <run>/volume-tasks.json --out <run>/answers --max-cost <same>`.
- The model writes `<run>/groups.yaml` `{assignments: {<offering slug>: [term, ...]}, unfit: [{term, reason}]}`. Every term in `candidates.yaml` appears exactly once, keys are `plan.yaml` offering slugs, no term is added, and each offering's `record_phrase` sits in its own group. The model assigns each term to the one offering a searcher typing it wants, never merges offerings, and puts informational, other-business, brand or off-topic terms in `unfit` with a short reason.
- `check-groups.ts --plan <run>/plan.yaml --candidates <run>/candidates.yaml --groups <run>/groups.yaml` prints `ok` or exits 1 with `GROUPS_INVALID: <term> ...`. The model fixes groups.yaml and reruns until `ok` (bounded by the boilerplate repair rule).
- `build-phrases.ts --plan ... --candidates ... --groups ... --answers <run>/answers --out <run>` writes `<run>/phrases.yaml`. Stdout lines start with `unfit:`, `refused region:` or `unresolved town:`.
- `merge-office.ts --phrases <deliverable_dir>/phrases.yaml --office <office> --entries <run>/phrases.yaml` merges in place, printing `hub not recomputed: <page>` lines.
- Settings file: `.claude/skills/arch-research-keywords/data/settings.yaml`, every key `{value, source}`. Later phases read it too.

Routes (D2): `default`: `prep/local-offerings`, `discovery/keyword-volume`, `mapping/group-terms`, `output/write-phrases`. `national-brand`: `prep/national-offerings` + the same three. `ecommerce`: `prep/ecommerce-offerings` + the same three. `targeted`: `targeted/select-office`, `discovery/keyword-volume`, `mapping/group-terms`, `output/write-phrases`, `targeted/apply-change`.

Subroutine content:
- `prep/*-offerings`: run plan-keywords with `--route local|national|ecommerce` (each file names its own value; no route inspection) and `--out <run>`. The run folder is `outputs.deliverable_dir`. Log the area line before any paid call (the operator sees the chosen area first). Exit 1 with `MISSING_BUSINESS_DATA` or `PLACE_NOT_IN_LIST` returns `HALT: <CODE>: <detail>` in the boilerplate format (the orchestrator's halt runbook recovers through admin-add-business-records).
- `targeted/select-office`: run folder `<deliverable_dir>/targeted/<inputs.office>/`, plan-keywords `--route local --office <inputs.office>` (IN9).
- `discovery/keyword-volume`: keyword-ideas, cut-ideas, then search-volume when needed. Log each command's cost line.
- `mapping/group-terms`: the grouping rule above plus check-groups.
- `output/write-phrases`: build-phrases, then write the log at `outputs.log_path` with the stdout blocks copied whole (unfit terms with reasons, refused regions, unresolved towns), the area, and the DataForSEO cost. Return `phrases_path: <run>/phrases.yaml`.
- `targeted/apply-change`: merge-office into `<deliverable_dir>/phrases.yaml`. Copy the `hub not recomputed` lines into the log.

## 5. Do-not, reasons and exceptions

- Do not write or edit tests, fixtures or recordings. Tests are locked after planning, and a wrong-looking test goes back to A as a mismatch.
- Do not create or edit scripts or `data/settings.yaml`. U1 owns them, and parallel edits conflict at cherry-pick.
- Do not edit blueprints. U3 (a later wave) owns them.
- Do not add a `Skill` dispatch or subagent step. A forked skill cannot invoke Skill (contract leaf-executor rule).
- Do not run DataForSEO commands or open `.env`. Paid runs belong to U4 under the grant.
- If `contracts:verify` fails only because U1's scripts or settings are absent (a missing referenced file), record that exact output in your report as expected-until-merge. Do not create stubs.
- Exception to all of the above: a revised brief from A. Return a mismatch with evidence instead of widening scope.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Read the contract and arch-create-ia, then write SKILL.md (criteria 1-2).
3. Write the 9 subroutine files.
4. Edit orchestrator.md:46 and domain-routing.md, run the two generators (criterion 4).
5. Run section 7 commands, then commit owned paths with a plain message (no co-author line).

Advisory size: about 14 files, under 50 turns.

## 7. Commands

- `akrogon run-check --name u2-contracts -- bun run contracts:verify`
- `akrogon run-check --name u2-scan -- bun run skills:scan`
- `akrogon run-check --name u2-c7 -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t "keyword-research phase"` (expected red on the blueprint part only; paste where it fails)

## 8. Done-when, evidence and report

Done when criteria 1-6 hold or the only red is the documented absent-U1-file case, with `check <label>: <exit> <path>` lines cited and short excerpts. Return the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
