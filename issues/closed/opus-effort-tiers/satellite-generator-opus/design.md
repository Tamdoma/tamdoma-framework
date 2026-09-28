# Design: satellite-generator-opus

## Binding decisions, verbatim

From `forks/effort-table.md`, Taken:

Operator 2026-09-23: "1a | 2a | 3 - we'll do the testing along the way. Nothing right now. The skills that I would put on a high are definitely the ones that involve strategy. So everything in the strategy department, the 7R, the strategy workspae, also the architecture creation, that is very important inside of the website workspace, etc. Find the ones where that require a bit more thinking. Consult with slot b and fable sub agent. | 4a | 5a - low effort is enough on satellite websites |"

- W5-A: skill-owned API calls are in scope. The satellite content generator moves to Opus 5.5 at low effort (operator: "low effort is enough on satellite websites"), with its text-only response handling fixed.

Operator 2026-09-23 (consult round, slots/high-list-merged.md and rebuttal): "h-a | s - a"

- S-A: low now, on operator call, checked along the way: `write-satellite-content`, `arch-differentiate-satellite-anatomy`, `write-satellite-publish-cadence`. A W4-A exception like the high list. `arch-discover-page-schema`, `design-bootstrap-image-slots`, `cast-satellite-status-report`, `admin-satellite-status` stay medium until a paired check passes. Gates, approve/reject, decommission, domain purchase, deploys, the satellite audit, `arch-discover-providers` and `write-network-link-plan` stay medium. Foreclosed: all 7 low (S-B), content writer only (S-C).

From `forks/effort-enforcement.md`, Taken:

Operator 2026-09-23: "1a | 2a | 3a"

- N1-A: contracts-verify checks each skill's approved assignment through a small expected-assignment oracle in the verifier (6 high, 8 low, retired notices low, rest medium, all `claude-opus-5-5`), covering `_template`, slot/worker equality and slot regeneration. The satellite generator is checked by a request-building test asserting the real model and low effort. Frontmatter stays the runtime declaration. Foreclosed: vocabulary-only check (B).
- N3-A: every framework dispatch records the effective model and effort with host version: child transcript and hook `effort.level` for forks, the attributable main-transcript interval for inline model runs, an explicit "no model request" class for pure script runs. Checked before completion is accepted, including on the early-stop path. Confirmed mismatch fails; missing evidence is "unverified", never a pass. Slots are released regardless. The satellite generator records outgoing model and effort and the returned model. Foreclosed: sampled proof only (B).

From `forks/fable-review.md`, Taken:

Operator 2026-09-23: "1a | 2a | 3a | 4a | 5a | 6a | effort chart: | 1a | 2a | Build: | 1a"

- Y1-A: write-satellite-content/scripts/llm/anthropic.ts drops `temperature` (anthropic.ts:25, rejected with 400 on Opus 4.7 and later) and every other sampling field from the wire body and `GenerationRequest`. It sends `output_config.effort: "low"` and keeps only `type === "text"` content blocks (anthropic.ts:43). Replay fixtures are re-keyed deterministically from their synthetic requests (replay.ts:16-24, content-weaver-contract.test.ts:535-548), with no paid regeneration and no relabelling of old responses as Opus 5.5 output (B D3). The N1-A request-building test asserts model, effort and no sampling fields. Extends W5-A.

Line-ref correction: the content-block mapping is at `anthropic.ts:42`. Line 43 is `model_id: parsed.model`. (A)

From `forks/fable-review.md`, Notes (no decision), constraining here:

- D5: per-token prices differ by usage type (cache reads). All savings are estimates.

Excluded here:
- The N1-A contracts-verify oracle and the `write-satellite-content/SKILL.md:8-9` frontmatter pin (`claude-opus-5-5` / `low`, S-A) are owned by `opus-effort-pins`.
- The N3-A dispatch evidence for forks, inline runs and pure scripts, the completion gate and slot release are owned by `effort-dispatch-guard`. That guard reads Claude Code transcripts, not `pages[].generation`. So this leaf owns the API-result validation that stops a mismatched generator result before capture or page publication. (B)
- The other S-A skills and all of W1-A to W4-A, H-A, X1-A, N2-A and Y2-A are owned by `opus-effort-pins` and `effort-dispatch-guard`.
- CS2, CS3 and D5 have no work in this leaf.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md
Interpretation:
- Tests. The request builder and response mapper are pure functions tested with literal inputs. `generateAnthropic` is tested with `globalThis.fetch` replaced by a local stub at the HTTP boundary. This is the only way to test without a paid call. It does not mock auth: the real `ANTHROPIC_API_KEY` check stays, and the test sets a dummy value. No vanity tests. Each test asserts a specific field or error string.
- Negative and edge cases:
  - Sampling fields absent from the body.
  - A zero-text-block response throws.
  - A thinking block is dropped.
  - A returned model matching `^claude-opus-5-5(-\d{8})?$` is recorded as returned. A non-matching one throws `ANTHROPIC_MODEL_MISMATCH`, writes no cache entry, and publishes no page or manifest. (B)
  - A non-2xx response throws with status and body.
  - A missing key throws `ANTHROPIC_API_KEY_MISSING`.
  - A replay cache miss without capture still throws.
  - A second re-key run is byte-identical.
  - The re-key script fails if it reaches `fetch`.
