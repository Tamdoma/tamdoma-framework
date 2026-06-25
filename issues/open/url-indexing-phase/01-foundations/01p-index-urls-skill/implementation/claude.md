# Position

The planning brief is approved and its structural calls are settled (Ahrefs-clone shape, mode-independent all-accepted gate, always-present `halt: null` contract, host-check-free runner halt union, `test:index-urls-runner` wired into `framework:verify`, shared `secret-env` resolved inside the client factory). Implementation planning is not about re-litigating those — it is about pinning the handful of execution-level contracts the planning brief deliberately left "to coding," so the runner, the REST client, the tests, and the two subroutines can be written without a second round of design.

Having read the actual precedent end-to-end, the Ahrefs trio is a clean template but it is **not** a drop-in shape for a submit flow. Three concrete mismatches must be decided before any file is written:

1. **The Ahrefs runner is manifest-file-driven; this runner is output-contract-driven.** `run-ahrefs.ts` reads a `manifest.json`, writes CSVs into a run directory, and mutates the manifest in place; its operations are dispatched by `process.argv[2]` and it prints `ahrefs <op> ok` (`.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts`). Our planning brief instead locks a single typed JSON result that "subroutines parse... and HALT from the typed result" (`planning/plan.md` Fork 3). Those are different I/O shapes. The runner should **emit the locked contract object as JSON on stdout** (one `console.log(JSON.stringify(result))`) and exit non-zero on `status: "halted"`, rather than clone the manifest-mutation machinery. This is lower net complexity for a submit-only flow and is exactly what the subroutines consume.

2. **URL input cannot ride on argv.** Ahrefs passes a single `--manifest <path>`; our inputs are URL lists that, in Blueprint Mode, come from a live `sitemap.xml` and can run to thousands of entries against a 1,000/hour ceiling (`planning/plan.md` F2). Passing them as a `--urls` CSV arg would blow past OS argv limits on real sitemaps. The runner should take `--input <path>` (a newline-delimited or JSON-array file the subroutine writes) plus `--mode direct|sitemap`. The subroutine owns sitemap fetch + host-match validation and writes the validated list to that file; the runner is mode-symmetric except for the `mode` label it echoes into the output contract.

3. **Pacing is proactive here, reactive there.** `ahrefs-rest.ts` only reacts to `429`/`5xx` with a capped `Bun.sleep(Math.min(retryAfter, 5) * 1000)` retry (`.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`). Our brief requires proactive pacing across all three windows from `X-RateLimit-Remaining-Minute/-Hour/-Day` (`planning/plan.md` F2). That is runner-owned batch-loop logic the Ahrefs runner has no analog for, and it needs an explicit "sleep vs HALT" rule (below) so a near-exhausted hour window does not silently park a run for 60 minutes.

Everything else is a faithful clone: a typed REST client that resolves the secret once at construction, a `Halt extends Error` class carrying `{code, status, body}`, body redaction through the shared helper, a `bun:test` suite that swaps `globalThis.fetch`, and a `runOperation`-style exported entrypoint the tests drive directly.

# Recommended Direction

Build five files under `.claude/skills/dev-index-urls/scripts/` + the two subroutines + `SKILL.md` + the API doc, in this dependency order, each modeled on its Ahrefs counterpart.

