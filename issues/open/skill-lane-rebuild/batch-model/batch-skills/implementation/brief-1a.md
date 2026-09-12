# Brief 1a: injector batch mode + replay + write-batch reference skill

## 1. Goal

Plan D2, D3, D4, D11 (partial): extend `inject-context.ts` with a batch mode, teach `replay-injection.sh` the same selection, create the `write-batch` skill as the reference implementation, create write-content's two `targeted/<kind>.md` files, and prove the whole path with fixtures and tests.

## 2. Acceptance criteria

1. `inject-context.ts <batch-skill> <handoff>` where the skill's frontmatter carries `batch:` emits: principles for the skill prefix, parent's `kit.quickref`/`kit.contracts`, parent's `context_loading.always` libraries plus `batch.libraries` (deduped, resolved under the parent dir), `## Subroutine:` sections for `batch.units[unit_type]` per distinct `work.items[].unit_type` present, and `batch.repairs[kind]` per distinct `work.items[].repair.kind`. Unknown unit types emit nothing and do not error. A mapped file that does not exist exits non-zero. Route resolution is skipped in batch mode.
2. `test-inject-context.ts` covers: batch mode emits parent kit + libraries + only present unit types + repair doc; unknown unit_type emits nothing without error; missing mapped file exits non-zero.
3. `replay-injection.sh` reproduces the batch-mode declared set so its diff against actual injector output is meaningful.
4. `.claude/skills/write-batch/SKILL.md` exists with frontmatter per plan D2 (`context: fork`, `agent: general-purpose`, `background: true`, `model: claude-opus-4-8`, `effort: medium`, `allowed-tools: [Read, Write]`, `argument-hint: "[handoff-json-path]"`, `output-type: log`, `batch:` block with `parent: write-content`, `libraries`, `units`, `repairs`) and the task section per plan D4 (two turns, no verification re-read, no manifest writes, log to `outputs.log_path` verbatim, HALT with hook message on blocked Write, return `DONE\nLog: <path>`; log contract `Route: whole-skill` + `Turns: <n>`). No `subroutines/`, `routes:`, `parallelizable`, `unit_execution`, `lane`.
5. `write-content/subroutines/targeted/missing-sections.md` and `violations.md` exist, each reading the existing artifact plus its contract and changing only flagged parts; each has a `context_loading.targets.subroutines` key and a `routes.targeted` entry on write-content.
6. Two fixture handoffs (following the fixture convention already used by `test-inject-context.ts`): one with a single unit type, one carrying a `repair` unit with `kind: missing_sections`. `replay-injection.sh` on each prints exactly the expected document set. A fixture/sample log asserts `Route:` and `Turns:` lines exist.

## 3. Read-first (only these; do not read beyond this list except the specific files named)

- `issues/open/skill-lane-rebuild/batch-model/batch-skills/plan.md` — D1–D4, D11.
- `.claude/skills/_shared/scripts/inject-context.ts` — extend, do not rewrite.
- `.claude/skills/_shared/scripts/replay-injection.sh`
- `issues/history/learnings-2026-09-08/forked-skill/write-batch.SKILL.md` — reference worker shape.
- `.claude/hooks/tests/test-inject-context.ts` — test conventions and fixture layout.
- `.claude/skills/write-content/SKILL.md` — frontmatter only (first ~230 lines): `context_loading`, `kit`, `units/` inventory, `routes`.
- `ls .claude/skills/write-content/subroutines/units/` — the 16 unit types; `batch.units` maps each `units/<name>` basename to `units/<name>`.
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

- `inject-context.ts`: add `batch?: { parent: string; libraries?: string[]; units?: Record<string,string>; repairs?: Record<string,string> }` to the Frontmatter type. In batch mode: resolve `batch.parent`, load the parent's frontmatter for `kit` and `context_loading.always`, resolve all emitted file paths under the parent's skill dir, skip route resolution and the routes-requirement checks, emit `## Subroutine: <id>` sections in the existing format. Handoff `work.items` shape: `Array<{unit_id, unit_type, path, spec_path?, output_path?, repair?: {kind, items}}>`.
- `replay-injection.sh`: same selection for its expected-set computation.
- `test-inject-context.ts`: new cases per criterion 2.
- `write-batch/SKILL.md`: `batch.units` = all 16 write-content unit types -> `units/<type>`; `batch.repairs` = `missing_sections: targeted/missing-sections`, `violations: targeted/violations`; `batch.libraries` = write-content's current `targets.subroutines['batch/batch-writer'].libraries` list.
- `write-content/subroutines/targeted/missing-sections.md`, `violations.md` + frontmatter keys + `routes.targeted` entries.
- Fixture handoffs + sample log fixture.

## 5. Do-not

- Do not delete `batch/*` subroutines or `routes.batch` keys — brief-2.
- Do not touch `validate-parallel-execution.ts` or `manifest-enforcement.ts` — brief-3.
- Do not create the other nine batch skills or the other three targeted files — brief-1b.
- Do not add `subroutines/`, `routes:`, `parallelizable`, `unit_execution`, or `lane` to write-batch.
- Do not read files outside the read-first list; the routing facts you need are already in this brief.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B.

Reasons restated: later briefs own deletions and validator code; the other nine skills copy this unit's output; batch skills must stay subroutine-less for the injector and `Route: whole-skill` contract.

## 6. Ordered steps

1. Extend `inject-context.ts` batch mode; add `test-inject-context.ts` cases; run red then green (criteria 1, 2).
2. Update `replay-injection.sh` (criterion 3).
3. Create the two `targeted/<kind>.md` files + write-content frontmatter keys + `routes.targeted` entries (criterion 5).
4. Create `write-batch/SKILL.md` (criterion 4).
5. Create the two fixture handoffs + sample log; run replay-injection on both, paste output (criteria 3, 6).
6. Run `test_changed`.

Advisory size: ~8 files, under 40 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=a8b7920ea9893c8dd9d2a6062a34a9f5733084f0`, plus `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-inject-context.ts` for your own red/green.

## 8. Done-when, evidence and report

All six criteria met; replay-injection output for both fixtures pasted; test-inject-context output pasted; `test_changed` output pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
