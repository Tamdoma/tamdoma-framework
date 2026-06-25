# Planning Brief

Parent seed: `issues/open/implement-seo-indexing.md`
Series: `issues/open/url-indexing-phase/`
Phase: `01-foundations`
Issue root: `issues/open/url-indexing-phase/01-foundations/01p-index-urls-skill/`

## User Intent Snapshot

**Requested change.** Create one general, reusable `dev-index-urls` skill in the `development` workspace, backed by the Monkey Indexer API v1 (`https://monkeyindexer.com/api/v1`), usable two ways: directly with operator-pasted URLs (any source) and from a blueprint via a pinned `phases/index-from-sitemap` subroutine that pulls URLs from a live site's `sitemap.xml`.

**Outcome sought.** A framework skill that submits URLs to Monkey Indexer with *submit + verify acceptance* (records accepted vs rejected vs invalid, reports them), binds its credential by env-var name only (`MONKEY_INDEXER_API_KEY`), and follows the framework's credentialed-leaf convention so blueprint phases can hard-gate on it.

**Why this matters now.** No indexer capability exists anywhere in the framework. This leaf is the dependency barrier for all three blueprint-wiring leaves; nothing downstream can be wired until the skill exists and passes the skill-shape scan.

**Constraints and exclusions.** No blueprint edits in this leaf. No committed `.env.example` and no secret value in any framework file. No long-poll indexing-status tracking wired into any lifecycle (the `GET /submissions` endpoint is reference-documented only). No edit to `validate-handoff-schema.ts`.

**Decision trigger.** Operator approval of this planning brief moves the leaf toward an implementation plan; the skill is "done" for planning when its shape, executable boundary, credential binding, gate semantics, and the full API contract are fixed.

## Operator-Locked Decisions (from the planning grill, 2026-06-25)

