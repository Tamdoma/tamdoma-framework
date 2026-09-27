# Fable review

## Question
Operator-requested Fable review. Findings: slots/fable-review.md. B's check: ../design-homepage-variants/slots/fable-rebuttal-B.md (D3-D6).

Y1 · Satellite generator request on Opus 5.5. Y2 · Host version floor.

## Taken
Operator 2026-09-23: "1a | 2a | 3a | 4a | 5a | 6a | effort chart: | 1a | 2a | Build: | 1a"

- Y1-A: write-satellite-content/scripts/llm/anthropic.ts drops `temperature` (anthropic.ts:25, rejected with 400 on Opus 4.7 and later) and every other sampling field from the wire body and `GenerationRequest`. It sends `output_config.effort: "low"` and keeps only `type === "text"` content blocks (anthropic.ts:43). Replay fixtures are re-keyed deterministically from their synthetic requests (replay.ts:16-24, content-weaver-contract.test.ts:535-548), with no paid regeneration and no relabelling of old responses as Opus 5.5 output (B D3). The N1-A request-building test asserts model, effort and no sampling fields. Extends W5-A.
- Y2-A: the N2-A preflight blocks dispatch below Claude Code 2.1.280 (the Opus 5.5 minimum, code.claude.com/docs/en/model-config). It checks the running session's version from transcript evidence, not only `claude --version`, and a stale session is restarted (B D6). It reads `availableModels` when settings are readable.

## Notes (no decision)
- CS2: W4-A paired low checks go first to the high-volume mechanical batch workers (dev-extract-batch, test-meta-tag-batch, test-schema-batch). A passing check still needs the explicit pool decision X1-A names before any batch worker runs low.
- CS3 with B D4: N2-A runs on the Skill hook and N3-A on SubagentStop plus the inline-interval path, with nothing added to the Read, Write or Bash hooks. Missing or lagging transcript evidence stays "unverified" until reconciled.
- D5: per-token prices differ by usage type (cache reads). All savings are estimates.
