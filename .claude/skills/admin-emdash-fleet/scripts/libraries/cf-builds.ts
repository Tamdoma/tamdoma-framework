import type { ResolvedCloudflareAccount } from "../../../dev-cf-workers-deploy/scripts/libraries/contracts";
import { assertValidSchema } from "../../../dev-cf-workers-deploy/scripts/libraries/json-schema";
import { requestCf } from "../../../_shared/libraries/cf-transport";
import type { Build } from "./deployed-commit";

const PAGE_SIZE = 50;

type RawBuild = {
  build_uuid: string;
  build_outcome?: string | null;
  build_trigger_metadata?: { commit_hash?: string | null } | null;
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
        anyOf: [{ type: "object", properties: { commit_hash: nullableString } }, { type: "null" }],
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
    // Builds started through the Builds API ("manual" trigger) record an empty commit_hash.
    build_trigger_metadata: { commit_hash: build.build_trigger_metadata?.commit_hash || null },
    running_on: build.running_on ?? null,
    stopped_on: build.stopped_on ?? null,
  }));
};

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
