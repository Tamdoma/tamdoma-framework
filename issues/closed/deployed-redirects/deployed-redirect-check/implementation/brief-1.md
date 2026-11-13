# Worker brief 1 — verdict module + standalone CLI (unit U1)

Worktree: `/home/ivan/.akrogon/worktrees/framework/deployed-redirect-check-u1` (detached HEAD `e8e8c7aa98`).

## 1. Goal

Create `.claude/skills/test-verify/scripts/verify-deployed-redirects.ts`: a pure verdict module plus its standalone CLI, per plan decisions D1, D2, D3, D4, D5, D6 in the leaf's `plan.md`. Criteria proven: brief done-criteria 1, 2, 3, 4.

## 2. Numbered acceptance criteria

The planned tests already exist in `.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` (four `testAsync` cases at the file's tail: "deployed verdict judges redirect and merged row hops", "deployed verdict judges external, live-route and excluded rows", "deployed verdict judges host forms and not-observed URLs", "verify-deployed-redirects CLI returns verdicts over local HTTP and TLS listeners"). They currently fail with `verify-deployed-redirects.ts must exist and export the verdict API`. Your code makes them green; you write and edit no test.

Criterion contract (from brief.md/design.md, binding):

1. `redirect`/`merged` rows (same-site target): each emitted form = exactly 2 hops — hop0 status 301 with `location` resolving (via `new URL(location, requestUrl)`) to exactly `https://<canonical_host><target>`; hop1 status 200. Any other shape (302/307 hop, non-exact Location, more hops, non-200 final, direct 200) fails naming the URL and its hops.
2. `external` rows and `redirect`/`merged` rows whose target starts `https://`: ≥1 hop; hop0 status 301 with `location` literally equal to `target`; any further hops recorded only, never judged.
3. `live-route` rows: exactly one hop, status 200.
4. `excluded` rows: any observed status is `recorded`, never a failure.
5. Host forms: `http://<canonical>/`, `http://<canonical><sample>`, and `https://<host>/`, `https://<host><sample>` per declared host. Every non-final hop must be 301 or 308 with a `location`; the resolved final URL must equal the expected canonical https URL (`https://<canonical>/` root; `https://<canonical><target>` for the sample) with status 200. Sample = first `redirect`/`merged` row with a same-site target by sorted `source`; none ⇒ only roots are requested.
6. Unobservable (`error`, zero hops, or a hop with `status: 0`) ⇒ `not observed` and FAIL for every row kind including `excluded`.
7. Emitted forms: `emittedSourceForms(source, entry, liveRouteSources)` — a verbatim copy of `expectedForms` in `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts` (plus its `isPathLike`/`normalizePath` helpers copied in, never imported from the emitter or the other verifier), with the built-page set replaced by the map's `live-route` sources.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts` — `expectedForms`, `isPathLike`, `normalizePath`, Ajv validation pattern, `import.meta.main` CLI shape. Copy, never import.
- `.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` — the four planned tests (tail of file); their `DeployedRedirectModule` interface is your export contract; the approved-map fixture shape used by `deployedMap`.
- `.claude/skills/dev-build-redirects/schemas/approved-redirect-map.schema.json` — validate `--approved-map` input with the repo's Ajv + addFormats pattern.
- `.claude/skills/dev-build-redirects/scripts/redirect-contract.ts` — `RedirectMap`/`RedirectEntry` types (import type only is acceptable; it is already in the same tsc program).

## 4. Change list and needed interfaces

New file only: `.claude/skills/test-verify/scripts/verify-deployed-redirects.ts` (plus nothing else; `package.json` already lists it in `test:redirect-continuity:tsc`).

Exports (exact names the tests import):

```ts
export interface DeployedRedirectHop { status: number; location?: string }
export interface DeployedRedirectObservation { url: string; hops: DeployedRedirectHop[]; error?: string }
export interface DeployedRedirectRequest { url: string; row_source: string; disposition: string; kind: "row" | "host-form" }
export interface DeployedRedirectUrlResult { url: string; row_source: string; disposition: string; hops: DeployedRedirectHop[]; result: "pass" | "fail" | "recorded" | "not observed"; reason?: string }
export interface DeployedRedirectVerdict { verdict: "PASS" | "FAIL"; urls: DeployedRedirectUrlResult[] }
export const buildDeployedRedirectRequests(input: { map: RedirectMap; canonical_host: string; declared_hosts: string[] }): DeployedRedirectRequest[];
export const deployedRedirectVerdict(input: { map: RedirectMap; canonical_host: string; declared_hosts: string[]; observations: DeployedRedirectObservation[] }): DeployedRedirectVerdict;
export const emittedSourceForms: (source: string, entry: RedirectEntry, liveRouteSources: Set<string>) => string[];
```

- `deployedRedirectVerdict` judges only the URLs `buildDeployedRedirectRequests` produces (match by `url`); a request URL with no observation is `not observed`; extra observations may be ignored (still `pass`/`recorded`/`not observed` per rules).
- For row entries `disposition` in the url result is the map disposition; for host-form entries use the sampled row's `row_source` and `disposition` may be `"host-form"`.
- CLI: `--approved-map <path> --canonical-host <host> [--host <name>]... [--inventory <path>]`; repeatable `--host` (the existing `parseArgs` map in the sibling CLI can't repeat — write a small repeat-aware parser). Validate the map against the approved-map schema (Ajv `allErrors:true, strict:true`, addFormats, like `readValidated`); invalid input throws with context. Observe each request URL with `fetch(url, { redirect: "manual" })`, hop-by-hop up to 5 hops (`new URL(location, currentUrl)`), recording `{status, location}`; a fetch throw or unresolvable URL yields `error`. Print `JSON.stringify({verdict, urls, next_step?})`; `next_step` only when `--inventory` given: `submit the old URLs from <inventory path> to Search Console as a temporary sitemap`. Exit code 1 on FAIL.
- Test seam: env `VERIFY_DEPLOYED_REDIRECTS_PIN` = JSON `{ "<host>": { "ip": "127.0.0.1", "https_port": <n>, "http_port": <n>, "ca_file": <path> } }`. When set and a request host is pinned, fetch `https://<ip>:<https_port><path>` or `http://<ip>:<http_port><path>` with headers `{ host: <original host[:port]> }` and Bun tls `{ ca: <ca_file contents>, serverName: <original host> }` (https only). A pinned host without the needed port is unobservable for that scheme. Unset env = untouched production path. Hostnames in emitted `location` values are re-pinned the same way.
- Keep the module pure for the two exported functions (no fs/network in them); the fetch/pin logic lives in the CLI section (`import.meta.main` and a small exported `observeDeployedRedirects` helper is fine for go-live parity only if trivial — D6 says the CLI owns fetching; do not export extra machinery beyond what is needed).

## 5. Do-not, reasons and exceptions

- Do not edit any test file, `verify-redirect-continuity.ts`, `emit-map.ts`, or any deploy file: interfaces and verdict semantics are locked by the plan; a red or wrong planned test is a mismatch returned to A.
- Do not add a skill route, SKILL.md entry or subroutine: the command is named in extension text only (U4 owns it).
- Do not widen the emitted-forms copy or import it: verifier independence is a locked decision (verify keeps its own copy; this is a third).
- Do not follow redirects inside `fetch` — `redirect: "manual"` and a manual hop loop only.
- Do not add retries, timeouts beyond fetch defaults, or fallback logic not named here.
- Exception for any of the above: return a mismatch with evidence to A instead of changing scope or an interface. Restated: exclusions stand unless A revises this brief.

## 6. Ordered steps

Advisory size: ~1 file (~350 lines), under 12 turns.

1. Write `verify-deployed-redirects.ts` — types, `emittedSourceForms` copy (helpers included), `buildDeployedRedirectRequests`, `deployedRedirectVerdict`, CLI (`import.meta.main`). Criteria 1–7.
2. Run `bun .claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` — all tests green incl. the four new ones.
3. Run `bun run test:redirect-continuity` — green (tsc + fixtures).
4. Commit only `verify-deployed-redirects.ts` with message `feat(redirects): deployed-redirect verdict and standalone check command`.

## 7. Commands

- `bun .claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts`
- `bun run test:redirect-continuity`

Keep output through `akrogon run-check --name <label> -- <cmd>`.

## 8. Done-when, evidence and report

All four planned tests pass with your module; both commands exit 0; single commit on detached HEAD. Report back: changed files and reasons, tests run with results, known limitations, unverified criteria.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
