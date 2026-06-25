# Implementation Brief

Parent seed: `issues/open/implement-seo-indexing.md`
Series: `issues/open/url-indexing-phase/`
Phase: `01-foundations`
Issue root: `issues/open/url-indexing-phase/01-foundations/01p-index-urls-skill/`

Status: Synthesized — awaiting operator approval to execute.

## Inherited Intent Snapshot

**Requested change.** Create the `dev-index-urls` skill (Bun runner + typed REST library + mocked Bun test) backed by Monkey Indexer API v1, with a Direct Mode any-source path and a blueprint-pinned `phases/index-from-sitemap` subroutine, env-name-only credential binding (`MONKEY_INDEXER_API_KEY`).

**Execution outcome sought.** A skill that passes `bun run skills:scan`, runs in Direct Mode, exposes the guarded sitemap subroutine, and submits URLs with an all-accepted gate through a redacted credential boundary, emitting one stable typed JSON contract both subroutines parse and HALT from.

**Why this implementation matters now.** It is the dependency barrier for all three blueprint-wiring leaves; nothing downstream can be wired until the skill exists and passes the skill-shape scan.

**Constraints and exclusions.** No blueprint edits; no `validate-handoff-schema.ts` edit; no dev-build-astro edit (leaf 02 owns sitemap `site` config); no committed `.env`/`.env.example`; no secret value in any framework file; no `/submissions` polling wired into a lifecycle (reference-documented only).

**Complexity posture.** Prefer the lowest net complexity change that satisfies the issue. Clone the Ahrefs credentialed-API-leaf shape rather than inventing one; reuse the shared `secret-env` helper rather than adding a parallel credential path.

**Execution trigger.** Operator approval of this synthesized implementation plan.

## Implementation Scope

New skill folder only — `.claude/skills/dev-index-urls/`:

- `SKILL.md` — overview/navigation entrypoint (startup/handoff rules, Direct Mode local-planning block, `## Subroutines` catalog, logging + `secret_refs` redaction rules, stdout-contract invariant).
- `docs/monkey-indexer-api-v1.md` — the v1 API reference doc (load-bearing for the strict envelope parser).
- `scripts/libraries/monkey-indexer-rest.ts` — typed REST client (`/`, `/me`, `/submit`, `/submissions`).
- `scripts/run-index-urls.ts` — the executable credential-boundary process.
- `scripts/test/index-urls-runner.test.ts` + `scripts/test/_helpers/mi-rest-mock.ts` — mocked Bun tests.
- `subroutines/phases/index-from-sitemap.md` — blueprint-pinned sitemap procedure (owns host validation).
- `subroutines/phases/whole-skill-default.md` — Direct Mode any-source URL ingest.
- `package.json` — add `test:index-urls-runner`, wire into `framework:verify` unconditionally.
- `.claude/docs/reference-index.md` — register `dev-index-urls`.

Out of scope: any blueprint markdown edit; `validate-handoff-schema.ts`; the dev-build-astro `site` config (leaf 02); a `verification-gates.json` for this leaf.

## Non-Goals

- No committed `.env`/`.env.example`; no secret value in any framework file.
- No `GET /submissions` polling wired into any lifecycle (typed in the client, reference-only).
- No parallel credential pattern; bind by env-name only via the shared `secret-env` helper.
- No blueprint phase, handoff, or Phase Contract row (phase-02 leaves own those).
- No runner-level host validation (subroutine-owned).

## Deliverables

1. `dev-index-urls` skill passing `bun run skills:scan`.
2. `docs/monkey-indexer-api-v1.md` capturing the full v1 contract.
3. The Bun runner + typed REST library + mocked test (the executable credential boundary).
4. Direct Mode any-source path + blueprint `phases/index-from-sitemap` subroutine with absolute + host-match guards.
5. Env-name-only credential binding with log redaction.
6. `test:index-urls-runner` wired into `framework:verify`; `dev-index-urls` registered in `.claude/docs/reference-index.md`.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The Ahrefs trio is the template; depart from it only where a submit flow genuinely differs (output channel, input channel, proactive pacing) and state each departure explicitly.

