# Brief 1: U1, the arch-create-ia core (D1, D2, D3, D7, D10)

## 1. Goal

Every page-plan entry gets five identity keys that a script copies from the IA tree: `name`, `type`, `page_type`, `keyword` and `tree_parent`. `check-page-plan.ts` recomputes them with the same function and refuses a mismatch. This unit builds:
- the tree parser module
- the stamp CLI
- the comparison inside `checkPagePlan`
- the arch-create-ia docs

The decision IDs are from the leaf plan `/home/ivan/Work/infra/tamdoma/framework/issues/open/page-plan-carries-identity/page-plan-carries-identity/plan.md`.

## 2. Numbered acceptance criteria

1. `bun test ./.claude/hooks/tests/page-identity.test.ts -t "pci-c4"` passes. The stamp refuses a flat `## Page Inventory` IA, both forms present, no `## Page Hierarchy`, a prefix with no branch mark, and a nested row with no parent. It stamps a valid hand tree.
2. `bun test ./.claude/hooks/tests/page-identity.test.ts -t "pci-c2"` passes, except that cases on recorded plans may need U4's regenerated fixtures. Specifically:
   - Must pass: every "a differing <key>" case, every "a missing <key>" case, "a tree_parent on a root row", and "a tree edited after the stamp".
   - "<case>: the recorded plan passes" turns red here, because the committed plans carry no identity keys yet. That is expected. U4 regenerates them.
   - Tip: the differing and missing cases start from the committed buffalo plan, which has no keys yet. They will be red for that reason until U4. To check your code, stamp a temp copy of `fixtures/ia-spine/ia/buffalo/run/page-plan.yaml` and run the cases' logic by hand. You can also regenerate the three `ia/<case>/run/page-plan.yaml` files locally for testing, but do not commit them (U4 owns them). The test file is planned and locked. Do not edit it.
3. `bun run hooks:typecheck` passes.
4. `check-keyword-duplicates.ts` behaves as before on tree IAs and exits 1 with `check-keyword-duplicates: IA_TREE_INVALID: ...` on a malformed or flat IA.

## 3. Read-first list

- The leaf plan (above): sections D1, D2, D3, D7, D10 and Interfaces.
- `.claude/skills/write-content/scripts/map-unit-types.ts:98-126`. This is the parser being moved. Copy its legend skip (`fields[1] === '/url/'`) and its route+type dedupe.
- `.claude/skills/arch-create-ia/scripts/ia-plan.ts`: imports `:39`, shapes `:59-111`, `Context` `:333`, `checkPagePlan` `:507`, `runIaCli` `:531`.
- `.claude/skills/arch-research-keywords/scripts/keyword-research.ts`: `object`, `openObject`, `text`, `optional`, `list`, `toYaml`, `writeAtomic`, `readYamlFile` and `runCli`. Use these and write no new helpers.
- `.claude/skills/_shared/scripts/route-key.ts` (`routeKey`). Reuse it.
- `.claude/hooks/tests/page-identity.test.ts`: the planned tests (pci-c2, pci-c4, and pci-c1 for the stamp output format).
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths:
- `.claude/skills/arch-create-ia/scripts/ia-tree.ts` (new)
- `.claude/skills/arch-create-ia/scripts/stamp-page-plan.ts` (new)
- `.claude/skills/arch-create-ia/scripts/ia-plan.ts`
- `.claude/skills/arch-create-ia/scripts/check-page-plan.ts` (header comment)
- `.claude/skills/arch-create-ia/scripts/check-keyword-duplicates.ts`
- `.claude/skills/arch-create-ia/SKILL.md`
- `.claude/skills/arch-create-ia/kit/contracts.md`
- `.claude/skills/arch-create-ia/subroutines/output/site-tree-diagram.md`

Shared test resource: none. Prerequisites: none. Worktree created at commit: `89722f017ac2a635b746d0d16ab1fa27b15df2bd` (worktree `/home/ivan/.akrogon/worktrees/framework/page-plan-carries-identity-u1`).

