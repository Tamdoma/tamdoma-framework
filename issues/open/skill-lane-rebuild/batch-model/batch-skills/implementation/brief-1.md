# Brief 1: mechanism + new skill surface

## 1. Goal

Plan D2, D3, D4, D7, D11: extend `inject-context.ts` with a batch mode, teach `replay-injection.sh` the same mode, create the ten batch skill folders, and create the five `targeted/<kind>.md` repair subroutines with their parent frontmatter entries.

## 2. Acceptance criteria

1. `inject-context.ts <batch-skill> <handoff>` (frontmatter carries `batch:`) emits: principles for the skill prefix, parent's `kit.quickref`/`kit.contracts`, parent's `context_loading.always` libraries plus `batch.libraries` (deduped, resolved under the parent dir), `## Subroutine:` sections for `batch.units[unit_type]` per distinct `work.items[].unit_type` present, and `batch.repairs[kind]` per distinct `work.items[].repair.kind`. Unknown unit types emit nothing and do not error. A mapped file that does not exist exits non-zero. Route resolution is skipped in batch mode.
2. `test-inject-context.ts` covers: batch mode emits parent kit + libraries + only present unit types + repair doc; unknown unit_type emits nothing without error; missing mapped file exits non-zero.
3. `replay-injection.sh` reproduces the batch-mode declared set (units filtered by handoff unit types, repairs by kind) so its diff against actual injector output is meaningful.
4. Ten skill folders exist per plan D1 names, each with the frontmatter in plan D2 and the task section in plan D4 (two turns, no verification re-read, no manifest writes, log to `outputs.log_path` verbatim, HALT with hook message on blocked Write, return `DONE\nLog: <path>`; log contract `Route: whole-skill` + `Turns: <n>`).
5. Two fixture handoffs under `.claude/hooks/tests/fixtures/` (or the convention test-inject-context already uses): one with a single unit type, one carrying a `repair` unit. A replay-injection run on each prints exactly the expected document set. A fixture/sample log asserts `Route:` and `Turns:` lines exist.
6. Five `subroutines/targeted/<kind>.md` files exist (write-content `missing-sections`, `violations`; design-create-compositions `missing-slots`; dev-build-astro `missing-fields`, `failing-checks`), each reading the existing artifact plus its contract and changing only flagged parts. Each gets a `context_loading.targets.subroutines` key and a `routes.targeted` entry on its parent (scan-context-loading enforces the 1:1 map).

## 3. Read-first

- `issues/open/skill-lane-rebuild/batch-model/batch-skills/plan.md` — binding decisions D1–D4, D7, D11 and the units-map guidance.
- `.claude/skills/_shared/scripts/inject-context.ts` — extend, do not rewrite.
- `.claude/skills/_shared/scripts/replay-injection.sh`
- `issues/history/learnings-2026-09-08/forked-skill/write-batch.SKILL.md` — reference worker shape (handoff `cat` line, injector `!` line, two-turn task).
- `.claude/hooks/tests/test-inject-context.ts` — existing test conventions and fixture layout.
- `.claude/skills/write-content/SKILL.md` — canonical parent (`context_loading`, `kit`, `units/` inventory).
- The deleted-soon batch subroutines for per-unit routing: `design-create-components/subroutines/batch/shape-extraction-batch.md` (-> `prep/content-shape-extraction` for all 16 write-content unit types), `design-create-mockup/.../variant-batch.md` (-> `build/variant-builder`), `design-create-compositions/.../composition-batch.md` (-> `build/page-composition` + `build/template-composition`), `arch-create-wireframe/.../template-build-batch.md` (-> `patterns/section-referencing`), `dev-build-astro/.../content-extraction-batch.md` (-> `phases/content-extraction`) + `page-assembly-batch.md` (-> `phases/page-assembly`), `test-audit-technical-seo/.../meta-tag-batch.md` (-> `planning/meta-tag-generation`) + `schema-batch.md` (-> `planning/schema-recommendation`), `test-audit-deliverable/.../check-batch.md` (-> `checks/universal`, `checks/quality-criteria`, `checks/category-rules`), `write-content/.../batch-writer.md` (-> `units/<unit_type>`).
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

- `.claude/skills/_shared/scripts/inject-context.ts`: add `batch` branch. New frontmatter type field `batch?: { parent: string; libraries?: string[]; units?: Record<string,string>; repairs?: Record<string,string> }`. In batch mode: `skillDir` for file resolution becomes the parent's dir; skip route resolution and the routes-requirement checks; emit sections in the same `## Subroutine: <id>` format. Handoff `work.items` is `Array<{unit_id, unit_type, path, spec_path?, output_path?, repair?: {kind, items}}>`.
- `.claude/skills/_shared/scripts/replay-injection.sh`: reproduce the same selection for its expected-set computation.
- `.claude/hooks/tests/test-inject-context.ts`: new cases.
- Ten new `.claude/skills/<name>-batch/SKILL.md` (names in plan D1). `units` map keys must equal the `unit_type` values the parent's manifest/prep emits — derive from the parent's prep subroutine docs and the old batch subroutine's routing; where the vocabulary is unclear use the batch_type/category names the prep doc emits (e.g. test-audit-technical-seo: `meta-tag`/`schema` or the `batch_type` values `meta-tags`/`schema` — verify against `prep/compute-audit-batches.md`; test-check-batch: `universal`/`quality-criteria`/`category-rules`).
- `batch.libraries` per skill = the parent's current `context_loading.targets.subroutines` entry for the corresponding `batch/<name>` key (e.g. dev-extract-batch gets `libraries/content-separation-patterns.md`; dev-assemble-batch gets the six-library set).
- Five `subroutines/targeted/<kind>.md` + parent frontmatter keys/routes entries.
- Fixture handoffs + sample log fixture.

## 5. Do-not

- Do not delete `batch/*` subroutines or `routes.batch` keys — that is brief-2.
- Do not touch `validate-parallel-execution.ts` or `manifest-enforcement.ts` — brief-3.
- Do not add `subroutines/`, `routes:`, `parallelizable`, `unit_execution`, or `lane` to batch skills — the injector skips the routes requirement only when `subroutines/` is absent.
- Do not invent `unit_type` vocabularies; derive from parent prep/manifest docs. If a parent's unit_type vocabulary cannot be determined from the docs, return a mismatch naming the parent and the missing source.
- Do not edit blueprints or orchestrator docs.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B.

Reasons restated: deletion ordering belongs to brief-2 so the tree stays coherent; validator changes belong to brief-3; batch skills must stay subroutine-less for the injector and `Route: whole-skill` contract; unit_type keys are the load-bearing interface with batch-scripts output.

## 6. Ordered steps

1. Extend `inject-context.ts` batch mode; add `test-inject-context.ts` cases; run them red then green (criterion 1, 2).
2. Update `replay-injection.sh` batch mode (criterion 3).
3. Create the five `targeted/<kind>.md` files + parent `targets.subroutines` keys + `routes.targeted` entries (criterion 6).
4. Create the ten batch skills (criterion 4).
5. Create the two fixture handoffs + sample log; run replay-injection on both and paste output (criteria 3, 5).
6. Run `test_changed`.

Advisory size: ~20 files, under 60 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=a8b7920ea9893c8dd9d2a6062a34a9f5733084f0`, plus the targeted `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-inject-context.ts` for your own red/green.

## 8. Done-when, evidence and report

All six criteria met; replay-injection output for both fixtures pasted; test-inject-context output pasted; `test_changed` output pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
