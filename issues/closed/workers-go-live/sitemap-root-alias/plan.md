# Plan: sitemap-root-alias

Debate off (`debate: no`); synthesized directly from brief and locked design ("1a 2a"). Design wins over brief; no conflicts found.

## Decisions

- D1: `fetchSitemapResource` fetches every sitemap URL (roots and index chunks) with `redirect: "manual"` (`deploy-core.ts:1182`). Retry policy (`retryableSitemapStatus`, 3 attempts, `warnSitemapRetry`, `SITEMAP_FETCH_FAILED`) is unchanged.
- D2: The `response` variant of `SitemapFetchResult` gains `location: string | null` carrying the raw `Location` header; body is read only on status 200 as today.
- D3: `classifySitemapRoots` gains the alias case before its `SITEMAP_HTTP_ERROR` fallthrough: one side's status in `{301, 302, 303, 307, 308}` with `URL.canParse(side.location, side.url)` and `new URL(side.location, side.url).toString() === other.url` and `other.status === 200` returns `other`'s shape and root. Existing 200/404, 200/200, 404/404 outcomes are untouched.
- D4: `SITEMAP_HTTP_ERROR` halt context gains `flat_location` and `index_location` (raw `Location` or `null`); `requireChunkResponse`'s `SITEMAP_HTTP_ERROR` context gains `location`. This answers the design's open question: the names are `flat_location` / `index_location` / `location`, asserted in the criterion-2 and criterion-3 tests.
- D5: `sitemap_verification` evidence is unchanged: an aliased index root records `shape: "flat"`, `resolved_url` the `/sitemap.xml` URL, and direct-flat-root counts. `contracts.ts` and `deploy-log.schema.json` untouched.
- D6: `requireSitemapResponses` is unchanged code; transport failures still halt `SITEMAP_FETCH_FAILED` before classification.
- D7: SKILL.md:274 invariant gains one clause: a root answering a redirect that resolves exactly to the other root counts as that root. `kit/quickref.md` halt list is unchanged (no new codes).

## Read-first

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:1150-1355` — `SitemapFetchResult`, `fetchSitemapResource`, `requireSitemapResponses`, `classifySitemapRoots`, `requireChunkResponse`, `verifyDeployedSitemap`.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:67-72` — `fixtureFetch`/`FetchInput` stub.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:2567-2589` — flat-root acceptance test (evidence shape, request-count style).
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:3090-3201` — index/chunk tests, topology table, retry/transport test.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts:82-120` — `DeployHalt` context type (`string | number | boolean | null`).
- `.claude/skills/dev-cf-workers-deploy/SKILL.md:274` — served-sitemap invariant.
- `issues/chart/workers-go-live/forks/sitemap-alias.md` — fork findings and the recorded manual-redirect proof.

## Interfaces needed

- `SitemapFetchResult` response variant: `{ kind: "response"; url; status; body; attempts; location: string | null }`.
- Alias predicate inside `classifySitemapRoots`: `(side, other) => side.status ∈ {301,302,303,307,308} && side.location !== null && URL.canParse(side.location, side.url) && new URL(side.location, side.url).toString() === other.url && other.status === 200`.

## Waves

Every wave holds one unit — serial-solo: A implements the plan itself, no workers.

### Wave 1

- U1: `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (D1–D4, D6) — owns `SitemapFetchResult`, `fetchSitemapResource`, `classifySitemapRoots`, `requireChunkResponse`.
- U2: `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — owns the three new tests below; needs U1 to turn red to green.
- U3: `.claude/skills/dev-cf-workers-deploy/SKILL.md:274` — owns the invariant clause; needs U1 (documents landed behavior).

## Tests (written and committed before product code)

All three are new tests in `deploy-core.test.ts` after the "classifies root topology" test (~line 3139), stubbing `globalThis.fetch` via `fixtureFetch` like their neighbors. Each is run via `akrogon run-check`; the suite command is `bun test --timeout=30000 --test-name-pattern "<name>" ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`.

1. `sitemap root alias resolves to the other root` — table over statuses `{301,302,303,307,308} × {index→flat, flat→index}`: the redirecting root returns the status with `Location` (relative for the 301 index→flat case, absolute for the flat→index case); the target returns 200 `urlset`/`sitemapindex` as today. Asserts the resolved evidence (`shape`, `resolved_url` = the 200 root's URL, `leaf_entry_count`) and exactly two root requests (index direction adds one chunk request). Red before the change: default-follow treats both roots as 200 → `SITEMAP_MULTIPLE_ARTIFACTS`.
2. `sitemap root alias rejects non-target redirects` — table: missing `Location`, unparseable `Location` (`http://[`), different path (`/other.xml`), added query (`/sitemap.xml?x=1`), other host, self-redirect (`Location: /sitemap-index.xml` on the index request), both roots 301→each other, and target non-200 (index 301→flat, flat 404). Each asserts `SITEMAP_HTTP_ERROR` (never `SITEMAP_MULTIPLE_ARTIFACTS`), `flat_status` + `index_status`, and `flat_location`/`index_location` (raw value or `null`). Red before the change: the `*_location` context keys do not exist.
3. `sitemap chunk redirect and dual 200 roots halt` — (a) a chunk answering 301 `Location: /sitemap-1.xml` halts `SITEMAP_HTTP_ERROR` with `context.chunk_url`, `context.status_code` and `context.location`; (b) two independent 200 roots halt `SITEMAP_MULTIPLE_ARTIFACTS` (existing table row, re-asserted here under the new fetch mode). Red before the change: `requireChunkResponse` context has no `location` key.

