# Fable review: opus-effort-tiers

Scope: big misses and cost/speed only. The high list, the low list, the slot pins and the enforcement design are decided and not re-argued.

## Findings

### FB1 · The satellite generator will return 400 on Opus 5.5 as written; W5-A names only the text-only fix

What was missed: `write-satellite-content/scripts/llm/anthropic.ts:26` sends `temperature: request.temperature`. Sampling parameters (`temperature`, `top_p`, `top_k`) are rejected with 400 from Opus 4.7 onward, and Opus 5.5 keeps that surface (bundled claude-api skill, `shared/model-migration.md:611-613` for 4.7, `:836` for 4.8, and the Opus 5.5 section stating the request surface matches Sonnet 5 with "no sampling parameters"). The chart has no mention of `temperature` anywhere (grep of `issues/chart/opus-effort-tiers/`). Three more things the same call needs and the fork does not say:

- `output_config: {effort: "low"}` must be sent explicitly. Opus 5.5 defaults to medium (forks/effort-table.md, effort doc), and W5-A wants low.
- The response mapper `parsed.content.map((item) => item.text).join("")` (`anthropic.ts:44`) will join `undefined` for the always-on `thinking` blocks. W5-A covers this one ("text-only response handling fixed").
- `replayKey` hashes `temperature` (`scripts/llm/replay.ts:17-24`). Removing the field changes every key and invalidates `test/fixtures/llm/replay-cache.json`, so the replay fixtures must be re-captured, not just the request.

Side note: the current default is `claude-opus-4-7` (`anthropic.ts:23`), which already rejects `temperature`. Either the generator already fails outside replay mode, or the operator's `ANTHROPIC_MODEL_ID` names a pre-4.7 model. Worth one live call to confirm before the leaf starts.

Why it matters: an implementer following W5-A ships a generator that fails every satellite page.

Fork:
- O1: drop `temperature` from `GenerationRequest` and the wire body, add an `effort` field carried into `output_config`, filter `content` to `type === "text"`, re-capture the replay cache, and have the N1-A request-building test assert model, `output_config.effort` and the absence of sampling fields.
- O2: keep `temperature` in `GenerationRequest` so replay keys survive, but never send it. Fixtures stay valid; the type lies about the wire request.
- O3: leave the generator on its current model and env override, contradicting W5-A.

Recommendation: O1.

### FB2 · No host version floor before dispatch, and an unavailable model is ignored silently

What was missed: `claude-opus-5-5` requires Claude Code 2.1.280 or later (`code.claude.com/docs/en/model-config`, read 2026-09-23). On an older host, or under an `availableModels` allowlist, a skill's `model` value is ignored and the skill runs on the session model (`code.claude.com/docs/en/skills`, `model` row); a forked skill runs on a fallback model with a warning only in interactive sessions. N2-A's preflight reports env overrides and caps, and N3-A catches the wrong model after the run. Nothing checks the host version up front. The repo was on 2.1.276 recently (`.claude/hooks/posttool/posttool-taskstop-skill.ts:7`).

Why it matters: after 75 skills move to one model id, one stale host runs every phase on the wrong model, and the evidence gate fails the run only after the tokens are spent.

Fork:
- O1: preflight adds a host version floor (`claude --version`, or the `version` field the transcript already carries) and blocks dispatch below 2.1.280; the same check reads `availableModels` when the settings are readable.
- O2: rely on N3-A alone and accept the wasted run.
- O3: pin the `opus` alias instead of the full id. The alias resolves to Opus 5.5 today but drifts with releases, which contradicts the per-skill exactness N1-A verifies.

Recommendation: O1. It is one line in the preflight N2-A already adds.

## Cost and speed

### CS1 · The model move is itself the largest saving; high on six skills is still cheaper than today's Fable medium

Change: none. Stated so the baseline is right. Opus 5.5 is $4/$20 per MTok, Opus 4.8 is $5/$25, Fable 5.1 is $10/$50 (bundled claude-api skill pricing table, cached 2026-06-24, Opus 5.5 marked launching).

Saving: the 11 Fable pins (`arch-create-ia`, `design-create-mockup`, `design-create-design-system`, `write-draft-landing-copy`, `write-satellite-content` and six more) drop 60% per token; the 63 Opus 4.8 pins drop 20%. The six high-effort skills will use more tokens per turn but at 40% of the Fable per-token price three of them pay today.

Why quality holds: the operator chose the model; the effort doc says medium matches Opus 5 at high.

### CS2 · Run the W4-A paired check first on the high-volume mechanical batch workers

Change: the batch workers are where the tokens go (dozens of units per site through `write-batch`, `dev-extract-batch`, `dev-assemble-batch`, `test-meta-tag-batch`, `test-schema-batch`, `test-check-batch`, `design-compose-batch`, `design-shape-extraction-batch`, all pinned medium today). The effort doc names low for "subagents" and says low comes close to medium on several coding evaluations at much lower cost. Order the paired checks so the most mechanical, highest-volume workers go first: `dev-extract-batch`, `test-meta-tag-batch`, `test-schema-batch`.

Saving: if low holds on those three, roughly a third to a half of thinking and output tokens on their phases. This is an estimate; the docs give no number, which is why W4-A exists.

Why quality holds: nothing ships without the paired check passing. Constraint to state in the chart: X1-A pins all five slots at medium and forecloses tiered pools, so a passing check still needs the "explicit pool decision" X1-A names before any worker can run low. Decide that path when the first check passes, not before.

### CS3 · Put N2-A on the Skill hook only and N3-A on SubagentStop; keep new work off the Read, Write and Bash hooks

Change: pre-dispatch checks belong in `pretool-skill.ts` (the existing Skill matcher, `.claude/settings.json:81-88`), and effective-effort evidence belongs in the SubagentStop path that already receives `agent_transcript_path` and `effort.level` (slots/effort-enforcement-merged.md F15-F16), plus the early-stop path. Do not add per-tool-call work to the Read, Write or Bash matchers.

Saving: every worker tool call already pays a bun hook start on Read, Write and Bash (`settings.json:52-110`, 3-8 s timeouts). A site build makes hundreds of those calls per phase. Keeping enforcement on Skill and SubagentStop adds nothing to worker turns.

Why quality holds: the transcript records `message.model`, `effort` and `perTurnEffort` on every assistant message (checked in the local session transcripts under `~/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/`), so one read at stop time proves the whole run.

## Confidence

FB1 high on `temperature` and the thinking-block mapper (file read, doc sections quoted), medium on whether the generator already fails today. FB2 medium: the version floor is from the docs, the silent-ignore behaviour is quoted, the cost is one wasted run. CS2 saving is an estimate pending the paired check. Not checked: the org's `availableModels` or `maxEffortLevel` settings on the operator's machine, and whether `pretool-skill.ts` can read `CLAUDE_CODE_EFFORT_LEVEL` from its own environment (it should inherit it).