## Inherited Planning Decisions (settled, not re-opened)

From the approved `planning/plan.md` synthesis:

- **Shape.** Faithful clone of the Ahrefs credentialed-API-leaf trio: typed REST library + Bun runner + mocked Bun test + mock helper.
- **Gate (Fork 1).** Mode-independent all-accepted gate: a run passes only when `rejected` and `invalid_urls` are both empty and no transport halt occurred; any reject/invalid/error HALTs, identical in Direct and Blueprint modes.
- **Verification (Fork 2).** No `verification-gates.json`; add `test:index-urls-runner` and wire it into `framework:verify` unconditionally, mirroring `test:ahrefs-env-runner` (`package.json:49`).
- **Output contract (Fork 3).** One typed JSON result with an always-present `halt` key (`null` on success), a discriminated union keyed on `status`.
- **Host validation.** Subroutine-owned only; the runner halt union is host-check-free (10 codes).
- **Secret.** Resolves inside `createMonkeyIndexerRestClient()` via the shared `.claude/skills/_shared/libraries/secret-env/index.ts` (`resolveSecret`/`registerSecret`/`redact`), raising the shared `MISSING_ENV` halt; no skill-local helper, no `missing_secret_env` code.
- **Frontmatter.** Dual `tools:` + `allowed-tools:`, plus `context: fork`, `disable-model-invocation: true`, `workspace: development`.

## Implementation Decisions (resolved this synthesis)

The two consultant files converged on the structural shape — including, written blind to each other, the two execution-level departures from the Ahrefs template (stdout JSON output, file-based URL input). The four implementation-level points are resolved as follows; none requires operator input.

- **D1 — Runner input is one bundled request JSON file; tests drive an exported function.** `main()` reads a single `--request <path>` file holding `{ "mode": "direct" | "sitemap", "urls": string[] }`, parses it once, and calls the exported `runIndexUrls({ mode, urls })`. Codex's single bundled object is adopted over Claude's separate `--input` + `--mode` flags because `mode` and `urls` travel together as one typed parse — a subroutine cannot dispatch a sitemap list under the `direct` label or vice versa — and it keeps URL lists off argv (a thousand-URL sitemap would blow the OS arg limit). Claude's exported-entrypoint requirement is kept: the request file is `main()`'s parse source, not the test's only door, so `bun:test` calls `runIndexUrls({ mode, urls })` directly without spawning a subprocess (mirroring `runOperation` in `run-ahrefs.ts`).
- **D2 — Stdout carries exactly one result JSON; everything else is stderr.** The runner emits one `console.log(JSON.stringify(result))` on stdout, sends all progress/warnings to stderr, and exits `1` on `status: "halted"` / `0` on `"accepted"`. This is the deliberate departure from Ahrefs' `console.log("ahrefs <op> ok")`, because the subroutines parse the typed object and HALT from it rather than from manifest side effects. The single-line stdout invariant is documented in `SKILL.md` and asserted by a test.
- **D3 — Proactive three-window pacing with an explicit sleep-vs-HALT rule.** The runner paces `<=50` batches against `X-RateLimit-Remaining-Minute/-Hour/-Day`: it sleeps to the minute boundary only on minute-window near-exhaustion, and HALTs `RATE_LIMITED` (carrying the remaining hour/day counts in the body) on hour/day exhaustion rather than sleeping for up to an hour. Reactive-429-only is explicitly **not** the shipped shape — the planning brief requires proactive pacing (F2); reactive-only remains a documented fallback only if the rate-limit mock proves undeterministic, never the default.
- **D4 — Malformed envelopes map to `SERVER_ERROR`; no new parse halt code.** Strict `{ success, message, data }` parsing with no `rows ?? data ?? result` fallback; malformed JSON or a missing `data` key raises `MonkeyIndexerHalt("SERVER_ERROR", status, redactedBody)`. Claude's independent position had floated a parse-specific code; Codex's objection holds — the planning brief locked the 10-member union and promised downstream leaves no eleventh discriminant. The behavior that matters is fail-loud strict parsing, not a new code.

## Runner Output Contract (locked)

