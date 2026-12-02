# 2026-09-13: ${ARGUMENTS#/} not substituted in SKILL.md bang lines

## Case

`skill-response-cost-log` measurement harness: a scratch consumer project ran real `claude` 2.1.268 Skill dispatches against a verbatim copy of the framework `.claude/` tree.

## Evidence

Every framework SKILL.md `cat` line uses `cat "$(git rev-parse --show-toplevel)/${ARGUMENTS#/}"` (80 files). Under claude 2.1.268 the braced form is not substituted in `!` lines — bare `$ARGUMENTS` is, and `ARGUMENTS` is absent from the `!` shell env — so each line executed `cat <root>/` and failed `Is a directory`. Patching the two scratch copies to bare `$ARGUMENTS` with repo-relative args made the dispatches work. Captures and session ids in `issues/open/run-cost-record/skill-response-cost-log/implementation/report.md`.

## Learning

SKILL.md `!` lines must use bare `$ARGUMENTS`, never `${ARGUMENTS}` or `${ARGUMENTS#/}` — the CLI substitutes only the bare form. A repo-wide fix rewrites the 80 `cat` lines; until then, any skill whose `!` line feeds on the handoff path silently cats the repo root.

Report: https://github.com/Tamdoma/tamdoma-framework/issues/963
