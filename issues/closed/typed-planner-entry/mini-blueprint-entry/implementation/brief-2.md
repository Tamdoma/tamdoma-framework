# Sub-brief U2: rename target, lists and contract text for mini-blueprint-entry

## 1. Goal

Implement plan decisions D3, D4 and D5 of leaf `mini-blueprint-entry`: point the attach-point stop and docs at the new typed entry `/admin-mini-blueprint`, correct the `lane` paragraph in the skill shape contract, and add the skill to the all-skill lists. Wave-1 (entry skill + runbook) has already landed on the lane, so the new skill folder exists when you run.

## 2. Acceptance criteria

1. `.claude/skills/admin-select-extensions/SKILL.md`: the description line, the attach-point refusal text (line ~69), and the checklist line (line ~129) each name `/admin-mini-blueprint` — not `/admin-design-mini-blueprint` — as the command to type. The refusal's quoted wording stays otherwise identical (`"This attach point has already passed. Use `/admin-mini-blueprint` to plan the post-attach-point upgrade."`).
2. `.claude/hooks/tests/extension-selection-flow.test.ts` line ~52: the `assertContains` expectation flips to `/admin-mini-blueprint`. Edit the test content only — A writes the commit trailer.
3. `.claude/workflow/skill-shape-contract.md`: the `### The `lane` frontmatter field` paragraph (~line 73) is corrected so `lane` selects who executes a *dispatched* skill, and the text names the inline dispatching-entry shape — a positional, `user-invocable` skill whose body drafts a handoff and dispatches a handoff skill through the `Skill` tool — which carries no `lane`, `context`, `allowed-tools` or `effort` and is not a dispatched fork. Keep the `lane: script` audited-set sentence unchanged (the audited set in `contracts-verify.ts` `SCRIPT_LANE_SKILLS` is untouched).
4. `.claude/hooks/tests/skill-effort-pins.test.ts`: the sorted `unpinned` expectation array gains `'admin-mini-blueprint'` between `'admin-factory-update'` and `'admin-project-init'`.
5. `.claude/hooks/tests/context-loading-coverage.md`: regenerate by running `bun .claude/hooks/tests/scan-context-loading.ts` (no `--check`) — it inserts one `admin-mini-blueprint | no_libraries` row. Commit the regenerated file.
6. `.claude/docs/commands.md`: the Command Overview table gains one row `/admin-mini-blueprint` — "Types a request into a drafted planner handoff and dispatches the unchanged mini-blueprint planner" or equivalent one-line — placed after the `/admin-select-extensions` row.
7. `.claude/docs/llm-context.md`: the `admin/` skill inventory gains one line `- `admin-mini-blueprint` — Typed entry that drafts and dispatches a mini-blueprint planner walk`.

## 3. Read-first

- `.claude/skills/admin-mini-blueprint/SKILL.md` — the new entry whose name the docs now carry (wave-1 output; read to confirm the final body before writing doc lines).
- `.claude/workflow/skill-shape-contract.md` lines 65-80 — the paragraph you correct and its surrounding style.
- `.claude/workflow/scripts/contracts-verify.ts` `SCRIPT_LANE_SKILLS` (~line 327) — do not touch; confirms the audited set stays.
- `.claude/hooks/tests/scan-context-loading.ts` — the regenerator for criterion 5.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — smallest-diff rules.

## 4. Change list and interfaces

- EDIT `.claude/skills/admin-select-extensions/SKILL.md` (3 lines), `.claude/hooks/tests/extension-selection-flow.test.ts` (1 line), `.claude/workflow/skill-shape-contract.md` (the lane paragraph + optionally one short paragraph naming the inline dispatching-entry shape beside it), `.claude/hooks/tests/skill-effort-pins.test.ts` (1 array entry), `.claude/docs/commands.md` (1 row), `.claude/docs/llm-context.md` (1 line); REGENERATE `.claude/hooks/tests/context-loading-coverage.md`.
- Owned paths: exactly those seven files. Prerequisite: wave-1 commit (present in your worktree's HEAD).
- Do not create `.claude/skills/admin-mini-blueprint/` — it already exists on your HEAD; if it is missing, return a mismatch.

## 5. Do-not, reasons and exceptions

- Do not edit `.claude/skills/admin-mini-blueprint/SKILL.md`, `mini-blueprint-plan.md`, `typed-entry.ts`, `mini-blueprint-entry.test.ts`, `contracts-verify.ts` or any file outside your owned list — the entry's body and the hook are locked surfaces.
- Do not change the refusal's meaning, only the name it points at — the attach-point stop must stay terminal; the old name pointed at an untypeable handoff skill.
- Do not add `/admin-design-mini-blueprint` anywhere as a typeable command — the typed-entry hook refuses it; docs must send the operator to the positional entry.
- Keep the corrected `lane` paragraph to a few sentences matching contract style; no new sections, no anchor renames (citation anchors are frozen — renaming one is a contract amendment).
- A planned test that looks wrong returns a mismatch to A with evidence, never a test rewrite. Exception: a revised brief from A.

## 6. Ordered steps

1. Read the landed `admin-mini-blueprint/SKILL.md`, then edit `admin-select-extensions/SKILL.md` (3 lines) and `extension-selection-flow.test.ts` line 52.
2. Correct the `lane` paragraph in `skill-shape-contract.md` per criterion 3.
3. Add the `skill-effort-pins.test.ts` array entry; run `bun .claude/hooks/tests/scan-context-loading.ts` to regenerate the coverage file.
4. Add the two doc lines (`commands.md`, `llm-context.md`).
5. Run the section-7 commands; commit everything in one conventional commit (test-file edits included — A appends the required trailer).

## 7. Commands

Run `bun install --frozen-lockfile --backend=copyfile` first if `node_modules` is absent, then from the worktree root:

```
bun test ./.claude/hooks/tests/extension-selection-flow.test.ts ./.claude/hooks/tests/skill-effort-pins.test.ts ./.claude/hooks/tests/mini-blueprint-entry.test.ts ./.claude/hooks/tests/typed-entry.test.ts
bun run contracts:verify
bun .claude/hooks/tests/scan-context-loading.ts --check
```

Expect all green: the docs/pin/coverage expectations now match your edits and wave-1's new skill. Report any residual red verbatim.

## 8. Done-when, evidence and report

All seven files committed on your detached HEAD, section-7 commands green, results pasted. Keep output via `akrogon run-check --name u2-<label> --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/typed-planner-entry/mini-blueprint-entry -- <cmd>` and cite its `check <label>: <exit> <path>` line (`akrogon log <path>` reads it back).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