Existing coverage kept: transport failure → `SITEMAP_FETCH_FAILED` (criterion 2's second half) is proven by `sitemap verifier retries transient HTTP and transport failures with distinct halt codes` (`deploy-core.test.ts:3177`), unchanged.

The test commit (`276aed9e5`, on the leaf branch before product code) carries the `Test-Change` trailer.

## Criterion proofs

1. Criterion 1 → test 1. Command: `akrogon run-check --name c1-alias-roots -- bun test --timeout=30000 --test-name-pattern "sitemap root alias resolves" ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`. Observes the real boundary: stubbed `globalThis.fetch` returning constructed 3xx/200 `Response`s, the exact surface `redirect: "manual"` exposes; proves a root redirect no longer halts `SITEMAP_MULTIPLE_ARTIFACTS`/`SITEMAP_HTTP_ERROR` and records flat/index evidence. Red before the change: `check c1-alias-roots: 1` — `DeployHalt: SITEMAP_HTTP_ERROR ... flat_status: 200, index_status: 301` (stubbed fetch bypasses follow-mode, the classifier lacks the alias case). Size: seconds. Rerun: deploy-core sitemap code changes.
2. Criterion 2 → tests 2 + existing retry test. Command: `akrogon run-check --name c2-non-alias-redirects -- bun test --timeout=30000 --test-name-pattern "sitemap root alias rejects|retries transient HTTP and transport" ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`. Observes the halt code and full context on every rejected redirect shape plus the transport retry boundary. Red before the change: `check c2-non-alias-redirects: 1` — `flat_location`/`index_location` keys absent from context; the existing retry test passes and is kept as the transport-failure proof. Size: seconds. Rerun: same.
3. Criterion 3 → test 3. Command: `akrogon run-check --name c3-chunk-and-dual -- bun test --timeout=30000 --test-name-pattern "sitemap chunk redirect" ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`. Observes the chunk halt context and the preserved dual-200 halt. Red before the change: `check c3-chunk-and-dual: 1` — `location` key absent from the chunk halt context. Size: seconds. Rerun: same.

## Preconditions

- `bun install --frozen-lockfile --backend=copyfile` in the worktree before running tests (no `node_modules` present; the leaf-worktree-needs-bun-install lesson).
- No credentials: `env_names` empty, no `Missing:` lines in `akrogon status`.

## Docs affected

- `.claude/skills/dev-cf-workers-deploy/SKILL.md` line 274 — invariant clause per D7.
- No other agent or human doc touched; `kit/quickref.md` halt list unchanged.