- End-to-end verification artifact. The e2e check script runs the real `runPerSiteDispatch` and writes `.temp/satellite-generator-opus/e2e.json` plus `.temp/satellite-generator-opus/04-content/`. It exits non-zero on any evidence mismatch. `.temp/` is gitignored.
- Human prerequisites: none.
- Secrets. None are needed to pass. An optional live smoke run reads `ANTHROPIC_API_KEY` from the consumer's gitignored `.env`. It is never committed and never required.

## Leaf architecture

Owned surfaces:
- `.claude/skills/write-satellite-content/scripts/llm/anthropic.ts` (47 lines).
  - Lines 3-6: `AnthropicMessage` assumes `content: Array<{ text: string }>`. Replace it with `Array<{ type: string; text?: string }>`.
  - Lines 22-33: the inline wire body with `model: process.env.ANTHROPIC_MODEL_ID ?? "claude-opus-4-7"` (23) and `temperature` (25). Replace it with `buildAnthropicRequestBody(request)`. The model becomes the literal `claude-opus-5-5`, and `ANTHROPIC_MODEL_ID` is no longer read. Its only reference in `.claude` is line 23.
  - Line 42: `parsed.content.map((item) => item.text).join("")`. Replace it with `mapAnthropicText(parsed)`, which keeps `type === "text"` blocks and throws `ANTHROPIC_NO_TEXT_BLOCKS` when none exist.
  - Lines 43-44: `model_id` and `model_version_snapshot` stay the returned `parsed.model`. Add `evidence`.
  - Before returning, validate `parsed.model` with `isCompatibleReturnedModel`. On failure, throw `GenerationModelMismatchError` (message prefix `ANTHROPIC_MODEL_MISMATCH`) with fields `requested_model`, `requested_effort`, `returned_model` and `wall_clock_seconds`. The throw happens inside `generateAnthropic`, so `captureReplayResponse` (replay.ts:41-49) never reaches `writeReplayResponse`, and `runPerSiteDispatch` (per-site-dispatch.ts:116) propagates it before the page write at 124 and the manifest write at 165. (B)
  - Keep the `ANTHROPIC_API_KEY` check (9-12) and the `ANTHROPIC_GENERATE_FAILED` error (37).
- `.claude/skills/write-satellite-content/scripts/llm/provider.ts`.
  - Lines 4-12: remove `temperature` and `logit_bias` from `GenerationRequest`.
  - Lines 14-19: add `evidence: GenerationEvidence` to `GenerationResult`.
- `.claude/skills/write-satellite-content/scripts/llm/replay.ts` (CLI `main` at 58-73 takes `<request.json> [cache]` and `--capture`).
  - `replayKey` (16-25) drops `temperature`.
  - `ReplayEntry` (7-12) gains `evidence`.
  - `captureReplayResponse` and `writeReplayResponse` (50-56) store the evidence returned by `generateAnthropic`.
- `.claude/skills/write-satellite-content/scripts/per-site-dispatch.ts`. Each `manifestPages` entry (built at 136-157, written at 165) gains `generation: GenerationEvidence`, taken from the result of `generateReplay` (116).
- `.claude/skills/write-satellite-content/test/fixtures/llm/replay-cache.json`. There are 14 entries, one per `CANONICAL_PAGE_KINDS` (`scripts/content-weaver-contract.ts:8-23`), and all have `model_id: "replay"` and `model_version_snapshot: "fixture"`. Re-key them from `{ prompt: "prompt:<kind>", system: "system:content-weaver-fixture", seed: "seed:<kind>", max_tokens: 512, banned_tokens: [] }` and add `evidence: { source: "replay-fixture" }`.
- New `.claude/skills/write-satellite-content/scripts/llm/rekey-replay-fixtures.ts`. It is deterministic, sorts keys and makes no network call.
- New `.claude/skills/write-satellite-content/scripts/llm/e2e-generator-check.ts`.
- `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts`.
  - Drop `temperature` and `logit_bias` from the request literals at 535-548, 572-580, 648-656, 734-742, 748-756 and 771-779.
  - Line 742 asserts that `logit_bias` is ignored by the key. Replace it with the seed-sensitivity assertion.
  - Add the request-building, mapping and evidence tests.
  - Line 445 `model_id: "claude-opus-4-7"` is a `derivePageSeed` input, not a request. Leave it.
