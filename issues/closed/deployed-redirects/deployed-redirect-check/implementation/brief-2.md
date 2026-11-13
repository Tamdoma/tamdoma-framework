# Worker brief 2 — probe, collector, contracts, schemas, halt code (unit U2)

Worktree: `/home/ivan/.akrogon/worktrees/framework/deployed-redirect-check-u2` (detached HEAD `e8e8c7aa98`).

## 1. Goal

Extend the domain-readiness probe and the deploy contracts/schemas per plan decisions D7, D8, D11 in the leaf's `plan.md`. Criterion proven: brief done-criterion 5, plus the type/schema surface criteria 6 and 7 need (the go-live call site is U3's, not yours).

## 2. Numbered acceptance criteria

The planned tests exist at the tail of `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` ("route probe records hops across scheme and host changes", "route probe keeps readiness observations free of hops"). They currently fail (`requests` ignored → 0 observations; collector returns `CustomDomainReadiness` not `{readiness, resolveVerifiedAddress}`). Your code makes them green without changing the tests; every existing test in that file must stay green.

Contract (binding):

1. `RouteProbeInput` gains `requests?: { url: string }[]` and `declared_hosts?: string[]`.
2. `createRouteProbe` options gain `port_http?: number` (default 80; `port` stays the TLS port default 443).
3. Per `requests[]` entry, the observation is `{ path: <the request url>, status: <final status or 0>, hops: [{status, location?}] }` — one hop recorded per request made, in order, `location` = that response's Location header.
4. Each hop honors its URL's scheme/host/port: `http:` uses `node:http` on `port_http` (default 80), `https:` uses `node:https` on `port` (default 443), Host header and `servername` = URL host, `ca` = options `ca`.
5. Address pinning: the request's own host starts at `input.address` when `normalizeReadinessTarget(host) === normalizeReadinessTarget(input.hostname)` else `resolveVerifiedAddress(host)`; null ⇒ `{status:0}` recorded, chain ends. For a hop to a host in `declared_hosts` the same resolution applies; for a hop to a host outside `declared_hosts` (when `declared_hosts` is provided) the chain stops — the refusing hop's status+location are already recorded and no request to the outside host is made. When `declared_hosts` is absent, keep today's behavior (outside hosts resolve via `resolveVerifiedAddress`). >5 hops or a parse-failure on a Location ends the chain with `status: 0`.
6. `route_paths` calls keep today's exact behavior and return `{path, status}` with NO `hops` field — existing readiness evidence is byte-identical.
7. `RouteObservation` (in `contracts.ts` `CustomDomainReadiness.routes` item type) gains optional `hops?: { status: number; location?: string }[]`.
8. `collectCustomDomainReadiness` returns `{ readiness: CustomDomainReadiness; resolveVerifiedAddress: (host: string) => Promise<string | null> }` — the closure it already builds; the canonical verified address stays in `readiness.verified_address`. Its only caller is `runGoLive` in `deploy-core.ts`, which you must also update (call-site edit only: destructure the result; the old-URL call itself is U3's).
9. `contracts.ts`: `GoLiveHandoff.inputs` gains optional `approved_redirect_map_path?: string` and `existing_url_inventory_path?: string`; `GoLiveEvidence` gains `old_url_check: "run" | "not requested" | "skipped (dry run)" | "skipped (cutover not confirmed)"` (required) and `old_url_verdict?: { verdict: "PASS" | "FAIL"; urls: Array<{ url: string; row_source: string; disposition: string; hops: Array<{ status: number; location?: string }>; result: string; reason?: string }>; map_path: string; inventory_path?: string; next_step?: string }`; `JoinGoLiveEvidence` gains required `old_url_check: "not run (join mode)"`.
10. `halt-codes.ts`: add `"OLD_URL_CHECK_FAILED"` to `HALT_CODES` and `OldUrlCheckHalt extends DeployHalt` carrying `readonly verdict` typed loosely (`unknown` or the contracts verdict type) — mirroring `ReadinessHalt`.
11. `deploy-handoff.schema.json` go_live `then` gains both optional `{"type":"string"}` properties (its `unevaluatedProperties: false` currently rejects them).
12. `deploy-log.schema.json`: go_live v2 evidence `required` gains `old_url_check`, `properties` gains `old_url_check` (enum of the four strings) and `old_url_verdict` (object with required `verdict`,`urls`,`map_path`, optional `inventory_path`,`next_step`; `urls` items with required `url`,`row_source`,`disposition`,`hops`,`result`, `result` enum `"pass"|"fail"|"recorded"|"not observed"`, `hops` items `{status:number, location?:string}`); the join go_live (2.0.0 offer_slug) schema gains required `old_url_check` (const `"not run (join mode)"`); `customDomainReadiness`'s `routes` item (`routeReadiness` `$def` or inline) gains optional `hops`.
13. `deploy-error.schema.json`: `error_code` enum gains `OLD_URL_CHECK_FAILED`; `properties` gains `old_url_verdict` (same object shape as the log schema — extract a shared `$def` if both files' conventions allow, else duplicate; check how the file declares `$defs` first).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/domain-readiness.ts` — `fetchRouteOnce`, `createRouteProbe`, `collectCustomDomainReadiness`, `resolveVerifiedAddressForHost`, `normalizeReadinessTarget`.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` — `RouteObservation` site, `GoLiveHandoff`, `GoLiveEvidence`, `JoinGoLiveEvidence`.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` — `HALT_CODES`, `DeployHalt`, `ReadinessHalt`.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — the `collectCustomDomainReadiness` call (~line 3991), `writeGoLiveEvidence`, and `runJoinGoLive` evidence (~line 2293).
- `.claude/skills/dev-cf-workers-deploy/data/{deploy-handoff,deploy-log,deploy-error}.schema.json`.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — the two planned tests at the tail; the stub `probe_routes` already handles `requests`/`request_hops`.

## 4. Change list and needed interfaces

Owned paths:
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/domain-readiness.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts`
- `.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json`
- `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json`
- `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json`
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — ONLY three edit sites: (a) the `collectCustomDomainReadiness` call destructure (`const readinessResult = await collectCustomDomainReadiness(...)`, then `const customDomainReadiness = readinessResult.readiness;` — `readinessResult` stays for U3); (b) `runJoinGoLive` adding `old_url_check: "not run (join mode)"` to its evidence object; (c) `writeGoLiveEvidence` adding `old_url_check` to the evidence object with the value `dryRun ? "skipped (dry run)" : (!confirmed ? "skipped (cutover not confirmed)" : "not requested")` — a deliberate stub for the confirmed path so the now-required schema field exists; U3 replaces `"not requested"` with the real `run`/verdict logic.

No other file. `deploy-core.ts` edits beyond those three sites are U3's.

## 5. Do-not, reasons and exceptions

- Do not write or edit tests; a red or wrong planned test is a mismatch.
- Do not implement the go-live old-URL call, the `OldUrlCheckHalt` throw site, `writeFailure`'s verdict serialization or `old_url_verdict`/`old_url_check: "run"` evidence values: U3 owns `deploy-core.ts` call-site logic; you own types, probe, collector return, join-mode line, the `old_url_check` stub, schemas, the new halt class.
- Do not bump `_schema_version` consts (repo practice adds required fields without bumping; the `.claude/schemas/` gate does not cover `data/`).
- Do not change `classifyReadiness`, readiness evidence shape for `route_paths`, or `createTlsProbe`.
- Do not make `declared_hosts` refusal throw: it ends the chain with `status: 0` recorded (verdict-side "not observed" is the caller's judgment).
- Exception: return a mismatch with evidence instead of changing scope or interfaces. Restated: exclusions stand unless A revises this brief.

## 6. Ordered steps

Advisory size: 7 files, under 20 turns.

1. `domain-readiness.ts`: `RouteProbeInput` fields, `createRouteProbe` `port_http` + per-request hop loop (scheme-aware request honoring host/port; keep `fetchRouteOnce` or a renamed twin taking the URL), `collectCustomDomainReadiness` return shape.
2. `contracts.ts`: `RouteObservation.hops`, handoff/evidence fields.
3. `halt-codes.ts`: code + `OldUrlCheckHalt`.
4. `deploy-core.ts`: collector call destructure; join evidence `old_url_check`; `writeGoLiveEvidence` `old_url_check` stub.
5. Three schema files.
6. `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — green incl. the two new tests. This file's own test list is the runner; it takes ~60s.
7. Commit each logical change or one commit `feat(deploy): route-probe hops, old-url contracts and schemas` — your choice; commits must not touch test files (they already contain the planned tests; your `probe_routes` stub support was committed at planning).

## 7. Commands

- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`

Keep output through `akrogon run-check --name <label> -- <cmd>`.

## 8. Done-when, evidence and report

Both new probe tests pass and every previously-green test in the file stays green (your `old_url_check` stub keeps the schema-required field present; the C6 go-live old-URL cases and the join case stay red for U3 — the join case goes green with your `runJoinGoLive` line). Commit(s) on detached HEAD. Report: changed files and reasons, tests run with results, known limitations, unverified criteria.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
