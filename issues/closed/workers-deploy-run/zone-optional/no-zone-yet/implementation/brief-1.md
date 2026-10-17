# Brief 1 — contracts and enforcement (unit U1)

## 1. Goal

Make `zone_id` nullable end-to-end for workers.dev-first deploys and add the go-live refusal gate. Plan decisions D1, D2, D3, D4, D5, D6.

Leaf slug: `no-zone-yet`. Worktree: `/home/ivan/.akrogon/worktrees/framework/no-zone-yet-u1`.

## 2. Acceptance criteria

1. `ProjectDeployConfig.worker.zone_id` and `PrepHandoff.inputs.zone_id` are `string | null`; `CutoverPlanEntry.zone_id`, `PrecutoverSnapshot.zone_id`, `ReadinessCollectorInput.zone_id` stay `string`.
2. `data/project-deploy.schema.json`: `worker.zone_id` is `type: ["string","null"]`, strings carry `minLength: 1`, key still required; `custom_domains` loses `minItems: 1` (still `type: "array"`).
3. `data/deploy-handoff.schema.json` prep branch: `zone_id` is `type: ["string","null"]`, still required, no `minLength`.
4. `projectConfigFromPrep` maps `""` and `zone_id` values starting `UNSET_` to `null`; all other strings pass unchanged.
5. Prep evidence carries optional `zone_id_replaced` holding the verbatim replaced value (including `""`); absent when no mapping happened. `PrepEvidence` type and the prep branch of `data/deploy-log.schema.json` (`_schema_version` `"3.0.0"`, `additionalProperties: false`) gain `zone_id_replaced` `{"type": "string"}`. Version stays `3.0.0`.
6. `runGoLive` runs one gate as the FIRST statement after `let config = await readProjectConfig(...)`, before `assertConfigSyncSmokeSettled`, `readRegistry`, client creation and the DNS preview: `zone_id` that is `null`, `""` or starts `UNSET_` halts `INVALID_CONFIG` with context `{ member: "worker.zone_id", zone_id: <value> }` (`zone_id` context value may be `null` — the context type allows it); `custom_domains.length === 0` halts `INVALID_CONFIG` with `{ member: "worker.custom_domains" }`.
7. The gate returns `zoneId: string`; bind it once as a const. Replace `config.worker.zone_id` in `rollbackState`, `client.dnsRecords`, `buildCutoverPlan`, `writePrecutoverSnapshot`, `deleteDnsRecord` and `collectCustomDomainReadiness` with `zoneId`. No cast, no second null check.
8. `CfRestClient.attachCustomDomain(config, hostname, zoneId)` and `createCanonicalRedirect(config, zoneId)` take the checked zone id as a parameter (same pattern as `dnsRecords(zoneId, hostname)`); bodies use `zoneId`, not `config.worker.zone_id`. Update the four direct call sites in `test/deploy-core.test.ts` (search `attachCustomDomain(`/`createCanonicalRedirect(` calls passing a config literal — they append `"zone-1"` as the trailing argument) and the stub signature at ~line 9072 `attachCustomDomain: async (_config, hostname) =>` — stubs that never look at args need no change.
9. The committed tests in `test/deploy-core.test.ts` (added at base by the planner: `prep accepts a no-zone-yet handoff…`, `prep maps zone_id placeholders…`, `go_live halts INVALID_CONFIG…`) pass after your change.

## 3. Read-first

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `projectConfigFromPrep` ~:422, `runPrep` ~:2036, `runGoLive` ~:3354
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` — :101, :270, :452
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` — :535–560
- `.claude/skills/dev-cf-workers-deploy/data/{project-deploy,deploy-handoff,deploy-log}.schema.json`
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — the three new tests ~:1000-1110, `createRollbackClient` :514, `applyGoLiveMode`/`writeGoLiveConfig` helpers
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

Pattern to copy: `halt("INVALID_CONFIG", "...", "validation/preflight", { member: ... })` used throughout deploy-core.ts.

## 4. Change list

