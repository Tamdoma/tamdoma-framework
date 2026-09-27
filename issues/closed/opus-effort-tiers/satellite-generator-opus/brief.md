# Brief: satellite-generator-opus

## What
The write-satellite-content API generator builds its request through one pure function. The request has `model: "claude-opus-5-5"`, `output_config: { effort: "low" }`, `max_tokens`, `system` and `messages`, and no `temperature`, `top_p`, `top_k` or `logit_bias`. `GenerationRequest` loses `temperature` and `logit_bias`. The response mapper keeps only `type === "text"` content blocks. Each generation result, each captured replay entry and each `weave-manifest.json` page records the outgoing model and effort and the model the API returned. The generator validates the returned model before capture or page publication. A returned model outside the one equivalence rule `^claude-opus-5-5(-\d{8})?$` fails with its requested and returned metadata, and no cache entry, page or manifest is written for it. Synthetic replay fixtures are exempt as replay evidence. (B) Replay fixtures are marked as replay evidence, not as Opus 5.5 output. The 14 replay-cache entries are re-keyed deterministically from their synthetic requests without any paid call, and their text and `model_id` stay unchanged.

## Why
`anthropic.ts:25` sends `temperature`, which Opus 4.7 and later reject with HTTP 400. The generator defaults to `claude-opus-4-7` and sends no effort (`anthropic.ts:23`), so the skill's frontmatter pin never reaches it. `anthropic.ts:42` maps every content block as text, so a thinking or other non-text block breaks the output. Nothing records which model and effort produced a page.

## Done-criteria
1. A request-building test asserts that `buildAnthropicRequestBody(request)` has `model === "claude-opus-5-5"` and `output_config.effort === "low"`. It asserts that none of `temperature`, `top_p`, `top_k`, `logit_bias`, `seed` or `banned_tokens` is a key of the body, and that `messages` equals `[{ role: "user", content: request.prompt }]`.
2. A response-mapping test feeds `{ content: [{type:"thinking",...}, {type:"text",text:"A"}, {type:"text",text:"B"}], model: "claude-opus-5-5" }` and gets text `"AB"`. A response with zero text blocks throws `ANTHROPIC_NO_TEXT_BLOCKS` with the returned model and block types in the message.
3. `generateAnthropic` is run with `globalThis.fetch` replaced by a local stub that captures the outgoing body and returns a thinking-plus-text response. The test asserts `evidence = { source: "anthropic", requested_model: "claude-opus-5-5", requested_effort: "low", returned_model: "claude-opus-5-5" }`. A 400 response throws `ANTHROPIC_GENERATE_FAILED` with the status and body. (B)
   - A returned model matching `^claude-opus-5-5(-\d{8})?$` (for example `claude-opus-5-5` or `claude-opus-5-5-20260901`) passes, and `returned_model` is recorded as returned. (B)
   - A returned model that does not match (for example `claude-sonnet-5` or `claude-opus-5-5-preview`) throws `ANTHROPIC_MODEL_MISMATCH`. The error carries `requested_model`, `requested_effort` and `returned_model`. (B)
   - Mismatch with capture: `LLM_CAPTURE=1` with a stubbed mismatched response writes no entry to the temp cache (the file is absent or unchanged). (B)
   - Mismatch through `runPerSiteDispatch`: the mismatched page is the only page, and no page file and no `weave-manifest.json` are written. (B)
4. The re-key script `bun .claude/skills/write-satellite-content/scripts/llm/rekey-replay-fixtures.ts` meets all of these:
   - It rewrites `test/fixtures/llm/replay-cache.json` to 14 entries keyed by the new `replayKey`.
   - A second run leaves the file byte-identical.
   - Every entry's `text`, `model_id: "replay"` and `model_version_snapshot: "fixture"` are unchanged.
   - Every entry gains `evidence: { source: "replay-fixture" }`.
   - The script makes no network call. It exits non-zero if `fetch` is reached.
5. `replayKey` no longer reads `temperature`. A test asserts that two requests differing only in `seed` produce different keys. It also asserts that a request missing from the cache without `LLM_CAPTURE=1` still throws the existing miss error.
6. `bun .claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` passes. `bun test .claude/skills/write-satellite-content/test/review-page-contracts.test.ts` passes. `bun run lint` passes.
7. `bun .claude/skills/write-satellite-content/scripts/llm/e2e-generator-check.ts` stages a two-page per-site handoff under `.temp/satellite-generator-opus/`. One page comes from a committed replay-fixture entry. The other is captured through `LLM_CAPTURE=1` into a temp cache while `globalThis.fetch` is stubbed with a thinking-plus-text response. The script runs `runPerSiteDispatch`, and `.temp/satellite-generator-opus/04-content/weave-manifest.json` must show `generation` evidence `{source:"replay-fixture"}` for the first page and `{source:"anthropic", requested_model:"claude-opus-5-5", requested_effort:"low", returned_model:"claude-opus-5-5"}` for the second. The script writes `.temp/satellite-generator-opus/e2e.json` and exits 0. No paid call is made.
8. `grep -rn "temperature\|logit_bias" .claude/skills/write-satellite-content/scripts` returns nothing.
