# Plan: emdash-access-gate

Direct synthesis (debate: no). Source: brief.md + design.md + live worktree at AKROGON_BASE 384c2599f. No brief/design conflict found; nothing deferred to review on that front.

## Credentials (checked 2026-09-30, values never printed)

`bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env -e` presence check:

- TAMDOMA_CF_ACCOUNT_ID: present
- TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN: present
- TAMDOMA_EMDASH_ADMIN_EMAIL: present

No human-only credential blocker. The worktree has no `.env` (gitignored, not copied); every live command below runs with `bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env`. Never copy secrets into the worktree.

Preconditions verified read-only (status/count only, same session):

- `GET /access/apps` and `GET /access/service_tokens`: 200, success, empty. Zero Trust is open and the token reads both surfaces.
- `emdash-gate-proof` worker absent; 30 other scripts untouched. Clean slate for criterion 2.
- Unprovable until first live create: token write on Access surfaces. A 403 there surfaces as `ACCESS_CREATE_FAILED`; the operator then grants Access: Apps and Policies Edit + Access: Service Tokens Edit under My Profile > API Tokens.

## Decisions

- D1: cf-rest additions go through the existing `request<T>`. `RestFailureCode` gains `ACCESS_CREATE_FAILED`. Existing `listAccessApps`/`listAccessServiceTokens` shapes (`[{id}]`) stay unchanged; they already satisfy closeGate's absent-by-ID proof.
- D2: New cf-rest methods: `createAccessServiceToken(name, duration)`, `deleteAccessServiceToken(id)`, `createAccessApp(input)`, `getAccessApp(id)`, `deleteAccessApp(id)`. `getAccessApp` returns destinations + policies for read-back validation. Request bodies copy probes verbatim: S2/S6 worker-destination app, S5 path apps + more-specific bypass app. Token duration `24h` (proven value); app `session_duration` also `24h` (plan choice, not probe-recorded; live run proves acceptance).
- D3: `AccessCredentials = {clientId, clientSecret}` overrides `toJSON` and `util.inspect.custom` to `"[redacted]"`, and `openGate` passes both values to `registerSecret` so `redact()` strips them from any captured output. Credentials appear in no record, evidence, or log by construction.
- D4: `GateRecord = {plan, app_ids, token_id, created_at, proofs, closed_at?}` written at `<dirname(project-config)>/access-gate.json` right after the first create and updated after each create. `openGate` halts `ACCESS_GATE_ALREADY_OPEN` when a record without `closed_at` exists.
- D5: `proveGate` polls each gated expectation (bounded: 6 attempts, ~90s budget, attempts recorded) instead of single-shot, because Access edge propagation is not instant. Exhaustion halts `ACCESS_PROOF_FAILED`. Gated = anonymous 302 whose Location host ends `.cloudflareaccess.com` (manual redirect mode). Service-token path passes on anything else.
- D6: `closeGate` deletes apps first, then the token, then requires zero ID matches in both lists (`ACCESS_DELETE_UNPROVEN` otherwise). Deletes are idempotent: not-found on delete counts as deleted (deleteBuildTrigger/12019 precedent), the list proof still decides. `closeGate` proves control-plane deletion only; edge propagation wait (~20s per S5) belongs to the caller (L8), not this leaf.
- D7: CLI parses `process.argv` by hand (check-font-delivery.ts precedent, no new deps). `check --plan worker|paths --admin-email-env <NAME> [--allow <p>...] [--bypass <p>...] --project-root --project-config --registry`; `close --project-config --registry`. `--registry` resolves only account ID + API token via existing `resolveAccount`. Admin email is read from the named env and empty halts before any call. `close` uses the CF API token from the registry, never gate credentials (criterion 4's "no credentials" = no AccessCredentials).
- D8: Unit tests fake at the `fetch`/`Bun.spawn` seam following emdash-profile.test.ts (`installFetchStub`/`installSpawnStub` shapes). The new methods on `CfRestClient` require adding five throwing stubs each to `createRollbackClient` (deploy-core.test.ts) and `baseClient` (emdash-profile.test.ts); `emdashBringUpClient` inherits via spread.
- D9: The recorded live path-freeze `check` record ships under `test/fixtures/access-gate/` with capture date + exact capture command in a README line. Secret-free by D3/D4.
- D10: `kit/quickref.md` stays untouched. Its halt-code list is already stale at base (missing all nine EMDASH_* codes); partially patching a stale enumeration outside this leaf's owned surface is worse than leaving it. Flagged here for the owning leaf, not this one.
- D11: Placeholder worker for live proofs is a one-file module in a throwaway project folder with project-local wrangler 4.143.1, deployed via L4's `createWranglerRunner` (verified present in worktree). Custom domain via existing `attachCustomDomain`. Implement-time check first: `zoneByName("tamdoma.ai")` non-null, else stop and report (human: zone must exist in the TAMDOMA account).
- D12 (corrected 2026-09-30 during implement): `skills:typecheck` is GREEN at base with dependencies installed (worker worktrees, exit 0, confirmed by A in u4 worktree). The 26 render-page.ts errors from plan time were a missing-`node_modules` artifact: the lane worktree never had `bun install` run, so `tsc` resolved without type declarations and `markdown-it` resolution failures cascaded. Criterion 6 reads as written: `bun run skills:typecheck` exits 0. The lane gets `bun install` before final verification.

No ordering dependency: L4 surfaces (`createWranglerRunner`, `resolveAccount`, list stubs) are present at AKROGON_BASE. `blocked-by: emdash-deploy-profile` in state.yaml is merge order only.

Open limitation: D2's app `session_duration: "24h"` and D5's poll budget are tuned from probe notes plus one account's edge behavior, not from a recorded probe value. If the first live run rejects the duration string or the budget proves short, the fix lands here with a fail-first unit test per the standing slow-run rule, and this section gets updated with the observed value.

## Read-first paths

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` (request helper, list stubs to extend around)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` (HALT_CODES array)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` (ProjectDeployConfig, workers_dev_post_go_live)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/env-resolver.ts` (resolveAccount)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/wrangler-runner.ts` (createWranglerRunner)
- `.claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts` (fetch/spawn stub precedents, baseClient)
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (createRollbackClient fake, ~line 480)
- `.claude/skills/_shared/libraries/secret-env/index.ts` (registerSecret/redact/readSecret)
- `.claude/skills/_shared/libraries/cf-transport/index.ts` (requestCf, CfTransportError kinds)
- `.claude/skills/dev-cf-workers-deploy/data/emdash-env.template` (TAMDOMA_* names)
- `package.json` (`skills:typecheck` file list, `test:cf-workers-deploy`)
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` (Invariants tail, where the Access gate section lands)

## Needed interfaces

```ts
// cf-rest.ts additions
type AccessDestination = { type: "worker"; worker_id: string } | { type: "public"; uri: string };
type AccessInlinePolicy =
  | { name: string; decision: "allow"; include: [{ email: { email: string } }] }
  | { name: string; decision: "non_identity"; include: [{ service_token: { token_id: string } }] }
  | { name: string; decision: "bypass"; include: [{ everyone: {} }] };
type AccessAppInput = { name: string; type: "self_hosted"; destinations: AccessDestination[]; policies: AccessInlinePolicy[]; session_duration: string }; // N10(a): type proven required live
type AccessServiceTokenCreated = { id: string; client_id: string; client_secret: string };
type AccessAppReadback = { id: string; destinations: AccessDestination[]; policies: Array<{ decision: string }> };
// CfRestClient gains:
createAccessServiceToken(name: string, duration: string): Promise<AccessServiceTokenCreated>;
deleteAccessServiceToken(id: string): Promise<void>;
createAccessApp(input: AccessAppInput): Promise<{ id: string }>;
getAccessApp(id: string): Promise<AccessAppReadback>;
deleteAccessApp(id: string): Promise<void>;

// access-gate.ts (new)
type AccessCredentials = { clientId: string; clientSecret: string }; // redacted toJSON/inspect
type GatePlan = { kind: "worker"; workerTag: string; adminEmail: string; baseUrl: string }
  | { kind: "paths"; host: string; allowPaths: string[]; bypassPaths: string[]; adminEmail: string; publicProbes: string[] };
workerGatePlan(workerTag: string, adminEmail: string, baseUrl: string): GatePlan; // empty email halts before any call; baseUrl from config workers_dev_url per N1
pathFreezePlan(host: string, allowPaths: string[], bypassPaths: string[], adminEmail: string, projectConfig: ProjectDeployConfig): GatePlan; // keep_enabled halts ACCESS_FREEZE_WORKERS_DEV_ENABLED
openGate(client: CfRestClient, plan: GatePlan, recordPath: string): Promise<{ record: GateRecord; credentials: AccessCredentials }>;
proveGate(record: GateRecord, credentials: AccessCredentials): Promise<GateProof>;
closeGate(client: CfRestClient, record: GateRecord, recordPath: string): Promise<GateClosure>;
accessHeaders(credentials: AccessCredentials): Record<string, string>; // CF-Access-Client-Id/Secret
emdashHeadersValue(credentials: AccessCredentials): string; // newline-joined pair for EMDASH_HEADERS

// run-access-gate.ts (new): check|close as in D7; record at <dirname(project-config)>/access-gate.json
```

Halt codes added: `ACCESS_CREATE_FAILED`, `ACCESS_READBACK_MISMATCH`, `ACCESS_PROOF_FAILED`, `ACCESS_DELETE_UNPROVEN`, `ACCESS_GATE_ALREADY_OPEN`, `ACCESS_FREEZE_WORKERS_DEV_ENABLED`.

## Ordered checklist

1. halt-codes.ts: add the six codes (crit 1, 6).
2. cf-rest.ts: D1/D2 types + five methods (crit 1).
3. access-gate.ts: builders, open/prove/close, header helpers per D2-D5 (crit 1, 2, 3).
4. run-access-gate.ts: check + close per D7 (crit 2, 3, 4).
5. test/access-gate.test.ts: body shapes, all six halt paths, secret-leak grep per D8 (crit 1, 4).
6. deploy-core.test.ts `createRollbackClient` + emdash-profile.test.ts `baseClient`: add five stubs each (keeps suite green).
7. package.json: append the three files to `skills:typecheck` (crit 6, read per D12).
8. SKILL.md: short "Access gate" section naming library, CLI, halt codes; no new deploy action or route.
9. Live: criterion 2 worker-plan check on `emdash-gate-proof`, then criterion 3 paths-plan check on `emdash-gate-proof.tamdoma.ai`; capture the paths record into test/fixtures/access-gate/ (D9, D11).
10. Cleanup: delete placeholder worker + custom domain, list read-back proves absent (crit 5).

Docs affected:

- Agent doc `.claude/skills/dev-cf-workers-deploy/SKILL.md`: add the "Access gate" section (one section, library + CLI + halt codes).
- Human docs: none affected.

## Acceptance: criterion to proof

1. Bodies, halts, leak grep. Proof: `bun test ./.claude/skills/dev-cf-workers-deploy/test/access-gate.test.ts` (`./` prefix required). Catches: wrong Access request shapes, missing halt paths, credential recorded/logged. Size: seconds. Rerun: any change to files in steps 1-6.
2. Live worker gate on TAMDOMA. Proof: `bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env .claude/skills/dev-cf-workers-deploy/scripts/run-access-gate.ts check --plan worker --admin-email-env TAMDOMA_EMDASH_ADMIN_EMAIL --project-root <throwaway> --project-config <cfg> --registry <registry>`; record shows anonymous 302s on `/`, `/_emdash/admin/setup`, `POST /_emdash/api/setup/admin`, token `GET /` 200, then app + token absent from both lists. Catches: worker-destination app shape wrong, policy precedence wrong, close incomplete. Size: minutes. Rerun: any change to gate library, CLI, or cf-rest Access calls.
3. Live path freeze on `emdash-gate-proof.tamdoma.ai`. Proof: same CLI with `check --plan paths --allow /_emdash/admin --allow /_emdash/api --bypass /_emdash/api/media/file ...`; record shows anonymous `/` 200, media file answered by Worker, admin/manifest/content-write 302s, token admin answered by Worker, then all apps + token absent. Catches: public-destination URI shape wrong, bypass precedence wrong, canonical-host scoping wrong. Size: minutes. Rerun: same trigger as 2.
4. `close` on a written open record with fake client. Proof: unit test inside access-gate.test.ts running the close path (no AccessCredentials in scope), asserting deletes + list proof + `closed_at`. Catches: recovery path needing secrets or skipping proof. Size: seconds. Rerun: any change to closeGate or the close subcommand.
5. Cleanup. Proof: worker + custom domain deleted; `workers/scripts` list and domains list read-back absent (commands recorded in the implementation report with dates). Catches: leaked live state, cost/namespace drift. Size: minutes. Rerun: after any live run that creates the placeholder or domain.
6. Typecheck (after `bun install`). Proof: `bun run skills:typecheck` exits 0 (D12, corrected baseline is green). Catches: type drift in new/changed files. Size: minutes. Rerun: any TS change in this leaf.

Full-suite guard after steps 1-8: `bun test ./.claude/skills/dev-cf-workers-deploy/test/` green (base: 220 pass).

## Implementation notes (2026-09-30, implement pass)

N1 (refines D7): `workerGatePlan` takes a required `baseUrl`: `workerGatePlan(workerTag, adminEmail, baseUrl)`. The CLI reads it from project-config `workers_dev_url`. Rationale: `proveGate(record, credentials)` has no config access, so the record must carry the probe base. The design names function names only, not arity, so this refines rather than conflicts.

N2 (refines D7): the CLI resolves the tag with a local `resolveWorkerTag(client, workerName)` (listWorkerScripts match, halt `INVALID_CONFIG` when absent). deploy-core's `workerTagFor` stays private: its halt contract (`WORKER_ESTABLISH_FAILED`, bring-up phase) is wrong for gate use. deploy-core.ts is untouched by this leaf.

N3 (refines D7): `--project-config` may be relative; the CLI resolves it against `--project-root`. Record path stays `<dirname(resolved project-config)>/access-gate.json`.

N4 (refines D5): exact probe derivation in `proveGate`. Worker plan: anonymous `GET /`, `GET /_emdash/admin/setup`, `POST /_emdash/api/setup/admin` (empty JSON body) must read gated; authed `GET /` must pass. Paths plan: anonymous `GET` of each allowPath must read gated; anonymous `GET` of each bypassPath and each bypassPath plus `/x` must pass; anonymous `GET` of each publicProbe must return 200; when allowPaths includes `/_emdash/api`, anonymous `GET /_emdash/api/manifest` and `POST /_emdash/api/content/pages` (empty JSON body) must read gated; authed `GET` of each allowPath must pass. All probe fetches use `redirect: "manual"`; gated means 302 with a Location host ending `.cloudflareaccess.com`.

N5 (refines D4): record JSON is `{plan, app_ids: string[], token_id: string, created_at: iso, proofs: {prove: GateProof|null, close: GateClosure|null}, closed_at: iso|null}`. `GateProof = {checks: [{url, method, authed, status, location_host, verdict: "gated"|"passed"}], proved_at}`. `GateClosure = {app_ids_absent: string[], token_absent: boolean, closed_at}`. Plain `writeFile` (no shared atomic helper; crash between writes is recovered by `close`).

N6 (refines steps 5-7 order): fake-client stubs land in the same commit as the `CfRestClient` growth so no intermediate commit breaks existing tests; `test/access-gate.test.ts` is created by the library unit and extended by the CLI unit sequentially; the package.json typecheck entry lands after all three files exist because tsc fails on missing listed files.

N7 (refines D7): `run-access-gate.ts` exports deps-injectable `runCheck`/`runClose` (client factory + fetch) for unit tests; the argv main is a thin wrapper. `DeployHalt` prints redacted `CODE: message` on stderr and exits 1; stdout prints only the record path plus a proved/closed summary.

N8 (refines D1): new cf-rest methods use phase `"access-gate"`. Transport failures map to `ACCESS_CREATE_FAILED` for creates and `getAccessApp`, and to `ACCESS_DELETE_UNPROVEN` for deletes (a failed delete is unproven by definition). Content mismatch on read-back is `ACCESS_READBACK_MISMATCH` in the gate library, not cf-rest.

N9 (2026-09-30, from brief-1 worker evidence; revises D10): `data/deploy-error.schema.json` `error_code.enum` must deep-equal `HALT_CODES`, and every `HALT_CODES` entry must appear in `kit/quickref.md` (both enforced by deploy-core.test.ts:4862-4863). Brief-1 therefore also appends the six codes to the schema enum (version stays `1.2.0`) and to quickref's enumerated Halt Codes list. The EMDASH_* prose-only coverage stays as-is (out of scope).

N10 (2026-09-30, as-built from live run): (a) `AccessAppInput` carries `type: "self_hosted"` (required; the live API rejects app creates without it, error 12130). The plan's Needed-interfaces sketch is updated accordingly; L8/L13 are unaffected (they use plan builders, not the input type). (b) `attachCustomDomain` uses `PUT /workers/domains` (POST returns 405) and returns the echoed `result.hostname` (the live response has no status field); the single caller stores it in the free-string evidence `status`, schema unchanged. Both fixes landed with fail-first tests. (c) Live run validated the open-limitation guesses: app `session_duration: "24h"` accepted, D5 poll budget held (one probe needed 2 retries, ~15s edge propagation). (d) Fixture lives at `.claude/skills/dev-cf-workers-deploy/test/fixtures/access-gate/` (brief-5's relative path was ambiguous; A moved it from repo-root `test/`).