```jsonc
{
  "status": "accepted" | "halted",
  "mode": "direct" | "sitemap",
  "input": { "url_count": 0, "batches": 0 },
  "submitted": [],          // accepted URLs
  "rejected": [],
  "invalid_urls": [],
  "tracking_ids": [],       // ULIDs from data.tracking_ids
  "credits_remaining": 0,   // from data.credits_remaining / data.credits.available
  "rate_limit": { "remaining_minute": 0, "remaining_hour": 0, "remaining_day": 0 },
  "secret_refs": ["MONKEY_INDEXER_API_KEY"],
  "halt": null              // or { code, message, status, request, response_body, partial_submit? }
}
```

Runner halt union (host-check-free, 10 codes):

`MonkeyIndexerHalt.code ∈ { MISSING_ENV, HEALTH_PREFLIGHT_FAILED, INSUFFICIENT_CREDITS, INVALID_API_KEY, PARTIAL_REJECT, INVALID_INPUT, METHOD_NOT_ALLOWED, RATE_LIMITED, SERVER_ERROR, INDEXING_PAUSED }`

Status→halt map inside the REST client `request` helper: `401 → INVALID_API_KEY` (immediate); `402 → INSUFFICIENT_CREDITS` (carrying `data.{submitted, credits_remaining}` into `halt.partial_submit`); `405 → METHOD_NOT_ALLOWED`; `422 → INVALID_INPUT`; `429 → RATE_LIMITED` (retry honoring `Retry-After`, then raise); `500 → SERVER_ERROR` (retry with backoff, then raise); `503 → INDEXING_PAUSED` **only when `data.error_code === "indexing_paused"`** else `SERVER_ERROR`. Retry predicate scoped to `{429, 500, 503}`.

## Risks

1. **Runner output channel (highest).** Any stray stdout write other than the single contract JSON breaks the subroutine parse. Mitigation (D2): all human/progress text to stderr; stdout carries exactly one `JSON.stringify(result)`; documented in `SKILL.md` and asserted by a test.
2. **Rate-window sleep turning into a stall.** Sleeping on an exhausted hour/day window silently parks the agent for up to an hour. Mitigation (D3): sleep only on the minute window; HALT `RATE_LIMITED` on hour/day exhaustion with the remaining counts in the body; tested with decrementing mocked rate-limit snapshots.
3. **402 mid-batch double-charge.** Credits are spent per accepted URL; a preflight pass does not guarantee a later batch won't 402 if another process drains credits concurrently. The `halt.partial_submit` surfacing is the only safeguard and must be tested explicitly.
4. **Strict envelope parse vs real responses.** Diverging from Ahrefs' permissive `toRows` means any field the live API returns that the doc missed will throw (intended fail-loud, D4). The doc is now load-bearing for the parser, so the F2 contract must be transcribed exactly.
5. **`skills:scan` shape gotchas.** Plural `subroutines` field, ID surjection (every catalog ID maps to a file and vice versa), and leaf-static checks (no `Agent`/`Task` in subroutines) are scan-enforced.
6. **`bun test` path resolution.** `test:index-urls-runner` must point at the exact test file path; a glob or wrong relative root yields a green "0 tests" run. Mirror the literal-path form of `test:ahrefs-env-runner` (`package.json:47`).
7. **Token 30-day expiry.** A key valid at preflight can expire mid-run on the boundary; the `me()` `token.expires_at` warn-window check is best-effort, and a mid-run `401` is the real backstop (surfaced immediately).

## Ordered Execution Structure

Build in dependency order, each file modeled on its Ahrefs counterpart.

