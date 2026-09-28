# Brief-2: replay key/cache evidence and dispatch manifest evidence

## 1. Goal

Implement plan D4 (replay/dispatch part), D5 (propagation part), D6. After this unit, the replay key drops `temperature`, replay entries carry evidence, and each manifest page records its generation evidence.

## 2. Numbered acceptance criteria

1. `replayKey` hashes exactly `{prompt, system, seed, max_tokens, banned_tokens}`; no `temperature` read. Two requests differing only in `seed` produce different keys.
2. `ReplayEntry` gains `evidence: GenerationEvidence` (imported type from `./provider`). `captureReplayResponse` stores the live response's evidence via `writeReplayResponse`; `generateReplay` returns entries with evidence. Miss without `LLM_CAPTURE=1` still throws `LLM_REPLAY_CACHE_MISS`. The `main` CLI keeps its `<request.json> [cache]` plus `--capture` behavior.
3. `runPerSiteDispatch` adds `generation: GenerationEvidence` to every `manifestPages` entry, taken from the `generateReplay` result for that slug. Page markdown output is otherwise unchanged.
4. A mismatched live response (thrown inside `generateAnthropic`) propagates out of `captureReplayResponse` without writing a cache entry and out of `runPerSiteDispatch` before any page or manifest write. No new catch blocks swallow it.
5. Neither file mentions `temperature` or `logit_bias`.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/write-satellite-content/scripts/llm/replay.ts`
- `.claude/skills/write-satellite-content/scripts/per-site-dispatch.ts` (generation call ~116, page write ~124, manifest write ~165)
- `.claude/skills/write-satellite-content/scripts/llm/provider.ts` (brief-1 output: `GenerationEvidence`, `GenerationRequest`, `GenerationResult`)
- Pattern to copy: `writeReplayResponse` atomic-write shape (`mkdirSync` then single `writeFileSync`) in `replay.ts`.

## 4. Change list and needed interfaces

- `scripts/llm/replay.ts`: drop `temperature` from `replayKey` input object; add `evidence` to `ReplayEntry`; no signature changes needed (`captureReplayResponse`/`writeReplayResponse` already pass `GenerationResult`/`ReplayEntry` through).
- `scripts/per-site-dispatch.ts`: extend the `manifestPages` element type with `generation: GenerationEvidence` (import type from `./llm/provider`); set it from the `generation` const already in scope at the `generateReplay` call.
- Needed shape: `type GenerationEvidence = { source: "anthropic"; requested_model: "claude-opus-5-5"; requested_effort: "low"; returned_model: string } | { source: "replay-fixture" }`.

## 5. Do-not, reasons and exceptions

- Do not touch `provider.ts`, `anthropic.ts`, tests, fixtures, rekey/e2e scripts, or data/probe docs: owned by other units. Exception: none.
- Do not add try/catch around generation or capture: the mismatch must propagate to block writes (criterion 4). Exception: none.
- Do not change `weave-manifest.schema.json`, `SKILL.md`, hooks, or anything under `issues/`: locked exclusions. Exception: none.
- Do not change an interface or scope on surprise: return a mismatch naming the conflict, the actual code, and the smallest brief fix. Exception: a revised brief from B authorizing the change.
- Restated: stay in the two files and let errors propagate, because capture-blocking and exclusions depend on it; surprises come back as mismatch unless B revises this brief.

## 6. Ordered steps

1. In `replay.ts`, drop `temperature` from `replayKey` and add `evidence` to `ReplayEntry` (criteria 1-2). Verify key behavior with a temp script: same request twice gives same key, seed-only change differs (advisory: ~2 files, under 10 turns; beyond that return mismatch with evidence).
2. In `per-site-dispatch.ts`, add the `generation` field to the manifest entry type and push (criterion 3).
3. Extend the temp script: stub `liveGenerate` to throw a mismatch-shaped error, assert `captureReplayResponse` propagates and writes no file; assert miss-without-capture still throws `LLM_REPLAY_CACHE_MISS` (criteria 2, 4).
4. Delete the temp script, grep both files for `temperature|logit_bias` (criterion 5), run section 7 command.

## 7. Commands

```bash
export AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-5 hold, temp script is deleted, and the section 7 command passes. Paste the temp-script output (before delete), the grep output, and the section 7 result. Skill suites stay red until brief-4; do not run or fix them here.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
