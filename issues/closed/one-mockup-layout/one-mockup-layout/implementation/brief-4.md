# Brief 4: U4 one mockups layout in blueprints and handoff schema

## 1. Goal
Plan D8. The four blueprint artifact-table rows and the flat handoff-schema.md examples name `deliverables/design/mockups/[project]/`; each blueprint's mockups-content-verify handoff section says the gate's `phase_handoff_path` is the `mockups-prep` handoff.

## 2. Acceptance criteria
1. `grep -nE 'deliverables/design/mockups/\`? *\|' <the five files>` prints nothing (rows now end in `mockups/[project]/`).
2. handoff-schema.md example paths at about lines 390 and 396 (`.../mockups/about-final.html`, `.../mockups/about-normalized.html`) gain the `[project]/` segment, i.e. `.../mockups/[project]/about-final.html`. Check for any other flat `mockups/<file>` example in that file and fix it the same way.
3. Each blueprint's "Phase … → mockups-content-verify → …" handoff section (local-business ~1565, national-brand ~1504, ecommerce ~1485, advertising-landing-page ~1206) lists under "Context to pass" a line: `phase_handoff_path`: the `mockups-prep` handoff (design-create-mockup prep), and the blueprint's phase table row for mockups-content-verify is left as is.
No planned test (doc text). Evidence: the grep in criterion 1 and a `git diff` excerpt.

## 3. Read first
- `.claude/workspaces/website/blueprints/local-business-website.md` lines 1400-1415 and 1560-1580.
- Matching sections in `national-brand-website.md` (1342, 1504), `ecommerce-website.md` (1329, 1485), `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` (1108, 1206).
- `.claude/workflow/orchestrator/handoff-schema.md` 380-400 and 555-565 (line 561 already shows the correct `mockups/project/` form).
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces
Owns: the four blueprints and `.claude/workflow/orchestrator/handoff-schema.md`. No prerequisite. No shared test resource. Worktree created at commit f6c9b3b77427191f85ac43cc4a7e694ed508765d. Keep each blueprint's existing style (some rows wrap the path in backticks).

## 5. Do-not, reasons and exceptions
- Do not edit other blueprint text, other skills, or `.spec/` files: scope is the rows and the content-verify handoff text only.
- Do not regenerate any `.spec/schema.md` (consumer-owned, excluded by design).
Standing exclusions:
- Never run any `git stash` subcommand: every worktree of this repo shares one stash and a pop can lift a sibling worker's edit. To set work aside, make a WIP commit; before returning, `git reset --soft f6c9b3b77427191f85ac43cc4a7e694ed508765d` and make the unit's one returned commit.
- Write and edit no test file. A planned test that stays red once your code is correct, or looks wrong, is a mismatch you return to A with evidence (failing output, the code, the smallest brief correction).
- Do not change scope, an interface, or files outside "Owns". Return a mismatch instead. Exception: a revised brief from A.
- Stop no process by command-line pattern (pkill -f, killall). Use `akrogon stop-run <run-id>`.
- No new dependency, no comments on unchanged code, no fallback or broad try/catch.
Reasons and exceptions restated: the stash is shared across worktrees (no exception); tests are locked after planning (exception: none for workers); scope is the plan's (exception: a revised brief from A).

## 6. Ordered steps
1. Fix the four artifact-table rows (criterion 1).
2. Add the `phase_handoff_path` line in the four content-verify handoff sections (criterion 3).
3. Fix handoff-schema.md examples (criterion 2).
4. Run the grep and the contracts check below. Commit.
Advisory size: 5 files, under 20 turns.

## 7. Commands
First: `bun install --frozen-lockfile --backend=copyfile` in the worktree.
- `grep -nE 'deliverables/design/mockups/\`? *\|' .claude/workspaces/website/blueprints/{local-business-website,national-brand-website,ecommerce-website}.md .claude/workspaces/landing-pages/blueprints/advertising-landing-page.md .claude/workflow/orchestrator/handoff-schema.md` (expect no output)
- `akrogon run-check --name u4-contracts -- bun run contracts:verify` (blueprints are validated contracts; must stay green)

## 8. Done-when, evidence and report
Grep prints nothing; contracts:verify exits 0. Keep command output only through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line. Commit one commit (no Co-Authored-By line, no Test-Change trailer needed since you touch no test). Return the commit ID and this report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
