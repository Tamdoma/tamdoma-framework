# Brief 5: package.json + enumerations + hook tests + docs

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/single-skill-factory-update`

Prerequisite: briefs 1–4 landed — new paths exist, forwards in place, fixture suite green.

## 1. Goal

Wire package scripts, skill enumerations, hook tests and docs to the consolidated skill (plan D10–D12). Criterion 6 and the enumeration half of criterion 1.

## 2. Numbered acceptance criteria

1. `package.json`: delete `test:factory-update-delta-scan`, `test:schema-version-gate`, `test:pre-update-risk-scan`, `test:fetchmerge-root-artifacts`, `test:apply-framework-update-reconcile`; add `"test:factory-update": "bun .claude/skills/admin-factory-update/test/run-fixtures.ts"`; repoint `test:schema-version-bumps` → `bun .claude/skills/admin-factory-update/scripts/schema-producer-gate.ts`; in `skills:typecheck` replace the four old script/fixture paths with `.claude/skills/admin-factory-update/scripts/run-factory-update.ts .claude/skills/admin-factory-update/scripts/risk-scan.ts .claude/skills/admin-factory-update/scripts/reconcile.ts .claude/skills/admin-factory-update/test/run-fixtures.ts` (keep the other listed files); in `framework:verify:core` replace the five old `bun run test:...` update invocations with `bun run test:factory-update`.
2. `.claude/workflow/scripts/contracts-verify.ts` `SCRIPT_LANE_SKILLS`: remove `admin-fetchmerge` and `admin-pre-update-check`; keep `admin-factory-update`, `admin-schema-sync` (forward, script lane), and add `admin-apply-framework-update` (forward, script lane).
3. `.claude/hooks/tests/write-lane-reachability.test.ts` (~:452): the "framework patch documentation" test reads `admin-pre-update-check/SKILL.md` and `admin-fetchmerge/SKILL.md` — repoint to `admin-factory-update/SKILL.md` and assert the patch lane `/.spec/patches/<lowercase-name>.patch` doc and the exact-SHA merge (`git merge "$upstream_sha"` or the equivalent new-skill text) survive there. If the new SKILL.md legitimately drops the patch-lane doc, update the assertion to match the new skill's actual remedy text — do not force stale wording.
4. `.claude/hooks/tests/validate-handoff-schema.test.ts` (~:1701–1707): repoint the seven `.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts:*` entries to `.claude/skills/admin-factory-update/scripts/reconcile.ts:*`.
5. `.claude/hooks/tests/engine.test.ts` (:124, :131): `tool_input.skill` `admin-pre-update-check` → `admin-factory-update` (a surviving script-lane skill).
6. Docs — deleted skills named only in a transition note:
   - `.claude/workflow/orchestrator.md` :128 — replace the `/admin-schema-sync` table row with `/admin-factory-update` (update command) and add the transition note.
   - `.claude/docs/commands.md` — remove the `/admin-pre-update-check`, `/admin-schema-sync`, `/admin-fetchmerge` rows and their `### ` sections; rewrite the `/admin-factory-update` section for the single-command contract (one command, typed halts, `--check`, rerun flags); add one transition note naming the four deleted skills, the forwards, and the one-release removal condition.
   - `.claude/docs/getting-started.md` — update section: drop the `/admin-pre-update-check` paragraph, document `/admin-factory-update --check` for the pre-update risk verdict; keep the rest.
   - `.claude/docs/llm-context.md` — remove the four deleted skill bullets (:47–50), keep/adjust the `admin-factory-update` line, fix the `admin-fetchmerge` mention at :11 to name the runner inside `admin-factory-update`, add the transition note.
   - `.claude/docs/architecture.md` :46 — `admin-fetchmerge` → the merge stage inside `admin-factory-update`; transition note.
7. Regenerate `.claude/hooks/tests/context-loading-coverage.md` via `bun run hooks:verify-libraries` (it writes the file); confirm the four deleted skills are gone from the table and the two forwards appear.
8. `bun run contracts:verify`, `bun run hooks:parity`, `bun run skills:typecheck`, `bun run skills:scan`, `bun run hooks:verify-libraries`, `bun run test:schema-version-bumps` all pass; `AKROGON_BASE=819b4bc6f29fd3080161a20baa854c0e7fc02811 bun run hooks:parity && bun run contracts:verify` green.

## 3. Read-first list

- `package.json` :57–62, :81, :88 — the script blocks being edited.
- `.claude/workflow/scripts/contracts-verify.ts` :258–268 — `SCRIPT_LANE_SKILLS`.
- `.claude/hooks/tests/write-lane-reachability.test.ts` :450–470, `validate-handoff-schema.test.ts` :1695–1710, `engine.test.ts` :118–135 — exact test code.
- `.claude/docs/{commands,getting-started,llm-context,architecture}.md`, `.claude/workflow/orchestrator.md` — current text.
- `.claude/skills/admin-factory-update/SKILL.md` (new, brief 2) — what the docs must describe.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Edit: `package.json`, `.claude/workflow/scripts/contracts-verify.ts`, `.claude/workflow/orchestrator.md`, the three hook test files, the four docs.
- Regenerate: `.claude/hooks/tests/context-loading-coverage.md`.
- Transition note wording (use everywhere, one line): "Transition: `admin-pre-update-check`, `admin-fetchmerge`, `admin-schema-sync` and `admin-apply-framework-update` are retired as skills; `admin-schema-sync`/`admin-apply-framework-update` SKILL.md and `admin-fetchmerge/scripts/run-root-artifact-merge.ts` remain as forwards to `admin-factory-update` for one release, removed after known consumers update once."

## 5. Do-not, reasons and exceptions

- Do not rename or renumber anything outside the listed files — scope is enumeration and docs only.
- Do not weaken test assertions — repoint paths and update skill names; where a test asserts old-skill prose verbatim, assert the new skill's equivalent contract instead (criterion 3's exception).
- Do not edit `scan-skill-shape.test.ts` — its trees are synthetic and self-contained.
- Do not touch `issues/` in the worktree.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from B.

## 6. Ordered steps

1. `package.json` edits; run `bun run skills:typecheck` and `bun run test:schema-version-bumps`. (criterion 1)
2. `contracts-verify.ts` set; run `bun run contracts:verify`. (criterion 2)
3. Three hook test files; run `bun test --isolate ./.claude/hooks/tests/write-lane-reachability.test.ts ./.claude/hooks/tests/validate-handoff-schema.test.ts ./.claude/hooks/tests/engine.test.ts`. (criteria 3–5)
4. Five docs edits. (criterion 6)
5. `bun run hooks:verify-libraries` to regenerate coverage; verify table. (criterion 7)
6. `bun run skills:scan`, `bun run hooks:parity`, `test_changed`. (criterion 8)

Advisory size: ~10 files, under 40 turns.

## 7. Commands

```bash
AKROGON_BASE=819b4bc6f29fd3080161a20baa854c0e7fc02811 bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

All listed checks green; deleted skills appear only in transition notes; coverage regenerated; report below filled.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
