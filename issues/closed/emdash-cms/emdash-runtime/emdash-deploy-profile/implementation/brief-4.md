# Brief-4: Cloudflare REST additions

## 1. Goal

Add the twelve API methods the emdash flow needs. Plan D8.

## 2. Numbered acceptance criteria

1. `CfRestClient` gains all twelve methods with the signatures below, each with a deterministic dry-run result, and `setTriggerBuildEnvironment` delegates to `setTriggerBuildVariables` with SITE only.
2. `setTriggerBuildVariables` sends one PATCH with the nested `{VAR: {value, is_secret: false}}` body, then GETs the same path and returns the read-back.
3. Read methods hit the exact paths below with GET and return the mapped result shapes.
4. `deleteBuildTrigger` sends DELETE to the trigger path and returns void.

## 3. Read-first list

- Plan D8 in the leaf plan.md
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` (request helper plus setTriggerBuildEnvironment pattern to copy)
- `.claude/skills/_shared/libraries/cf-transport/index.ts` (envelope plus error kinds)
- This skill folder's `ponytail.md`
- Workers open the index only for a gap in this list.

## 4. Change list and needed interfaces

Owns: `cf-rest.ts` only. Prerequisite: brief-1 landed (contracts, halt codes).

- `setTriggerBuildVariables(triggerUuid: string, vars: Record<string, string>): Promise<Record<string, {value: string}>>`: PATCH `/builds/triggers/{uuid}/environment_variables` with each entry mapped to `{value, is_secret: false}`, then GET the same path and return `result`.
- `listWorkerTriggers(workerTag: string): Promise<Array<{trigger_uuid: string, trigger_name: string, deploy_command: string}>>`: GET `/builds/triggers`, filter client-side by `external_script_id === workerTag`, map `trigger_uuid ?? uuid`. Dry run: `[]`.
- `deleteBuildTrigger(triggerUuid: string): Promise<void>`: DELETE `/builds/triggers/{uuid}`.
- `listD1Databases(): Promise<Array<{uuid: string, name: string}>>`: GET `/d1/database`. Dry run: `[]`.
- `listR2Buckets(): Promise<Array<{name: string}>>`: GET `/r2/buckets`. Dry run: `[]`.
- `listKvNamespaces(): Promise<Array<{id: string, title: string}>>`: GET `/storage/kv/namespaces`. Dry run: `[]`.
- `listAccessApps(): Promise<Array<{id: string}>>`: GET `/access/apps`. Dry run: `[]`.
- `listAccessServiceTokens(): Promise<Array<{id: string}>>`: GET `/access/service_tokens`. Dry run: `[]`.
- `workerSettings(scriptName: string): Promise<{vars: Record<string, string>, bindings: Array<{type: string, name: string}>}>`: GET `/workers/scripts/{name}/settings` with the name encoded. Dry run: `{vars: {}, bindings: []}`.
- `zoneByName(name: string): Promise<string>`: GET `/zones?name={encoded}` against `https://api.cloudflare.com/client/v4`, return `result[0].id`, halt `EMDASH_SENDER_DOMAIN_INVALID` when absent.
- `listEmailSendingSubdomains(zoneId: string): Promise<Array<{subdomain: string, enabled: boolean}>>`: GET `/zones/{zoneId}/email/sending/subdomains` against the zone base. Dry run: `[]`.
- `accountSubscriptions(): Promise<Array<{rate_plan: {id: string}, product: {name: string}, state: string}>>`: GET `/accounts/{id}/subscriptions`. Dry run: `[]`.
- Use the existing `request()` helper with operation labels `validation/emdash-preflight` for reads, `connectors/builds-wiring` for trigger methods. Trigger failures use `BUILDS_TRIGGER_FAILED`, sender zone miss uses `EMDASH_SENDER_DOMAIN_INVALID`, the rest use the helper default.
- Response shapes are hand-shaped per plan and reconciled at the live run. Do not invent extra fields.

## 5. Do-not, reasons and exceptions

- Do not add preflight logic, permission translation or paid-plan matching. Brief-6 owns those. Exception: none.
- Do not change existing methods except the one-line delegation of `setTriggerBuildEnvironment`. Static behavior must not move. Exception: none.
- Do not edit tests, deploy-core or schemas. Other units own them. Exception: mismatch back instead.
- Restated: this unit adds transport only because matching lives in the profile library, existing methods stay frozen because static behavior must not move, and any conflict returns as mismatch unless A revises this brief.

## 6. Ordered steps

1. Add the type entries plus `setTriggerBuildVariables` with delegation (AC1, AC2).
2. Add trigger list plus delete (AC1, AC4).
3. Add the eight read methods (AC1, AC3).
4. Prove paths with a /tmp script that stubs fetch, calls each method, and asserts exact method plus URL plus mapped return. Delete the script.
5. Run changed tests, commit only this chunk.

Advisory size: about 1 file and under 12 turns. Work clearly beyond it returns a mismatch with evidence.

## 7. Commands

Run once after `bun install`:

```bash
export AKROGON_BASE=37ca7c8d231cb6d030451097d692de0b79b553c5
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

This is the only suite. A runs the full suite separately.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold, the /tmp proof ran green, changed tests pass, and exactly `cf-rest.ts` is committed. Paste command results. Unit tests land in brief-8.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
