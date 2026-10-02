import type { ResolvedCloudflareAccount } from "../../../dev-cf-workers-deploy/scripts/libraries/contracts";
import { assertValidSchema } from "../../../dev-cf-workers-deploy/scripts/libraries/json-schema";
import { requestCf } from "../../../_shared/libraries/cf-transport";
import type { Build, Deployment } from "./deployed-commit";

const PAGE_SIZE = 50;

type RawBuild = {
  build_uuid: string;
  build_outcome?: string | null;
  build_trigger_metadata?: { commit_hash?: string | null; branch?: string | null } | null;
  running_on?: string | null;
  stopped_on?: string | null;
};

const nullableString = { anyOf: [{ type: "string" }, { type: "null" }] };

const rawBuildsSchema = {
  type: "array",
  items: {
    type: "object",
    required: ["build_uuid"],
    properties: {
      build_uuid: { type: "string", minLength: 1 },
      build_outcome: nullableString,
      build_trigger_metadata: {
        anyOf: [{ type: "object", properties: { commit_hash: nullableString, branch: nullableString } }, { type: "null" }],
      },
      running_on: nullableString,
      stopped_on: nullableString,
    },
  },
};

export const parseBuilds = (raw: RawBuild[]): Build[] => {
  assertValidSchema(rawBuildsSchema, raw, "Cloudflare Builds list");
  return raw.map((build) => ({
    build_uuid: build.build_uuid,
    build_outcome: build.build_outcome ?? null,
    // Builds started through the Builds API ("manual" trigger) record an empty commit_hash and a branch.
    build_trigger_metadata: { commit_hash: build.build_trigger_metadata?.commit_hash || null, branch: build.build_trigger_metadata?.branch || null },
    running_on: build.running_on ?? null,
    stopped_on: build.stopped_on ?? null,
  }));
};

const rawDeploymentsSchema = {
  type: "object",
  required: ["deployments"],
  properties: {
    deployments: {
      type: "array",
      items: {
        type: "object",
        required: ["id", "created_on", "versions"],
        properties: {
          id: { type: "string", minLength: 1 },
          created_on: { type: "string", minLength: 1 },
          versions: {
            type: "array",
            items: {
              type: "object",
              required: ["version_id", "percentage"],
              properties: { version_id: { type: "string", minLength: 1 }, percentage: { type: "number" } },
            },
          },
        },
      },
    },
  },
};

export const parseDeployments = (raw: { deployments: Deployment[] }): Deployment[] => {
  assertValidSchema(rawDeploymentsSchema, raw, "Cloudflare deployments list");
  return raw.deployments.map(({ id, created_on, versions }) => ({
    id,
    created_on,
    versions: versions.map(({ version_id, percentage }) => ({ version_id, percentage })),
  }));
};

export const listDeployments = async (account: ResolvedCloudflareAccount, workerName: string): Promise<Deployment[]> =>
  parseDeployments(
    (
      await requestCf<{ deployments: Deployment[] }>({
        auth: { apiToken: account.resolved_api_token, baseUrl: `https://api.cloudflare.com/client/v4/accounts/${account.resolved_account_id}` },
        path: `/workers/scripts/${encodeURIComponent(workerName)}/deployments`,
        init: { method: "GET" },
        operation: "backup/deployments-list",
        dryRun: false,
        dryRunResult: { deployments: [] },
      })
    ).result,
  );

export const listBuilds = async (account: ResolvedCloudflareAccount, workerTag: string): Promise<Build[]> => {
  const raw: RawBuild[] = [];
  // Continue while a page arrives full, stop at the first short page (same rule as cf-rest listPaginated).
  for (let page = 1; ; page += 1) {
    const response = await requestCf<RawBuild[]>({
      auth: { apiToken: account.resolved_api_token, baseUrl: `https://api.cloudflare.com/client/v4/accounts/${account.resolved_account_id}` },
      path: `/builds/workers/${encodeURIComponent(workerTag)}/builds?per_page=${PAGE_SIZE}&page=${page}`,
      init: { method: "GET" },
      operation: "backup/builds-list",
      dryRun: false,
      dryRunResult: [],
    });
    raw.push(...response.result);
    if (response.result.length < PAGE_SIZE) return parseBuilds(raw);
  }
};
