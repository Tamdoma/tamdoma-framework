# Worker brief 3 — resolver-log-path U3: pretool-dispatch test surface

Worktree: `/home/ivan/.akrogon/worktrees/framework/resolver-log-path-u3` (detached at leaf HEAD `860482863a`, which already carries U1's builder/judge and U2's docs). Install deps first: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.

## 1. Goal

Make the criterion-3 end-to-end evidence green and canonicalize every remaining `.spec…logs…*.md` fixture in `.claude/hooks/tests/` outside U1's files, now that `validateOutputPaths` judges `log_path` through `validateSpecPath`. Done-criteria 3 and 7 (test side).

## 2. Numbered acceptance criteria

1. `bun test ./.claude/hooks/tests/pretool-skill.test.ts -t 'malformed log_path'` passes: the `.spec`-rooted malformed `.md` dispatch refuses at `runAdmission` with exit 2 and the emitted error names the log-path rule; the `run.json` control still admits.
2. `pretool-skill.test.ts` OUT_LOG fixture (l.~1400) and every other `.spec…logs…*.md` fixture in it is canonical (`logs/<category>/<full-skill-name>/<YYYY-MM-DD>-<name>.md`, category one of administration/architecture/broadcasting/design/development/meta/testing/writing, correct workspace namespace) or moved under `.temp/`; intentionally-refused fixtures keep refusing.
3. `admission-scratch-479.test.ts` NEW_HANDOFF/PRIOR_HANDOFF outputs + hook-state `log_path` fields canonical (`.spec/workspaces/website/logs/testing/test-scratch-001/<date>-new.md` etc.; pad records' `.spec/pad/logs/l-*.md` are hook-state fields only — leave).
4. `admission-timing.test.ts` `timing.json` log_path (l.~70) dated + under a category/skill folder.
5. `admission-tail-reads.test.ts` hook-state `log_path` fields canonical or left (hook-state record fields are exempt per D13).
6. `analytics-config-contracts.test.ts` l.~472 → `.spec/workspaces/website/logs/architecture/arch-create-analytics-config/<date>-privacy-plan.md`; `analytics-preflight-election.test.ts` l.~96 gains a date in the basename.
7. `mini-blueprint-entry.test.ts` criterion-7 cases pass against the U2-rewritten `mini-blueprint-plan.md`: `plannerLogRule` matcher reads the runbook text, `outputs.log_path` resolves to `logBasename(handoff.id)` in both workspace and root modes.
8. All commits carrying test-file changes end with `Test-Change:` trailers, one line per file.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/log-path-owner/resolver-log-path/plan.md` U3 + criterion 3/7; `.claude/hooks/tests/pretool-skill.test.ts` (`OUT_LOG` ~l.1400, admission fixture shape, the committed `malformed log_path` describe), `admission-scratch-479.test.ts`, `admission-timing.test.ts` (l.60-80), `admission-tail-reads.test.ts` (grep `log_path`), `analytics-config-contracts.test.ts` (l.460-480), `analytics-preflight-election.test.ts` (l.85-100), `mini-blueprint-entry.test.ts` (`plannerLogRule`, `readRunbook`, workspace-scaffold describe); `.claude/hooks/validation/validate-handoff-schema.ts` `validateOutputPaths` judge (now live at l.~1359); `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Copy patterns: the canonical fixtures U1 left in `handoff-resolver.test.ts` (`/.spec/workspaces/website/logs/testing/test-dispatch/<date>-<id>.md` shape) and the malformed case's expected judge text.

## 4. Change list and needed interfaces

Owned paths (this unit only):
- `.claude/hooks/tests/pretool-skill.test.ts`
- `.claude/hooks/tests/admission-scratch-479.test.ts`
- `.claude/hooks/tests/admission-timing.test.ts`
- `.claude/hooks/tests/admission-tail-reads.test.ts`
- `.claude/hooks/tests/analytics-config-contracts.test.ts`
- `.claude/hooks/tests/analytics-preflight-election.test.ts`
- `.claude/hooks/tests/mini-blueprint-entry.test.ts`

Interfaces already landed (read, never edit): `skillLogPath(skill, workspace, id)` + `logBasename(id)` from `.claude/hooks/infrastructure/skill-registry.ts`; judge inside `validateOutputPaths`; `packageWorkspaceOf` exported from `validate-spec-path.ts`.

Shared test resources: none.

## 5. Do-not, reasons and exceptions

- Do not write or edit test *cases* or production code — fixtures only; a committed case that is wrong or stays red with correct code is a mismatch to A, never a fix in your worktree.
- Do not touch `.claude/hooks/tests/{handoff-resolver,validate-handoff-schema,batch-scripts}.test.ts` (U1-owned) or `.claude/skills/**` tests (U4 owns them this wave).
- Do not change `pretool-skill.ts` or any `.claude/hooks/pretool/**` file.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.
- Reason restated: this unit is fixture canonicalization plus proving the committed dispatch-judge and runbook criteria green; the code path itself is U1's landed diff.

## 6. Ordered steps

1. Install deps; run `bun test ./.claude/hooks/tests/pretool-skill.test.ts -t 'malformed log_path'` and `./.claude/hooks/tests/mini-blueprint-entry.test.ts -t 'outputs.log_path'` to see current state.
2. Grep `\.spec[^\s"']*logs[^\s"']*\.md` across your owned files; list every malformed fixture; canonicalize or move each (AC2-6).
3. Canonicalize `timing.json`/hook-state/pad-record `log_path` fields (AC3-5; `.spec/pad/` and `.spec/orchestrator/` record fields are exempt).
4. `mini-blueprint-entry.test.ts` fixture updates per AC7 (the `plannerLogRule` matcher derives expected folder from the live runbook; expected basename from `logBasename(handoff.id)`).
5. Run all §7 commands to green.
6. Commit per §8 with trailers.

Advisory size: about 7 files and under 50 turns.

## 7. Commands

Keep output through run-check:

- `akrogon run-check --name u3-pretool -- bun test ./.claude/hooks/tests/pretool-skill.test.ts`
- `akrogon run-check --name u3-admission -- bun test ./.claude/hooks/tests/admission-scratch-479.test.ts ./.claude/hooks/tests/admission-timing.test.ts ./.claude/hooks/tests/admission-tail-reads.test.ts`
- `akrogon run-check --name u3-analytics -- bun test ./.claude/hooks/tests/analytics-config-contracts.test.ts ./.claude/hooks/tests/analytics-preflight-election.test.ts`
- `akrogon run-check --name u3-mini -- bun test ./.claude/hooks/tests/mini-blueprint-entry.test.ts`

## 8. Done-when, evidence and report

Every owned file's suite green; `Test-Change:` trailers on each touched test file; report cites each `check <label>:` line. Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