### Step 1 — `scripts/libraries/monkey-indexer-rest.ts` (REST client; no internal deps, write first)
- `createMonkeyIndexerRestClient(retries = 2)` calls `resolveSecret("MONKEY_INDEXER_API_KEY", ".env")` once at construction and closes over the key (mirrors `createAhrefsRestClient`); the missing-key path raises the shared `MISSING_ENV` `SecretHalt` for free. Reuse `resolveSecret`/`registerSecret`/`redact` from `.claude/skills/_shared/libraries/secret-env/index.ts`.
- Export `MonkeyIndexerHalt extends Error` with `{ code, status, body }`, `code` in the locked 10-member union.
- Methods: `health()` (`GET /`, no auth), `me()` (`GET /me`), `submit(urls: string[])` (`POST /submit`, single when length 1 else batch; caller pre-chunks `<=50`), `submissions(query)` (`GET /submissions`, typed, reference-only).
- Strict `{ success, message, data }` envelope parse; no `rows ?? data ?? result` fallback; malformed JSON / missing `data` → `MonkeyIndexerHalt("SERVER_ERROR", status, redactedBody)` (D4).
- Status→halt map per the contract above; retry predicate scoped to `{429, 500, 503}`, bounded, final attempt raises the last halt.
- Every response body passes through `redact` before entering a halt or a log.
- Parse `X-RateLimit-Remaining-Minute/-Hour/-Day` off every response into a typed `RateLimitSnapshot`, returned alongside each result so the runner can pace.

### Step 2 — `scripts/run-index-urls.ts` (the credential-boundary process)
- `#!/usr/bin/env bun` shebang + `if (import.meta.main) await main()` guard.
- `main()` parses `--request <path>`, reads + parses the request JSON `{ mode, urls }`, calls the exported `runIndexUrls`, prints `JSON.stringify(result)` on stdout, exits `result.status === "halted" ? 1 : 0` (D1, D2).
- Export `runIndexUrls({ mode, urls }): Promise<RunnerContract>` for direct `bun:test` coverage.
- Inside `runIndexUrls`:
  1. `createMonkeyIndexerRestClient()` (the secret call site; the runner is the boundary process).
  2. `health()` preflight — on failure return `halt: { code: "HEALTH_PREFLIGHT_FAILED", ... }` **before any credit spend** (distinct from a mid-submit 503).
  3. `me()` credit preflight — HALT `INSUFFICIENT_CREDITS` when `data.credits.available < urls.length` (compare `available = balance - reserved`, not `balance`); non-halting warn when `data.token.expires_at` is within the run window.
  4. Chunk `urls` into `<=50` batches; for each batch **pace then submit** per D3: sleep to the minute boundary on minute-window near-exhaustion; HALT `RATE_LIMITED` on hour/day exhaustion. Accumulate `submitted`/`rejected`/`invalid_urls`/`tracking_ids`/`credits_remaining` across batches.
  5. Mode-independent all-accepted gate: any non-empty `rejected`/`invalid_urls` or any transport halt → `status: "halted"` with `halt.code = "PARTIAL_REJECT"` (or the transport code); else `status: "accepted"`, `halt: null`.
  6. A mid-run `402` flows into `halt.partial_submit = data.{submitted, credits_remaining}`.
- Progress/warnings to stderr only (D2).

### Step 3 — `scripts/test/index-urls-runner.test.ts` + `scripts/test/_helpers/mi-rest-mock.ts`
- Clone the harness from `ahrefs-runner.test.ts`: `beforeEach` sets `process.env.MONKEY_INDEXER_API_KEY` and installs the fetch mock; `afterEach` restores `originalFetch` and `process.env`.
- Mock helper exports `installMiFetchMock(requests, route?)` and `jsonResponse(envelope, { rateLimit?, status? })` wrapping bodies in `{ success, message, data }` and setting rate-limit headers (mirrors `installAhrefsFetchMock`/`jsonResponse`).
- Test matrix (each an assertion):
  - key resolved once, `Authorization: Bearer` carries it, error bodies redacted (`<redacted>`).
  - `delete process.env.MONKEY_INDEXER_API_KEY` → `createMonkeyIndexerRestClient()` throws `MISSING_ENV`.
  - malformed success envelope → `SERVER_ERROR` halt (strict parse, D4).
  - happy path: all accepted → `status: "accepted"`, `halt: null`, `tracking_ids` populated.
  - one rejected / one invalid URL → `status: "halted"`, `PARTIAL_REJECT` (all-accepted gate).
  - `402` on `me()` preflight → `INSUFFICIENT_CREDITS` before any `/submit` (assert zero submit requests recorded).
  - `402` mid-submit → `halt.partial_submit` carries `{ submitted, credits_remaining }`.
  - `429` (Retry-After) / `500` (backoff) / `503` (`error_code: "indexing_paused"`) → retry-then-raise; `503` without that `error_code` → `SERVER_ERROR`.
  - `401` / `422` → surfaced immediately with status + redacted body.
  - `health()` failure → `HEALTH_PREFLIGHT_FAILED` before any credit spend (assert zero `/submit` requests).
  - pacing: hour/day window exhausted in a mocked snapshot → `RATE_LIMITED` HALT (not an hour sleep); minute-window near-exhaustion → minute sleep then proceed.
  - batching: 120 URLs → 3 submit calls of `<=50`; cross-batch accumulation of `submitted`.
  - stdout: a full run prints exactly one parseable JSON object (single-line stdout invariant, D2).