**`ia-tree.ts`**

```ts
export type IaRow = { name: string; route: string; type: string; pageType: string; keyword: string; prefix: string };
export type PageIdentity = { name: string; type: string; page_type: string; keyword: string; tree_parent?: string };
export class IaTreeError extends Error {}           // message `IA_TREE_INVALID: <detail>`
export function parseIaRows(text: string): IaRow[];
export function pageIdentities(rows: readonly IaRow[]): Map<string, PageIdentity>;  // key routeKey(route)
```

- Rows are read only from the text between `## Page Hierarchy` and the next `## ` heading. A line is a row when it holds `|` and its second cell starts with `/`, the same test as today.
- Refuse in five cases:
  - a `## Page Inventory` heading anywhere
  - no `## Page Hierarchy` heading
  - a row whose prefix is non-empty and has no `├` or `└`
  - a non-root row with no earlier row with a shorter prefix
  - a row with fewer than five cells
- Every refusal message names the offending row's route (when there is a row), names `## Page Hierarchy`, and names `arch-create-ia/kit/contracts.md` Site Tree Format Specification.
- The prefix is the leading run of characters from `[\s│├└─-]`, matching the current parser. `keyword` keeps the raw cell, because `check-keyword-duplicates` splits it.
- `name`: strip a leading `\p{Extended_Pictographic}`, then an optional `️`, then whitespace. `⚙️ Cart` gives `Cart`.
- In `pageIdentities`:
  - `keyword` is the cell with one surrounding pair of `"` removed. `-` stays `-`.
  - `tree_parent` is the `route` of the nearest earlier row with a shorter prefix, written exactly as the tree writes it. It is omitted on a root.

**`stamp-page-plan.ts`**
- CLI: `--ia <ia.md> --plan <page-plan.yaml>`. It is built with `runIaCli('stamp-page-plan', ['ia','plan'], [], ...)` and resolves paths with `resolveRepoPathField`, as `check-page-plan.ts` does.
- It exports `stampPlan(iaText: string, plan: Yaml): { routes: Record<string, Yaml>[] }`.
  - It reads the entries with `openObject({ route: text })` (so the other keys are kept).
  - Each entry is rewritten as `route`, `name`, `type`, `page_type`, `keyword`, then `tree_parent` (non-root only), then every other key except those five in its original order. Any identity key already in the plan is replaced.
  - An entry whose `routeKey(route)` has no tree row throws `IaPlanError` with a new code `STAMP_ROUTE_UNKNOWN` naming the route. Add the code to `IaPlanCode`.
- It writes with `writeAtomic(plan, toYaml(stamped))` and returns `[`STAMPED ${n} entries ${plan}`]`.
- The output must be byte-equal to `toYaml` of that key order. pci-c1 compares bytes against fixtures that U4 regenerates with this CLI.

**`ia-plan.ts`**
- `import { type IaRow, IaTreeError, pageIdentities, parseIaRows } from './ia-tree'`. Remove the map-unit-types import.
- Add `name`, `type`, `page_type`, `keyword` and `tree_parent` to PLAN_ENTRY_SHAPE as `optional(text)`. Keep `PlanEntry` exported or available.
- Add:

```ts
export type StampedEntry = PlanEntry & { name: string; type: string; page_type: string; keyword: string; tree_parent?: string };
export function readStampedPlan(file: string): StampedEntry[];
```

- `readStampedPlan` reads with `readPagePlan`. It throws `IaPlanError('PAGE_PLAN_UNSTAMPED', `${file}: ${route} has no ${key}; run arch-create-ia/scripts/stamp-page-plan.ts`)` for the first entry that lacks one of the four required keys. Add the code.
- New `identityProblems(context)`. For each plan entry whose `routeKey(route)` is in `pageIdentities(rows)`, and each of the five keys whose plan value (or absence) differs from the tree value (or absence), report:

```text
IDENTITY_MISMATCH <route>: <key> is <value|absent>, the tree says <value|absent>; rerun arch-create-ia/scripts/stamp-page-plan.ts
```

  Add it to the `checkPagePlan` checks list.
