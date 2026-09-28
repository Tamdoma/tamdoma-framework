# Brief-4: content-weaver contract tests

## 1. Goal

Update `test/content-weaver-contract.test.ts` to the new request shape and add the request-building, mapping, evidence, and mismatch tests (plan C1, C2, C3, C5, C6-part). After this unit, `bun <that file>` passes.

## 2. Numbered acceptance criteria

1. All request literals drop `temperature` and `logit_bias` (sites near old lines 535-548, 572-580, 648-656, 734-742, 748-756, 771-779). All `writeReplayResponse` literals add `evidence: {source:"replay-fixture"}`. The line-445 `derivePageSeed` input `model_id: "claude-opus-4-7"` is unchanged.
2. The old `logit_bias`-ignored-by-key assertion is replaced with: two requests differing only in `seed` produce different keys; same request twice gives the same key.
3. New request-building test: `buildAnthropicRequestBody(request)` has `model==="claude-opus-5-5"`, `output_config.effort==="low"`, no `temperature/top_p/top_k/logit_bias/seed/banned_tokens` keys, and `messages` deep-equals `[{role:"user", content:request.prompt}]`.
4. New mapping tests: `{content:[{type:"thinking",...},{type:"text",text:"A"},{type:"text",text:"B"}], model:"claude-opus-5-5"}` maps to `"AB"`; zero-text response throws `/ANTHROPIC_NO_TEXT_BLOCKS/` with model and block types in the message.
5. New `generateAnthropic` tests with `globalThis.fetch` replaced by a local stub (restore in `finally`) and `process.env.ANTHROPIC_API_KEY="test-dummy"` (restore in `finally`): evidence deep-equals `{source:"anthropic", requested_model:"claude-opus-5-5", requested_effort:"low", returned_model:"claude-opus-5-5"}`; dated `claude-opus-5-5-20260901` passes with `returned_model` as returned; `claude-sonnet-5` and `claude-opus-5-5-preview` throw `/ANTHROPIC_MODEL_MISMATCH/` with `requested_model/requested_effort/returned_model` fields; a 400 stub throws `/ANTHROPIC_GENERATE_FAILED/` with status and body.
6. New capture-block test: `LLM_CAPTURE=1` with stubbed mismatched response writes no entry (temp cache file absent or unchanged); env restored in `finally`.
7. New dispatch-block test: `runPerSiteDispatch` with a single mismatched page (capture into temp cache with stubbed fetch, or `liveGenerate` equivalent through env) writes no page file and no `weave-manifest.json`. Reuse the file's existing dispatch-fixture staging style (`fs.mkdtempSync`, providers stub, handoff JSON).
8. `bun .claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` exits 0.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` (require-style `assertTest`/`assertAsyncTest`, not bun:test; env save/restore pattern in the replay tests)
- `.claude/skills/write-satellite-content/scripts/llm/anthropic.ts` (brief-1 output: exported builder, mapper, pattern, error)
- `.claude/skills/write-satellite-content/scripts/llm/replay.ts` (brief-2 output)
- Pattern to copy: the file's existing `LLM_REPLAY_CACHE_PATH` save/set/restore block plus `fs.mkdtempSync(path.join(os.tmpdir(), ...))` staging.

## 4. Change list and needed interfaces

- Only `test/content-weaver-contract.test.ts`. Import the anthropic module the same way the file already requires replay (`require("../scripts/llm/anthropic.ts")`).
- Needed: `buildAnthropicRequestBody(request)`, `mapAnthropicText(message)`, `generateAnthropic(request)`, `GenerationModelMismatchError` with `requested_model/requested_effort/returned_model`; `GenerationRequest = {prompt, system, seed, max_tokens, banned_tokens}`; fetch stub shape `{ok:true, status:200, text: async () => JSON.stringify({content, model})}`.

## 5. Do-not, reasons and exceptions

- Do not touch source files, fixtures, rekey/e2e scripts, review tests, or docs: other units own them; this brief must pass against landed brief-1..3 output. Exception: none.
- Do not mock auth: keep the real `ANTHROPIC_API_KEY` check and use a dummy value only. Exception: none.
- Do not weaken existing assertions or the suite's exit-nonzero-on-failure behavior. Exception: none.
- Do not change an interface or scope on surprise: return a mismatch naming the conflict, the actual code, and the smallest brief fix. Exception: a revised brief from B authorizing the change.
- Restated: this one test file only, auth stays real, because later units and review depend on a strict suite; surprises come back as mismatch unless B revises this brief.

## 6. Ordered steps

1. Drop `temperature`/`logit_bias` from request literals and add fixture evidence to `writeReplayResponse` literals (criterion 1); leave the `derivePageSeed` input alone (advisory: ~1 file, under 8 turns; beyond that return mismatch with evidence).
2. Replace the key-ignores-logit_bias assertion with seed-sensitivity (criterion 2); run the file to confirm these edits go green before adding tests.
3. Add the builder test (criterion 3) and mapping tests (criterion 4) in `assertTest` style.
4. Add the stubbed-fetch `generateAnthropic` tests (criterion 5) in `assertAsyncTest` style with fetch/env restore in `finally`.
5. Add capture-block (criterion 6) and dispatch-block (criterion 7) tests; run the full file for criterion 8, then the section 7 command.

## 7. Commands

```bash
export AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-8 hold and both the suite and the section 7 command pass. Paste the full suite output tail (all `ok -` lines plus exit code) and the section 7 result.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