## Repair notes (check.fix round 1, 2026-09-30)

N11: review-B F1-F4 plus review-A F1, one worker (brief-R1, heavy file overlap).

- B-F1: record writes go through `_shared/libraries/atomic-write` `writeJsonAtomic` with a new
  `data/access-gate-record.schema.json` (N5 shape); applies to `writeRecord` in access-gate.ts and
  the post-prove write in run-access-gate.ts. N5's "plain writeFile" sentence is superseded.
  Failure test: a failed rewrite preserves the last complete record (parses, `closed_at` null).
  Read path unchanged (no new read validation; the SyntaxError limitation stands).
- B-F2: read-back compares full authorization rules, not decisions: `AccessAppReadback.policies`
  carries the complete include rules, and `verifyReadback` matches decision plus rule values
  (email, token id, everyone) order-insensitively while ignoring extra API fields. Mismatch tests
  at the HTTP seam (real `createCfRestClient`, stubbed fetch): wrong allow email and wrong token
  id both halt `ACCESS_READBACK_MISMATCH`. Repair re-proves live (worker-plan check plus cleanup)
  because the stricter comparison must be validated against the real API echo shape.
- B-F3: `listAccessApps`/`listAccessServiceTokens` reuse `listPaginated` (public `[{id}]` shapes
  unchanged); closeGate's absence proof is then complete. Existing exact-URL assertions on the
  unpaginated paths are updated to the paginated form. Test: recorded IDs on page 2 with a full
  page 1 still halt `ACCESS_DELETE_UNPROVEN`.
- B-F4 (supersedes review-A Nit N2): destination comparison is field-wise (type plus identifying
  value), accepting reordered keys while rejecting changed destinations, with tests for both.
- A-F1: committed fetch-stub wire tests for the five new cf-rest Access methods (method, path,
  JSON body, result mapping, N8 failure codes), plus an intermediate-write test (failed second app
  create leaves `token_id` plus the first app id in the record file).
- Nits N1, N3-N5 stay open (non-blocking, recorded in review-A.md). N6 (this sketch sync) done here.

## Restart boundaries (live criteria 2, 3, 5)

- RB1 clean: no `emdash-gate-proof` worker (verified 2026-09-30). Deploy placeholder from here.
- RB2 worker exists, no gate: run worker-plan `check`. If the process crashes mid-gate, resume with `close` on the gate record (D6 idempotent); never delete via dashboard (orphans the record).
- RB3 worker-plan record closed: attach `emdash-gate-proof.tamdoma.ai`, then paths-plan `check`. Same crash rule as RB2.
- RB4 paths-plan record closed: run cleanup (criterion 5), prove absent, done. A failed cleanup reruns delete + list read-back only; it never reopens a gate.
