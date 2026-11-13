# Worker brief 4 — resolver-log-path U4: skills-test sweep

Worktree: `/home/ivan/.akrogon/worktrees/framework/resolver-log-path-u4` (detached at leaf HEAD `860482863a`, which carries U1's judge). Install deps first: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.

## 1. Goal

Sweep every residual malformed `.spec…logs…*.md` fixture under `.claude/skills/**/test/` (and any missed `.claude/hooks/tests/` path outside U1/U3 ownership) so the whole test tree accepts the new judge. Done-criterion 3 residual + criterion 6 residual.

## 2. Numbered acceptance criteria

1. `phase-close.test.ts` `log_path` and `manifestDirAbs` seed paths are canonical (`.spec/testing/logs/<phase>.md` → `.spec/workspaces/seo/logs/writing/write-satellite-batch/<date>-<name>.md` shape; `.spec/orchestrator/handoffs/gate-*.json` reads unaffected).
2. `batch-admission.test.ts` l.~224 `.spec/workspaces/seo/orchestrator/logs/admission-batch.md` → `.spec/workspaces/seo/logs/writing/write-satellite-batch/<date>-admission-batch.md`.
3. `batch-sentinel-instruction.test.ts` swept to the same rule.
4. A repo-wide grep `\.spec[^\s"'` + `` + `']*logs[^\s"'` + `` + `']*\.md` across `.claude/skills/**/test/**` and `.claude/hooks/tests/` survivors (excluding U1/U3-owned files and `.spec/orchestrator/`, `.spec/pad/`, non-`.md`, `.temp/` cases) is empty of malformed fixtures.
5. The three suites in §7 pass; commits carry `Test-Change:` trailers per touched file.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/log-path-owner/resolver-log-path/plan.md` U4 + D13; `.claude/skills/write-satellite-content/test/{phase-close.test.ts,batch-admission.test.ts,batch-sentinel-instruction.test.ts}` (full files — fixture builders, `manifestDirAbs`, seed shapes); `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Copy patterns: `batch-admission.test.ts` l.224's workspace (`seo`, `writing`, `write-satellite-batch`) is the shape to extend, not replace.

## 4. Change list and needed interfaces

Owned paths: the three `write-satellite-content/test/` files plus any `.claude/skills/**/test/**` file your grep surfaces (and a `.claude/hooks/tests/` file only when it is not owned by U1/U3: `handoff-resolver`, `validate-handoff-schema`, `batch-scripts`, `pretool-skill`, `admission-*`, `analytics-*`, `mini-blueprint-entry` are taken).

Interfaces already landed (read, never edit): the `validateOutputPaths` log_path judge in `validate-handoff-schema.ts`; `skillLogPath`/`logBasename` in `skill-registry.ts`. Exemptions per D13: `.spec/orchestrator/` record fields, `.spec/pad/` hook-state fields, `.temp/` paths, non-`.md` values.

Shared test resources: none.

## 5. Do-not, reasons and exceptions

- Do not write or edit test *cases* or production code — fixture paths only; a committed case that is wrong or stays red is a mismatch to A.
- Do not touch U1/U3-owned test files (listed in §4), `learnings/`, or docs.
- Do not change `.spec/orchestrator/`/`gate-*.json`/`run.json`/`timing.json` record fields or non-`.md` values — exempt per D13.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.
- Reason restated: this unit is the residual sweep; the code and the owned-file surfaces are other units'.

## 6. Ordered steps

1. Install deps; run the three §7 suites red/green first to see what the judge refuses.
2. Grep per AC4; list each hit and its disposition.
3. Canonicalize every malformed fixture in your owned files (AC1-3).
4. Rerun suites to green.
5. Commit per §8 with trailers.

Advisory size: about 4 files and under 35 turns.

## 7. Commands

Keep output through run-check:

- `akrogon run-check --name u4-skills -- bun test ./.claude/skills/write-satellite-content/test/phase-close.test.ts ./.claude/skills/write-satellite-content/test/batch-admission.test.ts ./.claude/skills/write-satellite-content/test/batch-sentinel-instruction.test.ts`

## 8. Done-when, evidence and report

All ACs green; `Test-Change:` trailers per touched file; report cites the `check <label>:` line. Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
