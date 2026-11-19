# Brief 3: U3 blueprints (mockup-content-closes)

## 1. Goal
Each blueprint's mockup-refine approval dispatch to `dev-lens-connector` with `route: resolve` names `content_dir`, the folder refine received as `content_path`. Unit U3 (plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/mockup-content-evidence/mockup-content-closes/plan.md`).

## 2. Numbered acceptance criteria
1. In each of these four sentences, the dispatch "with `route: resolve` on the handoff, `applied_annotations_path`, and `resolve_confirmed: true`" becomes "with `route: resolve` on the handoff, `applied_annotations_path`, `content_dir` (the folder refine received as `content_path`), and `resolve_confirmed: true`":
   - `.claude/workspaces/website/blueprints/local-business-website.md` line 1080
   - `.claude/workspaces/website/blueprints/national-brand-website.md` line 1054
   - `.claude/workspaces/website/blueprints/ecommerce-website.md` line 1055
   - `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` line 742
2. No other blueprint text changes.
3. The blueprint hook test stays green (section 7).

## 3. Read-first list
- Each line named above and the "Input" list of the Mockups Refine phase above it (`content_path`).
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces
Owned paths: the four blueprint files. Nothing must land first. No shared test resource. Worktree created at commit 6024c25c71338d770bfb13f427db8000d3a968fc.

## 5. Do-not, reasons and exceptions
- Do not edit any other sentence, phase or file: these blueprints are model inputs, and the leaf changes only the resolve dispatch.
- Do not edit code, tests, connector docs or schema: other units own them.
- Never run any `git stash` subcommand: every worktree shares one stash. To set work aside, make a WIP commit and before returning `git reset --soft 6024c25c71338d770bfb13f427db8000d3a968fc` and make one unit commit.
- Reasons and exceptions: scope comes from the plan. The only exception is a revised brief from A. If a named line does not hold that sentence, return a mismatch with the actual line.

## 6. Ordered steps
1. Edit the four sentences (criterion 1).
2. Check `git --no-pager diff` shows only those four lines changed (criterion 2).
3. Run section 7. Commit once: `docs(blueprints): mockup resolve dispatch names content_dir`. No co-author line.
Advisory size: 4 files, under 16 turns.

## 7. Commands
Run `bun install --frozen-lockfile --backend=copyfile` once first.
- `akrogon run-check --name u3-blueprint-split -- bun test .claude/hooks/tests/blueprint-phase-split.test.ts`

## 8. Done-when, evidence and report
Criteria 1 and 2 hold by the diff, the command exits 0, citing its `check <label>: <exit> <path>` line. Return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
