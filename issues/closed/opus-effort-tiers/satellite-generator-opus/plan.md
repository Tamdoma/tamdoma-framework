# Plan: satellite-generator-opus

Direct synthesis (`debate: no`). Source: `brief.md` plus locked `design.md`, verified against live files on 2026-09-23. No brief/design conflict found; the design's line-ref correction (mapping at `anthropic.ts:42`, not 43) is taken as fact.

## Read-first

- `docs/reference-index.md`
- `.claude/skills/AREA.md`
- `.claude/skills/write-satellite-content/scripts/llm/anthropic.ts` (47 lines, live)
- `.claude/skills/write-satellite-content/scripts/llm/provider.ts` (live)
- `.claude/skills/write-satellite-content/scripts/llm/replay.ts` (live)
- `.claude/skills/write-satellite-content/scripts/per-site-dispatch.ts` (live, page write ~124, manifest write ~165)
- `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` (live, `require`-style asserts, not `bun:test`)
- `.claude/skills/write-satellite-content/test/review-page-contracts.test.ts` (live, `bun:test`)
- `learnings/LESSONS.md` (2026-09-13: `bun test <path>` without `./` runs zero tests green; 2026-09-13: leaf artifacts go to the registered checkout's `issues/` tree)

## Decisions

- D1: request wire body is built by one pure `buildAnthropicRequestBody(request)` returning literal `model: "claude-opus-5-5"`, `output_config: { effort: "low" }`, `max_tokens`, `system`, `messages: [{ role: "user", content: request.prompt }]` only. `ANTHROPIC_MODEL_ID` env read is deleted (sole `.claude` reference is `anthropic.ts:23`).
- D2: `GenerationRequest` loses `temperature` and `logit_bias`. `seed` and `banned_tokens` stay for replay-key/reroll identity only and are never sent on the wire.
- D3: `mapAnthropicText(message)` keeps only `type === "text"` blocks joined in order. Zero text blocks throws `ANTHROPIC_NO_TEXT_BLOCKS` with returned model and block types in the message. `AnthropicMessage.content` type becomes `Array<{ type: string; text?: string }>`.
- D4: every generation result, replay entry, and `weave-manifest.json` page carries `evidence: GenerationEvidence`. Live results use `{ source: "anthropic", requested_model, requested_effort, returned_model }`; committed fixtures use `{ source: "replay-fixture" }` and are never relabelled as Opus output.
- D5: `generateAnthropic` validates `parsed.model` with `isCompatibleReturnedModel` (`RETURNED_MODEL_PATTERN = /^claude-opus-5-5(-\d{8})?$/`) before returning. Mismatch throws `GenerationModelMismatchError` (`ANTHROPIC_MODEL_MISMATCH`) carrying `requested_model`, `requested_effort`, `returned_model`. The throw sits inside `generateAnthropic`, so `captureReplayResponse` never reaches `writeReplayResponse` and `runPerSiteDispatch` propagates before any page or manifest write. Fixture reads skip validation.
- D6: `replayKey` drops `temperature` and stays sensitive to `seed`. Cache miss without `LLM_CAPTURE=1` still throws the existing `LLM_REPLAY_CACHE_MISS`.
- D7: `rekey-replay-fixtures.ts` re-keys the 14 entries deterministically from synthetic requests, sorts keys, preserves `text`/`model_id: "replay"`/`model_version_snapshot: "fixture"`, adds `evidence: { source: "replay-fixture" }`, makes no network call, and is byte-identical on rerun.
- D8: `e2e-generator-check.ts` stubs `globalThis.fetch` at the HTTP boundary with a dummy in-process `ANTHROPIC_API_KEY`, runs the real `runPerSiteDispatch` for two pages under `.temp/satellite-generator-opus/`, asserts both `pages[].generation` records, writes `e2e.json`, exits non-zero on mismatch, makes no paid call.
- D9: exclusions stay untouched: `SKILL.md` frontmatter, `data/weave-manifest.schema.json`, hooks/`contracts-verify.ts`, any other skill, `LLM_PROVIDER`/`providerFromEnv`, anything under `issues/`. Fixture `text`/`model_id` unchanged; no paid regeneration.

## Interfaces (per design, local to this leaf)

```ts
type GenerationRequest = { prompt: string; system: string; seed: string; max_tokens: number; banned_tokens: string[] };
type GenerationEvidence =
  | { source: "anthropic"; requested_model: "claude-opus-5-5"; requested_effort: "low"; returned_model: string }
  | { source: "replay-fixture" };
type GenerationResult = { text: string; model_id: string; model_version_snapshot: string; wall_clock_seconds: number; evidence: GenerationEvidence };
type AnthropicRequestBody = {
  model: "claude-opus-5-5";
  max_tokens: number;
  system: string;
  messages: [{ role: "user"; content: string }];
  output_config: { effort: "low" };
};
function buildAnthropicRequestBody(request: GenerationRequest): AnthropicRequestBody;
function mapAnthropicText(message: { content: Array<{ type: string; text?: string }>; model: string }): string;
const RETURNED_MODEL_PATTERN = /^claude-opus-5-5(-\d{8})?$/;
function isCompatibleReturnedModel(returned: string): boolean;
class GenerationModelMismatchError extends Error { requested_model: "claude-opus-5-5"; requested_effort: "low"; returned_model: string }
```

## Acceptance criteria (from brief, implementation derives tests from these)

- C1: request-body test asserts model, `output_config.effort`, absence of `temperature`/`top_p`/`top_k`/`logit_bias`/`seed`/`banned_tokens` keys, exact `messages` shape.
- C2: thinking-plus-text maps to `"AB"`; zero text blocks throws `ANTHROPIC_NO_TEXT_BLOCKS` with model and block types.
- C3: stubbed-`fetch` `generateAnthropic` records anthropic evidence; dated `claude-opus-5-5-YYYYMMDD` passes; `claude-sonnet-5`/`claude-opus-5-5-preview` throw `ANTHROPIC_MODEL_MISMATCH` with all three fields; mismatch writes no cache entry under `LLM_CAPTURE=1` and no page or manifest via `runPerSiteDispatch`; 400 throws `ANTHROPIC_GENERATE_FAILED` with status and body.
- C4: rekey script produces 14 new-key entries, byte-identical rerun, unchanged text/`model_id`/`snapshot`, added fixture evidence, zero network (fails if `fetch` reached).
- C5: `replayKey` ignores removed fields, is seed-sensitive, miss without capture throws.
- C6: both contract suites plus `bun run lint` pass.
- C7: e2e script stages two pages, manifest shows replay-fixture evidence for page 1 and full anthropic evidence for page 2, `e2e.json` written, exit 0, no paid call.
- C8: `grep -rn "temperature\|logit_bias" .claude/skills/write-satellite-content/scripts` returns nothing.

## File checklist (ordered)

1. `scripts/llm/provider.ts`: remove `temperature`/`logit_bias` from `GenerationRequest`; add `evidence` to `GenerationResult`; add `GenerationEvidence`/`GenerationModelMismatchError` types. (C1, C5, C8)
2. `scripts/llm/anthropic.ts`: add `buildAnthropicRequestBody`, `mapAnthropicText`, `RETURNED_MODEL_PATTERN`, `isCompatibleReturnedModel`; rewire `generateAnthropic` to build, send, map, validate, attach evidence; keep `ANTHROPIC_API_KEY_MISSING` and `ANTHROPIC_GENERATE_FAILED`. (C1, C2, C3, C8)
3. `scripts/llm/replay.ts`: drop `temperature` from `replayKey`; add `evidence` to `ReplayEntry`; persist evidence through capture/write. (C3, C4, C5)
4. `scripts/per-site-dispatch.ts`: add `generation: GenerationEvidence` to each `manifestPages` entry from the `generateReplay` result. (C3, C7)
5. `scripts/llm/rekey-replay-fixtures.ts` (new): deterministic rekey per D7; guard that reaching `fetch` exits non-zero. (C4)
6. `test/fixtures/llm/replay-cache.json`: rewrite to 14 new-key entries via the script only. (C4)
7. `test/content-weaver-contract.test.ts`: drop `temperature`/`logit_bias` from request literals (~lines 535-548, 572-580, 648-656, 734-742, 748-756, 771-779); replace the line-742 logit_bias-ignored assertion with seed-sensitivity; add request-building, mapping, evidence, mismatch, capture-blocked, dispatch-blocked, and 400 tests in the file's existing `assertTest`/`assertAsyncTest` style; add `evidence` to `writeReplayResponse` literals; leave line-445 `derivePageSeed` `model_id` alone. (C1, C2, C3, C5, C6)
8. `test/review-page-contracts.test.ts`: drop `temperature`/`logit_bias` from staged requests (~115-125); add `evidence: { source: "replay-fixture" }` to `writeReplayResponse` calls. (C6)
9. `data/provider-capabilities.json`: re-key `"claude-opus-4-7"` to `"claude-opus-5-5"`. (C6)
10. `subroutines/validation/anchor-text-probe.md`: replace "Run at temperature 0 through the selected provider" with fixed model plus low effort, no temperature. (C6)
11. `scripts/llm/e2e-generator-check.ts` (new): two-page handoff under `.temp/satellite-generator-opus/` per D8. (C7)

## Docs affected

- Agent doc `.claude/skills/write-satellite-content/subroutines/validation/anchor-text-probe.md`: temperature wording replaced with fixed model and low effort.
- No human-facing doc is affected.

## Credentials

- Required: none.
- Optional live smoke only: `ANTHROPIC_API_KEY` (Anthropic Console API key, consumer gitignored `.env`). Checked 2026-09-23 via `bun --env-file=.env`: `ANTHROPIC_API_KEY: absent`. Absence blocks nothing; all criteria pass with stubbed fetch and dummy in-process key.

## Dependencies

None. Execution order above is file order only; no cross-leaf ordering needed.

## Open limitation

`data/weave-manifest.schema.json` still requires `_weaver_model_id`, `_weaver_model_version_snapshot`, `_weaver_temperature`, and other fields the dispatcher never emits, and nothing validates dispatcher output against it. Left untouched per design as a pre-existing contradiction.

## Implementation notes (2026-09-23)

- Rekey default cache path resolves from the script's own directory (`import.meta.dir`), not `process.cwd()`. Refines D7: done-criterion C4 invokes the script from the repo root, so a cwd-relative default misses. Explicit `argv[2]` still resolves from cwd.
- `AnthropicRequestBody` is exported from `anthropic.ts` so the design's named interface is importable. Refines D1; no behavior change.
- `GenerationModelMismatchError` fields use the design's literal types (`"claude-opus-5-5"`, `"low"`). Refines D5; no behavior change.

## Verification (concrete)

- `bun .claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` passes (C1, C2, C3, C5).
- `bun test ./.claude/skills/write-satellite-content/test/review-page-contracts.test.ts` passes (note `./` prefix; bare path runs zero tests green) (C6).
- `bun run lint` passes (C6).
- `grep -rn "temperature\|logit_bias" .claude/skills/write-satellite-content/scripts` returns nothing (C8).
- Rekey: `bun .claude/skills/write-satellite-content/scripts/llm/rekey-replay-fixtures.ts`, then `sha256sum` before/after a second run matches; entry count is 14; spot-check one entry keeps text and gains fixture evidence; run with `fetch` stubbed to throw to prove no network (C4).
- `bun .claude/skills/write-satellite-content/scripts/llm/e2e-generator-check.ts`; assert exit 0, `.temp/satellite-generator-opus/e2e.json` exists, and `04-content/weave-manifest.json` shows `{source:"replay-fixture"}` for page 1 and `{source:"anthropic", requested_model:"claude-opus-5-5", requested_effort:"low", returned_model:"claude-opus-5-5"}` for page 2 (C7).
