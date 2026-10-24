# Brief 1 — The collection skill `admin-add-business-records` (wave 1)

Worktree: `/home/ivan/.akrogon/worktrees/framework/business-record-lane-u1` (detached at `60460aaab`, install deps there first: `bun install --frozen-lockfile --backend=copyfile`).

## 1. Goal

Create `.claude/skills/admin-add-business-records/SKILL.md` so the lane skill resolves through the hook skill registry and the planned test's registry assertions pass. Plan decisions D4, D5, D6 (log contract). This unit creates the skill file only; hook changes are another unit.

## 2. Numbered acceptance criteria

1. `getSkillByName('admin-add-business-records')` resolves with `name`, `category: 'admin'`, `argumentKind: 'handoff'`, `outputType: 'log'`, and `produces` empty/absent.
2. `isInlineSkill('admin-add-business-records')` returns `false` (frontmatter `context: fork`).
3. `getSkillEffortPin('admin-add-business-records')` returns `{ model: 'claude-opus-5-5', effort: 'medium' }` (frontmatter `context: fork` + `model`/`effort`).
4. `inputs.required` contains one entry with `key: 'records'` (`type: array`); `inputs.optional` may carry `business_data_path`.
5. The planned test `.claude/hooks/tests/business-record-lane.test.ts` advances past the missing-file error; its registry tests ("resolves through the registry", "manifest requires records") pass. Tests depending on P2 hook changes ("create-only lane", "window closes", schema/undeclared tests, doc-content tests) stay red in this worktree and are NOT your concern.

You write and edit no test file. A planned test that is wrong or red for a reason outside your scope is a mismatch, not a fix.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/admin-create-resume-state/SKILL.md` — the precedent to mirror: `argument-kind: handoff` + `context: fork` + `output-type: log` + `workspace: admin`.
- `.claude/skills/write-research-voc/SKILL.md` — `model`/`effort` pin pair shape.
- `.claude/hooks/infrastructure/skill-registry.ts` — which frontmatter keys are parsed.
- `.claude/skills/_shared/log-facts-contract.md` — required log frontmatter (`skill`, `result`, `coverage`, optional `inventory`, `units`, `local_plans`).
- `.claude/hooks/tests/business-record-lane.test.ts` — the assertions your file must satisfy.

## 4. Change list and needed interfaces

Owned paths: `.claude/skills/admin-add-business-records/` (new). Shared test resource: none.

Frontmatter (order as precedent, all keys literal):
- `name: admin-add-business-records`
- `description`: creates missing business records under `/.spec/shared/business/` from operator-supplied facts; dispatchable in any phase where skill dispatch is admitted (not user phases, not under a checkpoint stop); declared record files arrive via `outputs.business_paths` and writes are create-only.
- `version: "1.0.0"`
- `model: claude-opus-5-5`, `effort: medium`
- `tools: Read, Write, Glob, Grep` and `allowed-tools: [Read, Write, Glob, Grep]` (both forms, mirroring the precedent pair — NO `Bash`)
- `output-type: log`
- `context: fork`
- `argument-hint: "[handoff-json-path]"`
- `argument-kind: handoff`
- `workspace: admin`
- `inputs:` — `required:` one entry `key: records`, `type: array`, description naming the item contract `{ path, facts: [{fact, source}], content? }` and that every `path` must match an `outputs.business_paths` entry; `optional:` one entry `key: business_data_path`, `type: path`, description `/.spec/shared/business/` root.
- NO `routes:`, NO `produces:`, NO `kit`, NO `libraries`.

Body (<200 lines, one H1, no skipped heading levels):
1. Purpose paragraph matching the description.
2. Procedure: (a) read the handoff JSON at `args`; (b) for each `inputs.records[]` item, when the target already exists or sits under `from-client/` emit `HALT: BUSINESS_RECORD_EXISTS: <path>` and stop — the write gate admits creation only, never overwrite; (c) create each missing file with `Write` only from supplied `content`, else a standard record layout: `# <title>` then `## Facts` listing each supplied fact as `- <fact> (source: <source>)`; never invent facts beyond the supplied set; (d) write the execution log at `outputs.log_path` with frontmatter `skill: admin-add-business-records`, `result: DONE`, `coverage: complete`, `inventory:` listing every record path created.
3. Constraints list: Write only (never Bash), missing files only (create-only), operator-supplied facts each carrying a source, exact declared paths only, and that `outputs.business_paths` entries are the full write set.

## 5. Do-not, reasons and exceptions

- Do NOT add `produces:` — a pattern entry would make the file a probe in `evaluateLiveWriteLaneProbe` and misdescribe the lane (it declares runtime paths, not patterns). Exception: none.
- Do NOT add `Bash` to `tools`/`allowed-tools` and do NOT write `mkdir`/`cp` instructions — `Write` creates parent dirs; Bash writes bypass the business-write gate. Exception: none.
- Do NOT add `routes:` or subroutine files — single-file skill; `resolveReceivingManifest` falls back to SKILL.md `inputs`. Exception: none.
- Do NOT declare `team/` or any fixed subtree — lane-shape rejected the record-family allow-list. Exception: none.
- Do NOT touch hook code, tests, or any other skill — P2 owns the gate and schema. Exception: none.
- Do NOT change model/effort values — `claude-opus-5-5/medium` is an admitted pool pair; a third pair makes the effort guard refuse every dispatch. Exception: none.
- Return a mismatch with evidence instead of changing scope or interfaces; the exception is a revised brief from A authorizing it. Restated: the exclusions above bind unless A revises this brief.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree (acceptance: exit 0).
2. Read the precedent SKILL.md files and the test file's assertions.
3. Write `.claude/skills/admin-add-business-records/SKILL.md` per section 4 (acceptance criteria 1-4).
4. Run the targeted command in section 7; confirm registry tests pass and the file is created (criterion 5).
5. Commit only `.claude/skills/admin-add-business-records/SKILL.md` on the detached HEAD with message `feat(business-record-lane): add admin-add-business-records collection skill`; record the commit id.

Advisory size: 1 file, ~6 turns.

## 7. Commands

```bash
bun test --isolate ./.claude/hooks/tests/business-record-lane.test.ts
```

(run from the worktree root; `bunfig.toml` preload applies). Passing = the two registry tests green; the create-only/schema/docs tests stay red (P2/P3 pending).

## 8. Done-when, evidence and report

The file exists, the registry tests pass, the commit holds only the skill file. Keep command output via `akrogon run-check --name <label> -- <cmd>` (cited `check <label>: <exit> <path>` line) when run from inside the leaf repo.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
