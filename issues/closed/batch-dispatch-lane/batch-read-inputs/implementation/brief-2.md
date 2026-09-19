# Brief 2: injected subroutine docs consume declared item fields

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/batch-read-inputs

## 1. Goal

Rewrite the batch-injected subroutine docs so a worker reads exactly the declared `work.items` keys — concrete files, no directory listing or discovery reads. Plan decision D9 (subroutine part). Brief 1 already landed `batch.reads` and the prep keys; this brief makes the injected text consume them.

## 2. Acceptance criteria

1. `write-content/subroutines/units/*.md` (16 files): the "Allowed Reads" table names the unit spec via `work.items[].spec_path` for batch workers (direct dispatch still uses the `unit_spec_path` input); manifest reads/writes are marked direct-dispatch-only (batch workers never read or write the manifest — the batch SKILL.md forbids it).
2. `arch-create-wireframe/subroutines/patterns/section-referencing.md`: input table and read steps consume `work.items[].research_path` (the `_section-research.yaml` file) for the unit's `template_type` slice; no other file read is implied.
3. `design-create-compositions/subroutines/build/page-composition.md` and `template-composition.md`: input tables and read steps consume `content_files` (list), `component_map_path`, `tokens_path`, `wireframe_path`, `mockup_path` as concrete `work.items` fields; no directory listing (`media_path` directory checks are skipped in batch — image sections keep `suggestion` text only); no parsed-object inputs (`component_map`, `design_tokens` objects become file reads).
4. `bun run contracts:verify` passes.

## 3. Read-first

- `.claude/skills/write-content/subroutines/units/legal-page.md` — canonical "Spec-First Execution Contract" section; check how many of the 16 files share it (`grep -l "Spec-First" .claude/skills/write-content/subroutines/units/*.md`)
- `.claude/skills/arch-create-wireframe/subroutines/patterns/section-referencing.md` (whole file)
- `.claude/skills/design-create-compositions/subroutines/build/page-composition.md`, `template-composition.md` (whole files)
- `.claude/skills/write-batch/SKILL.md`, `design-compose-batch/SKILL.md` — the `batch.reads` lists and turn-1 text brief 1 wrote; the subroutine text must match them
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Declared keys (from `batch.reads`, already in frontmatter):

- write-batch: create `[spec_path]`; review `[spec_path, path]`; repair `[spec_path, path]`
- arch-template-build-batch: create `[research_path]`; review/repair `[research_path, path]`
- design-compose-batch: create `[content_files, component_map_path, tokens_path, wireframe_path, mockup_path]`; review `[path, content_files, component_map_path, tokens_path, wireframe_path]`; repair adds `spec_path`

Edits:

- `units/*.md`: in the contract section, change the allowed-reads table so the unit spec row reads "Unit spec YAML at `work.items[].spec_path` (batch) or `unit_spec_path` input (direct)"; mark the run-manifest row and any manifest status-update steps as direct-dispatch only. Keep the rest of each file untouched — these files serve both dispatch modes.
- `section-referencing.md`: add `research_path` to the input table ("repo-rooted `_section-research.yaml`; the batch worker reads it and takes this unit's `template_type` slice"); adjust the process so the research file is the read source. `libraries/section-patterns.md` stays injected context, not a worker read.
- `page-composition.md`: input table gains the five batch keys; Step 1 reads the page's `content_files` entry; `component_map`/`design_tokens` object inputs become reads of `component_map_path`/`tokens_path`; Step 3 uses `wireframe_path` when non-null; Step 5/6b use `mockup_path` when non-null; media checks are skipped in batch (note it).
- `template-composition.md`: same pattern — Step 1 reads `wireframe_path` then the `content_files` sample pages; `component_map`/`design_tokens` become file reads.

## 5. Do-not, reasons and exceptions

- Do not touch generators, registry, tests, SKILL.md files, or prep docs — other briefs own them.
- Do not restructure the subroutine docs beyond input tables and read steps — the design scopes this leaf to exactly those.
- Do not delete the direct-dispatch inputs — `units/*.md` and the build docs also serve non-batch invocation.
- Do not add new manifest fields or new `batch.reads` keys — the interface is locked by D1/D6.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing it.

## 6. Ordered steps

1. Survey `units/*.md` for the shared contract section; edit all 16 consistently. → criterion 1
2. `section-referencing.md`. → criterion 2
3. `page-composition.md`. → criterion 3
4. `template-composition.md`. → criterion 3
5. Run commands. → criterion 4

Advisory: 19 files, under 60 turns. The 16 unit files are the same small edit repeated.

## 7. Commands

```
AKROGON_BASE=47d573dcaac224b4b25253973df43212c836afae bash -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

## 8. Done-when, evidence and report

Every injected subroutine consumes only declared `work.items` keys; no discovery read remains in the edited docs; the command passes. Paste command output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
