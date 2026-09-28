# Brief U1: probe script, pool rejection, GBP field (arch-discover-providers)

## 1. Goal

Implement plan D1, D2, D3, D4, D9 (research side): a checked-in source probe script,
probe-gated pool rejection, and the `google_business_profile` field through
observations, frozen files, and builders.

## 2. Numbered acceptance criteria

- AC1.1: `bun scripts/probe-source.ts --url <https-url>` prints one JSON object
  `{url, http_status, final_url, fetched_title, probed_at}` and exits 0 on any
  completed HTTP fetch; exits 1 with `PROBE_TRANSPORT_FAILED` only when no HTTP
  response arrives. Covered by unit tests against a local `Bun.serve` fixture
  (200, 404, redirect, missing title, transport failure). No external network.
- AC1.2: `pool-observations.schema.json` requires `probe` on every citation entry;
  a citation without probe output fails schema validation.
- AC1.3: `build-pools.ts` rejects a citation when `probe.http_status` is not 2xx or
  `probe.fetched_title` is empty or matches the D4 list (case-insensitive substring:
  `attention required`, `just a moment`, `verify you are human`, `access denied`,
  `forbidden`, `not found`, `page not found`, `403`, `404`). Rejection keys only on
  `probe.*`. All rejections in one run halt together as `POOLS_SOURCE_REJECTED`
  with `url -> reason` per URL. A fixture pool with a Cloudflare
  "Attention Required!" page, a 403, and a 404 names all three. Reasons:
  `http-status-<code>`, `bot-check:<match>`, `error-page:<match>`, `empty-title`.
- AC1.4: frozen `citations.json` keeps its shape with `title` set to the fetched title.
- AC1.5: `provider-observations.schema.json` and `providers.schema.json` require
  `google_business_profile`: `null` or `{value, source_url, observed_at}`. A non-null
  value must match `^https://www\.google\.com/maps/place/\S+` or
  `^https://www\.google\.com/maps/search/\?\S+` with query params `api=1`, nonempty
  `query`, nonempty `query_place_id`; anything else halts `PROVIDERS_GBP_INVALID`
  naming the provider. Unit tests cover null, place URL, search URL, generic search
  URL, wrong host, and missing params.
- AC1.6: existing `build-pools.test.ts` / `build-providers.test.ts` plus fixtures
  are updated only where they assert removed behavior; all arch-discover-providers
  tests pass.

## 3. Read-first list

- `.claude/skills/arch-discover-providers/scripts/build-pools.ts`
- `.claude/skills/arch-discover-providers/scripts/build-providers.ts`
- `.claude/skills/arch-discover-providers/schemas/pool-observations.schema.json`
- `.claude/skills/arch-discover-providers/schemas/provider-observations.schema.json`
- `.claude/skills/arch-discover-providers/schemas/providers.schema.json`
- `.claude/skills/arch-discover-providers/test/build-pools.test.ts`
- `.claude/skills/arch-discover-providers/test/build-providers.test.ts`
- Copy the `HaltError` halt pattern already in the builders for new halt codes.
- This skill folder's `ponytail.md` (ask B for path if unreachable; it says reuse
  first, smallest diff, no new abstractions).

## 4. Change list and needed interfaces

Files owned (no other unit touches these): everything under
`.claude/skills/arch-discover-providers/scripts/`,
`.claude/skills/arch-discover-providers/schemas/`, and
`.claude/skills/arch-discover-providers/test/`.

- New `scripts/probe-source.ts`: single fetch attempt, 20s timeout
  (`AbortSignal.timeout`), redirects followed (fetch default), first `<title>`
  trimmed, `probed_at` as `YYYY-MM-DD`. No retry, no new dependency.
- `pool-observations.schema.json`: `citationEntry` gains required `probe`
  `{http_status: integer, final_url: uri, fetched_title: string, probed_at: date}`.
- `build-pools.ts`: after `validateObservations`, collect rejections over
  `observations.citations`, halt `POOLS_SOURCE_REJECTED` listing every one; frozen
  citation `title` becomes `probe.fetched_title`.
- `provider-observations.schema.json`, `providers.schema.json`: add the D9 field to
  the observation and provider defs (required key, null or sourced object).
- `build-providers.ts`: `Observation`/`Provider` types gain the field; validation
  enforces the D9 URL rule with `PROVIDERS_GBP_INVALID`; pass-through otherwise.
- No prerequisites must land first. No shared test resource. No consumed output.

## 5. Do-not, reasons and exceptions

- Do not touch `write-satellite-content` or any other skill: U2/U3 own it; crossing
  breaks wave independence. Exception: none.
- Do not use external network in tests: tests must run offline and hermetic.
  Exception: none; use `Bun.serve`.
- Do not change the frozen `citations.json` shape beyond the title source: plan D16
  freezes downstream contracts. Exception: none.
- Do not touch `network-plan.ts`, `link-allocator.ts`, or JSON-LD templates: plan D16
  leaves them unchanged. Exception: none.
- Do not change scope or an interface on conflict: return a mismatch with evidence
  to the plan author instead. Exception: a revised brief from B authorizing it.
- Restated: stay inside arch-discover-providers, stay offline in tests, freeze
  downstream shapes, and mismatch rather than rescoping.

## 6. Ordered steps

1. Probe script plus its tests (AC1.1): write tests first against `Bun.serve`, show
   red, implement, show green.
2. Pool-observations schema `probe` (AC1.2): schema test first, then the schema edit.
3. Pool rejection plus frozen title (AC1.3, AC1.4): failing build test first with the
   three-fixture halt, then builder edit, green.
4. GBP schemas plus builder validation (AC1.5): schema and builder tests first, then
   edits, green.
5. Existing arch tests and fixtures (AC1.6): update only assertions of removed
   behavior; run the skill's tests green.
6. Run section 7, then reread section 8 and fill the report.

Advisory size: about 8 files and under 30 turns; work clearly beyond it returns a
mismatch with evidence, not a hard cutoff.

## 7. Commands

From the worktree root, after `bun install`:

```bash
export AKROGON_BASE=58f3701efdbd29ea2381cf6e6d6c6d02b16350a9
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Targeted checks (with `./` prefix): `bun test ./.claude/skills/arch-discover-providers/test/`.
Do not run the full suite; B runs it.

## 8. Done-when, evidence and report

Done when AC1.1-AC1.6 hold with red/green evidence for new behavior and section 7
passes. Commit only owned paths in the worktree and return the commit ID with pasted
command results. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
