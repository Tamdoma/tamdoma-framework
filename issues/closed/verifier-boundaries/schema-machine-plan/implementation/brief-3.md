# Brief 3 — U3 schema-facts injection plumbing (leaf schema-machine-plan, wave 2)

Your worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/schema-machine-plan-u3` (starts from the leaf lane commit carrying the schema-plan reader). Run `bun install` first. Leaf plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/verifier-boundaries/schema-machine-plan/plan.md` — decisions D2, D3, D5, D6 and Implementation notes bind you.

## 1. Goal

Page-assembly prep injects each unit's route schema facts (route, bound template graph, resolved token values, required relationships) into the batch handoff via the manifest unit row, and assembly repair handoffs carry the same facts. A unit whose planned binding has no facts stops dispatch with a named input failure.

## 2. Acceptance criteria

1. New script `.claude/skills/_shared/scripts/inject-schema-facts.ts`: `bun inject-schema-facts.ts <schema-recommendations.md> <facts.json>` prints `{ "<route>": schema_facts }` to stdout, or exits nonzero with `SCHEMA_FACTS_MISSING:<route>` / reader error codes (`SCHEMA_PLAN_*`) on stderr. `schema_facts` shape: `{ route, template, graph, token_values, required_relationships }` where `graph` is the bound template graph with `facts.json` values substituted for the plan's declared tokens (bracket tokens like `[site-url]`), `token_values` records the resolved map, `required_relationships` copies the template's relationships.
2. `compute-batch-assignments.md` gains an injection step (after Step 2.1, same mechanism): when the running handoff binds `schema_recommendations_path`, prep assembles `facts.json` (site URL from `[output_path]/astro.config.mjs` `site`, business fields from the canonical business/site data the shared-data prepass wrote under `[output_path]/src/data/`, plus any page-data files already present), runs the injector, and attaches each route's result as `schema_facts` on the matching manifest unit row (`units[].schema_facts`). `HALT: SCHEMA_FACTS_MISSING:<route-or-unit>` when a planned route has no unit or a bound unit gets no facts.
3. `batch-lane.ts repair` joins repair units to `<output_dir>/manifest.yaml` on `unit_id` and copies `schema_facts` onto the emitted repair `work.items` (passthrough). When a repair unit's `repair.items` contains a `SCHEMA_*` finding and the manifest row lacks `schema_facts`, refuse `SCHEMA_FACTS_MISSING:<unit_id>`. No gate-repairs.ts change.
4. `work.items[].schema_facts` reaches the emitted handoff unchanged (existing `createBatchItems` passthrough — prove, don't modify).
5. Tests: extend `.claude/hooks/tests/batch-assignment-staging.test.ts` or `batch-lane-fixtures.test.ts` (whichever already stages manifests/handoffs — read both first) with: (a) manifest unit carrying `schema_facts` → emitted creation handoff `work.items[]` carries it verbatim; (b) repairs envelope on that manifest → repair handoff items carry `schema_facts`; (c) `SCHEMA_` repair item with no manifest facts → `SCHEMA_FACTS_MISSING:<unit_id>` exit nonzero. And `inject-schema-facts` gets a colocated or hooks-test covering: tokens resolved from facts, unresolvable declared token stays listed, reader error propagates, unknown planned route named.
6. Doc edits keep existing HALT/checklist style; compute-batch-assignments `version` bumps.
7. No `context-build.ts` or `batch-size-fit.ts` edits — pass-through and slot-fit already count `work.items` (verified in plan; assert via the handoff you emit in test 5a).

## 3. Read-first list

- `.claude/skills/_shared/libraries/schema-plan/index.js` (landed in lane HEAD — the only plan reader; `parseSchemaPlan(markdown)` → `{plan}|{error}`).
- `.claude/skills/_shared/scripts/batch-lane.ts` — `repair` at ~:350 (join point after `units` mapping ~:388, before `byGroup`), `createBatchItems` in `batch-size-fit.ts` :81, `fitSlot` :105.
- `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md` — Steps 2.1, 4.5 as precedent for per-unit keys.
- `.claude/skills/dev-build-astro/libraries/schema-graph-rendering.md` :34-46 — the token-source table the facts.json mirrors.
- `.claude/hooks/tests/batch-lane-fixtures.test.ts` and `batch-assignment-staging.test.ts` — test patterns to extend (prefer extending over new files).
- `implement-issue/ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list

- NEW `.claude/skills/_shared/scripts/inject-schema-facts.ts`
- EDIT `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md`
- EDIT `.claude/skills/_shared/scripts/batch-lane.ts` (repair join only)
- EDIT one existing batch test file (+ optionally a new `inject-schema-facts` test file under `.claude/hooks/tests/`)

## 5. Do-not, reasons, exceptions

- Do not edit the verifier, producers, `page-assembly-finalize.md`, `schema-graph-rendering.md`, `dev-assemble-batch/SKILL.md` — other units own them.
- Do not add `batch.reads`/`batch.inject` machinery — `work.items` is the worker's named read already.
- Do not resolve tokens inside `compute-batch-assignments.md` prose by hand-waving — the step must run the script (one rule, writer/checker shared).
- Keep repair envelope format untouched (fail-closed write rules in gate-repairs.ts are not yours).
- A conflict with this contract is a mismatch return with evidence; exception: a revised brief from A.

## 6. Ordered steps

1. `bun install`. Confirm `require('../../skills/_shared/libraries/schema-plan')` or equivalent relative import resolves from `_shared/scripts/` (match how sibling scripts import libraries — check an existing script's import path first).
2. Write the inject-schema-facts test + batch tests red-first (criteria 5); run, paste red output.
3. Implement `inject-schema-facts.ts`; green the script test.
4. Implement the `batch-lane.ts` repair manifest join (load `[outdir]/manifest.yaml` lazily — only when a repair unit's items name `SCHEMA_`, or read it once and join unconditionally if simpler; fail closed only for schema findings per criterion 3).
5. Edit `compute-batch-assignments.md` (new step + HALT + checklist + version bump).
6. Green all named tests; run Commands block; commit: `feat: inject schema facts into assembly handoffs`. Existing test file changed → commit trailer `Test-Change: <exact path> added case <name>; no existing expectation changed` if you extend one.

Advisory size: ~5 files, under ~25 turns.

## 7. Commands

```bash
bun test .claude/hooks/tests/batch-assignment-staging.test.ts .claude/hooks/tests/batch-lane-fixtures.test.ts
bun test .claude/hooks/tests/  # if you add a new test file: name it explicitly too
export AKROGON_BASE=a1805af10e1013460b5c0891f6a5ec7373049cc8
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence, report

Criteria 1-7 green, one commit, pasted outputs. End with:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
