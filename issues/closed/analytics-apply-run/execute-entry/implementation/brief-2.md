# Brief U2: website blueprint execute-phase prose

Worktree: `/home/ivan/.akrogon/worktrees/framework/execute-entry-u2` (detached at 52564594f). `bun install --frozen-lockfile --backend=copyfile` before running commands.

## 1. Goal

Keep the three website blueprints' `analytics-apply-execute` prose
accurate after the route change: the phase no longer "creates GTM/GA4
resources via API" unconditionally — it executes the branch the
preflight recorded (plan, doc-accuracy; design owned surfaces).

## 2. Numbered acceptance criteria

1. In each of `local-business-website.md`,
   `national-brand-website.md`, `ecommerce-website.md`, the
   `analytics-apply-execute` phase's **Purpose** and any "What the skill
   does" / Output prose names the recorded-branch behavior: a
   `declined` decision writes `gtm-container-import.json` with zero API
   calls; an `apply-elected` decision checks the planned
   `gtm-desired-state.json` against the branch artifact and then
   resolves the target, workspace and API sequence, writing
   `outputs.json`.
2. Phase frontmatter `inputs:` stays `{mode: apply,
   analytics_config_path: ...}` — no added keys (deliverable_dir and
   project_slug are orchestrator dispatch values).
3. Gate/handoff table rows (`analytics-apply-output`,
   `...-preflight-execute-handoff`, `...-site-review-handoff`) are
   unchanged.
4. No other section changes; diffs are minimal prose edits only.

## 3. Read-first list

- `.claude/workspaces/website/blueprints/local-business-website.md`
  lines ~1234-1258 ("Phase 6b: Execute" block) — pattern to copy into the twins
- `.claude/skills/arch-create-analytics-config/SKILL.md` Phase 5 for the real flow
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (no other unit touches them):

- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workspaces/website/blueprints/national-brand-website.md`
- `.claude/workspaces/website/blueprints/ecommerce-website.md`

Find each blueprint's `analytics-apply-execute` **Purpose** line and
the surrounding "What the skill does"/"Output"/"Prerequisites" prose;
edit only the sentences that describe unconditional API execution.
Keep the phrase "`deliverable_dir` from Phase 4e" context lines intact.
Keep `Prerequisites (checked in preflight)` blocks intact — they
describe preflight, not execute.

Prerequisite: none; disjoint from U1 (different files).

## 5. Do-not, reasons and exceptions

- Do NOT change phase frontmatter `inputs:`, `route:`, `scope:` or any
  gate/handoff table row — contract tests pin them.
- Do NOT touch `analytics-apply-preflight` prose except a line that
  wrongly describes execute behavior.
- Do NOT add new sections; edit in place.
- Return a mismatch with evidence instead of changing scope; the
  exception is a revised brief from A.

Restated: prose accuracy only inside the execute-phase blocks of the
three files; anything outside is a mismatch return.

## 6. Ordered steps

1. Grep each blueprint for `analytics-apply-execute` and read the
   surrounding execute-phase block (local ~lines 1225-1260; find the
   equivalent in the twins).
2. Make the minimal prose edits per AC1/AC4.
3. `git diff` review for scope creep; commit per section 8.

Advisory: 3 files, under 15 turns.

## 7. Commands

- `bun test ./.claude/hooks/tests/analytics-config-contracts.test.ts`
  (still green — blueprint phase YAML is untouched; one known failure
  until U1 lands: the criterion-1 execute-handoff test asserts the new
  route, so if it fails only on `['apply/execute-run']` expected vs the
  old union errors, record it as expected-pending, not a repair)

## 8. Done-when, evidence and report

Green: diffs limited to the three blueprint files' execute-phase prose;
contract test shows no NEW failures beyond the pending criterion-1
case. Commit on your detached HEAD with message
`docs(execute-entry): blueprint execute phase runs the recorded branch`
(no Test-Change trailer — no test file changed).
Return: commit ID + the four fill-in lines below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
