#!/usr/bin/env bun

import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { redact } from "../../_shared/libraries/secret-env";
import { requestCloudflareWorkersApi, workerScriptDeleteOutcome } from "../../_shared/libraries/cf-workers-deploy";
import { createHostingLedger } from "../../_shared/libraries/hosting-ledger/index";

type DeleteWorkerHandoff = {
  $schema: "handoff-v1";
  inputs: {
    mode: "delete-worker";
    site_id: string;
    worker_name: string;
    cf_account_id: string;
    cf_account_id_env: string;
    cf_api_token_env: string;
    hosting_network_key?: string;
  };
  outputs: {
    log_path: string;
  };
};

type CfError = {
  code: number;
  message: string;
};

type CfResponse = {
  success: boolean;
  errors?: CfError[];
};

const envValue = (name: string): string => {
  const value = process.env[name];
  if (value === undefined || value.length === 0) throw new Error(`missing env ${name}`);
  return value;
};

const handoffPath = process.argv[2];
if (handoffPath === undefined) throw new Error("handoff path required");
const handoff = JSON.parse(await readFile(handoffPath, "utf8")) as DeleteWorkerHandoff;
if (handoff.$schema !== "handoff-v1") throw new Error("expected handoff-v1");
if (handoff.inputs.mode !== "delete-worker") throw new Error("expected delete-worker mode");

const accountId = envValue(handoff.inputs.cf_account_id_env);
const apiToken = envValue(handoff.inputs.cf_api_token_env);
const response = await requestCloudflareWorkersApi<CfResponse>({
  url: `https://api.cloudflare.com/client/v4/accounts/${accountId}/workers/scripts/${handoff.inputs.worker_name}`,
  apiToken,
  method: "DELETE",
  retries: 1,
  initialBackoffSeconds: 2,
  maxBackoffSeconds: 60,
});
const outcome = workerScriptDeleteOutcome(response.status, response.payload.errors ?? []);
if (outcome === null) {
  throw new Error(`worker delete failed status=${response.status} body=${redact(response.bodyText)}`);
}

await mkdir(path.dirname(handoff.outputs.log_path), { recursive: true });
await writeFile(handoff.outputs.log_path, `${JSON.stringify({
  site_id: handoff.inputs.site_id,
  hosting_platform: "cloudflare_workers",
  project_name: null,
  worker_name: handoff.inputs.worker_name,
  operations: [
    {
      operation: "delete_worker",
      status: "succeeded",
      manual_followup: null,
      operator_acceptance: null,
    },
  ],
}, null, 2)}\n`);

if (handoff.inputs.hosting_network_key !== undefined) {
  const ledger = await createHostingLedger();
  await ledger.release(
    handoff.inputs.hosting_network_key,
    handoff.inputs.site_id,
    `worker-delete:${handoff.inputs.cf_account_id}/${handoff.inputs.worker_name}`,
  );
}
