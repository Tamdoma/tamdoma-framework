# Plan: template-write-procedure

Debate off (`debate: 'no'`); synthesized directly from brief and locked design.

## Decisions

- D1: Rewrite the three Step 2 bullets in `.claude/skills/admin-project-init/SKILL.md` (currently lines 58-60). Each missing-file rule becomes: Read the template file under `.claude/workflow/.spec-template/`, then Write the identical content to the `/.spec/` destination. Keep the "If present, preserve it" clause and the never-overwrite rule unchanged.
- D2: Add a verification step after Step 2 (new "Step 3: Verify Written Files"). For each of the three files, run `cmp <destination> <template>`; on any difference, halt and report the differing path instead of a success summary. `cmp` is read-only and is not in the hook's mutation set (`tee`, `cp`, `mv`, redirections), so the check itself cannot trip `classify-spec-bash-mutation`.
- D3: New wording must not contain `byte-for-byte` or `cp ` — done-criterion 1 greps for both. Use "identical content" / "the same bytes".
- D4: `.gitkeep` is 0 bytes. The instruction covers it explicitly: Read returns empty content, Write empty content, `cmp` confirms. No special-casing beyond naming it.
- D5: Scope is `admin-project-init/SKILL.md` only. No hook change, no copy lane, no edit to `classify-spec-bash-mutation.ts`, no other skill touched. Grep confirmed no other skill copies from `.spec-template` (`admin-activate-partner:110` and `meta-update-skill-subroutines:37` only mention the word, no copy instruction).
- D6: Dry run uses a temp project root from `mktemp -d`. `normalizePath` slices at the first `.spec/` segment regardless of prefix, so Write into `<tmp>/.spec/config.md` is judged by the same spec-path rules as the real destination — the rehearsal exercises the real lane. Populating `<tmp>/.claude/workflow/.spec-template/` with `cp -r` is allowed: the hook only scans for `.spec/` destinations.

## Open limitation

- L1: The halt-on-difference step is instruction text; it cannot force a worker to run `cmp`. Same trust model as every skill instruction. The dry run is the evidence that a worker following the text produces identical files.

## Read-first

- `issues/open/workspace-bootstrap-writes/template-write-procedure/brief.md`
- `issues/open/workspace-bootstrap-writes/template-write-procedure/design.md`
- `.claude/skills/admin-project-init/SKILL.md` (owned surface, Step 2 lines 55-63)
- `.claude/workflow/.spec-template/config.md`, `.claude/workflow/.spec-template/orchestrator/state.md`, `.claude/workflow/.spec-template/patches/.gitkeep` (the three sources)
- `.claude/hooks/validation/classify-spec-bash-mutation.ts` (`MUTATION_COMMANDS` line 71, `validateSchemaMutation` lines 940-953 — the block being avoided)
- `.claude/hooks/validation/validate-yaml-frontmatter.ts` (`getSchemaForPath` lines 76-104 — why `state.md` and `config.md` destinations are schema-bound)

## Interfaces

None new. Uses existing Read, Write, and Bash (`cmp`, `mktemp`, `cp -r` for fixture setup only) tools.

## Checklist

| # | File | Change | Criterion |
|---|------|--------|-----------|
| 1 | `.claude/skills/admin-project-init/SKILL.md` | Replace the three "copy it byte-for-byte from …" bullets with Read-then-Write-identical-content instructions per file | Done-criteria 1, 2 |
| 2 | `.claude/skills/admin-project-init/SKILL.md` | Insert "Step 3: Verify Written Files" running `cmp` per file, halting on any difference | Done-criterion 2 |
| 3 | — | `grep -n 'byte-for-byte\|cp ' .claude/skills/admin-project-init/SKILL.md` shows no shell-copy instruction | Done-criterion 1 |
| 4 | — | Dry run in `mktemp -d`: create `CLAUDE.md`, `cp -r .claude/workflow/.spec-template` into `<tmp>/.claude/workflow/`, then follow the skill text (Read each template, Write to `<tmp>/.spec/…`); `cmp` exits 0 for all three files | Done-criterion 3 |
| 5 | — | `bun run skills:scan` exits 0 | Done-criterion 4 |

## Acceptance criteria

1. `grep -n 'byte-for-byte\|cp ' .claude/skills/admin-project-init/SKILL.md` shows no instruction to copy with a shell command.
2. The skill contains a Read then Write step per template file and a comparison step that halts on any difference.
3. Dry run on a temporary project directory produces files identical to the templates (`cmp` exits 0 for each).
4. `bun run skills:scan` exits 0.

## Verification

- `grep -n 'byte-for-byte\|cp ' .claude/skills/admin-project-init/SKILL.md` — expect no shell-copy instruction.
- Dry run per checklist item 4; record the temp path and the three `cmp` exit codes as the artifact.
- `bun run skills:scan` — exit 0.

## Dependencies

None. Sibling leaf `activate-before-scaffold` owns activation ordering; excluded here.
