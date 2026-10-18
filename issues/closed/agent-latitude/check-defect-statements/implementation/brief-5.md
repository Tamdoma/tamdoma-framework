# Brief 5: U5 repository-invariant script statements

## 1. Goal
Each repository-invariant script in the cheap check states, in its header comment, the outcome it prevents and one valid variation it accepts (plan D1, D6, D9). The repo-invariant test-file cases were already done in 26184ca0c.

## 2. Numbered acceptance criteria
1. Each of these scripts has, in its top header comment, one Prevents/Accepts pair per distinct refusal: `.claude/hooks/scripts/verify-bun-pin.ts`, `.claude/hooks/scripts/scan-skill-shape.ts`, `.claude/hooks/scripts/scan-section-shape-alignment.ts`, `.claude/skills/admin-factory-update/scripts/schema-producer-gate.ts`, `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env.ts` and `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts`.
2. For scanners with many rules (scan-skill-shape, scan-section-shape-alignment), give one pair per rule family the scanner reports, in the header, rather than a comment at each line.
3. The diff contains comment lines only. No planned test covers this unit (plan D8).

## 3. Read-first list
- The six scripts and the helpers they import (for example `verify-secret-env-index-shared.ts`)
- `git --no-pager show 26184ca0c` (style reference)
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

Statement form (plan D1): plain sentences in the place the check already lives. Name (a) the concrete outcome the check prevents, for example "a deploy runs against an account other than the one the network config names", never "prevents problems" or "ensures correctness", and (b) one valid variation it must accept, so a reviewer can tell a wrong block from a right one. Leading with "Prevents ..." and "Accepts ..." is customary but not required. Read the code to find the real outcome. Prefer naming the real incident, or the downstream consumer that breaks, when the code or its comments cite one. Keep each statement to about 2-4 lines. Style reference: `git --no-pager show 26184ca0c` (statements above repo-invariant test cases).

## 4. Change list and needed interfaces
Owned paths: the six scripts. Prerequisites: none. Shared test resource: none. Wave 2, alongside U4.

## 5. Do-not, reasons and exceptions
- Do not change any rule condition, refusal message, return value, exit code, gate command/args/routes/timeout/blocking flag, finding trigger, emitted text or test assertion. Reason: done-criterion 3, no check decision changes. Exception: none.
- Do not add a registry, a marker, a fixed comment grammar, a category tag, or any check that statements exist. Reason: check retirement 1.3 forecloses a presence check (1b). Exception: none.
- Do not mark protection checks (identity, target, approval, secrets, destructive or public effects) with a category word. Describe the behavior they guard. Reason: check retirement 2.3.
- Do not invent an outcome. If you cannot name a concrete outcome the check prevents, leave the check unedited and list it under "no recorded defect" in your report, with its location and what it refuses today. Reason: done-criterion 2.
- Do not edit files outside your owned paths. Do not write or edit tests. Reason: wave isolation and locked tests. Exception: a revised brief from A.
- If a fact here is wrong (count, file, function), return a mismatch with evidence instead of widening scope.
Reasons restated: statements only (criterion 3), no presence machinery (1b foreclosed), protection checks unmarked (2.3), unnameable checks listed rather than invented (criterion 2), scope fixed unless A revises the brief.

## 6. Ordered steps
1. Read each script's failure paths (criteria 1, 2).
2. Write the header statements.
3. Run section 7, then commit as `docs(check-defect-statements): state prevented outcome in repo-invariant scripts`.
Advisory size: 6 files, under 30 turns.

## 7. Commands
Commands (run from your worktree, after `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile"`):
- `akrogon run-check --name u5-scripts -- sh -c 'bun run bun:verify-pin && bun run skills:scan && bun run sections:scan && bun run test:schema-version-bumps && bun run validators:verify-secret-env && bun run validators:verify-secret-env-index'`
- `akrogon run-check --name u5-comment-only -- sh -c "git --no-pager diff HEAD~1 -U0 -- '*.ts' | grep '^[+-]' | grep -v '^\(+++\|---\)' | grep -v '^[+-][[:space:]]*\(//\|\*\|/\*\|\$\)'; test \$? -eq 1"` (run after the commit; it must exit 0)

## 8. Done-when, evidence and report
Both commands exit 0.
Report rows: for every check, give `location (path:function or path:line)`, then the statement, then "no recorded defect: <what it refuses>" where that applies.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
