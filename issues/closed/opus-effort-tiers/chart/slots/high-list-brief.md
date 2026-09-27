# High-effort list consult (brief for B and the Fable subagent)

Repo: /home/ivan/Work/infra/tamdoma/framework. Skills: `.claude/skills/*/SKILL.md`. Blueprints: `.claude/workspaces/*/blueprints/*.md`. Shared methods: `.claude/skills/_shared/libraries/` (for example `r1-r7-execution-method.md`, `journey-strategy-methodology.md`).

Decided: every skill moves to claude-opus-5-5. Medium is the default. Low only for admin-satellite-help, admin-project-status, admin-factory-update, arch-define-entity, test-content-quality. No xhigh/max. Effort is pinned per skill, so a skill used by several phases gets one level.

Operator 2026-09-23, verbatim: "The skills that I would put on a high are definitely the ones that involve strategy. So everything in the strategy department, the 7R, the strategy workspae, also the architecture creation, that is very important inside of the website workspace, etc. Find the ones where that require a bit more thinking."
Also: "low effort is enough on satellite websites".

Opus 5.5 docs (read 2026-09-23): medium matches or beats Opus 5 at high. Lower effort means fewer tool calls and shallower reasoning on hard problems. Higher effort means more tokens and time. Source: platform.claude.com/docs/en/build-with-claude/effort and .../prompting-claude-opus-5-5.

Task:
1. List the skills that should be pinned high: strategy, the R1-R7 method, the strategy workspace, architecture creation for websites, and any other skill whose main work is judgment across many inputs (planning, synthesis, diagnosis, persuasion strategy). For each, one line: why, with file:line evidence. Judge what the model actually does, not the name. A skill that mostly runs scripts or fills templates is not high even if its name sounds strategic.
2. List borderline skills separately with the reason for and against.
3. List satellite-website skills that the operator's "low effort is enough on satellite websites" could cover, and flag any where low looks risky (gates, destructive actions, state changes).
Keep it short.
