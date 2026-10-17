// Read-only: list Workers Builds history for the deleted P1b worker tag (explains the late marker-b read).
const FW = "/home/ivan/Work/infra/tamdoma/framework";
const LIB = `${FW}/.claude/skills/dev-cf-workers-deploy/scripts/libraries`;
const { load } = await import(`${FW}/node_modules/js-yaml/index.js`);
const { readFileSync } = await import("node:fs");
const { resolveAccount } = await import(`${LIB}/env-resolver.ts`);
const { redact } = await import(`${FW}/.claude/skills/_shared/libraries/secret-env/index.ts`);
const account = resolveAccount(load(readFileSync(`${FW}/.spec/shared/infrastructure/deploy-accounts.yaml`, "utf8")), { account_label: "tamdoma-primary" });
const response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account.resolved_account_id}/builds/workers/5d7353cbd31740c6af9da1ad418e6f9f/builds`, { headers: { Authorization: `Bearer ${account.resolved_api_token}` } });
const body = await response.json();
const rows = (body.result ?? []).map((b: any) => ({ build_uuid: b.build_uuid, created_on: b.created_on, status: b.status, outcome: b.build_outcome, source: b.build_trigger_metadata?.build_trigger_source, commit: b.build_trigger_metadata?.commit_hash }));
console.log(redact(JSON.stringify({ status: response.status, success: body.success, errors: body.errors, rows }, null, 1)));