**Step 1 — `scripts/libraries/monkey-indexer-rest.ts` (the REST client; write first, it has no internal deps).**
Mirror `createAhrefsRestClient`'s construction-time secret resolution: `createMonkeyIndexerRestClient(retries = 2)` calls `resolveSecret("MONKEY_INDEXER_API_KEY", ".env")` once and closes over the key, exactly as `createAhrefsRestClient` calls `resolveSecret("AHREFS_API_KEY", ".env")` (`.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`). Reuse `resolveSecret`, `redact`, `registerSecret` from the shared helper; the missing-key path raises the shared `MISSING_ENV` `SecretHalt` for free (`.claude/skills/_shared/libraries/secret-env/index.ts`). Export:
- `MonkeyIndexerHalt extends Error` with `{ code, status, body }`, `code` in the locked 10-member union (`planning/plan.md` Decision).
- Typed methods `health()` (`GET /`, no auth), `me()` (`GET /me`), `submit(urls: string[])` (`POST /submit`, single when length 1 else batch, caller pre-chunks to <=50), and `submissions(query)` (`GET /submissions`, reference-only, typed but unused by any lifecycle).
- A `request` helper like the Ahrefs one but with a **strict** `{ success, message, data }` envelope parse — no `record.rows ?? record.data ?? record.result` fallback (that loose `toRows` shape is wrong for this API's clean envelope; `planning/plan.md` Workstream C says "explicit envelope parse, no loose fallback"). Malformed JSON or a missing `data` key → `MonkeyIndexerHalt("SERVER_ERROR" | a parse code, status, redactedBody)`.
- Status→halt mapping table inside `request`: `401 → INVALID_API_KEY` (immediate, like Ahrefs' 401/403 branch); `402 → INSUFFICIENT_CREDITS` carrying `data.{submitted, credits_remaining}` for partial-submit surfacing; `405 → METHOD_NOT_ALLOWED`; `422 → INVALID_INPUT`; `429 → RATE_LIMITED` (retry honoring `Retry-After`, then raise); `500 → SERVER_ERROR` (retry with backoff, then raise); `503 → INDEXING_PAUSED` **only when `data.error_code === "indexing_paused"`** else `SERVER_ERROR` (branch on `error_code`, not `message`; `planning/plan.md` F2). Reuse Ahrefs' `shouldRetry`-style predicate but scoped to `{429, 500, 503}`.
- Parse `X-RateLimit-Remaining-Minute/-Hour/-Day` off every response `Headers` into a typed `RateLimitSnapshot`, returned alongside each result so the runner can pace.

**Step 2 — `scripts/run-index-urls.ts` (the credential-boundary process).**
`#!/usr/bin/env bun` shebang + `if (import.meta.main) await main()` guard, mirroring `run-ahrefs.ts`. Export `runIndexUrls({ mode, urls }): Promise<RunnerContract>` so the test file can drive it without a subprocess (the Ahrefs tests import and call `runOperation` directly). `main()` parses `--mode` and `--input`, reads + parses the input file into `urls`, calls `runIndexUrls`, prints `JSON.stringify(result)`, and `process.exit(result.status === "halted" ? 1 : 0)`. Inside `runIndexUrls`:
1. `createMonkeyIndexerRestClient()` (this is the secret call site; the runner is the boundary process).
2. `health()` preflight — on failure return `halt: { code: "HEALTH_PREFLIGHT_FAILED", ... }` **before any credit spend** (distinct from a mid-submit 503).
3. `me()` credit preflight — HALT `INSUFFICIENT_CREDITS` when `data.credits.available < urls.length` (compare `available = balance - reserved`, not `balance`; `planning/plan.md` F2); warn (non-halting) when `data.token.expires_at` is within the run window (30-day no-grace token).
4. Chunk `urls` into <=50 batches; for each batch, **pace then submit**: if the relevant `remaining_minute` from the prior response (or the `me()` snapshot) is below the next batch size, sleep to the minute boundary; if `remaining_hour`/`remaining_day` is exhausted, **HALT `RATE_LIMITED`** rather than sleep an hour/day. Accumulate `submitted`/`rejected`/`invalid_urls`/`tracking_ids`/`credits_remaining` across batches.
5. After all batches, evaluate the **mode-independent all-accepted gate**: any non-empty `rejected` or `invalid_urls`, or any transport halt → `status: "halted"` with `halt.code = "PARTIAL_REJECT"` (or the transport code); else `status: "accepted"`, `halt: null` (`planning/plan.md` Fork 1 + Fork 3).
6. A mid-run `402` flows into `halt.partial_submit = data.{submitted, credits_remaining}` so an already-charged partial is never swallowed.

**Step 3 — `scripts/test/index-urls-runner.test.ts` + `scripts/test/_helpers/mi-rest-mock.ts`.**
Clone the harness from `ahrefs-runner.test.ts`: `beforeEach` sets `process.env.MONKEY_INDEXER_API_KEY` and installs the fetch mock; `afterEach` restores `originalFetch` and `process.env` (`.claude/skills/test-audit-backlink-portfolio/scripts/test/ahrefs-runner.test.ts`). The mock helper exports `installMiFetchMock(requests, route?)` and a `jsonResponse(envelope, { rateLimit?, status? })` that wraps bodies in `{ success, message, data }` and sets the rate-limit headers, mirroring `installAhrefsFetchMock`/`jsonResponse` (`.claude/skills/test-audit-backlink-portfolio/scripts/test/_helpers/ahrefs-rest-mock.ts`). Test matrix (each an assertion, mirroring the Ahrefs file's granularity):
- key resolved once, `Authorization: Bearer` header carries it, error bodies redacted (`<redacted>`).
- `delete process.env.MONKEY_INDEXER_API_KEY` → `createMonkeyIndexerRestClient()` throws `MISSING_ENV`.
- malformed success envelope → halts (strict parse).
- happy path: all accepted → `status: "accepted"`, `halt: null`, `tracking_ids` populated.
- one rejected / one invalid URL → `status: "halted"`, `PARTIAL_REJECT` (all-accepted gate).
- `402` on `me()` preflight → `INSUFFICIENT_CREDITS` HALT before any `/submit` call (assert no submit request recorded).
- `402` mid-submit → `halt.partial_submit` carries `{submitted, credits_remaining}`.
- `429` (Retry-After) / `500` (backoff) / `503` (`error_code: "indexing_paused"`) → retry-then-raise; `503` without that `error_code` → `SERVER_ERROR`.
- `401` / `422` → surfaced immediately with status + redacted body.
- `health()` failure → `HEALTH_PREFLIGHT_FAILED` before any credit spend.
- batching: 120 URLs → 3 submit calls of <=50; cross-batch accumulation of `submitted`.

**Step 4 — subroutines.**
`subroutines/phases/index-from-sitemap.md`: WebFetch the canonical-domain `sitemap.xml`; HALT on missing/unreachable; assert every entry absolute **and** host == canonical domain (HALT on relative or host mismatch — this guard lives here, not in the runner; `planning/plan.md` Operator-Locked #4); write the validated list to the runner input file; dispatch `bun run-index-urls.ts --mode sitemap --input <file>`; parse the JSON contract; write the human accepted/rejected summary; HALT on `status: "halted"`.
`subroutines/phases/whole-skill-default.md`: Direct Mode any-source ingest — write operator-pasted URLs to the input file, dispatch `--mode direct`, same parse + same all-accepted gate (identical exit semantics to Blueprint Mode; `planning/plan.md` Fork 1).

**Step 5 — shape + wiring.**
`SKILL.md` (overview/navigation only; Direct Mode local-planning block; `## Subroutines` catalog with IDs `phases/index-from-sitemap` and `phases/whole-skill-default`; logging + `secret_refs` redaction rules) with dual `tools:`+`allowed-tools:` frontmatter, `context: fork`, `disable-model-invocation: true`, `workspace: development` (mirrors the Ahrefs `SKILL.md` dual-field shape; `planning/plan.md` Doc/Code Tensions). `docs/monkey-indexer-api-v1.md` capturing the full F2 contract. Register `dev-index-urls` in `.claude/docs/reference-index.md`. Add `"test:index-urls-runner": "bun test ./.claude/skills/dev-index-urls/scripts/test/index-urls-runner.test.ts"` and append `&& bun run test:index-urls-runner` into `framework:verify`, mirroring `test:ahrefs-env-runner` at `package.json:47,49`.

Run `bun run skills:scan`, `bun run hooks:typecheck`, and `bun run test:index-urls-runner` green before declaring the leaf execution-ready.

# Risks

- **Runner output channel (highest).** If the runner prints anything other than the single contract JSON to stdout (e.g. a stray `console.log` progress line, like Ahrefs' `ahrefs <op> ok`), the subroutine's parse breaks. Mitigation: all human/progress text goes to `stderr`; stdout carries exactly one `JSON.stringify(result)`. This must be a stated invariant in `SKILL.md` and asserted by a test.
- **Rate-window sleep turning into a stall.** The minute window is safe to sleep on (<=60s); the hour/day windows are not. If the runner sleeps on an exhausted hour window it silently parks the agent for up to an hour. Mitigation: sleep only on the minute window; HALT `RATE_LIMITED` on hour/day exhaustion with the remaining counts in the body.
- **402 mid-batch double-charge.** Credits are spent per accepted URL; a preflight pass does not guarantee a later batch won't 402 if another process drains credits concurrently. The partial-submit surfacing (`halt.partial_submit`) is the only safeguard; it must be tested explicitly, not assumed.
- **Strict envelope parse vs real responses.** Diverging from Ahrefs' permissive `toRows` means any field the live API returns that the doc missed will throw. That is the intended fail-loud behavior, but it raises the bar on `docs/monkey-indexer-api-v1.md` accuracy — the doc is now load-bearing for the parser, so the F2 contract must be transcribed exactly.
- **`skills:scan` shape gotchas.** Plural `subroutines` field, ID surjection (every catalog ID maps to a file and vice versa), and leaf-static checks (no `Agent`/`Task` in subroutines) are scan-enforced (`planning/plan.md` F3). A subroutine that references the runner via `Bash` is fine; one that implies spawning is not.
- **`bun test` path resolution in `test:index-urls-runner`.** The script must point at the exact test file path; a glob or wrong relative root yields a green "0 tests" run that hides a broken suite. Mirror the literal-path form of `test:ahrefs-env-runner` (`package.json:47`).
- **Token 30-day expiry.** A key valid at preflight can expire mid-run on the boundary; the warn-window check is best-effort, and a `401` mid-run is still the real backstop (surfaced immediately).

# Simpler Alternative

**Drop proactive pacing; react to `429` only, exactly like Ahrefs.** The runner would submit batches back-to-back and lean entirely on the `429 → RATE_LIMITED` retry-with-`Retry-After` path that the REST client already needs (`.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`). This deletes the batch-loop pacing logic, the `RateLimitSnapshot` plumbing, and the "sleep vs HALT" decision entirely — the smallest runner that still satisfies the all-accepted gate and the error contract. The tradeoff: on a large sitemap run the API does the throttling via repeated `429`s, so a run that could pace smoothly instead thrashes (submit → 429 → wait → retry), and the proactive "HALT before exhausting the hour window" safety net is gone — a big run can burn its hour budget and stall on serial retries. Given the brief explicitly calls out proactive three-window pacing (`planning/plan.md` F2), I recommend against this as the final shape, but it is the right fallback if pacing proves hard to test deterministically (the mock would need to decrement rate-limit headers across calls). A middle path: ship reactive-only first to get the gate + error contract proven, then layer pacing as a second, independently tested increment.

# Checklist

### Workstream C1 — REST client (`scripts/libraries/monkey-indexer-rest.ts`)
- [ ] `createMonkeyIndexerRestClient(retries = 2)` resolves `MONKEY_INDEXER_API_KEY` via shared `resolveSecret` once at construction; key never re-read, never logged.
- [ ] `MonkeyIndexerHalt extends Error { code, status, body }`; `code` ∈ locked 10-member union; no `HOST_MISMATCH` member (subroutine-owned).
- [ ] Methods: `health()`, `me()`, `submit(urls)` (single vs batch by length, caller pre-chunks <=50), `submissions(query)` (typed, reference-only).
- [ ] Strict `{ success, message, data }` envelope parse; no `rows ?? data ?? result` fallback; malformed JSON / missing `data` → halt with redacted body.
- [ ] Status→halt map: 401→`INVALID_API_KEY`, 402→`INSUFFICIENT_CREDITS`(+partial fields), 405→`METHOD_NOT_ALLOWED`, 422→`INVALID_INPUT`, 429→`RATE_LIMITED`(Retry-After), 500→`SERVER_ERROR`(backoff), 503→`INDEXING_PAUSED` iff `data.error_code === "indexing_paused"` else `SERVER_ERROR`.
- [ ] Retry predicate scoped to {429,500,503}; retries bounded; final attempt raises the last halt.
- [ ] Every response body passed through `redact` before it enters a halt or a log.
- [ ] `RateLimitSnapshot` parsed from `X-RateLimit-Remaining-Minute/-Hour/-Day` on every call.

### Workstream C2 — Runner (`scripts/run-index-urls.ts`)
- [ ] Shebang + `import.meta.main` guard; `main()` parses `--mode` and `--input`, reads/parses input file.
- [ ] Exported `runIndexUrls({ mode, urls })` callable directly from tests.
- [ ] Order: `health()` preflight (abort pre-spend on fail) → `me()` credit preflight on `credits.available` (+token-expiry warn) → paced <=50 batch submit loop → all-accepted gate.
- [ ] Pacing: sleep only on minute-window near-exhaustion; HALT `RATE_LIMITED` on hour/day exhaustion.
- [ ] Cross-batch accumulation of submitted/rejected/invalid/tracking_ids/credits_remaining; mid-run 402 → `halt.partial_submit`.
- [ ] Emits exactly one `JSON.stringify(contract)` on stdout; all progress to stderr; exit 1 on `halted`, 0 on `accepted`.
- [ ] Output object matches the locked contract keys verbatim incl. always-present `halt` (`null` on success).

### Workstream C3 — Tests (`scripts/test/`)
- [ ] `_helpers/mi-rest-mock.ts`: `installMiFetchMock`, `jsonResponse(envelope, {rateLimit, status})`, `RecordedRequest`.
- [ ] All matrix cases from Recommended Direction Step 3 present and green.
- [ ] `delete process.env.MONKEY_INDEXER_API_KEY → MISSING_ENV` case.
- [ ] redaction case asserts no raw key/body leaks.
- [ ] health-preflight-abort case asserts zero `/submit` requests recorded.

### Workstream B/D/E — doc, subroutines, shape, wiring
- [ ] `docs/monkey-indexer-api-v1.md` transcribes the full F2 contract (now load-bearing for the strict parser).
- [ ] `subroutines/phases/index-from-sitemap.md`: sitemap fetch + absolute + host-match guard (HALT on relative/wrong-host) → input file → runner → parse → HALT on halted.
- [ ] `subroutines/phases/whole-skill-default.md`: Direct Mode ingest, identical gate + exit semantics.
- [ ] `SKILL.md`: overview/navigation only; dual `tools:`+`allowed-tools:`; `context: fork`; `disable-model-invocation: true`; `workspace: development`; stdout-contract invariant documented.
- [ ] Register `dev-index-urls` in `.claude/docs/reference-index.md`.
- [ ] Add `test:index-urls-runner` (literal path) + append into `framework:verify` (`package.json:47,49`); no `verification-gates.json`.
- [ ] Green: `skills:scan`, `hooks:typecheck`, `test:index-urls-runner`.

### Preservation
- [ ] No edit to `validate-handoff-schema.ts`, any blueprint markdown, or dev-build-astro (leaf 02).
- [ ] No `Agent`/`Task` spawn from any subroutine.
- [ ] No committed `.env`/`.env.example`; no secret value in any file.

## Rebuttal Addendum

This answers Codex's independent implementation position only; Codex's own rebuttal addendum is still pending and was not read. Written against the same approved `planning/plan.md` and the same live Ahrefs precedent.

The convergence is broad and — because both files were written without reading each other — it is real signal, not authorship overlap. We independently landed on the same execution shape: the Ahrefs three-file boundary cloned exactly (`run-ahrefs.ts`, `ahrefs-rest.ts`, `ahrefs-runner.test.ts`, `ahrefs-rest-mock.ts`), a **strict** `{success, message, data}` envelope parse with no `rows ?? data ?? result` fallback, the shared `resolveSecret`/`MISSING_ENV` boundary resolved inside `createMonkeyIndexerRestClient()` (`.claude/skills/_shared/libraries/secret-env/index.ts`), host validation owned solely by `phases/index-from-sitemap` with a host-check-free runner union, `test:index-urls-runner` wired unconditionally into `framework:verify` next to `test:ahrefs-env-runner` (`package.json`), and the same recognition that the stale "blocked at `P-draft`" line in `implementation/plan.md` is synthesis cleanup, not a real block (lifecycle is `I-draft`; `issues/.scripts/lifecycle.ts`). Most notably we both rejected the Ahrefs manifest-mutation I/O and independently chose to **emit the result JSON on stdout** and **feed URLs through a file, not argv** — the two execution-level mismatches I flagged are the same two Codex's file-based request boundary solves. That is the strongest possible evidence those two calls are correct.

Three points sharpen Codex's position where its wording leaves the implementer a gap.

1. **Runner input shape — adopt Codex's single bundled request file, but keep my exported `runIndexUrls({mode, urls})` entrypoint.** This is the one place our two file-based boundaries differ in form. Codex passes **one** request-JSON path holding `{ "mode": "direct" | "sitemap", "urls": string[] }` and parses it once; my position split it into `--input <list-file>` plus a separate `--mode` flag. On the substance that matters — staying off argv so a thousand-URL sitemap does not blow the OS arg limit — they are identical. On form, Codex's bundled object is the cleaner boundary: `mode` and `urls` travel together as one typed parse, so a subroutine cannot dispatch the sitemap list under the direct label or vice versa, whereas my two-flag form lets the mode flag drift from the file's contents. I concede the bundled request file. The one thing my form had that must survive the merge is the **exported function the tests drive directly**: `run-ahrefs.ts` exposes `runOperation(...)` and its suite calls it without spawning a subprocess (`.claude/skills/test-audit-backlink-portfolio/scripts/test/ahrefs-runner.test.ts`). So the settled shape is Codex's request file parsed by `main()` into a call to an exported `runIndexUrls({ mode, urls })`; the file is `main()`'s parse source, not the test's only door. With that, the fork dissolves entirely.

2. **Pacing — Codex under-specifies the one rule that keeps a large run from stalling.** Codex's Recommended Direction step 5 says the runner should "pace against minute/hour/day remaining headers," and its checklist repeats "pace against the three windows," but neither states what happens when a window is *exhausted*. That gap is the whole risk. The minute window is safe to sleep on (≤60s); the hour and day windows are not — a runner that sleeps on an exhausted hour window silently parks the agent for up to an hour, and one that ignores it thrashes submit→429→wait. The brief's proactive three-window requirement is only safe with an explicit **sleep-vs-HALT** rule: sleep to the minute boundary on minute-window near-exhaustion, and **HALT `RATE_LIMITED`** (with the remaining hour/day counts in the body) on hour/day exhaustion rather than sleep (`planning/plan.md` F2). This is not a disagreement with Codex — it is the missing half of a step Codex already endorses, and it must be pinned before coding or it gets decided by accident.

3. **402 mid-submit and the two "simpler alternatives" are already aligned — no fork.** Both files surface the `402` partial-submit shape rather than swallow it; the field names are not open, F2 pins them as `data{submitted, credits_remaining}` flowing into `halt.partial_submit` (`planning/plan.md` F2), so there is nothing to defer to coding there. And the two Simpler Alternatives are complementary, not competing: Codex's (type `/submissions` in the client but expose no runner polling op) is already the planning-locked posture for that endpoint, while mine (ship reactive-429-only pacing first, layer proactive pacing as a second tested increment) is a fallback sequencing for point 2 — both can hold without contradiction.

Net: no fork blocks synthesis. Once the input shape resolves to Codex's single request file carrying the exported-function testability (point 1) and the sleep-vs-HALT pacing rule is stated explicitly (point 2), the two positions are one execution contract. Synthesis can proceed after Codex writes its rebuttal addendum.

## Addendum Log

- 2026-06-25: Claude independent implementation position. Inherited the approved planning decisions without re-litigating them; grounded the execution shape in the live Ahrefs precedent (`run-ahrefs.ts`, `ahrefs-rest.ts`, `ahrefs-runner.test.ts`, `ahrefs-rest-mock.ts`) and the shared `secret-env` helper. Pinned three execution-level contracts the planning brief left to coding: (1) stdout JSON output contract instead of the Ahrefs manifest-file shape, (2) `--input <file>` + `--mode` instead of argv URL lists, (3) proactive three-window pacing with a minute-sleep / hour-day-HALT rule. Named reactive-only pacing as the simpler fallback. Rebuttal addendum left pending.
- 2026-06-25: Rebuttal addendum written against Codex's independent implementation position (Codex's own rebuttal not read). Recorded the broad independent convergence (Ahrefs three-file clone, strict envelope parse, shared `MISSING_ENV` in the client factory, subroutine-owned host check, unconditional `framework:verify` wiring, stale-brief cleanup) — including that both files independently chose stdout-JSON output and file-based URL input. Conceded Codex's single bundled request-JSON `{mode, urls}` over my `--input`+`--mode` two-flag form, on the condition the exported `runIndexUrls({mode, urls})` test entrypoint survives (file is `main()`'s parse source, not the test's only door). Sharpened the one real gap in Codex's position: its three-window pacing omits the sleep-vs-HALT rule (sleep on minute-window, HALT `RATE_LIMITED` on hour/day exhaustion), which must be pinned before coding. Confirmed 402 partial-submit and both simpler alternatives are already aligned. No fork remains. Codex's rebuttal addendum is still pending, so the leaf stays `I-draft`.
