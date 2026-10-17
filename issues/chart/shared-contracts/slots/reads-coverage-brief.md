# Fork notes brief: reads-declaration writer coverage (reopened, 2026-10-16)

Task: write your own blind fork notes for the question below, as defined in "Blind peer exchange" of /home/ivan/.claude/skills/chart-issues/assets/questions.md (five parts). Research it yourself; inspect code at the framework root /home/ivan/Work/infra/tamdoma/framework (main 35ac65ec9). Read-only: change no code. Never open, print or grep `.env` or `.env.*` files; use `--include` filters or `--exclude='.env*'` on every grep.

Return path: slot B writes /home/ivan/Work/infra/tamdoma/framework/issues/chart/shared-contracts/slots/reads-coverage-B.md, slot C writes /home/ivan/Work/infra/tamdoma/framework/issues/chart/shared-contracts/slots/reads-coverage-C.md. Edit no other file.

## Intake
- Chart: /home/ivan/Work/infra/tamdoma/framework/issues/chart/shared-contracts/CHART.md (Destination only).
- The decision being reopened: /home/ivan/Work/infra/tamdoma/framework/issues/chart/shared-contracts/forks/reads-declaration.md, section Taken, item 2 (2a). Items 1 (1a) and 3 (3a) stay locked unless your evidence shows they cannot work.
- Motivating case: #184 in /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-deploy-truth/INTAKE.md (dilutors.json written by write-network-link-plan, read by test-audit-satellite-network with a hand-written shape).

## Why it is reopened
Taken 2a makes the cross-skill read check start from writers declared in subroutine `outputs_written` ("the first pass covers every one of the 70 subroutines that declare outputs_written"). A count at 35ac65ec9 (A, 2026-10-16) suggests those declarations do not reach the files that break: the #184 writer declares dilutors.json only as a skill-level `outputs:` entry (`.claude/skills/write-network-link-plan/SKILL.md:61-64`, key `dilutors_path`, type path), with `dilutors.schema.json` in its skill root, and none of its subroutines declares `outputs_written`. Verify this yourself.

## Question
Q1 (writer coverage): Which writer declarations should the cross-skill read check start from, so that it reaches files such as dilutors.json, and what does the first pass cover? Say how large your first pass is (writers, readers, schema files to create), what it misses, and how a new cross-skill file is caught later. Also answer: does a read inside `.claude/skills/_shared/` (for example `_shared/subroutines/forms/formspark.md` reading forms.yaml) count as a cross-skill read?

## Carries
- Systemic structure Taken 2a (/home/ivan/Work/infra/tamdoma/framework/issues/chart/shared-contracts/forks/systemic-structure.md): skills declare the files they read; contracts-verify pairs every writer output with its readers on one shared schema and fails before merge on a mismatch. Binding: no new registry file; the check reads declarations skills must already make.
- Reads-declaration 1a: `reads:` in subroutine frontmatter; pairing on the same schema file and the same location (path tail); the reader's script loads the schema and derives its type from it. Foreclosed there: 1b skill-level reads, 1c schema-only pairing.
- Reads-declaration 3a: hash-only reads declare `mode: bytes` with no schema.
- Step-checks Taken 2a (/home/ivan/Work/infra/tamdoma/framework/issues/chart/shared-contracts/forks/step-checks.md): a value crossing a subroutine boundary in a prose route is a file declared in `outputs_written` with `schema:` and in the consumer's `reads:`.

## Operator corrections, verbatim
- 2026-10-10: "My comments, you need to take the systems thinking approach to all of these problems. We want to fix these issues from a systemic level, even if it reuires a deeper die or dive or a bigger rewrite to make sure that everything works."
- 2026-10-15: "Find the simplest, easiest solution to implement that don't harm the system, that make it more efficient and faster."