1. **Executable boundary = Bun runner + REST library + mocked test**, mirroring the only existing credentialed-API-leaf pattern in the framework (`.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts` + `scripts/libraries/ahrefs-rest.ts` + `scripts/test/ahrefs-runner.test.ts` + `_helpers/ahrefs-rest-mock.ts`). The secret is read from `process.env` inside the runner; never via prose/WebFetch.
2. **Gate pass = all URLs accepted.** A run passes only when every submitted URL is accepted (`rejected` and `invalid_urls` both empty) and no transport failure occurred. Any rejected/invalid URL or unrecoverable error HALTs.
3. **Credit handling = preflight `GET /me`, HALT if short.** Compare `data.credits.available` (= `balance - reserved`) against the URL count before any `/submit`; HALT before spending a credit when short.
4. **Sitemap host correctness is shared with leaf 02.** The host-match guard (assert every sitemap URL's host equals the canonical domain, not merely "absolute") lives in *this* skill's `phases/index-from-sitemap` subroutine; the build-time `site` canonicalization lives in leaf 02 (`astro-sitemap-canonical`).

## Observed Symptom

No indexer capability exists in the framework: no skill, no API connector, no blueprint phase can submit URLs for search-engine indexing. Grounding confirms the gap — `.claude/docs/reference-index.md` lists no indexer skill, and the website blueprints terminate at `deployment-go-live -> seo-audit-offer -> seo-audit-call -> seo-fix-call` with no indexing step (`.claude/workspaces/website/blueprints/local-business-website.md`).

## Expected Behavior

- **Direct Mode:** invoked with no `subroutines`, the skill local-plans the any-source path and accepts operator-pasted URLs, submitting them with submit+verify acceptance.
- **Blueprint Mode:** invoked with `subroutines: [phases/index-from-sitemap]`, the skill fetches the live canonical-domain `sitemap.xml`, asserts every entry is absolute AND same-host as the canonical domain, batches in chunks of <=50, submits, and reports accepted/rejected/invalid per the response envelope.
- **Credential:** resolved from `process.env.MONKEY_INDEXER_API_KEY` at dispatch inside the runner; redacted in logs (`secret_refs: ["MONKEY_INDEXER_API_KEY"]`); never persisted.
- **Errors:** retry-with-warnings then raise for 429/500/503; surface 401/402/405/422 immediately with full context (params, status, body). No silent fallback.

## Scope Of The Leaf

New skill folder only — `.claude/skills/dev-index-urls/`:

- `SKILL.md` — overview-and-navigation entrypoint: startup/handoff rules, Direct Mode preservation, local-planning block, `## Subroutines` catalog, logging + secret-redaction rules, execution-log plan recording.
- `docs/monkey-indexer-api-v1.md` — the API reference doc (full contract below).
- `subroutines/phases/index-from-sitemap.md` — blueprint-pinned procedure: fetch live sitemap, absolute + host-match guard, batch <=50, dispatch the runner, parse acceptance, HALT on any reject/invalid/error.
- `subroutines/phases/whole-skill-default.md` — Direct Mode any-source URL ingest.
- `scripts/run-index-urls.ts` — the executable credential boundary (reads `process.env.MONKEY_INDEXER_API_KEY`).
- `scripts/libraries/monkey-indexer-rest.ts` — typed REST client (`/`, `/me`, `/submit`, `/submissions`).
- `scripts/test/index-urls-runner.test.ts` + `scripts/test/_helpers/mi-rest-mock.ts` — mocked tests covering acceptance parse, partial-reject HALT, 402 preflight HALT, 429/500/503 retry-then-raise, 401/422 surface.
- skill frontmatter input manifest (dual `tools:`+`allowed-tools:`, `context: fork`, `disable-model-invocation: true`, `workspace: development`). No `verification-gates.json` (Fork 2 resolved); the runner suite is proven by a `test:index-urls-runner` package script wired into `framework:verify`.

Out of scope here: any blueprint markdown edit; the `validate-handoff-schema.ts` file; the dev-build-astro `site` config (leaf 02).

## Non-Goals

- No committed `.env.example`; no secret value in any framework file.
- No long-poll / `GET /submissions` polling wired into a lifecycle (reference-documented only).
- No parallel credential pattern; bind to the env-name-only convention in `.claude/docs/secret-env-operator-setup.md`.
- No blueprint phase, handoff, or Phase Contract row (those are phase-02 leaves).

## Deliverables

1. `dev-index-urls` skill that passes `bun run skills:scan` (catalog presence, plural `subroutines` field, ID surjection, leaf-static checks).
2. The API reference doc faithfully capturing the v1 contract (below).
3. The Bun runner + REST library + mocked test (the executable credential boundary).
4. Direct Mode any-source path + blueprint `phases/index-from-sitemap` subroutine with absolute + host-match guards.
5. Env-name-only credential binding with log redaction.
6. `dev-index-urls` registered in `.claude/docs/reference-index.md`.

## Inputs Reviewed

- Parent seed `issues/open/implement-seo-indexing.md`.
- `.claude/workflow/skill-shape-contract.md` (SKILL.md ownership, subroutine ID shape, Direct Mode preservation, leaf-executor rule).
- `.claude/docs/secret-env-operator-setup.md` (env-name-only convention; Bun auto-loads project `.env`; `redactSecretBindings`; `secret_refs` logging).
- `.claude/skills/test-audit-backlink-portfolio/` (the credentialed-API-leaf reference pattern: `scripts/run-ahrefs.ts`, `scripts/libraries/ahrefs-rest.ts`, `scripts/test/`, frontmatter `tools: ... Bash, WebFetch`, `context: fork`, `disable-model-invocation: true`).
- Live Monkey Indexer docs at `https://monkeyindexer.com/api` + `/pricing` (fetched 2026-06-25).

## Findings

### F1 — The credentialed-API-leaf pattern is established and must be reused

The Ahrefs audit skill is the precedent: a Bun runner (`run-ahrefs.ts`) is the executable boundary that reads the secret from `process.env`; a REST library (`libraries/ahrefs-rest.ts`) holds the HTTP contract; a test with a mock (`test/_helpers/ahrefs-rest-mock.ts`) proves it deterministically. The credential (`AHREFS_API_KEY`) is NOT declared as `secret_env` in frontmatter — it is read inside the runner and surfaced as a subroutine "key input." `dev-index-urls` mirrors this exactly.

### F2 — Authoritative Monkey Indexer API v1 contract (fetched live 2026-06-25)

> This is the source of truth for `docs/monkey-indexer-api-v1.md` and `scripts/libraries/monkey-indexer-rest.ts`. Several points correct the seed's summary (noted inline).

**Base URL:** `https://monkeyindexer.com/api/v1`

**Authentication (three equivalent; header preferred):**
- `Authorization: Bearer mi_xxxxxxxx...`
- `X-API-Key: mi_xxxxxxxx...`
- `?api_key=mi_...` — DISCOURAGED (logged by servers, may leak via Referer); do not use in production.
- **Token lifetime: 30 days. Regeneration immediately revokes the prior key with no grace period.** (Seed omitted this — so `401` includes an *expired* key, not only missing/invalid.)

**Endpoints:**

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/` | No | Health: `data{version, status}`. Connectivity preflight before spending credits. |
| GET | `/me` | Yes | Account + credit + token + rate-limit snapshot. |
| POST | `/submit` | Yes | Submit one or many URLs for indexing. |
| GET | `/submissions` | Yes | Query submission status. **Reference-documented only; not wired into any lifecycle.** |

**POST /submit request bodies:**
- Single: `{"url": "https://example.com/page"}`
- Batch (max 50 URLs): `{"urls": ["https://.../a", "https://.../b"]}`
- Cost: **1 credit per URL.**

**Universal response envelope:** `{"success": bool, "message": "string", "data": { ... }}`. HTTP status reflects outcome.

**Response data fields per endpoint:**
- `GET /` -> `data{version, status}`
- `GET /me` -> `data.user{id, name, email}`, `data.credits{balance, reserved, available, lifetime_used, lifetime_purchased}`, `data.token{created_at, expires_at, last_used_at}`, `data.rate_limit{remaining_minute, remaining_hour, remaining_day}`. **Preflight uses `data.credits.available` (= balance - reserved), not `balance`.**
- `POST /submit` success -> `data{submitted, rejected, invalid_urls, tracking_ids (ULIDs), credits_remaining}`
- `POST /submit` 402 (insufficient credits) -> `data{submitted, credits_remaining}` — **a PARTIAL-submit shape; some URLs may already have been charged. Must be surfaced, never swallowed.**
- `GET /submissions` -> `data{count, total, page, per_page, items[]{tracking_id, url, status, provider_status, submitted_at, crawled_at, created_at}}`

**GET /submissions query params:** `ids` (CSV ULIDs, max 100), `urls` (CSV, max 100), `status`, `limit` (default 20, max 100), `page` (default 1).

**Submission status values (7):** `queued`, `processing`, `submitted`, `indexed`, `not_indexed`, `failed`, `refunded`. (Seed mentioned only `indexed`/`not_indexed`.)

**Rate limits per API key (sliding windows):** 60/min, 1,000/hour, 10,000/day. Headers on every call: `X-RateLimit-Limit-Minute` / `X-RateLimit-Remaining-Minute`, `-Hour`, `-Day`. On `429`, honor `Retry-After`. **Pace <=50 batches proactively against all three windows — read `X-RateLimit-Remaining-Minute`/`-Hour`/`-Day` (and the matching `/me` `rate_limit{remaining_minute, remaining_hour, remaining_day}`); the 1,000/hour ceiling binds before 60/min on large sitemaps run in sustained batches.**

**Error codes:**

| HTTP | Meaning | Handling |
|---|---|---|
| 200 | Success | — |
| 401 | Missing, invalid, or **expired** key | surface immediately, full context |
| 402 | Insufficient credits (`data.submitted`, `data.credits_remaining`) | surface immediately; report partial submit |
| 405 | Method not allowed | surface immediately |
| 422 | Invalid input (see `message`) | surface immediately; treat as invalid-URL signal |
| 429 | Rate limited (`Retry-After` header) | retry-with-warnings (honor Retry-After) then raise |
| 500 | Server error | retry-with-warnings (exponential backoff) then raise |
| 503 | Indexing paused (`data.error_code = "indexing_paused"`) | retry-with-warnings then raise; **branch on `data.error_code`, not the human `message`** |

**Credit model:** 1 credit/URL; `available = balance - reserved`; credits never expire; `refunded` is a status implying conditional credit-back (exact policy not in API docs). Pricing packs (context only): Trial $1/40, Starter $3/70, Premium $25/650, Business Starter $50/1,500, Business Pro $100/3,196, Enterprise $250/8,500.

### F3 — Skill-shape contract obligations

`SKILL.md` is overview-and-navigation only; per-target procedure lives in `subroutines/<partition>/<name>.md`. Subroutine IDs are exactly `<partition>/<name>`, kebab-case (`phases/index-from-sitemap` is valid). The skill must keep a Direct Mode (no-target) local-planning path and a `## Subroutines` catalog. Subroutines are leaf executors: they must not spawn `Task`/`Agent`, must not dispatch to siblings, must not inspect `handoff.subroutines` to switch behavior. Frontmatter: `context: fork`, `disable-model-invocation: true`, `allowed-tools` without `Agent`/`Task`, plus `Bash` (for the runner) and `WebFetch` (for sitemap fetch).

### F4 — Credential convention

Framework owns no secret store; credential-bearing files store env-var *names* only. Bun auto-loads a project-root `.env` into `process.env` for agent-executed Bun scripts that own an explicit executable credential boundary — exactly this runner. Resolved values must never be cached, persisted, or logged; log only the redacted binding (`secret_refs: ["MONKEY_INDEXER_API_KEY"]`). No committed `.env.example`.

## Judge Synthesis

Inherited operator-locked decisions (settled, not re-opened): executable boundary = Bun runner; gate = all-accepted; credit preflight via `/me`; host-match guard lives in `subroutines/phases/index-from-sitemap`. Both consultants wrote independent positions, owned rebuttals, and an operator-invoked deeper rebuttal-of-rebuttal round against the same brief without authorship privilege. They converged on every structural call; the three decision forks are resolved below, and the one live disagreement (a runner-level host check) was conceded by Claude in the deeper round. No fork remains for the operator to break.

**Fork 1 — Direct-Mode partial-acceptance parity → mode-independent all-accepted gate.** Both consultants chose option (a): Direct Mode reports the accepted/rejected/invalid breakdown and the runner halts (non-zero) on any rejected or invalid URL, identical to Blueprint Mode. Direct Mode has no blueprint checkpoint to park at, but it still spends real credits against a live API; a success-shaped exit while reporting rejections is exactly the success-shaped error handling the framework forbids. One gate keeps the runner output contract uniform and the code path single — lower net complexity than two behaviors.

**Fork 2 — skill-local verification gate → no `verification-gates.json`; wire a package script into `framework:verify` unconditionally.** `verification-gates.json` is a posttool runtime-deliverable gate consumed by `.claude/hooks/posttool/posttool-skill.ts` against runtime `handoff.phase` (its live consumer is `dev-build-astro`); it is the wrong instrument for proving a mocked API-runner contract during repository verification. The precedent is decisive and confirmed live: the Ahrefs skill has no `verification-gates.json`; its runner is proven by `scripts/test/ahrefs-runner.test.ts` exposed as `test:ahrefs-env-runner`, and `framework:verify` invokes that script inline with no guard (`package.json:49`). Codex's first-round "if intended as a repository-wide contract" conditional was retracted in its second round: because the operator-locked submit-and-verify gate makes the mocked runner test *the* contract for this leaf, it is repository-wide by construction. Decision: add `test:index-urls-runner` and wire it into `framework:verify` unconditionally, mirroring `test:ahrefs-env-runner`.

**Fork 3 — runner output contract → fix it now, with an always-present `halt` discriminant.** Both consultants proposed the same JSON; the settled shape carries `halt: null` on success (not an absent key) so the result is a clean discriminated union keyed on `status`, and every cross-leaf consumer (leaf-02 and the three phase-02 wiring leaves) reads one stable shape without `"halt" in result` probing. Canonical contract:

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

The `402` partial-submit `data{submitted, credits_remaining}` flows into `halt.partial_submit` so an already-charged partial is surfaced, never swallowed. Subroutines parse this object, write the human summary, and HALT from the typed result — no prose-only output path.

**Runner halt union (host check removed).** The deeper round resolved the single live disagreement. Claude's independent position listed a runner-level `HOST_MISMATCH`, but its own recommendation assigned the host-match guard to `subroutines/phases/index-from-sitemap`; Codex flagged that a runner that also validated host would be a second authority for one invariant, and the Direct path holds no canonical-host concept to validate against. Claude conceded. Host validation is subroutine-owned only; the runner halt union covers exactly what the runner owns — secret resolution, health preflight, credit preflight, submit acceptance, rate limiting, transport/server errors, and malformed-envelope parsing:

`MonkeyIndexerHalt.code ∈ { MISSING_ENV, HEALTH_PREFLIGHT_FAILED, INSUFFICIENT_CREDITS, INVALID_API_KEY, PARTIAL_REJECT, INVALID_INPUT, METHOD_NOT_ALLOWED, RATE_LIMITED, SERVER_ERROR, INDEXING_PAUSED }`

Each member is a direct image of an F2 status value (401/402/422/405/429/500/503) or a locked preflight (`GET /` then `GET /me`); `MISSING_ENV` is the shared `secret-env` code. Nothing is left to defer to coding except `halt.partial_submit`'s field names, which F2's `402` shape already pins.

**Settled cross-cutting refinements (folded into the checklist below):**

- Secret resolves inside `createMonkeyIndexerRestClient()` (the runner is the credential-boundary *process*; the factory is the `resolveSecret` call site), reusing `.claude/skills/_shared/libraries/secret-env/index.ts` and its shared `MISSING_ENV` halt — no skill-local helper, no `missing_secret_env` code (that name belongs to the browser-pack op-dispatch path, not agent-executed Bun scripts).
- `SKILL.md` frontmatter carries **both** `tools:` and `allowed-tools:` (the precedent does, confirmed live at `SKILL.md:8,42-43`), plus `context: fork`, `disable-model-invocation: true`, and `workspace: development`.

## Decision

Build `dev-index-urls` as a faithful clone of the Ahrefs credentialed-API-leaf shape (REST library + Bun runner + mocked Bun test), with Monkey Indexer v1 types, the resolved mode-independent all-accepted gate, the always-present `halt: null` runner contract, the host-check-free runner halt union (host validation subroutine-owned), `test:index-urls-runner` wired unconditionally into `framework:verify`, the shared `secret-env` helper resolving inside the client factory, and dual `tools:`+`allowed-tools:` frontmatter with `workspace: development`. Scope stays at the skill folder only; no blueprint, handoff, Phase Contract, or `validate-handoff-schema.ts` edits. This is the lowest-net-complexity path that satisfies the seed and gives leaf-02 and the three phase-02 wiring leaves one stable boundary to reference. Awaiting operator approval to advance to implementation planning.

## Detailed Checklist

### Workstream A — Skill scaffold + shape
- [ ] Create `.claude/skills/dev-index-urls/SKILL.md` (overview + navigation; Direct Mode preservation; local-planning block; `## Subroutines` catalog; logging + redaction; execution-log plan recording incl. empty-plan case).
- [ ] Frontmatter: `name`, `version`, `description`, `workspace: development`, input manifest, `context: fork`, `disable-model-invocation: true`, `allowed-tools: [Read, Write, Glob, Grep, Bash, WebFetch]`, `argument-hint`.
- [ ] `bun run skills:scan` green (catalog presence, plural `subroutines`, ID surjection, leaf-static checks).
- [ ] Register `dev-index-urls` in `.claude/docs/reference-index.md` (the Observed Symptom cites its absence there as confirming the gap; building the skill without registering it leaves the symptom half-resolved).

### Workstream B — API reference doc
- [ ] `docs/monkey-indexer-api-v1.md` capturing the full F2 contract verbatim (auth incl. 30-day token expiry, all four endpoints, `/submit` single+batch<=50 + 1 credit/URL, `/me` field tree incl. `credits.available` and `rate_limit{remaining_minute, remaining_hour, remaining_day}`, `/submissions` params + `items[]` incl. `provider_status`, the envelope, all 7 status values, rate limits + all six headers + Retry-After, every error code incl. 405/500, the 503 `error_code` branch rule, the credit model).
- [ ] Cite the doc as the single source for the REST library.

### Workstream C — Executable credential boundary
- [ ] `scripts/libraries/monkey-indexer-rest.ts`: typed client for `/`, `/me`, `/submit` (single+batch), `/submissions`; explicit `{success, message, data}` envelope parse (no loose `rows ?? data ?? result` fallback); rate-limit header parse (minute/hour/day); `MonkeyIndexerHalt {code, status, body}` union mapping 401/402/405/422/429/500/503 incl. `data.error_code === "indexing_paused"`; `createMonkeyIndexerRestClient(retries=2)` resolves `MONKEY_INDEXER_API_KEY` via the shared `secret-env` helper (raising the shared `MISSING_ENV` halt on absent/empty) and redacts every body. The halt union is host-check-free: `{ MISSING_ENV, HEALTH_PREFLIGHT_FAILED, INSUFFICIENT_CREDITS, INVALID_API_KEY, PARTIAL_REJECT, INVALID_INPUT, METHOD_NOT_ALLOWED, RATE_LIMITED, SERVER_ERROR, INDEXING_PAUSED }`.
- [ ] Reuse `.claude/skills/_shared/libraries/secret-env/index.ts` for `resolveSecret`/`registerSecret`/`redact`; reuse the shared `MISSING_ENV` halt; create no skill-local credential helper and no `missing_secret_env` code.
- [ ] `scripts/run-index-urls.ts`: invoke `createMonkeyIndexerRestClient()` (the runner is the credential-boundary process; the factory is the secret call site); GET `/` connectivity preflight (abort before any credit spend on failure); GET `/me` credit preflight (`data.credits.available >= count`, else HALT with needed-vs-available) and warn when `data.token.expires_at` falls within the run window (30-day no-grace token); batch <=50 pacing on all three rate-limit windows (`X-RateLimit-Remaining-Minute`/`-Hour`/`-Day`); submit + parse acceptance; emit the stable runner output contract with always-present `halt` (`null` on success); redact secret; retry-then-raise per F2.
- [ ] `scripts/test/index-urls-runner.test.ts` + `_helpers/mi-rest-mock.ts`: acceptance parse; partial-reject HALT (all-accepted gate); 402 preflight HALT + partial-submit surfacing; 429 (Retry-After) / 500 (backoff) / 503 (`indexing_paused`) retry-then-raise; 401/422 immediate surface; GET `/` health-preflight failure aborts before any credit spend (distinct from a `/submit` 503 partial); secret never logged.

### Workstream D — Subroutines
- [ ] `subroutines/phases/index-from-sitemap.md`: fetch live canonical-domain `sitemap.xml`; HALT on missing/unreachable; assert every entry absolute AND host == canonical domain (HALT on relative or host mismatch); chunk <=50; dispatch the runner; parse acceptance; HALT on any reject/invalid/transport error; emit accepted/rejected report.
- [ ] `subroutines/phases/whole-skill-default.md`: Direct Mode any-source URL ingest (paste-in), same submit+verify, mode-independent all-accepted gate (Fork 1 resolved — non-zero on any reject/invalid, identical to Blueprint Mode).

### Workstream E — Credential + logging + verification wiring
- [ ] Confirm env-name-only binding (`MONKEY_INDEXER_API_KEY`); no `.env.example`; no value in any file.
- [ ] Logs emit `secret_refs: ["MONKEY_INDEXER_API_KEY"]` and redacted binding only.
- [ ] No `verification-gates.json` (Fork 2). Add a `test:index-urls-runner` package script and wire it into `framework:verify` unconditionally, mirroring `test:ahrefs-env-runner` (`package.json:49`).

### Preservation constraints
- [ ] Do not edit `validate-handoff-schema.ts`, any blueprint markdown, or dev-build-astro (leaf 02 owns sitemap config).
- [ ] Do not introduce `Agent`/`Task` spawn from any subroutine.
- [ ] Do not add a committed secret-bearing file.

## Acceptance Criteria

- `dev-index-urls` exists in the `development` workspace and passes `bun run skills:scan` (catalog presence, plural `subroutines`, leaf-static).
- Direct Mode accepts operator-pasted URLs and runs submit+verify acceptance.
- `phases/index-from-sitemap` enforces the live-sitemap guard AND the absolute + host-match guard, and HALTs on missing/relative/wrong-host.
- The reference doc faithfully captures the full v1 contract (auth incl. 30-day expiry, `/submit` single+batch<=50, `/me` incl. `credits.available`, `/submissions`, envelope, 7 statuses, rate limits + headers, all error codes incl. 405/500, 503 `error_code` branch, credit model).
- Submit + verify: batches <=50, parses `submitted`/`rejected`/`invalid_urls`, gate passes only when all accepted; 429/500/503 retried-then-raised; 401/402/405/422 surfaced with full context; 402 partial-submit surfaced.
- Credit preflight via `GET /me` compares `credits.available`; HALT when short before any `/submit`.
- The runner emits one stable JSON output contract for both modes with an always-present `halt` (`null` on success, typed `halt` object on failure keyed by `status`); the halt union is host-check-free (host validation is subroutine-owned).
- Verification: no `verification-gates.json`; a `test:index-urls-runner` package script is wired into `framework:verify` unconditionally (mirroring `test:ahrefs-env-runner`).
- Secret resolves inside `createMonkeyIndexerRestClient()` via the shared `secret-env` helper and its `MISSING_ENV` halt; no skill-local helper or `missing_secret_env` code.
- Credential bound by name only; redacted in logs; no committed `.env.example`; no secret value stored.
- `dev-index-urls` is registered in `.claude/docs/reference-index.md` (symptom fully resolved).
- The `scripts/test/` suite passes.

## Done Means

The `dev-index-urls` skill exists, passes the skill-shape scan, works in Direct Mode, exposes a guarded sitemap subroutine, faithfully documents the Monkey Indexer v1 API, and submits URLs through a redacted Bun credential boundary with all-accepted gate semantics — ready for the three blueprint-wiring leaves to reference.

## Grounding Anchors

- `.claude/workflow/skill-shape-contract.md`
- `.claude/docs/secret-env-operator-setup.md`
- `.claude/docs/reference-index.md`
- `.claude/skills/test-audit-backlink-portfolio/SKILL.md`
- `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts`
- `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-anchors-pull.md`
- `.claude/skills/_shared/libraries/secret-env/index.ts`
- `package.json`
- Live API docs: `https://monkeyindexer.com/api`, `https://monkeyindexer.com/pricing` (fetched 2026-06-25)
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- **Seed API summary vs live docs.** The seed omitted: 30-day token expiry (so `401` includes *expired*), `405` and `500` error codes, the `/me` `credits.available` vs `balance` distinction, the `402` partial-submit `data{submitted, credits_remaining}` shape, the per-call `X-RateLimit-Remaining-*` headers, `provider_status`, and the full 7-value status set. Resolved by treating the live fetch (2026-06-25) as authoritative and recording the corrected contract above.
- **"Wired to validate-handoff-schema.ts" (seed)** — out of scope for this leaf entirely; the PCC enforcement is a blueprint-table concern owned by phase-02 leaves and needs no `.ts` change. Recorded here so the skill leaf does not absorb validator work.
- **`secret_env` frontmatter vs runner-read secret.** Neither the Ahrefs runner nor a frontmatter `secret_env` declaration reads the key; the resolution call site is the REST client factory `createAhrefsRestClient()`, which calls `resolveSecret("AHREFS_API_KEY", ".env")` once at construction, invoked by the runner (planning grounding pass, 2026-06-25). The credential boundary (the Bun process with auto-loaded `.env`) is preserved either way, so `dev-index-urls` resolves inside `createMonkeyIndexerRestClient()` — consistent with the precedent and with `secret-env-operator-setup.md`'s "agent-executed Bun scripts may read from `process.env`" path. This refines operator-locked decision #1 ("read inside the runner") without contradicting it: the runner remains the only caller and the boundary process.
- **`_shared/libraries/secret-env` import path RESOLVED-PRESENT (was recorded unresolved).** Re-resolved live (planning grounding pass, 2026-06-25; re-confirmed in synthesis pass): `.claude/skills/_shared/libraries/secret-env/index.ts` exists and exports `resolveSecret`, `readSecret`, `registerSecret`, `redact`, `redactRecord`, and `SecretHalt` (single code `MISSING_ENV`; `resolveSecret(envVar, ".env")` throws that halt on absent/empty — confirmed at `index.ts:12,52-55`); the Ahrefs import `../../../_shared/libraries/secret-env` resolves to that `index.ts`, and `reference-index.md` lists the helper as a shared library for external-API skills. The earlier "no `secret-env` file exists" claim was a stale glob and is withdrawn. Implementation MUST reuse this shared helper and the shared `MISSING_ENV` halt; do NOT create a skill-local credential helper and do NOT invent a `missing_secret_env` code.
- **`framework:verify` wiring and Ahrefs frontmatter (synthesis-pass confirmations).** Confirmed live: `framework:verify` invokes `test:ahrefs-env-runner` (and `validators:verify-secret-env`) inline and unconditionally (`package.json:49`), so `test:index-urls-runner` is wired the same way — no `verification-gates.json`. The Ahrefs `SKILL.md` carries **both** `tools: Read, Write, Glob, Grep, Bash, WebFetch` (line 8) and `allowed-tools: [...]` (line 43), plus `context: fork`, `disable-model-invocation: true`, and a `workspace` field — so `plan.md` F3's `allowed-tools`-only wording was under-specified and the new skill mirrors the dual-field shape with `workspace: development`.

## Addendum Log

- 2026-06-25: Materialized from parent seed `implement-seo-indexing.md` after a planning grill pass. Locked: Bun-runner executable boundary; all-accepted gate; `GET /me` credit preflight on `credits.available`; host-match guard owned here. Embedded the live-fetched authoritative Monkey Indexer v1 contract (corrections over the seed noted under Doc/Code Tensions).
- 2026-06-25: Claude independent planning grounding pass re-resolved the grounding anchors against live code. Corrected the `secret-env` Doc/Code Tension: the shared helper exists and the import resolves (the "broken import path" was a stale glob, now withdrawn), and the secret resolves in the REST client factory rather than the runner body. No scope change.
- 2026-06-25: Planning synthesis. Judged both consultant files (independent positions + owned rebuttals + the operator-invoked rebuttal-of-rebuttal round) with no authorship privilege; they converged with no fork remaining. Resolved Fork 1 (mode-independent all-accepted gate), Fork 2 (no `verification-gates.json`; `test:index-urls-runner` wired unconditionally into `framework:verify`), and Fork 3 (typed runner contract with always-present `halt: null`). Adopted the deeper round's `HOST_MISMATCH` concession — host validation is subroutine-owned, so the runner halt union drops the host check (10 codes). Folded in the shared `MISSING_ENV` resolved inside `createMonkeyIndexerRestClient()` and the dual `tools:`+`allowed-tools:` frontmatter with `workspace: development`. Re-confirmed three load-bearing contracts live (`package.json:49`, `secret-env/index.ts:12,52-55`, Ahrefs `SKILL.md:8,42-43`). Leaf stays `P-synth` pending operator approval to advance to implementation planning.
