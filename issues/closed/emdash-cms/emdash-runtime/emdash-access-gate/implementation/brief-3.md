# Brief-3: access-gate library plus library tests

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-access-gate-u3 (spawn cwd; commit only this chunk there).

## 1. Goal

Build the gate library L8/L13 import. Plan D2-D5, N1, N4, N5, step 3 plus the library half of step 5.

## 2. Numbered acceptance criteria

1. `workerGatePlan(workerTag, adminEmail, baseUrl)` and `pathFreezePlan(host, allowPaths, bypassPaths, adminEmail, projectConfig)` build the `GatePlan` union in section 4. Empty admin email halts before any call; `workers_dev_post_go_live: keep_enabled` halts `ACCESS_FREEZE_WORKERS_DEV_ENABLED`.
2. `openGate(client, plan, recordPath)` creates the token first (`24h`), then the apps (worker: one worker-destination app with allow-email plus non_identity policies; paths: one public app per allowPath with the same two policies plus one bypass app per bypassPath), reads back every app (destination plus policies present or `ACCESS_READBACK_MISMATCH`), refuses an existing open record with `ACCESS_GATE_ALREADY_OPEN`, writes the N5 record after the first create and updates it after each create, registers both credential values via `registerSecret`, and returns `{record, credentials}` with credentials in memory only.
3. `proveGate(record, credentials, deps?)` runs exactly the N4 probes with `redirect: "manual"`, polls gated expectations (6 attempts, ~90s budget, attempts recorded), and returns the N5 proof or halts `ACCESS_PROOF_FAILED`. `deps` defaults to global fetch and Bun.sleep and is stubbed by tests.
4. `closeGate(client, record, recordPath)` deletes apps first, then the token (not-found counts as deleted), requires zero ID matches in both lists or halts `ACCESS_DELETE_UNPROVEN`, sets `closed_at`, and needs no credentials.
5. `accessHeaders` returns `{CF-Access-Client-Id, CF-Access-Client-Secret}`; `emdashHeadersValue` returns the newline-joined pair. `AccessCredentials` overrides `toJSON` and `util.inspect.custom` to `"[redacted]"`.
6. `test/access-gate.test.ts` (created here, extended by brief-4) proves criteria 1-5: body shapes for token create, worker app, path allow apps, bypass app; every halt above; and a leak test asserting the record JSON, proof JSON, and all captured log lines contain neither the fake client ID nor secret.
7. Tests are derived before code with red evidence (first run fails on the missing module), then green: `bun test ./.claude/skills/dev-cf-workers-deploy/test/access-gate.test.ts`.

## 3. Read-first list

- Leaf plan.md D2-D5, N1, N4, N5
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` (post-brief-1 Access methods)
- `.claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts` (fetch-stub plus `captureHalt` patterns to copy)
- `.claude/skills/_shared/libraries/secret-env/index.ts` (`registerSecret`, `redact`)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` (`ProjectDeployConfig` shape only)
- This skill folder's `ponytail.md`
- Open the index only for a gap in this list.

## 4. Change list and needed interfaces

Owns: `scripts/libraries/access-gate.ts` (new) and `test/access-gate.test.ts` (new; brief-4 appends the close-CLI test after this lands). Prerequisite: brief-1 landed (halt codes, cf-rest methods, `AccessAppInput`/`AccessDestination`/`AccessInlinePolicy`/`AccessServiceTokenCreated`/`AccessAppReadback`).

```ts
type AccessCredentials = { clientId: string; clientSecret: string }; // redacted toJSON/inspect
type GatePlan = { kind: "worker"; workerTag: string; adminEmail: string; baseUrl: string }
  | { kind: "paths"; host: string; allowPaths: string[]; bypassPaths: string[]; adminEmail: string; publicProbes: string[] };
type GateRecord = { plan: GatePlan; app_ids: string[]; token_id: string; created_at: string;
  proofs: { prove: GateProof | null; close: GateClosure | null }; closed_at: string | null };
type GateProof = { checks: Array<{ url: string; method: string; authed: boolean; status: number;
  location_host: string | null; verdict: "gated" | "passed" }>; proved_at: string };
type GateClosure = { app_ids_absent: string[]; token_absent: boolean; closed_at: string };
```

App bodies: worker app `{name, destinations: [{type: "worker", worker_id: workerTag}], policies: [allow email adminEmail, non_identity token_id], session_duration: "24h"}`. Path allow app per allowPath: destinations `[{type: "public", uri: host + allowPath}]`, same two policies. Bypass app per bypassPath: destinations `[{type: "public", uri: host + bypassPath}]`, policies `[{name, decision: "bypass", include: [{everyone: {}}]}]`. N4 probes are binding; `publicProbes` defaults to `["/"]`.

## 5. Do-not, reasons and exceptions

- Do not create run-access-gate.ts or touch cf-rest, halt-codes, SKILL.md, package.json, or other test files. Other units own them; sequential same-file risk. Exception: none, return a mismatch with evidence instead.
- Do not store, log, or print credentials; do not put them in the record. The standing secrecy rule. Exception: none.
- Do not change brief-1's cf-rest interfaces. Consumed as landed. Exception: a mismatch with evidence for A.
- Restated: scope stays in the two owned files because later units extend them, secrecy stays absolute because the record is the artifact L8/L13 replay, and any conflict returns as mismatch unless A revises this brief.

## 6. Ordered steps

1. Tests first (AC6, AC7): write the full test file, run it, keep the red output (missing-module failure).
2. Builders (AC1): implement both plan builders; rerun tests.
3. openGate (AC2): implement create/read-back/record flow; rerun tests.
4. proveGate plus closeGate (AC3, AC4): implement with N4/N5 shapes; rerun tests.
5. Helpers plus redaction (AC5): implement; full file green.
6. Targeted runs: the AC7 command plus `bun run skills:typecheck` asserting zero matches for `access-gate` in its output.
7. Run section 7, commit only this chunk.

Advisory size: about 2 files and under 14 turns. Work clearly beyond it returns a mismatch with evidence.

## 7. Commands

Run once after `bun install`:

```bash
export AKROGON_BASE=384c2599f50283875587ec62d9128e34dddadc17
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

This is the only suite. A runs the full suite separately.

## 8. Done-when, evidence and report

Done when criteria 1-7 hold with pasted red then green results, changed tests pass, and exactly the two owned files are committed. No end-to-end artifact. Name limits and unverified criteria explicitly.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