### Step 4 — subroutines
- `subroutines/phases/index-from-sitemap.md`: WebFetch the canonical-domain `sitemap.xml`; HALT on missing/unreachable; assert every entry absolute **and** host == canonical domain (HALT on relative or host mismatch — this guard lives here, not in the runner); write the validated list into the request JSON `{ mode: "sitemap", urls }`; dispatch `bun run-index-urls.ts --request <file>`; parse the JSON contract; write the human accepted/rejected summary; HALT on `status: "halted"`.
- `subroutines/phases/whole-skill-default.md`: Direct Mode any-source ingest — write operator-pasted URLs into the request JSON `{ mode: "direct", urls }`; dispatch the runner; same parse + same all-accepted gate (identical exit semantics to Blueprint Mode).

### Step 5 — shape + wiring
- `SKILL.md`: overview/navigation only; Direct Mode local-planning block; `## Subroutines` catalog with IDs `phases/index-from-sitemap` and `phases/whole-skill-default`; logging + `secret_refs` redaction rules; the single-line stdout-contract invariant documented. Frontmatter: dual `tools:` + `allowed-tools: [Read, Write, Glob, Grep, Bash, WebFetch]`, `context: fork`, `disable-model-invocation: true`, `workspace: development`, `argument-hint`.
- `docs/monkey-indexer-api-v1.md`: transcribe the full F2 contract (load-bearing for the strict parser).
- Register `dev-index-urls` in `.claude/docs/reference-index.md`.
- Add `"test:index-urls-runner": "bun test ./.claude/skills/dev-index-urls/scripts/test/index-urls-runner.test.ts"` (literal path) and append `&& bun run test:index-urls-runner` into `framework:verify`, mirroring `test:ahrefs-env-runner` at `package.json:47,49`. No `verification-gates.json`.

### Step 6 — verify green
- `bun run skills:scan`, `bun run hooks:typecheck`, and `bun run test:index-urls-runner` all green before declaring the leaf execution-ready.

## Review Addendum

- [x] QA confirmed `bun run skills:scan` passes and reports `dev-index-urls: COMPLIANT`.
- [x] QA confirmed `bun run hooks:typecheck` passes.
- [x] QA confirmed the runner prints one parseable JSON object on stdout in the tested `main()` path, with warnings routed to stderr.
- [x] QA confirmed package wiring includes `test:index-urls-runner` and unconditional `framework:verify` execution.
- [x] Medium: non-OK `500` responses with malformed/non-envelope bodies do not retry before halting. Fixed by retrying retryable status codes before strict non-OK envelope parsing, then raising the final redacted `SERVER_ERROR`; added explicit `500`, `401`, `422`, and non-indexing-paused `503` coverage. Verified with `bun run test:index-urls-runner` (18 tests) and a targeted new-file TypeScript check.

## Regression Checklist

- [x] `bun run skills:scan` green (catalog presence, plural `subroutines`, ID surjection, leaf-static checks).
- [x] `bun run hooks:typecheck` green for all new `.ts`.
- [x] `bun run test:index-urls-runner` green; full matrix present.
- [x] `bun run framework:verify` green with `test:index-urls-runner` wired in unconditionally.
- [x] Runner stdout is exactly one parseable JSON object; all progress on stderr.
- [x] No edit to `validate-handoff-schema.ts`, any blueprint markdown, or dev-build-astro (leaf 02).
- [x] No `Agent`/`Task` spawn from any subroutine.
- [x] No committed `.env`/`.env.example`; no secret value in any file; logs emit `secret_refs` only.