- `runIaCli` also catches `IaTreeError`.
- `check-page-plan.ts`: add `IDENTITY_MISMATCH` to the header code list, and `IA_TREE_INVALID` to the parse-error list.

**`check-keyword-duplicates.ts`**: import `parseIaRows` and `IaRow` from `./ia-tree`. Its CLI catches `IaTreeError`, prints `check-keyword-duplicates: <message>` and exits 1. Every other error is rethrown.

**Docs**
- `SKILL.md`:
  - Add a "### Page Identity Stamp (BLOCKING, every route)" section right before "### Page Plan Check". It runs `bun "$(git rev-parse --show-toplevel)/.claude/skills/arch-create-ia/scripts/stamp-page-plan.ts" --ia <[project].md> --plan <page-plan.yaml>` after the deliverables are written or edited, and before the check. Copy the style of the Page Plan Check section.
  - Line 239's "never skipped" sentence also covers the stamp.
  - Add `IDENTITY_MISMATCH` and `IA_TREE_INVALID` to the codes the Page Plan Check lists.
- `kit/contracts.md`:
  - The "## Page Plan" table gets five rows (`name` tree column 1, `type` TYPE, `page_type` pageType, `keyword` keyword column, quotes removed, `-` kept, `tree_parent` nearest ancestor row's route, absent on roots). Each row is marked "stamped by `scripts/stamp-page-plan.ts`, never written by the model".
  - The Site Tree Format Specification says the `## Page Hierarchy` tree is the only IA form and a flat `## Page Inventory` is refused.
- `subroutines/output/site-tree-diagram.md` step 4: the model never writes the five identity keys, because the stamp writes them.

## 5. Do-not, reasons and exceptions

- Do not edit any test file or fixture. Tests are planned and locked, and U4 owns the fixtures. A wrong planned test is a mismatch you return to A with the evidence.
- Do not touch `map-unit-types.ts`, `plan-units.ts` or `wireframe.ts` (U2 owns them). `ia-plan.ts` stops importing map-unit-types. map-unit-types keeps its own parser until U2.
- Do not require the identity keys in PLAN_ENTRY_SHAPE. check-seo-plan reads committed schema-spine plans with no tree (plan note N1).
- No fallbacks and no broad try/catch. Never run any `git stash` subcommand, because every worktree shares one stash. To set work aside, make a WIP commit. Before returning, `git reset --soft <creation commit>` and make one commit for the unit.
- Reasons and exceptions: the tests and fixtures belong to A and U4, and the exception is a revised brief from A. The consumer modules belong to U2. A scope or interface conflict is a mismatch with evidence, never a silent change. The stash ban has no exception.

## 6. Ordered steps

1. Write `ia-tree.ts` (criterion 1).
2. Write `stamp-page-plan.ts`, then run pci-c4 until it passes (criterion 1).
3. Edit `ia-plan.ts` and `check-page-plan.ts`. Check the pci-c2 differing and missing cases against a locally stamped buffalo plan (criterion 2).
4. Edit `check-keyword-duplicates.ts` (criterion 4).
5. Edit the docs: SKILL.md, contracts.md, site-tree-diagram.md.
6. Typecheck (criterion 3), then make one commit.

Advisory size: 8 files, under 35 turns.

## 7. Commands

Install first: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.

- `akrogon run-check --name u1-c4 -- bun test ./.claude/hooks/tests/page-identity.test.ts -t "pci-c4"`
- `akrogon run-check --name u1-c2 -- bun test ./.claude/hooks/tests/page-identity.test.ts -t "pci-c2"`
- `akrogon run-check --name u1-typecheck -- bun run hooks:typecheck`

## 8. Done-when, evidence and report

All criteria above are met. Paste the `check <label>: <exit> <path>` lines and short excerpts. List the pci-c2 cases still red only because the committed fixtures are unstamped, and show the by-hand evidence that they pass on a stamped copy. The commit message has no co-author line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
