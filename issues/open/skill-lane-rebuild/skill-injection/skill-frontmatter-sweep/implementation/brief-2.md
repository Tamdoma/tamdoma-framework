# Implementation brief 2: lane field and documentation

## 1. Goal

Plan D3 + D4: set `lane: script` on the audited nine skills, document the `lane` field in `_template`, `skill-shape-contract.md`, and `skill.schema.yaml`, and write the batch allowed-tools rule into `_template`.

## 2. Numbered acceptance criteria

1. `grep -l 'lane: script' .claude/skills/*/SKILL.md` returns exactly: admin-factory-update, admin-fetchmerge, admin-select-extensions, admin-pre-update-check, admin-project-init, admin-project-status, admin-schema-sync, admin-select-blueprint, dev-build-redirects.
2. `dev-build-redirects/SKILL.md` no longer carries `context: fork` or `allowed-tools` (no forked worker on the script lane); its `tools`, `argument-hint`, `produces`, `inputs` stay.
3. `_template/SKILL.md` documents `lane: [script|fork]` with "absent means fork; script = orchestrator runs the skill itself with no worker" and carries the batch allowed-tools rule comment on the `unit_execution` block: writer and composition batch skills get `allowed-tools: [Read, Write]`; extraction and assembly batch skills add `Bash`.
4. `skill-shape-contract.md` documents `lane` as a frontmatter field (one paragraph, matching the file's prose style) and line ~66 no longer claims skills set `disable-model-invocation: true`.
5. `.claude/schemas/skill.schema.yaml` declares `lane` as enum `[script, fork]`, nullable.
6. `bun run contracts:verify` and `bun run hooks:parity` exit 0.

## 3. Read-first

- `.claude/skills/_template/SKILL.md` (frontmatter lines 1-56, unit_execution comment block ~105-121)
- `.claude/skills/dev-build-redirects/SKILL.md` (frontmatter lines 1-30)
- `.claude/skills/admin-factory-update/SKILL.md` (lines 1-10, target shape for script-lane frontmatter)
- `.claude/workflow/skill-shape-contract.md` (lines 43-69 for the flag fix; pick a nearby spot for the `lane` paragraph)
- `.claude/schemas/skill.schema.yaml` (`context_loading` field ~line 132 for enum style)
- `/home/ivan/.agents/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Add `lane: script` to frontmatter of the 8 admin skills (place it near `user-invocable: true`) and `dev-build-redirects`.
- `dev-build-redirects`: delete `context: fork` and `allowed-tools: [Read, Write, Glob, Grep, Bash]` lines.
- `_template`: add a commented `lane` line in the CC2.x Skill Tool Configuration block; add the batch allowed-tools comment inside the `unit_execution` comment block.
- `skill-shape-contract.md`: rewrite the "Framework permission posture" sentence at line ~66 to drop the flag clause (keep the `Agent`-omission posture and the `context: fork` inert note); add a short `lane` field paragraph documenting `script | fork`, absent = fork, script = orchestrator-run with no worker.
- `skill.schema.yaml`: add `lane` field, `type: enum`, `values: [script, fork]`, `nullable: true`, one-line description.

## 5. Do-not, reasons and exceptions

- Do not add `lane` to any other skill — the audited set is exactly nine; anything else returns as a mismatch.
- Do not remove `context: fork` or `allowed-tools` from fork-lane skills — they still fork.
- Do not touch `disable-model-invocation` or `model` lines — brief-1 owns them; if any remain, report it, do not fix.
- Do not edit orchestrator docs — sibling leaf owns them.
- Do not edit anything under `issues/`.

## 6. Ordered steps

1. Add `lane: script` to the 8 admin skills and `dev-build-redirects`; strip `context: fork`/`allowed-tools` from dev-build-redirects → criterion 1-2 greps.
2. `_template` edits → criterion 3.
3. `skill-shape-contract.md` edits → criterion 4.
4. `skill.schema.yaml` edit → criterion 5.
5. Run section 7 commands; paste output.

Advisory size: ~12 files, under 10 turns.

## 7. Commands

```text
export AKROGON_BASE=d9116efc8f2dc75cb71a3548e7c003942f24685f
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
grep -l 'lane: script' .claude/skills/*/SKILL.md
```

## 8. Done-when, evidence and report

Nine skills carry `lane: script`; docs updated; checks green; report filled below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
