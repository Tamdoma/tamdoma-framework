# Brief 2: U2 connector docs, schema, Lens README (mockup-content-closes)

## 1. Goal
The Lens connector passes the writer folder to `resolve` and `verify-closures` as `--content-dir`, the handoff schema accepts it, and the Lens README documents the flag. Plan decisions D1 and D8, unit U2 (plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/mockup-content-evidence/mockup-content-closes/plan.md`).

## 2. Numbered acceptance criteria
1. `.claude/skills/dev-lens-connector/subroutines/connectors/resolve.md`: frontmatter `inputs.optional` gains `content_dir` (type path, description: "Mockup review only: the writer folder refine received as `content_path`; required when an `applied_content` entry pairs `final.html` with a writer file."). Step 3 says to append `--content-dir "<content_dir>"` when the handoff sets it. The Step 3 halt-code list gains the D8 bullet, verbatim in substance: "`LENS_CLOSURE_PROOF_REQUIRED` naming `--content-dir` — an `applied_content` entry pairs the rendered mockup with a writer file and the handoff carries no `content_dir`. Set `inputs.content_dir` to the folder refine received as `content_path` and re-dispatch. Never move the writer file into the deliverable or edit the manifest." The `LENS_CLOSURE_EVIDENCE_UNREADABLE` remedy reads "Correct `deliverable_dir`, `content_dir`, or the evidence paths, then re-run the producer round."
2. `verify-closures.md`: frontmatter `inputs.optional` gains the same `content_dir`. Step 2 says to append `--content-dir "<content_dir>"` when set, and names the same `LENS_CLOSURE_PROOF_REQUIRED` remedy in one sentence.
3. `.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json`: `inputs.properties.content_dir: { "type": "string", "minLength": 1 }`, placed after `deliverable_dir`. Not added to any `required`.
4. `integrations/lens/README.md`: lines 18 and 21 (resolve and verify-closures usage) gain `[--content-dir <path>]` after `--deliverable-dir <path>`. Line 199 adds one sentence: for a mockup review the writer file an `applied_content` entry names is checked under `--content-dir`, and resolve refuses that entry without it.
5. The schema still parses as JSON and the connector tests stay green (section 7).

## 3. Read-first list
- The four owned files.
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/mockup-content-evidence/mockup-content-closes/plan.md` D8 and U2.
- Lesson `learnings/LESSONS.md:64`: a routed subroutine's own `inputs:` replaces the skill manifest, so `content_dir` must be declared in each subroutine's frontmatter.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces
Owned paths: `.claude/skills/dev-lens-connector/subroutines/connectors/resolve.md`, `.claude/skills/dev-lens-connector/subroutines/connectors/verify-closures.md`, `.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json`, `integrations/lens/README.md`. Nothing must land first. No shared test resource. Worktree created at commit 6024c25c71338d770bfb13f427db8000d3a968fc. The runner flag is `--content-dir <path>`, optional. U1 implements it in parallel.

## 5. Do-not, reasons and exceptions
- Do not edit code, tests, fixtures or blueprints: other units own them, and tests are locked.
- Do not edit other subroutines or SKILL.md: scope is the four files.
- Do not change other wording in these files: keep the diff minimal.
- Never run any `git stash` subcommand: every worktree shares one stash. To set work aside, make a WIP commit and before returning `git reset --soft 6024c25c71338d770bfb13f427db8000d3a968fc` and make one unit commit.
- Reasons and exceptions: scope comes from the plan. The only exception is a revised brief from A. Return a mismatch with evidence instead.

## 6. Ordered steps
1. Edit `resolve.md` (criterion 1).
2. Edit `verify-closures.md` (criterion 2).
3. Edit the schema (criterion 3).
4. Edit the README (criterion 4).
5. Run section 7. Commit once: `docs(lens): connector resolve and verify-closures pass --content-dir`. No co-author line.
Advisory size: 4 files, under 16 turns.

## 7. Commands
Run `bun install --frozen-lockfile --backend=copyfile` once first.
- `akrogon run-check --name u2-schema-json -- bun -e "JSON.parse(require('fs').readFileSync('.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json','utf8'))"`
- `akrogon run-check --name u2-lens-connector -- bun run test:lens-connector`

## 8. Done-when, evidence and report
Criteria 1 to 4 hold by reading the diff, and both commands exit 0, citing their `check <label>: <exit> <path>` lines. Return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
