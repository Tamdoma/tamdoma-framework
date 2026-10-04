# fallback-gate: proposed final shape after operator correction (2026-10-04)

## Operator correction, verbatim (sent during the typed-phrase probe)
"claude in chrome is an mcp, I think it needs to be enabled?"
"Just ignore the claude in chrome completely then. The default mode should be blepsis, and encourage the installation of it. https://github.com/Tamdoma/blepsis. Otherwise, let it use whatever else is the default"

## Withdrawn
- Round 1 1a, 3a, 4a and round 2 1a: no claude-in-chrome gate, no `ask`, no deny-then-typed-phrase, no session marker, no PostToolUse or UserPromptSubmit hook.
- framework-link 3 (stopping prompt when blepsis is missing).
- The typed-phrase probe was stopped and cleaned up. No gate proof is needed any more.

## Proposed record
- G1 Default: every framework instruction, connector step and spawned caller uses `blepsis <op>` (framework-link 1a, 2a unchanged).
- G2 Encourage install: when `blepsis` does not resolve, the connector, hook block messages and `browser-default.md` say: install blepsis from https://github.com/Tamdoma/blepsis, then run `blepsis install`.
- G3 Without blepsis, an interactive agent uses whatever browser tool its harness provides by default. The framework neither names nor gates one. No stop, no prompt.
- G4 Ignore claude-in-chrome: drop the framework's claude-in-chrome handling. That means the PreToolUse matcher `.claude/settings.json:132-137` and its warn path (`browser-policy.ts:107,689-693`, `pretool-web-surface.ts`), the `claude-in-chrome` entry in `USER_BROWSER_SKILLS` (`browser-policy.ts:106`), its `browser-default.md` text, and their tests and fixtures.
- G5 Kept: `variant-builder-no-browser` (`enforcement/rules/variant-builder-no-browser.ts:5,26`) still blocks browser tools for variant builders. It is a restriction, not routing.
- G6 Scripted consumers (`page-measure.mjs`, `teardown-core.ts`, render ops, replay specs) have no fallback. They fail loudly with the install message (8a kept).
- G7 Seats, Codex and Pi without blepsis report the install message (5a reworded).
- G8 Unchanged: 6a (keep rejection fixtures and history), 7a (drop chrome-cdp allowance), indirection, framework-link 4a and 5a. Raw engine blocks (playwright, puppeteer, dev-browser) stay.
- G9 profile-rules 1a reworded: no framework profile guard and no framework personal-tab route. Drop the L3 personal-profile path from `browser-default.md`.
- G10 Fog G2 (other machines) moves to Off route (round 2 answer 2a).

## Questions for B
1. Disagreements with G1-G10, with evidence.
2. Does G4 removal leave anything broken (imports, tests, the web-surface hook used by other matchers)?
3. Is G5 right to keep, given "ignore completely"?
