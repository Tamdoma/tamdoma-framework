# Design skill

## Question

Q1. Which design guidance does each per-site design session (and its repair) load, given the operator's words "using your own specific front end design skill" (INTAKE.md operator message 4)?

### Carries

- Opening map K4; merged map "Where slots differ"; rebuttals B 1 and C K4.

## Findings

- Primary, inspected 2026-10-26: `design-satellite-homepage/subroutines/units/site-design.md:26-34` gives the session only industry, copy, photos and the network direction. It loads no craft guidance. (A,B,C)
- Primary, inspected 2026-10-26: `_shared/libraries/impeccable-design-contract/SKILL.md` is the full Impeccable v4.0.4 creation skill (Paul Bakaus, Apache-2.0, commit aee6ce93). Its NOTICE credits Anthropic's frontend-design skill as its source. Its setup assumes an interactive project: `context.mjs`, PRODUCT.md, DESIGN.md, "ask before replacing factual copy", live browser iteration. Size: SKILL.md 1441 words, plus `reference/new-work.md` 4962 words and `craft-floor.md` 723 words for new work. Only the audit `test-audit-design-impeccable` and the mockup doctrine (`design-create-mockup/libraries/aesthetic-doctrine.md:3`) reference it. (A, B correct, C withdrew "rulebook only")
- Primary, inspected 2026-10-26: Anthropic's own `frontend-design` skill is on this machine in two copies that differ. The claude.ai synced copy is at `~/.claude/skills/synced/.../frontend-design/SKILL.md` (1336 words). The official plugin copy is at `~/.claude/plugins/marketplaces/claude-plugins-official/plugins/frontend-design/skills/frontend-design/SKILL.md` (1516 words, Apache-2.0). Its opening line: "a visual identity that could not be mistaken for anyone else's". (A)
- Rebuttals: B says that if the satellite skill is extended, it must load the full creation guidance, not only the anti-pattern index. C says the choice is the operator's and must not be merged away. (B,C)

Options:

- O1. Vendor a pinned copy of Anthropic's frontend-design skill into the design and repair sessions. Keep Impeccable's rules as the audit. `design-satellite-homepage` stays the pipeline step that supplies facts, outputs and checks.
- O2. Load the vendored Impeccable creation skill (SKILL.md plus new-work and craft-floor) into every session, with its interactive setup steps cut.
- O3. No added guidance. The model's own ability plus industry and direction only (today's state).

## Taken

Operator, 2026-10-26: "1a - is it built into Claude Code?"

O1. Every design and repair session loads a pinned copy of Anthropic's frontend-design skill (official plugin copy, Apache-2.0), vendored into the repo. Impeccable stays as the after-design audit and is the only pass/fail rulebook.

Binding: the guidance never acts as a checker. Clashes between the guide and the audit hard fails are found in the leaf-1 thin real path and fixed there. The vendored copy records its source path, plugin version and retrieval date.

Answer to the operator's question: not built in. It is an official Anthropic plugin in the `claude-plugins-official` marketplace, downloaded to `~/.claude/plugins/marketplaces/` but not enabled in `~/.claude/settings.json`. Vendoring keeps the text fixed and present on any machine that runs the pipeline.
