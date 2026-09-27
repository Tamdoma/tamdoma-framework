## D1 · A cap is a ceiling, not a required effort value

N2-A says dispatch blocks when a known cap “disagrees with” the skill pin. That could reject a low skill under a high cap, even though the requested low effort is permitted. The [Claude Code model configuration docs](https://code.claude.com/docs/en/model-config), read 2026-09-23, describe `maxEffortLevel` as a maximum. B's recommendation explicitly blocks a cap **below** the pin (`slots/effort-enforcement-B.md`, N2-A).

**Correction:** block an effort override that differs from the requested level, or an effective cap lower than that level. A higher cap is compatible. Model restrictions should be evaluated separately against the required model.

## D2 · N3 assumes every framework dispatch has a child transcript

N3-A requires “every framework dispatch” to record “the child's” hook and transcript evidence. Positional skills can run inline, and script-only execution may make no model request. `.claude/skills/admin-factory-update/SKILL.md:7-20` is a positional script lane without `context: fork`. `.claude/workflow/orchestrator/invoke-contract.md:10` distinguishes positional skills from forked handoff skills. B explicitly covered inline invocation intervals and no-model script runs (`slots/effort-enforcement-B.md`, N3).

**Correction:** use the correlated child transcript for forks, the attributable main-transcript interval for inline model execution, and an explicit “no model request” classification for genuinely script-only execution. Do not classify a missing child transcript as a failed proof when no child should exist. Conversely, `lane: script` alone does not prove no model participated in the wrapper.
