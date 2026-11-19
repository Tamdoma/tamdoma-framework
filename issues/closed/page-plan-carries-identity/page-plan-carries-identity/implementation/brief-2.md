# Brief 2: U2, consumers read the stamped plan (D4, D5, D6, D9, D12 trace script)

## 1. Goal

Later phases read page identity from the stamped page plan instead of parsing IA tree rows. Decisions D4, D5, D6, D9 and the trace-script part of D12 are in `/home/ivan/Work/infra/tamdoma/framework/issues/open/page-plan-carries-identity/page-plan-carries-identity/plan.md`. The other test migrations of D12 are done by A, not by this worker (see section 5).

Already on this worktree's base:
- U1 added `.claude/skills/arch-create-ia/scripts/ia-tree.ts` and `stamp-page-plan.ts`. The stamp exports `stampPlan(iaText, plan)`.
- U1 changed `ia-plan.ts`: it exports `readStampedPlan(file): StampedEntry[]`, where `StampedEntry = PlanEntry & {name, type, page_type, keyword: string; tree_parent?: string}`, and throws `IaPlanError` `PAGE_PLAN_UNSTAMPED`.
- U4 stamped the recorded ia-spine plans and their copies.

## 2. Numbered acceptance criteria

1. `write-content/scripts/map-unit-types.ts`:
   - `parseIaRows` and `IaRow` are deleted.
   - The CLI is `map-unit-types.ts <page_plan_path> <LOCAL|NATIONAL|ECOMMERCE> [--has-ecommerce]`. It reads entries with `readStampedPlan(resolveRepoPathField(arg))`.
   - `classify(entry: { route: string; type: string }, scope, hasEcommerce)`.
   - `mapEntries(entries, scope, hasEcommerce)` replaces `mapRows`:
     - `page_title` is `entry.name`.
     - `has_child_pages` is true when some entry's `tree_parent` has the same `routeKey` as this entry's route.
     - The unit-id rule and the output keys and order are unchanged.
   - An unmatched entry prints `UNMAPPED_IA_PAGE <entry.name> | <type> | <route> | <scope>`. Exit 0 when all map, 1 otherwise, 2 for usage.
   - A missing file gives `PLAN_MISSING`. `IaPlanError` is caught and printed as `map-unit-types: <message>`, exit 1.
   - `PAGE_TYPES` stays exactly as is. `business-facts.ts` and a test import it.
   - The header comment describes the new contract.
2. `arch-create-wireframe/scripts/plan-units.ts`:
   - No `--ia` flag and no `parseIaRows` import.
   - Entries come from `readStampedPlan`. `template_type` is `entry.type`.
   - `resolveStem` gets the plan entry.
   - The header usage line drops `--ia`.
3. `_shared/libraries/wireframe/wireframe.ts` `resolveStem`: the entry field `template_type` is renamed `type`, inside the function body and its error message. Only this function changes. The stem-list `template_type` fields elsewhere are not this.
4. Callers are updated:
   - `arch-create-wireframe/subroutines/prep/plan-units.md:83` drops `--ia <ia_path>`, and drops any prose that says plan-units reads the IA.
   - `.claude/hooks/tests/fixtures/ia-spine/scripts/capture-wireframes.ts:338` drops `'--ia', ...`. This is a capture driver, not a test. Do not run it, because it is paid.
5. `write-content/subroutines/prep/extract-unit-specs.md` Step 4 (about `:735-750`):
   - The command is `bun "$(git rev-parse --show-toplevel)/.claude/skills/write-content/scripts/map-unit-types.ts" <page_plan_path> <LOCAL|NATIONAL|ECOMMERCE> [--has-ecommerce]`.
   - "one entry per matched IA row" becomes "one entry per page-plan entry".
   - `:716` `inputs.page_title` becomes "the page-plan entry's `name` (stamped from the IA Page Name) emitted by map-unit-types.ts (Step 4), verbatim".
   - Step 4 must still contain `map-unit-types.ts` and `UNMAPPED_IA_PAGE` before Step 5. `custom-page-registration.test.ts` asserts this.
6. `.claude/workflow/scripts/run-batch-lane-trace.ts` `generateTraceSeeds`:
   - The ia.md seed (about `:218-248`) drops the `## Page Inventory` table. It writes a `## Page Hierarchy` fenced tree in the five-column row form:
     - root `🏠 Home | / | HOME | CUSTOM | "<head term>"`
     - under it `📂 Services | /services | CUSTOM | CUSTOM | -`, holding one `🔧 <service label> | /services/<unit_id> | SERVICE | SERVICE | "<service label lowercased> <location lowercased>"` row per unit id
     - `📂 Locations | /locations | CUSTOM | CUSTOM | -`
     - `📄 Contact | /contact | SECONDARY | SECONDARY | -`
     - Use the `├── ` / `│   └── ` prefixes as in `.claude/hooks/tests/fixtures/ia-spine/ia/buffalo/run/ia.md`.
   - The rows' keywords must be unique per route. Check with `bun .claude/skills/arch-create-ia/scripts/check-keyword-duplicates.ts <file>` on a written copy.
   - It seeds `files[WS_REL + '/deliverables/architecture/local-business-ia/page-plan.yaml'] = toYaml(stampPlan(iaText, { routes: <one {route} per tree row> }))`. Use the same YAML dump the stamp CLI uses, `toYaml` from `arch-research-keywords/scripts/keyword-research.ts`, so the seed is byte-equal to a CLI stamp.
   - The prep handoff (about `:608-623`) gains `page_plan_path: '/' + WS_REL + '/deliverables/architecture/local-business-ia/page-plan.yaml'` in `inputs`, and `'page_plan_path'` in `verified_inputs`.
   - `iaRow` and `pageTitle` stay only if still used. Remove `iaRow` if the tree replaces it. `metaRow` and `pageTitle` are used by meta-mapping, so keep them.
   - Do not run the trace's `main` (paid).
