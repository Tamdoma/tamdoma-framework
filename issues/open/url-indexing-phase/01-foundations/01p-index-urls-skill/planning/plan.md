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
- skill frontmatter input manifest + `verification-gates.json` if a skill-local gate is warranted.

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

## Decision Framing

Inherited operator-locked decisions (settled, not re-opened): executable boundary = Bun runner; gate = all-accepted; credit preflight via `/me`; host-match guard lives here. Remaining planning forks for the consultant round:

1. **Direct-Mode partial-acceptance parity.** Should Direct Mode apply the same all-accepted HALT semantics as Blueprint Mode, or report-and-return (since there is no blueprint checkpoint to park at)? Option space: (a) Direct Mode reports accepted/rejected and returns non-zero on any reject; (b) Direct Mode reports only.
2. **Skill-local verification gate.** Does the skill register a `verification-gates.json` gate (e.g. a fixture-driven runner self-test wired into `framework:verify`), matching peers, or rely on the `scripts/test/` suite alone?
3. **Runner output contract.** The exact JSON the runner emits back to the subroutine (accepted/rejected/invalid/tracking_ids/credits_remaining + a typed halt code set) — fix it now so leaf-02 and phase-02 wiring can rely on a stable shape.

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
- [ ] `scripts/libraries/monkey-indexer-rest.ts`: typed client for `/`, `/me`, `/submit` (single+batch), `/submissions`; envelope parse; rate-limit header parse; typed error mapping (401/402/405/422/429/500/503 incl. `indexing_paused`).
- [ ] `scripts/run-index-urls.ts`: read `process.env.MONKEY_INDEXER_API_KEY` (raise typed `missing_secret_env` when absent/empty); GET `/` connectivity preflight (abort before any credit spend on failure); GET `/me` credit preflight (`available >= count`, else HALT with needed-vs-available) and warn when `data.token.expires_at` falls within the run window (30-day no-grace token); batch <=50 pacing on all three rate-limit windows (`X-RateLimit-Remaining-Minute`/`-Hour`/`-Day`); submit + parse acceptance; emit the stable runner output contract; redact secret; retry-then-raise per F2.
- [ ] `scripts/test/index-urls-runner.test.ts` + `_helpers/mi-rest-mock.ts`: acceptance parse; partial-reject HALT (all-accepted gate); 402 preflight HALT + partial-submit surfacing; 429 (Retry-After) / 500 (backoff) / 503 (`indexing_paused`) retry-then-raise; 401/422 immediate surface; GET `/` health-preflight failure aborts before any credit spend (distinct from a `/submit` 503 partial); secret never logged.

### Workstream D — Subroutines
- [ ] `subroutines/phases/index-from-sitemap.md`: fetch live canonical-domain `sitemap.xml`; HALT on missing/unreachable; assert every entry absolute AND host == canonical domain (HALT on relative or host mismatch); chunk <=50; dispatch the runner; parse acceptance; HALT on any reject/invalid/transport error; emit accepted/rejected report.
- [ ] `subroutines/phases/whole-skill-default.md`: Direct Mode any-source URL ingest (paste-in), same submit+verify, partial-acceptance behavior per Decision Fork 1.

### Workstream E — Credential + logging
- [ ] Confirm env-name-only binding (`MONKEY_INDEXER_API_KEY`); no `.env.example`; no value in any file.
- [ ] Logs emit `secret_refs: ["MONKEY_INDEXER_API_KEY"]` and redacted binding only.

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
- Live API docs: `https://monkeyindexer.com/api`, `https://monkeyindexer.com/pricing` (fetched 2026-06-25)
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- **Seed API summary vs live docs.** The seed omitted: 30-day token expiry (so `401` includes *expired*), `405` and `500` error codes, the `/me` `credits.available` vs `balance` distinction, the `402` partial-submit `data{submitted, credits_remaining}` shape, the per-call `X-RateLimit-Remaining-*` headers, `provider_status`, and the full 7-value status set. Resolved by treating the live fetch (2026-06-25) as authoritative and recording the corrected contract above.
- **"Wired to validate-handoff-schema.ts" (seed)** — out of scope for this leaf entirely; the PCC enforcement is a blueprint-table concern owned by phase-02 leaves and needs no `.ts` change. Recorded here so the skill leaf does not absorb validator work.
- **`secret_env` frontmatter vs runner-read secret.** The Ahrefs precedent reads the key inside the runner (not a frontmatter `secret_env` declaration). `dev-index-urls` follows the runner-read pattern, consistent with `secret-env-operator-setup.md`'s "agent-executed Bun scripts may read from `process.env`" path.
- **`_shared/libraries/secret-env` import path unresolved.** The Ahrefs runner imports `resolveSecret`/`redact` from `../../../_shared/libraries/secret-env`, but no `secret-env` file exists under `.claude/skills/_shared/libraries/` (glob, 2026-06-25). Implementation must confirm the actual shared credential-helper path (or its current replacement) before cloning that import; create a skill-local helper only if no shared primitive exists, recording the absence-of-primitive reason per the Standard Review Sequence. Do not invent a path.

## Addendum Log

- 2026-06-25: Materialized from parent seed `implement-seo-indexing.md` after a planning grill pass. Locked: Bun-runner executable boundary; all-accepted gate; `GET /me` credit preflight on `credits.available`; host-match guard owned here. Embedded the live-fetched authoritative Monkey Indexer v1 contract (corrections over the seed noted under Doc/Code Tensions).
