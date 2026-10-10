# Implementation report: formspark-integration

Base: `abf845de2f4d988dc01f82e38271a272b65eabd3` (`AKROGON_BASE`)
Head: `1f3b3a183` (lane `formspark-integration`)
Grant: readiness.yaml `grants[0]` (operator 2026-10-10) — all real calls inside it: GETs unrestricted to the holder workspace, 1 of ≤2 allowed POST /forms used, PATCH spamProtection on leaf-created + retained fixture only, DELETE only the leaf-created form, 0 labeled submissions, no other form touched. Identity: FORMSPARK_TOKEN from `/home/ivan/Work/personal/MDConsultingNY/formspark-proof/.env` consumed via `bun --env-file`; no value ever printed or written.

## Changed files (4 wave commits + 1 lane fix)

- `67e8bab` `integrations/formspark/{config.yaml,index.ts,README.md,input.ts,settings.ts,commands/{doctor,provision}.ts}` + `integrations/tests/formspark-domain.test.ts` — scaffold (prod profile `FORMSPARK_TOKEN`, `settings.base_url` + `*_env` names, no `auth`; `writeCommands:['provision']`), input validation (every brief-criterion-4 problem class), `<client> - <where> - <what>` naming, spam-words payload + `applied`/`diffApplied` comparison. Worker U1+U2.
- `ac427f3` `integrations/formspark/{client.ts,receipt.ts}` + `integrations/tests/formspark-{client,receipt}.test.ts` — Bearer client (GET retries 429/5xx×3 with warnings, writes never retried, `FormsparkApiError{method,path,status,code,body}`, `listAll` cursor pagination), atomic `formspark-receipt-v1` store (temp+rename, `creating|unverified|pending|ready`). Worker U3.
- `bdf3b18` `commands/doctor.ts` + `formspark-doctor.test.ts` (+ `formspark-domain.test.ts` edit) — credential-tolerant doctor: env names, token scopes/expiry, client workspace plan/quota/form count, all workspaces with FREE flagged. Worker U4.
- `deaaae6` `commands/provision.ts`, `provision-run.ts` + `formspark-provision.test.ts` (+ `formspark-domain.test.ts` edit) — resumable run per design D4: validate → /me scopes → workspace checks → `creating`/`unverified` recovery + drift reads → room check (missing>0 only) → all-problems stop → create loop (creating→POST→unverified→GET→pending) → PATCH+read-back protection loop (400 = botpoison-paste action) → contract + always-written `.temp` artifact. Worker U5; A resolved the domain-test cherry-pick conflict (both obsolete stub assertions removed).
- `1f3b3a1` `client.ts`, `formspark-client.test.ts` — A's lane fix for the wave-2 mismatch report: `listAll` reused `url.pathname` and doubled the `/public/v1` segment (would have 404'd every real call). Fail-first evidence: added `expect(first.pathname).toBe('/public/v1/forms')` → red on old code, green after fix (13 pass).

## Done-criteria → proof

1. **doctor** — `bun --env-file=<holder>/.env integrations/_runner.ts formspark doctor` → `ok:true`, real scopes `forms:read forms:write workspaces:read`, `expiresAt:null`, workspace `hgm2OQk4j` BUNDLE_50000 quota 49761 formCount 15, 5 workspaces listed, FREE flagged (`nrbYSgM6W`, `kyTWcVOux`). No secret printed. Exit 0.
2. **create + rerun** — `provision --input $TMPDIR/formspark-proofs/input-site.json --agent-acknowledged-write true` → created exactly `ov1MLpZJ7`, name `akrogon-proof-20261010-8 - Website - Lead Form`, `workspaceId=hgm2OQk4j`, `notificationEmails=[ijuras,tamdomadoo]`, `customSpamWords` sha256-equal to `spam-words.txt`, `automaticSpamFilter:true`, `customHoneypot:null`, `emailThreading:true`; receipt saved creating→unverified→pending in-run; result `action-needed` exit 1 with `botpoison-paste` action (name + `ov1MLpZJ7` + paste instruction). Rerun: no POST (workspace count stayed 16), same action. Cleanup: `DELETE /forms/ov1MLpZJ7` → 204, GET → 404, count back to 15, only the 4 retained fixtures left.
3. **ready + pending paths** — retained fixture `nqyUz0BsP` seeded `pending` in a temp receipt → provision sent PATCH `spamProtection BOTPOISON`, read-back BOTPOISON → `ready`, zero POST, exit 0. Pending path proven in criterion 2 (400→action). Receipt removed after proofs.
4. **all problems together, nothing created** — `formspark-domain.test.ts` (42 tests: every problem class incl. name-too-long, form-cap, settings-drift, unresolved-create-intent, full-workspace/zero-missing) + `formspark-provision.test.ts` (29 tests: no-POST-on-problems, `creating` halt, `unverified` recovery, recipient-diff info-only). Real run on a 4-form bad input (`input-bad.json`) → 6 problems across 5 types in one result, zero POST (count stayed 15), exit 1.
5. **provider error context + never-resend** — real `GET /forms/NOPEnonex` via provision on a bogus pending entry → exit 1, empty stdout, stderr `Formspark GET /forms/NOPEnonex failed with 404 (not_found): {type,title,status,detail,code:not_found}`; artifact records `{method,path,status,code,body}` (`r6` artifact). Retry on 429/5xx + never-retry-writes + `creating`-intent halt covered by `formspark-client.test.ts` (13) and `formspark-provision.test.ts`.
6. **result contract** — every real run printed `{ok,status,entries,actions,problems,info,recipients_confirmation_unknown,artifact}`; ready → exit 0, action-needed → exit 1 with JSON, thrown → exit 1 with empty stdout. `recipients_confirmation_unknown` listed `[ijuras,tamdomadoo]` for the pending create and the just-made-ready fixture entry. No API bodies or secrets in stdout.

## Commands run (all green)

| Command | Result |
|---|---|
| `bun test ./integrations/` | 404 pass, 0 fail, 21 files |
| `bun run hooks:parity` | 23 pass, 0 fail |
| `bun run contracts:verify` | `contracts: ok` (2 pre-existing warns in `test-audit-backlink-portfolio`, unrelated) |
| `bun run integrations:verify` | `integrations: ok` |
| `bun run hooks:typecheck` | clean |
| Real calls | doctor + 4 provision runs + create-verify + DELETE/404 + count checks — all inside grant, form count restored |

Artifacts: `.temp/integrations/formspark/provision-*.json` (worktree, gitignored) hold full per-run context; inputs under `$TMPDIR/formspark-proofs/`.

## Known limitations

- Pagination past 100 uses `cursor=<nextCursor>` (per the observed envelope); only stub-proven — the workspace holds 15 forms, so the second-page path never ran live. Named in plan.md.
- `unverified`-entry recovery is unit-proven only; creating a real `unverified` state would require interrupting a live POST, which the grant doesn't budget. The `creating`-intent halt is covered by the same unit seam.
- `entries[].name/form_id/protection` are `null` for input forms that fail validation (no name built, nothing created).
- Repo cloned without `.spec` cannot recover form IDs — preserved from the design's open limitation.

## Unverified criteria

None. All six done-criteria have real-call or test evidence above.
