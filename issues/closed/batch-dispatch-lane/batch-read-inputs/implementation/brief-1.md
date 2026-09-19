# Brief 1: batch SKILL.md `batch.reads` + prep subroutines write declared keys

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/batch-read-inputs

## 1. Goal

Declare the `batch.reads` frontmatter contract on the three batch worker skills and make the three prep subroutines write the declared read-path keys into manifest rows. Plan decisions D1, D6, D8, D9 (SKILL.md part).

## 2. Acceptance criteria

1. `write-batch/SKILL.md`, `arch-template-build-batch/SKILL.md`, `design-compose-batch/SKILL.md` each declare `batch.reads` with `create`, `review`, `repair` key lists exactly as in section 4; turn-1 text reads exactly the declared keys for the unit's mode; the prohibition line no longer forbids declared inputs.
2. `write-content/subroutines/prep/init-manifest.md` writes `spec_path` on every `units[]` row; `arch-create-wireframe/subroutines/prep/compute-template-batches.md` writes `research_path`; `design-create-compositions/subroutines/prep/page-planner.md` writes `content_files`, `component_map_path`, `tokens_path`, `wireframe_path`, `mockup_path`. Each key is documented in the prep with the consuming subroutine line.
3. `bun run contracts:verify` passes (docs shape only; no code changes in this brief).

## 3. Read-first

- `.claude/skills/write-batch/SKILL.md` (whole file — the other two SKILL.md are near-identical copies)
- `.claude/skills/write-content/subroutines/prep/init-manifest.md` Step 2 manifest block
- `.claude/skills/arch-create-wireframe/subroutines/prep/compute-template-batches.md` Step 3 manifest block
- `.claude/skills/design-create-compositions/subroutines/prep/page-planner.md` "Write Manifest" section
- `.claude/skills/write-content/subroutines/targeted/violations.md` — repair subroutine that already consumes `path` + `spec_path`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

**`batch.reads` frontmatter** (add under the existing `batch:` block in each SKILL.md):

- `write-batch`: `reads: { create: [spec_path], review: [spec_path, path], repair: [spec_path, path] }`
- `arch-template-build-batch`: `reads: { create: [research_path], review: [research_path, path], repair: [research_path, path] }`
- `design-compose-batch`: `reads: { create: [content_files, component_map_path, tokens_path, wireframe_path, mockup_path], review: [path, content_files, component_map_path, tokens_path, wireframe_path], repair: [path, spec_path, content_files, component_map_path, tokens_path, wireframe_path] }`

Contract: each key names a `work.items[]` field holding a repo-rooted path (string) or list of repo-rooted paths. `null` = conditional input absent, skipped. Mode per item: `repair` field → repair; `review_only: true` → review; else create.

**Turn-1 text** (all three SKILL.md, currently `Read every work.items[].spec_path and work.items[].path`): rewrite to read every path named by the declared `batch.reads` keys for each unit's mode — string fields and every entry of list fields, skipping `null`. `path` is read only for review and repair units (it is the future output for create units — the current text's unconditional read of `path` is the bug being fixed).

**Prohibition line** (currently `Never read or write the manifest, batch assignments, business folder, IA, directives or library files.`): keep the "read only paths named in `work.items`" rule; ensure declared inputs are not forbidden. The named files stay forbidden unless a unit field names them.

**Prep edits:**

- `init-manifest.md` Step 2: add `spec_path: [repo-rooted path to this unit's spec YAML under the spec_path input directory]` to the row schema and example; document: consumed by the worker turn-1 read and the `units/*.md` `unit_spec_path` input.
- `compute-template-batches.md` Step 3: add `research_path: [repo-rooted path to _section-research.yaml]` to the row schema/example; document: consumed by the injected subroutine's research slice for the unit's `template_type`.
- `page-planner.md` "Write Manifest": add the five keys to the row schema/example. `content_files` is a list — the page's content file for `custom` units, the 2–3 sample pages for `template` units. `wireframe_path` is the template type's wireframe file (required for `template`; `null` allowed for `custom` when wireframes are absent). `mockup_path` is `null` or the approved mockup file (`custom` only; `null` for `template`). `component_map_path` → `_component-map.json`; `tokens_path` → design-system `tokens.yaml`. Document each key with its consuming subroutine (`build/page-composition` or `build/template-composition` step).

## 5. Do-not, reasons and exceptions

- Do not touch `make-*.sh`, `skill-registry.ts`, tests, or `inject-context.ts` — later briefs own them.
- Do not add `repairs:` maps or change `batch.units` — out of scope.
- Do not change manifest structure beyond the added fields — design exclusion.
- Do not weaken the "read only `work.items` paths" rule — it is the lock this whole leaf serves.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing it.

## 6. Ordered steps

1. `write-batch/SKILL.md`: frontmatter `reads`, turn-1, prohibition. → criterion 1
2. `arch-template-build-batch/SKILL.md`: same. → criterion 1
3. `design-compose-batch/SKILL.md`: same. → criterion 1
4. `init-manifest.md`: `spec_path` row field + doc line. → criterion 2
5. `compute-template-batches.md`: `research_path` row field + doc line. → criterion 2
6. `page-planner.md`: five row fields + doc lines. → criterion 2
7. Run commands (section 7). → criterion 3

Advisory: 6 files, under 30 turns.

## 7. Commands

```
AKROGON_BASE=47d573dcaac224b4b25253973df43212c836afae bash -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

## 8. Done-when, evidence and report

All three SKILL.md declare `batch.reads` with the exact lists; turn-1 text and prohibitions match the contract; all three prep docs write and document their keys; the command passes. Paste command output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
