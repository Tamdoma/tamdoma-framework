# Brief-1: core LLM types and Anthropic request path

## 1. Goal

Implement plan D1, D2, D3, D4 (result part), D5 in the two core files. After this unit, the wire body builder, text mapper, model validation, and result evidence exist and typecheck; replay/dispatch/tests are updated by later units.

## 2. Numbered acceptance criteria

1. `provider.ts` exports exactly: `GenerationRequest` with only `prompt, system, seed, max_tokens, banned_tokens`; `GenerationEvidence` union (`{source:"anthropic", requested_model:"claude-opus-5-5", requested_effort:"low", returned_model:string}` or `{source:"replay-fixture"}`); `GenerationResult` with `text, model_id, model_version_snapshot, wall_clock_seconds, evidence`; `GenerationModelMismatchError extends Error` with fields `requested_model, requested_effort, returned_model` and message prefix `ANTHROPIC_MODEL_MISMATCH`. `providerFromEnv` and `generate` unchanged.
2. `anthropic.ts` exports pure `buildAnthropicRequestBody(request)` returning exactly `{model:"claude-opus-5-5", max_tokens, system, messages:[{role:"user", content:request.prompt}], output_config:{effort:"low"}}` with no other keys. No `temperature/top_p/top_k/logit_bias/seed/banned_tokens` keys; no `ANTHROPIC_MODEL_ID` read.
3. `anthropic.ts` exports pure `mapAnthropicText(message)` joining only `type==="text"` blocks in order; zero text blocks throws `Error("ANTHROPIC_NO_TEXT_BLOCKS ...")` naming returned model and block types. `AnthropicMessage.content` type is `Array<{type:string; text?:string}>`.
4. `generateAnthropic` uses the builder, keeps the `ANTHROPIC_API_KEY_MISSING` check and `ANTHROPIC_GENERATE_FAILED status=<n> body=<body>` error, maps text via `mapAnthropicText`, validates `parsed.model` with `isCompatibleReturnedModel` (`/^claude-opus-5-5(-\d{8})?$/`) before returning, throws `GenerationModelMismatchError` on mismatch, and attaches `evidence` with `requested_model:"claude-opus-5-5", requested_effort:"low", returned_model:parsed.model` as returned.
5. Neither file mentions `temperature`, `logit_bias`, or `ANTHROPIC_MODEL_ID`.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/write-satellite-content/scripts/llm/provider.ts`
- `.claude/skills/write-satellite-content/scripts/llm/anthropic.ts`
- Pattern to copy: existing error style `throw new Error(\`ANTHROPIC_GENERATE_FAILED status=${response.status} body=${body}\`)` in `anthropic.ts`.

## 4. Change list and needed interfaces

- Rewrite `scripts/llm/provider.ts` types per criterion 1; keep `generate`/`providerFromEnv` bodies as-is.
- Rewrite `scripts/llm/anthropic.ts`: new builder, mapper, `RETURNED_MODEL_PATTERN`, `isCompatibleReturnedModel`, rewired `generateAnthropic` per criteria 2-4. `model_id`/`model_version_snapshot` stay `parsed.model`.
- Needed shapes (copy, do not widen):
```ts
type GenerationRequest = { prompt: string; system: string; seed: string; max_tokens: number; banned_tokens: string[] };
type AnthropicRequestBody = { model: "claude-opus-5-5"; max_tokens: number; system: string; messages: [{ role: "user"; content: string }]; output_config: { effort: "low" } };
```

## 5. Do-not, reasons and exceptions

- Do not touch `replay.ts`, `per-site-dispatch.ts`, tests, fixtures, e2e, or data files: later units own them, and partial edits there break their briefs. Exception: none.
- Do not touch `SKILL.md`, `weave-manifest.schema.json`, hooks, `contracts-verify.ts`, `LLM_PROVIDER` logic, or anything under `issues/`: locked exclusions (D9). Exception: none.
- Do not change an interface or scope on surprise: return a mismatch naming the conflict, the actual code, and the smallest brief fix. Exception: a revised brief from B authorizing the change.
- Restated: stay in the two files; exclusions hold because later units and locked scope depend on them; surprises come back as mismatch unless B revises this brief.

## 6. Ordered steps

1. In `provider.ts`, rewrite the type block for criterion 1 (keep function bodies).
2. In `anthropic.ts`, add builder plus pattern plus `isCompatibleReturnedModel` for criterion 2; verify with a temp script asserting exact keys and no sampling keys, showing red before the edit if run against the old file (advisory: ~2 files, under 10 turns; beyond that return mismatch with evidence).
3. In `anthropic.ts`, add `mapAnthropicText` and retype `AnthropicMessage` for criterion 3; extend the temp script with thinking-plus-text and zero-text cases.
4. In `anthropic.ts`, rewire `generateAnthropic` for criterion 4; extend the temp script with stubbed `globalThis.fetch` covering pass-through dated model, mismatch fields, and 400 error.
5. Delete the temp script, grep both files for `temperature|logit_bias|ANTHROPIC_MODEL_ID` (criterion 5), run section 7 command.

## 7. Commands

```bash
export AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-5 hold, temp script is deleted, and the section 7 command passes. Paste the temp-script output (before delete), the grep output, and the section 7 result. Existing skill test suites are expected to fail until brief-4 updates their request literals; do not run or fix them here.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
