# Brief 1: U1 enforcement rule statements

## 1. Goal
Each enforcement rule file states the outcome it prevents and one valid variation it accepts, in its header comment (plan D1, D2, D9).

## 2. Numbered acceptance criteria
1. Each of these 10 files has, in its top header comment, one Prevents/Accepts pair per distinct refusal the rule raises: browser-path-policy, checkpoint-gate, context-embed, handoff-schema, manifest-enforcement, parallel-execution, pending-halt, phase-sequence, user-phase-gate, verification-gate-failure (all `.ts` under `.claude/hooks/infrastructure/enforcement/rules/`).
2. `handoff-schema.ts` carries one statement covering the validator as a whole. Do not cover the individual codes in `validate-handoff-schema.ts`.
3. The diff contains comment lines only. No planned test covers this unit (plan D8).

## 3. Read-first list
- `.claude/hooks/AREA.md`, `.claude/hooks/types/index.ts` (`Rule`), `.claude/hooks/infrastructure/enforcement/` engine
- Each rule file and the helpers it calls
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

Statement form (plan D1): plain sentences in the place the check already lives. Name (a) the concrete outcome the check prevents, for example "a deploy runs against an account other than the one the network config names", never "prevents problems" or "ensures correctness", and (b) one valid variation it must accept, so a reviewer can tell a wrong block from a right one. Leading with "Prevents ..." and "Accepts ..." is customary but not required. Read the code to find the real outcome. Prefer naming the real incident, or the downstream consumer that breaks, when the code or its comments cite one. Keep each statement to about 2-4 lines. Style reference: `git --no-pager show 26184ca0c` (statements above repo-invariant test cases).

## 4. Change list and needed interfaces
Owned paths: the 10 rule files above. Excluded: `pending-log-read.ts`. Prerequisites: none. Shared test resource: none. Wave 1, alongside U2 and U3.

## 5. Do-not, reasons and exceptions
- Do not change any rule condition, refusal message, return value, exit code, gate command/args/routes/timeout/blocking flag, finding trigger, emitted text or test assertion. Reason: done-criterion 3, no check decision changes. Exception: none.
- Do not add a registry, a marker, a fixed comment grammar, a category tag, or any check that statements exist. Reason: check retirement 1.3 forecloses a presence check (1b). Exception: none.
- Do not mark protection checks (identity, target, approval, secrets, destructive or public effects) with a category word. Describe the behavior they guard. Reason: check retirement 2.3.
- Do not invent an outcome. If you cannot name a concrete outcome the check prevents, leave the check unedited and list it under "no recorded defect" in your report, with its location and what it refuses today. Reason: done-criterion 2.
- Do not edit files outside your owned paths. Do not write or edit tests. Reason: wave isolation and locked tests. Exception: a revised brief from A.
- If a fact here is wrong (count, file, function), return a mismatch with evidence instead of widening scope.
Reasons restated: statements only (criterion 3), no presence machinery (1b foreclosed), protection checks unmarked (2.3), unnameable checks listed rather than invented (criterion 2), scope fixed unless A revises the brief.

## 6. Ordered steps
1. For each rule, read `run` and find every `pushBlock` or other block path (criterion 1).
2. Write the statement into the header comment (criteria 1, 2).
3. Run the commands in section 7, then commit as `docs(check-defect-statements): state prevented outcome in enforcement rule headers`.
Advisory size: 10 files, under 45 turns.

## 7. Commands
Commands (run from your worktree, after `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile"`):
- `akrogon run-check --name u1-typecheck -- bun run hooks:typecheck`
- `akrogon run-check --name u1-comment-only -- sh -c "git --no-pager diff HEAD~1 -U0 -- '*.ts' | grep '^[+-]' | grep -v '^\(+++\|---\)' | grep -v '^[+-][[:space:]]*\(//\|\*\|/\*\|\$\)'; test \$? -eq 1"` (run after the commit; it must exit 0)

## 8. Done-when, evidence and report
Both commands exit 0, and the commit holds only the comment edits.
Report rows: for every check, give `location (path:function or path:line)`, then the statement, then "no recorded defect: <what it refuses>" where that applies.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