- `.claude/skills/write-satellite-content/test/review-page-contracts.test.ts:115-125`. Drop `temperature` and `logit_bias` from the staged requests. `writeReplayResponse` calls gain `evidence: { source: "replay-fixture" }`.
- `.claude/skills/write-satellite-content/subroutines/validation/anchor-text-probe.md:10` says "Run at temperature 0 through the selected provider." Change it to name the fixed model and low effort, with no temperature.
- `.claude/skills/write-satellite-content/data/provider-capabilities.json:4` is keyed `"claude-opus-4-7"`. Re-key it to `"claude-opus-5-5"`. No code reads this file, found by a grep for `provider-capabilities` across `.claude`.

Interfaces (local to this leaf, shared with no other leaf):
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
const RETURNED_MODEL_PATTERN = /^claude-opus-5-5(-\d{8})?$/; // the one equivalence rule, used by tests, validation and the smoke check (B)
function isCompatibleReturnedModel(returned: string): boolean; // (B)
class GenerationModelMismatchError extends Error { requested_model: "claude-opus-5-5"; requested_effort: "low"; returned_model: string } // (B)
```
- `seed` stays in `GenerationRequest` because it is the replay-key and reroll identity. It is never sent on the wire.
- `banned_tokens` stays for the same reason. It feeds the replay key and post-generation scanning (`provider-capabilities.json` notes).
- Synthetic replay fixtures (`evidence.source: "replay-fixture"`) are exempt from returned-model validation. They are replay evidence, not API output. (B)
- `weave-manifest.json` `pages[].generation` is the persisted N3-A record for this generator. It lands in the run's `04-content/` output. In tests it goes to `.temp/`.

End-to-end:
1. `bun .claude/skills/write-satellite-content/scripts/llm/e2e-generator-check.ts` stages the handoff and a temp cache under `.temp/satellite-generator-opus/`.
   - Page 1 reuses the committed `home` fixture request.
   - Page 2 is a new request captured with `LLM_CAPTURE=1` and `LLM_REPLAY_CACHE_PATH=<temp cache>`, while `globalThis.fetch` is stubbed to return `{ content: [{type:"thinking",thinking:"..."},{type:"text",text:"<body>"}], model:"claude-opus-5-5" }`. `ANTHROPIC_API_KEY` is set to a dummy value inside the script's process only.
   - The script runs `runPerSiteDispatch`, asserts both `pages[].generation` records, writes `.temp/satellite-generator-opus/e2e.json`, and exits 0 only on a match.
2. Optional live smoke run (not a done-criterion, costs one paid call):
   `LLM_CAPTURE=1 LLM_REPLAY_CACHE_PATH=.temp/satellite-generator-opus/live-cache.json ANTHROPIC_API_KEY=<from consumer .env> bun .claude/skills/write-satellite-content/scripts/llm/replay.ts <request.json>`
   Pass means that the entry in `live-cache.json` shows `evidence.source: "anthropic"`, `requested_effort: "low"` and `returned_model` matching `^claude-opus-5-5(-\d{8})?$`, the same rule the generator enforces. (B) The result is never merged into the committed fixture.

Exclusions:
- Nothing under `issues/`.
- `write-satellite-content/SKILL.md` frontmatter. `opus-effort-pins` owns it.
- Hooks, `contracts-verify.ts` and any other skill.
- `data/weave-manifest.schema.json` is not changed. It requires `_weaver_model_id`, `_weaver_model_version_snapshot` and `_weaver_temperature` (lines 12-14, 42-50), which the dispatcher never emits (`per-site-dispatch.ts:165-170`), and nothing validates dispatcher output against it. This is reported as a pre-existing contradiction.
- No paid regeneration of fixtures. No change to fixture `text` or `model_id`.
- No `LLM_PROVIDER` / `providerFromEnv` changes (`provider.ts:23-31`, unused by the dispatcher).

Dependencies: none. The request builder asserts its own constants, and the frontmatter pin in `opus-effort-pins` does not reach this API call.

Credentials:
- Required: none.
- Optional live smoke only: `ANTHROPIC_API_KEY`. This is an Anthropic API key. The operator creates it in the Anthropic Console (console.anthropic.com, API keys) and keeps it in the consumer's gitignored `.env`.

Docs relied on (read 2026-09-23):
- code.claude.com/docs/en/model-config: "Opus 5.5 requires Claude Code v2.1.280 or later". Effort levels are low, medium, high, xhigh and max. Opus 5.5 defaults to medium.
- Fable review evidence (`forks/fable-review.md` Y1-A, from the bundled claude-api skill `shared/model-migration.md`): sampling parameters are rejected with 400 from Opus 4.7 onward. Opus 5.5 has "no sampling parameters". Effort is sent as `output_config.effort`. Responses may include non-text (thinking) blocks.
