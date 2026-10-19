#!/usr/bin/env bun

// Fixture peer contract: .claude/skills/dev-cf-workers-deploy/SKILL.md delete-worker handoff 1.0.0

interface CfWorkersDeleteHandoff {
  readonly $schema: "handoff-v1";
  readonly inputs: {
    readonly mode: "delete-worker";
    readonly site_id: string;
    readonly worker_name: string;
    readonly cf_account_id: string;
    readonly cf_account_id_env: string;
    readonly cf_api_token_env: string;
    readonly hosting_network_key?: string;
  };
  readonly outputs: {
    readonly log_path: string;
  };
}

const handoffPath = process.argv[2];
if (handoffPath === undefined) throw new Error("handoff path required");
const handoff = JSON.parse(await Bun.file(handoffPath).text()) as CfWorkersDeleteHandoff;
if (handoff.$schema !== "handoff-v1") throw new Error("invalid worker delete mock schema");
if (handoff.inputs.mode !== "delete-worker") throw new Error("invalid worker delete mock mode");

await Bun.write(handoff.outputs.log_path, `${JSON.stringify({
  site_id: handoff.inputs.site_id,
  hosting_platform: "cloudflare_workers",
  project_name: null,
  worker_name: handoff.inputs.worker_name,
  operations: [{
    operation: "delete_worker",
    status: "succeeded",
    manual_followup: null,
    operator_acceptance: null,
  }],
}, null, 2)}\n`);
