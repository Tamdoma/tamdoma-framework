# Plan: admin-csp

Brief: `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-worker.ts` `wrapResponse` keeps an upstream `Content-Security-Policy` on `/_emdash` and `/_emdash/...` and sets the site CSP there only when the response has none; outside the namespace and preview noindex unchanged (#274).

## Decisions

- D1 — `wrapResponse` sets `Content-Security-Policy` from `cspPolicyJson.header` unless `emdashOwned && response.headers.has("Content-Security-Policy")`. One guard around the existing single `headers.set`; the `emdashOwned` computation at `pattern-emdash-worker.ts:61` is reused. No copy of core's builder, no directive merging (locked design, O10).
- D2 — Redirect/410 table responses keep the site CSP unconditionally (their upstream `Response` never carries a CSP, so the same guard does it; no special case).
- D3 — The fixture site's generated copy `test/emdash-kit/site/src/worker.ts` is re-applied byte-identically from the pattern (the kit publication path; README: copy byte-unchanged).
- D4 — Criterion 4's expected policy is imported from the site's installed `node_modules/emdash` (`emdash@1.0.1`, pinned by `site/bun.lock`): `requireFromSite.resolve("emdash")` → package root → `src/astro/middleware/csp.ts`, imported under Bun (`import type` imports erase). `dist` does not re-export `buildEmDashCsp`; the shipped `src/` file is the pinned core's real builder. Called as `buildEmDashCsp(undefined, "https://storage.example.test")` so the expected policy carries a derived `connect-src` storage origin plus `form-action 'self'`.
- D5 — No production-mode core runtime proof (locked amendment): which core responses carry a CSP is read from `node_modules/emdash/src/astro/middleware/auth.ts:304-338` and `routes/api/media/file/[...key].ts:82-89`, not run. Report states this limit; the admin UI effect is not claimed.
- D6 — Docs updated where they describe the wrapper's CSP claim: `kit/README.md` (pattern entry), `kit/quickref.md` (pattern line), `libraries/csp-security-guide.md` ("sets Content-Security-Policy on every response it generates" → sets it on generated responses, and on `/_emdash` only when the response has none). SKILL.md has no verbatim claim; untouched.

## Read first

- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-worker.ts` (`wrapResponse`, `emdashOwned` at :61, CSP set at :68)
- `.claude/skills/dev-build-astro/test/emdash-kit/worker-response.test.ts` (adapter stub, `workerFetch` cases)
- `.claude/skills/dev-build-astro/test/emdash-kit/site/src/worker.ts` (generated copy, byte-identical to pattern)
- `node_modules/emdash/src/astro/middleware/auth.ts:304-338` (which core responses set the admin CSP; prod only)
- `node_modules/emdash/src/astro/routes/api/media/file/[...key].ts:82-89` (media sandbox CSP literal)
- `node_modules/emdash/src/astro/middleware/csp.ts` (`buildEmDashCsp`, `getConfiguredStorageEndpoint`)
- `.claude/skills/dev-build-astro/kit/README.md`, `kit/quickref.md`, `libraries/csp-security-guide.md` (doc claims)
- `.claude/hooks/tests/csp-spine.test.ts` stage 6 (loads the real pattern in-process; redirect assertion stays green — redirects are non-`/_emdash`)
- `.claude/hooks/tests/csp-build-materialization.test.ts` (asserts `headers.set("Content-Security-Policy"` exists in the source — stays true)

## Interfaces

- `cspPolicyJson.header` — compiled site CSP string (unchanged input).
- `emdashOwned` — `pathname === "/_emdash" || startsWith("/_emdash/")` (existing).
- `buildEmDashCsp(registry?, storageEndpoint?)` — read-only import in the test only; no kit code touches core.

## Waves

Every wave ends up holding one unit → serial-solo; A implements the plan itself, no workers.

- U1 (implementation, after the committed test): `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-worker.ts` (guard + doc comment), `.claude/skills/dev-build-astro/test/emdash-kit/site/src/worker.ts` (same edit, byte-identical), `kit/README.md`, `kit/quickref.md`, `libraries/csp-security-guide.md`. Shared test resource: the `emdash-kit` Miniflare fixture. Depends on the test commit below.

Committed at plan.synthesis (before product code): `worker-response.test.ts` — `/_emdash` keeps its own CSP; upstream-CSP byte-identical (media sandbox + real `buildEmDashCsp` on `/_emdash/admin`); `/_emdash` no-CSP gets site CSP; `/_emdash-other` boundary. Existing-expectation change: `/_emdash keeps its own headers…` now asserts the upstream CSP survives — `Test-Change:` trailer cites #274 and this brief.

## Docs

Affected docs, one line each:
- `kit/README.md` — pattern description gains the `/_emdash` upstream-CSP keep rule.
- `kit/quickref.md` — same, on the `pattern-emdash-worker.ts` line.
- `libraries/csp-security-guide.md` — "every response it generates" sentence gains the `/_emdash` exception.
- `learnings/LESSONS.md` — no new lesson; no mechanism worth reusing beyond this leaf.
- No agent doc, orchestrator doc or schema affected.

## Acceptance criteria → evidence

| Criterion | Observation | Command | Size | Rerun trigger |
|---|---|---|---|---|
| 1. `/_emdash` CSP kept byte-identical incl. media sandbox | `workerFetch` GET `/_emdash` → `default-src 'unsafe-inline'`; `/_emdash/api/media/file/img.png` → `sandbox; default-src 'none'; img-src 'self'; style-src 'unsafe-inline'` at the response boundary (post-wrap) | `bun test ./.claude/skills/dev-build-astro/test/emdash-kit/worker-response.test.ts` (tests `/_emdash keeps its own CSP and headers`, `an upstream CSP on /_emdash paths is kept byte-identical`) | minutes (fixture `bun install`, then ~2 s) | any edit to `wrapResponse` or the stub |
| 2. `/_emdash` with no CSP gets site CSP | `/_emdash/api/health` → `cspPolicy.header` (fixture's real compiled policy) | same file, test `a /_emdash response without an upstream CSP gets the site CSP` | same | same |
| 3. `/_emdash-other`, `/`, other paths get site CSP + security headers; non-canonical noindex | `/_emdash-other` (upstream CSP `default-src 'boundary'`) → replaced by `cspPolicy.header` + full merged map; `/` and existing canonical/non-canonical cases unchanged | same file, tests `/_emdash-other is outside the namespace`, `canonical-host responses carry the merged security headers`, `non-canonical hosts carry noindex` | same | same |
| 4. `/_emdash/admin` keeps the pinned core's real `buildEmDashCsp` output | response CSP equals `buildEmDashCsp(undefined, "https://storage.example.test")` imported from the site's `node_modules/emdash@1.0.1`, `form-action 'self'` present | same file, test `an upstream CSP on /_emdash paths is kept byte-identical` | same | emdash version bump or stub edit |

Proof machinery: all existing — `createFixtureRoot`, `createRequire`, Bun import of shipped `src/*.ts`, `workerFetch`. No new machinery.

## Red evidence (planned tests on unchanged product code)

`akrogon run-check --name 'worker-response' -- bun test ./.claude/skills/dev-build-astro/test/emdash-kit/worker-response.test.ts` → exit 1, `check worker-response: 1 issues/open/emdash-launch/admin-csp/admin-csp/implementation/check-worker-response-1792279966083-1588144.log`:

- `/_emdash keeps its own CSP and headers, gains noindex` — expected `default-src 'unsafe-inline'`, received site policy (wrapper replaced upstream CSP).
- `an upstream CSP on /_emdash paths is kept byte-identical` — expected `sandbox; default-src 'none'; …`, received site policy.
- 8 other tests pass, incl. the no-CSP and `/_emdash-other` boundary cases (today's behavior, pinned).

Deliberate break (check.fix): restore the unconditional `wrapped.headers.set("Content-Security-Policy", cspPolicyJson.header)` → criteria 1 and 4 go red as above.

## Blockers

None. `akrogon status admin-csp` shows no `Missing:` env lines; the design names no credentials.