## Rollout Notes

Operator must expose `MONKEY_INDEXER_API_KEY` in `process.env` (local `.env` auto-loaded by Bun) before any live submit. The mocked test suite needs no live key. `/submissions` is typed in the client but wired into no lifecycle; leave it reference-only.

## Done Means

The `dev-index-urls` skill exists, passes the skill-shape scan, works in Direct Mode, exposes the guarded `phases/index-from-sitemap` subroutine, faithfully documents the Monkey Indexer v1 API, and submits URLs through a redacted Bun credential boundary with all-accepted gate semantics — emitting one stable typed JSON contract on stdout — ready for leaf-02 and the three phase-02 wiring leaves to reference. `test:index-urls-runner` is green and wired into `framework:verify`.

## Grounding Anchors

- `.claude/workflow/skill-shape-contract.md`
- `.claude/docs/secret-env-operator-setup.md`
- `.claude/docs/reference-index.md`
- `.claude/skills/test-audit-backlink-portfolio/SKILL.md`
- `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts`
- `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`
- `.claude/skills/test-audit-backlink-portfolio/scripts/test/ahrefs-runner.test.ts`
- `.claude/skills/test-audit-backlink-portfolio/scripts/test/_helpers/ahrefs-rest-mock.ts`
- `.claude/skills/_shared/libraries/secret-env/index.ts`
- `package.json`

## Doc/Code Tensions

- **Stale "blocked at `P-draft`" status (resolved).** The pre-approval scaffold carried `Status: Blocked / Blocked by: Planning phase not yet approved`; lifecycle was already `I-draft`. Both consultants flagged it as synthesis cleanup, not a real block. This rewrite removes it.
- **Operator-locked "read secret inside the runner" vs factory call site.** The secret resolves inside `createMonkeyIndexerRestClient()` (the factory invoked by the runner), consistent with the Ahrefs precedent and the planning Doc/Code Tension; the runner remains the only caller and the credential-boundary process, so the "read inside the runner" intent holds.
- None newly observed during the implementation synthesis pass.

## Addendum Log

- 2026-06-25: Review Addendum fix. Reordered REST-client retry handling so malformed/non-envelope retryable `500` responses consume the bounded retry attempts before final `SERVER_ERROR`; added explicit mocked coverage for malformed `500`, non-indexing-paused `503`, immediate `401`, and immediate `422`. Verified `bun run test:index-urls-runner` (18 tests) and targeted new-file TypeScript check.
- 2026-06-25: QA reviewer pass. Confirmed targeted runner tests, skill scan, hook typecheck, package wiring, reference-index registration, stdout contract, host-validation placement, and secret-env usage. Left the runner-test matrix checklist open because `500`, `401`, and `422` cases from the locked matrix are not covered, and a malformed/non-envelope `500` halts before retry.
- 2026-06-25: Implementation scaffold seeded during series materialization; blocked pending planning approval.
- 2026-06-25: Implementation synthesis. Both consultant files held substantive independent positions plus owned rebuttal addendums; judged with no authorship privilege. Recorded the broad blind convergence (Ahrefs three-file clone, strict envelope parse, shared `MISSING_ENV` in the client factory, subroutine-owned host check, unconditional `framework:verify` wiring) and the two execution-level departures both files chose independently (stdout JSON output, file-based URL input). Resolved four implementation-level points: D1 adopted Codex's single bundled request JSON `{mode, urls}` while keeping Claude's exported `runIndexUrls({mode, urls})` test entrypoint; D2 locked the single-line stdout JSON contract; D3 pinned proactive three-window pacing with the explicit sleep-vs-HALT rule (minute sleep, hour/day HALT) and demoted reactive-only to a documented fallback; D4 mapped malformed envelopes to `SERVER_ERROR` with no new parse code outside the locked 10-member union. Rewrote the brief into an ordered execution contract. No fork remains for the operator. Leaf advances to `I-synth` pending operator approval to execute.
