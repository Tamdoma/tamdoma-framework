# Leaf review brief, slot B: build-gate-port

You are slot B. Review three draft leaves as the implementer who will build them on framework main (/home/ivan/Work/infra/tamdoma/framework, HEAD 7277b65be1). Return disagreements with evidence only.

## Drafts

/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/753281b4-0668-46de-b903-4d0be4b0f066/scratchpad/leaves/parity-mockup-scope/, /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/753281b4-0668-46de-b903-4d0be4b0f066/scratchpad/leaves/csp-embed-notes/, /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/753281b4-0668-46de-b903-4d0be4b0f066/scratchpad/leaves/tailwind-v4-guide/ (each: ISSUE.md, brief.md, design.md, readiness.yaml, state.yaml). Do not edit them.

## Check each leaf for

- a done-criterion you cannot meet within the owned surfaces, or one that names a test file, assertion or test count, or rests on something unproven
- a surface the change must touch that the draft misses (callers, tests, blueprints), or one it names that does not exist on main
- a binding decision with no home, or a claim the live code contradicts
- anything in the three leaves that would collide when they run side by side (no blocked-by between them: they overlap only in files, which the merge queue handles)

Context you may read: /home/ivan/Work/infra/tamdoma/framework/issues/chart/build-gate-port/CHART.md, its forks/, INTAKE.md, and the live code. The Buffalo walk diff is read only: /home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators, `git diff stash@{0}^1 stash@{0}`.

## Reading rule

Read process text by named section: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. Changed or lost content stays readable. Code and data you inspect as evidence are not process text.

## Return

Per leaf: numbered disagreements, each with the fix you propose and its evidence (path, date). "none" when you have none. Short plain sentences.

1. Write /home/ivan/Work/infra/tamdoma/framework/issues/chart/build-gate-port/slots/leaves-review-B.md
2. Then run: hc send t1xr "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/build-gate-port/slots/leaves-review-B.md"
