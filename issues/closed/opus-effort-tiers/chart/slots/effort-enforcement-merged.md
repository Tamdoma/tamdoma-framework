# Effort enforcement, merged (A + B)

## Findings
- F13 contracts-verify skips `_template` and only rejects a model without effort (`contracts-verify.ts:270-285,323-325`). It never requires a pin, checks the model or checks the level. (both, B detail)
- F14 `CLAUDE_CODE_EFFORT_LEVEL` beats skill frontmatter, and `maxEffortLevel` or org caps clamp it, silently in background agents. Model allowlists and fallbacks can change a subagent's model too (code.claude.com/docs/en/model-config). (both)
- F15 Effective effort is observable. Hook inputs carry `effort.level` with `agent_id` for subagent context, SubagentStop gives `agent_transcript_path` (code.claude.com/docs/en/hooks), and subagent transcripts record `message.model`, `effort` and `perTurnEffort` per assistant message (local fixture `.claude/hooks/tests/fixtures/subagent-stop-completion/run-a-subagentstop.json:7-14` and its transcript, host 2.1.276; changelog records per-message effort logging). A's claim that effort is only visible in the header was wrong. (B)
- F16 SubagentStop handling drops effort and transcript path (`hooks/posttool/subagentstop-skill.ts:32-55`), and the early-stop queue keeps final text only (`posttool-skill.ts:106-122`). (B)
- F17 The framework ships to partner machines, where env vars and caps are outside our repo. (A)

## N1 · Static checks
- A (recommended, B; A accepts): contracts-verify checks the approved assignment per skill, not just allowed values. One small expected table in the verifier (6 high, 8 low, retired notices low, rest medium, all `claude-opus-5-5`) acts as a test oracle, not a runtime setting. Covers `_template` and slot/worker equality, with regeneration tested. The satellite generator is checked by a request-building test asserting the real model and low effort. Changing a tier means editing the frontmatter and the oracle together, which records the decision.
- B: require `claude-opus-5-5` and any of low/medium/high, with frontmatter as the only table. Simpler, but a locked high skill quietly edited to low would pass. (A's first draft)

## N2 · Host overrides and caps
- A (recommended, B; A accepts, replaces A's "below high" rule): preflight reports env overrides and readable caps. Pre-dispatch blocks a skill only when an override or known cap disagrees with that skill's pin. A matching override is fine. A mismatch seen after launch keeps the evidence and stops the result from advancing. The operator fixes the host setting; the framework never edits personal or managed settings.
- B: warn and continue at the host's level. Runs never block, but tiers become hints and those runs can't count as W4 evidence.

## N3 · Proof of what ran
- A (recommended, B): every framework dispatch records the child's hook `effort.level` and its transcript's per-message model and effort, with host version, and checks them before accepting completion. Evidence survives the early-stop path. A confirmed mismatch fails acceptance. Missing evidence stays "unverified", never a pass. Slots are released even when evidence fails. The satellite generator records its outgoing model and effort and the returned model.
- B: prove it only in sampled smoke runs and W4 paired checks. Less hook work, but it proves samples, not production runs. (A's first draft, built on the wrong belief that effort was not observable)

## Rebuttal resolution (slots/effort-enforcement-rebuttal-B.md)
- D1 accepted: N2-A blocks an effort override that differs from the pin, or a cap lower than the pin. A higher cap is fine. Model restrictions are checked separately against the required model.
- D2 accepted: N3-A uses the child transcript for forks, the attributable main-transcript interval for inline model runs, and an explicit "no model request" class for pure script runs. `lane: script` alone does not prove no model ran.
