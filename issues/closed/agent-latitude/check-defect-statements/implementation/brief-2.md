# Brief 2: U2 non-engine hook block statements

## 1. Goal
Each hook block raised outside the enforcement engine states, in a comment directly above the refusal, the outcome it prevents and one valid variation it accepts (plan D1, D3, D9). Brief scope: the effort guard, host version, resume and retired dispatch, log collision, write validation, the artifact read guard and the bash lease.

## 2. Numbered acceptance criteria
1. Every refusal (deny, block, or non-zero blocking exit) in these places has a statement comment directly above it: `runAdmission` and `main` in `.claude/hooks/pretool/pretool-skill.ts`, `main` in `.claude/hooks/pretool/pretool-read.ts`, `main` in `.claude/hooks/pretool/pretool-bash-lease.ts`, and `preWriteValidation` in `.claude/hooks/index.ts`.
2. Invalid hook input counts as one check per file, and the fail-closed error exit counts as one check per file. Each gets one statement.
3. Engine rule calls in these files are left alone (U1 owns the rules).
4. The diff contains comment lines only. No planned test covers this unit (plan D8).

## 3. Read-first list
- `.claude/hooks/AREA.md`, the four files above, and the helpers each refusal calls
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

Statement form (plan D1): plain sentences in the place the check already lives. Name (a) the concrete outcome the check prevents, for example "a deploy runs against an account other than the one the network config names", never "prevents problems" or "ensures correctness", and (b) one valid variation it must accept, so a reviewer can tell a wrong block from a right one. Leading with "Prevents ..." and "Accepts ..." is customary but not required. Read the code to find the real outcome. Prefer naming the real incident, or the downstream consumer that breaks, when the code or its comments cite one. Keep each statement to about 2-4 lines. Style reference: `git --no-pager show 26184ca0c` (statements above repo-invariant test cases).

## 4. Change list and needed interfaces
Owned paths: the four files above. Prerequisites: none. Shared test resource: none. Wave 1, alongside U1 and U3.

## 5. Do-not, reasons and exceptions
- Do not change any rule condition, refusal message, return value, exit code, gate command/args/routes/timeout/blocking flag, finding trigger, emitted text or test assertion. Reason: done-criterion 3, no check decision changes. Exception: none.
- Do not add a registry, a marker, a fixed comment grammar, a category tag, or any check that statements exist. Reason: check retirement 1.3 forecloses a presence check (1b). Exception: none.
- Do not mark protection checks (identity, target, approval, secrets, destructive or public effects) with a category word. Describe the behavior they guard. Reason: check retirement 2.3.
- Do not invent an outcome. If you cannot name a concrete outcome the check prevents, leave the check unedited and list it under "no recorded defect" in your report, with its location and what it refuses today. Reason: done-criterion 2.
- Do not edit files outside your owned paths. Do not write or edit tests. Reason: wave isolation and locked tests. Exception: a revised brief from A.
- If a fact here is wrong (count, file, function), return a mismatch with evidence instead of widening scope.
Reasons restated: statements only (criterion 3), no presence machinery (1b foreclosed), protection checks unmarked (2.3), unnameable checks listed rather than invented (criterion 2), scope fixed unless A revises the brief.
- Do not restructure code to group refusals. A comment goes above each existing site.

## 6. Ordered steps
1. List every refusal site in each function (criteria 1, 2).
2. Add the statement comments (criteria 1, 2).
3. Run section 7, then commit as `docs(check-defect-statements): state prevented outcome beside hook block sites`.
Advisory size: 4 files, under 25 turns.

## 7. Commands
Commands (run from your worktree, after `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile"`):
- `akrogon run-check --name u2-typecheck -- bun run hooks:typecheck`
- `akrogon run-check --name u2-comment-only -- sh -c "git --no-pager diff HEAD~1 -U0 -- '*.ts' | grep '^[+-]' | grep -v '^\(+++\|---\)' | grep -v '^[+-][[:space:]]*\(//\|\*\|/\*\|\$\)'; test \$? -eq 1"` (run after the commit; it must exit 0)

## 8. Done-when, evidence and report
Both commands exit 0, and the commit holds only the comment edits.
Report rows: for every check, give `location (path:function or path:line)`, then the statement, then "no recorded defect: <what it refuses>" where that applies.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
