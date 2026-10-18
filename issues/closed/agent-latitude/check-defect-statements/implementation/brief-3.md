# Brief 3: U3 verification gate statements

## 1. Goal
Each blocking entry in the skills' `verification-gates.json` states, in the entry, the outcome it prevents and one valid variation it accepts (plan D1, D4, D9).

## 2. Numbered acceptance criteria
1. Each of the 38 entries with `"blocking": true` gets its statement appended to its existing `description` string. The counts are dev-build-astro 15, dev-build-emdash 16, dev-create-pitch 3, arch-create-analytics-config 2 and design-create-design-system 2. Do not add a new JSON field (plan D4).
2. Entries without `"blocking": true` are untouched.
3. Each file differs from base only in `description` values, and still parses as JSON with the same formatting style.
4. No planned test covers this unit (plan D8). Criterion 3 is proven by the jq diff and by contracts:verify.

## 3. Read-first list
- The five `.claude/skills/<skill>/verification-gates.json` files, plus each gate's `script` (relative to its skill folder) to learn what the gate refuses
- `.claude/skills/<skill>/SKILL.md` route context where needed
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

Statement form (plan D1): plain sentences in the place the check already lives. Name (a) the concrete outcome the check prevents, for example "a deploy runs against an account other than the one the network config names", never "prevents problems" or "ensures correctness", and (b) one valid variation it must accept, so a reviewer can tell a wrong block from a right one. Leading with "Prevents ..." and "Accepts ..." is customary but not required. Read the code to find the real outcome. Prefer naming the real incident, or the downstream consumer that breaks, when the code or its comments cite one. Keep each statement to about 2-4 lines. Style reference: `git --no-pager show 26184ca0c` (statements above repo-invariant test cases).
In JSON the statement goes in the same `description` string, after the existing text, as plain sentences.

## 4. Change list and needed interfaces
Owned paths: the five verification-gates.json files. Prerequisites: none. Shared test resource: none. Wave 1, alongside U1 and U2. Loaders read only named fields: `contracts-verify.ts` `checkVerificationGatesFile`, `run-gates.ts` `parseGates` and `skill-completion.ts`.

## 5. Do-not, reasons and exceptions
- Do not change any rule condition, refusal message, return value, exit code, gate command/args/routes/timeout/blocking flag, finding trigger, emitted text or test assertion. Reason: done-criterion 3, no check decision changes. Exception: none.
- Do not add a registry, a marker, a fixed comment grammar, a category tag, or any check that statements exist. Reason: check retirement 1.3 forecloses a presence check (1b). Exception: none.
- Do not mark protection checks (identity, target, approval, secrets, destructive or public effects) with a category word. Describe the behavior they guard. Reason: check retirement 2.3.
- Do not invent an outcome. If you cannot name a concrete outcome the check prevents, leave the check unedited and list it under "no recorded defect" in your report, with its location and what it refuses today. Reason: done-criterion 2.
- Do not edit files outside your owned paths. Do not write or edit tests. Reason: wave isolation and locked tests. Exception: a revised brief from A.
- If a fact here is wrong (count, file, function), return a mismatch with evidence instead of widening scope.
Reasons restated: statements only (criterion 3), no presence machinery (1b foreclosed), protection checks unmarked (2.3), unnameable checks listed rather than invented (criterion 2), scope fixed unless A revises the brief.
- Do not reformat a file or reorder keys. Keep the diff readable and limited to description lines.

## 6. Ordered steps
1. For each blocking entry, read its script to find what fails it (criterion 1).
2. Append the statement (criteria 1-3).
3. Run section 7, then commit as `docs(check-defect-statements): state prevented outcome in blocking gate descriptions`.
Advisory size: 5 files and 38 entries, under 60 turns.

## 7. Commands
Commands (run from your worktree, after `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile"`):
- `akrogon run-check --name u3-gates-shape -- bash -c 'for f in $(git diff --name-only HEAD~1 -- "*verification-gates.json"); do diff <(git show HEAD~1:$f | jq "del(.gates[].description)") <(jq "del(.gates[].description)" $f) || exit 1; done'` (after the commit; it must exit 0)
- `akrogon run-check --name u3-contracts -- bun run contracts:verify`

## 8. Done-when, evidence and report
Both commands exit 0.
Report rows: for every check, give `location (path:function or path:line)`, then the statement, then "no recorded defect: <what it refuses>" where that applies.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