- `scripts/libraries/contracts.ts`: two `zone_id` fields → `string | null`; `PrepEvidence` +`zone_id_replaced?: string`.
- `data/project-deploy.schema.json`: `zone_id` union type + `minLength: 1` on strings (write `"type": ["string","null"], "minLength": 1` — Ajv applies `minLength` only to strings); `custom_domains` drops `minItems: 1`.
- `data/deploy-handoff.schema.json` prep branch: `zone_id` → `{"type": ["string","null"]}`.
- `data/deploy-log.schema.json` prep branch (`deploy_action: "prep"`, `_schema_version` `"3.0.0"`): add `"zone_id_replaced": { "type": "string" }` to properties (not required).
- `scripts/deploy-core.ts`:
  - `projectConfigFromPrep` return type becomes `Promise<{ config: ProjectDeployConfig; zoneIdReplaced: string | undefined }>` (or return the config object plus a second value — pick the cleanest shape; the evidence writer needs the replaced value).
  - In it: `const submittedZoneId = handoff.inputs.zone_id;` `const zoneIdReplaced = submittedZoneId === "" || (typeof submittedZoneId === "string" && submittedZoneId.startsWith("UNSET_")) ? submittedZoneId : undefined;` `zone_id: zoneIdReplaced === undefined ? submittedZoneId : null`.
  - `runPrep` evidence: `...(zoneIdReplaced === undefined ? {} : { zone_id_replaced: zoneIdReplaced })`.
  - `runGoLive`: insert the gate right after `readProjectConfig`:

```ts
    let config = await readProjectConfig(handoff.inputs.project_config_path);
    const submittedZoneId = config.worker.zone_id;
    if (submittedZoneId === null || submittedZoneId === "" || submittedZoneId.startsWith("UNSET_")) {
      halt("INVALID_CONFIG", "go_live requires a real Cloudflare zone id", "validation/preflight", { member: "worker.zone_id", zone_id: submittedZoneId });
    }
    const zoneId: string = submittedZoneId;
    if (config.worker.custom_domains.length === 0) {
      halt("INVALID_CONFIG", "go_live requires at least one custom domain", "validation/preflight", { member: "worker.custom_domains" });
    }
```

  then replace the six downstream `config.worker.zone_id` reads with `zoneId`, and pass `zoneId` to the two client calls.
- `scripts/libraries/cf-rest.ts`: signatures + bodies per above.
- `test/deploy-core.test.ts`: update ONLY the existing call sites/stubs the new signatures break (config-literal call sites get `"zone-1"` appended; stub arities may stay 2-arg since extra args are ignored — change only what fails). Do NOT touch the three new tests.

## 5. Do-not

- Do not write or edit the planned criterion tests (the three new ones). Red once your code is correct → return a mismatch.
- Do not touch `runJoinGoLive`, join prep, `hub-check.ts`, or `dev-cf-workers-setup`.
- Do not change `_schema_version` constants.
- Do not add a go-live config type or cast; `zoneId` const is the propagation mechanism.
- Do not change `PrecutoverSnapshot`/`CutoverPlanEntry`/`ReadinessCollectorInput` `zone_id` types — they stay `string`.
- Do not edit SKILL.md, subroutine docs, quickref or the blueprint — unit U2 owns them.
- Reasons: single writer per surface, no double checks, locked design. Exception: a revised brief from A.

## 6. Ordered steps

1. Edit `contracts.ts` (zone_id types + `zone_id_replaced`). 
2. Edit the three schema JSONs.
3. Edit `cf-rest.ts` signatures/bodies.
4. Edit `deploy-core.ts` (mapping in `projectConfigFromPrep`, evidence field, gate + `zoneId` propagation in `runGoLive`).
5. Fix the direct call sites in `test/deploy-core.test.ts` (append `"zone-1"` arg at ~4180, ~4240, ~4437, ~4496; stub at ~9072 keep or widen params).
6. Run `bun install --frozen-lockfile --backend=copyfile` in the worker worktree first if `node_modules` is absent.
7. Run targeted tests (section 7).
8. Commit.

Advisory size: ~6 files, under 30 turns.

## 7. Commands

- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "zone"` (must be green at end)
- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "go_live halts INVALID_CONFIG"` (green)
- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "go_live"` (regression — must stay green)
- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "prep"` (regression — must stay green)
- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "canonical redirect|attach custom domain"` (signature call-site regression)
- `bunx tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --resolveJsonModule --types bun .claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts .claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (typecheck the touched files)

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

Every acceptance criterion green; the three planned tests pass; typecheck clean. Commit message: `fix(no-zone-yet): allow null zone_id through prep and gate go-live` or similar; if your commit touches `test/deploy-core.test.ts` (a test-file path), end the message with `Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts signature call-site updates for zoneId parameter; no existing expectation changed`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