7. `bun test ./.claude/hooks/tests/page-identity.test.ts` passes in full, after A's test migration lands (see section 5). Before that, every `pci-c3` case except "the tests and the trace script that fed flat IAs hold no flat Page Inventory IA" must pass. That case stays red until A migrates the test files. `bun run hooks:typecheck` passes for your files.

## 3. Read-first list

- The leaf plan sections D4, D5, D6, D9, D12 and Interfaces.
- `.claude/skills/write-content/scripts/map-unit-types.ts` (whole file).
- `.claude/skills/arch-create-wireframe/scripts/plan-units.ts:1-80`.
- `.claude/skills/_shared/libraries/wireframe/wireframe.ts:393-404`.
- `.claude/skills/arch-create-ia/scripts/ia-plan.ts` (`readStampedPlan`, `IaPlanError`) and `stamp-page-plan.ts` (`stampPlan`).
- `.claude/workflow/scripts/run-batch-lane-trace.ts:90-310` and `:600-630`.
- `.claude/hooks/tests/page-identity.test.ts`, the `[pci-c3]` block (locked).
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths:
- `.claude/skills/write-content/scripts/map-unit-types.ts`
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`
- `.claude/skills/arch-create-wireframe/scripts/plan-units.ts`
- `.claude/skills/arch-create-wireframe/subroutines/prep/plan-units.md`
- `.claude/skills/_shared/libraries/wireframe/wireframe.ts`
- `.claude/hooks/tests/fixtures/ia-spine/scripts/capture-wireframes.ts`
- `.claude/workflow/scripts/run-batch-lane-trace.ts`

Shared test resource: the ia-spine suite (A runs it). Prerequisites: U1 and U4 have landed. Worktree created at commit: `66b55072f91da4d5ce003e70236323a912ae1140` (worktree `/home/ivan/.akrogon/worktrees/framework/page-plan-carries-identity-u2`).

```ts
export function classify(entry: { route: string; type: string }, scope: Scope, hasEcommerce: boolean): UnitType | null;
export function mapEntries(entries: readonly StampedEntry[], scope: Scope, hasEcommerce: boolean): MappedPage[];
export function resolveStem(entry: { route: string; page_role?: string; type: string; parent?: { route: string } }, stemOfRoute: (route: string) => string): string;
```

Use `routeKey` from `.claude/skills/_shared/scripts/route-key.ts` instead of map-unit-types' local copy, if it is identical (it is). Keep the diff small.

## 5. Do-not, reasons and exceptions

- Do not edit any `*.test.ts` file. The old tests of map-unit-types, url-rule, keyword-duplicates, keyword-intent and ia-spine will go red against your CLI change. That is expected, because A migrates them in its own commits with `Test-Change` trailers. Report which ones fail, but do not fix them. A planned `page-identity.test.ts` case that is wrong is a mismatch you return with evidence.
- Do not touch arch-create-ia files (U1), or fixtures and README (U4). If `stamp-page-plan.ts` runs its CLI at import time, so that the trace import breaks, return a mismatch.
- Do not run `capture-wireframes.ts` or the trace `main`. Both are paid live launchers.
- No fallbacks and no broad try/catch. Never run any `git stash` subcommand, because every worktree shares one stash. To set work aside, make a WIP commit. Before returning, `git reset --soft <creation commit>` and make one commit for the unit.
- Reasons and exceptions: workers write no tests, and the exception is A's revised brief. Other paths belong to other units. Paid runs are outside the leaf, with no exception. The stash ban has no exception.

## 6. Ordered steps

1. Change `wireframe.ts` `resolveStem` (criterion 3).
2. Change `plan-units.ts` (criterion 2).
3. Change `map-unit-types.ts` (criterion 1). Run the pci-c3 map and plan-units cases.
4. Update the callers and prose: plan-units.md, capture-wireframes.ts, extract-unit-specs.md (criteria 4, 5). Run `bun test ./.claude/hooks/tests/custom-page-registration.test.ts`.
5. Change the trace script (criterion 6) and run the pci-c3 trace case.
6. Typecheck, then make one commit.

Advisory size: 7 files, under 30 turns.

## 7. Commands

Install first: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.

- `akrogon run-check --name u2-c3 -- bun test ./.claude/hooks/tests/page-identity.test.ts -t "pci-c3"`
- `akrogon run-check --name u2-identity -- bun test ./.claude/hooks/tests/page-identity.test.ts`
- `akrogon run-check --name u2-registration -- bun test ./.claude/hooks/tests/custom-page-registration.test.ts`
- `akrogon run-check --name u2-wireframe -- bun test ./.claude/skills/_shared/libraries/wireframe/wireframe.test.ts`
- `akrogon run-check --name u2-typecheck -- bun run hooks:typecheck`

## 8. Done-when, evidence and report

All criteria above are met. Paste the `check <label>: <exit> <path>` lines and short excerpts. List the old test files that now fail, by file and first error. The commit message has no co-author line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
