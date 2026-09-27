# Intake: opus-effort-tiers

## Scope
Every skill pinned to `claude-opus-5-5` with effort chosen by workload type, applied on the paths that actually run (including pooled batch slots), with enforcement that reflects effective effort. Split from design-homepage-variants at operator request.

## Provenance
- Operator: /chart-issues note 2026-09-23 (last two sentences)
- Operator: round-1 reply 2026-09-23 (S1)

## Source: operator 2026-09-23 note (excerpt)
I'm also doing this change because of Claude Opus 5.5. So look it up, what its strengths are. Another chart is using Opus 5.5 everywhere inside of the skills, but with different efforts. We need to come up with different efforts for different types of work based on recommendations.

## Source: operator 2026-09-23 round-1 reply (S1)
s1 - That was a mistake. I thought maybe we needed to create another chart, which is what you proposed anyways.

## Agent findings
- Pins today: 63 `claude-opus-4-8`, 11 `claude-fable-5-1`, 1 `sonnet`, all effort medium. `_template/SKILL.md` pins opus-4-8/medium.
- Only check: model pinned without effort (`.claude/workflow/scripts/contracts-verify.ts:323-325`).
- Pooled slots `meta-batch-slot-N` set no model or effort, and `inject-context.ts --render` strips the worker frontmatter (`.claude/skills/_shared/scripts/inject-context.ts:222-238`), so batch work runs at the session model and effort.
- Claude Code honors skill `model` and `effort` for `context: fork`; an env override and policy caps take precedence (code.claude.com/docs/en/model-config, read 2026-09-23).
- Opus 5.5 effort guidance: medium is the default and matches Opus 5 at high; low for short bounded non-intelligence-sensitive work; xhigh/max only where measured gains exist (platform.claude.com/docs/en/build-with-claude/effort, read 2026-09-23).
- Prior operator decision (issues/chart/website-run-defects/forks/model-effort-default.md, 2026-09-12): "5 - it needs to stay on a per skill basis".
- Opening maps shared with design-homepage-variants: ../design-homepage-variants/slots/map-{A,B,merged,rebuttal-B}.md.
