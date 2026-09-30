import { writeJsonAtomic } from "../../../_shared/libraries/atomic-write";
import type { DeployAccount, ProjectDeployConfig } from "./contracts";
import type { CfRestClient } from "./cf-rest";
import type { GithubRestClient } from "./github-rest";
import { halt } from "./halt-codes";

export const HUB_CHECK_FILE_NAME = "hub-check.json";
const HUB_CHECK_PHASE = "validation/hub-check";

export type HubCheckPart = { pass: boolean; detail: string };

export type HubCheckResult = {
  pass: boolean;
  parts: Record<"recorded_hub" | "github_repo" | "worker_script" | "worker_domains" | "liveness_routes", HubCheckPart>;
  checkedAt: string;
};

const hubCheckPartSchema = {
  type: "object",
  required: ["pass", "detail"],
  properties: {
    pass: { type: "boolean" },
    detail: { type: "string" },
  },
  additionalProperties: false,
} as const;

const hubCheckResultSchema = {
  type: "object",
  required: ["pass", "parts", "checkedAt"],
  properties: {
    pass: { type: "boolean" },
    parts: {
      type: "object",
      required: ["recorded_hub", "github_repo", "worker_script", "worker_domains", "liveness_routes"],
      properties: {
        recorded_hub: hubCheckPartSchema,
        github_repo: hubCheckPartSchema,
        worker_script: hubCheckPartSchema,
        worker_domains: hubCheckPartSchema,
        liveness_routes: hubCheckPartSchema,
      },
      additionalProperties: false,
    },
    checkedAt: { type: "string" },
  },
  additionalProperties: false,
} as const;

export const writeHubCheck = async (filePath: string, result: HubCheckResult): Promise<void> =>
  writeJsonAtomic(filePath, result, hubCheckResultSchema);

const recordedHubPresent = (config: ProjectDeployConfig): boolean =>
  config.repo.owner.length > 0 &&
  config.repo.name.length > 0 &&
  config.repo.id.length > 0 &&
  config.worker.name.length > 0 &&
  config.worker.custom_domains.length > 0 &&
  config.go_live.completed_at !== undefined;

export const runHubCheck = async (
  config: ProjectDeployConfig,
  _account: DeployAccount,
  cfClient: CfRestClient,
  githubClient: GithubRestClient,
): Promise<HubCheckResult> => {
  const parts: Record<"recorded_hub" | "github_repo" | "worker_script" | "worker_domains" | "liveness_routes", HubCheckPart> = {
    recorded_hub: { pass: false, detail: "not checked" },
    github_repo: { pass: false, detail: "not checked" },
    worker_script: { pass: false, detail: "not checked" },
    worker_domains: { pass: false, detail: "not checked" },
    liveness_routes: { pass: false, detail: "not checked" },
  };

  if (!recordedHubPresent(config)) {
    parts.recorded_hub = { pass: false, detail: "deploy config lacks recorded repo, worker name, custom domains, or go_live.completed_at" };
    return { pass: false, parts, checkedAt: new Date().toISOString() };
  }

  parts.recorded_hub = {
    pass: true,
    detail: `repo ${config.repo.owner}/${config.repo.name} worker ${config.worker.name} go_live.completed_at ${config.go_live.completed_at ?? ""}`,
  };

  const repo = await githubClient.getRepo(config.repo.owner, config.repo.name);
  parts.github_repo = repo === null || String(repo.id) !== config.repo.id
    ? { pass: false, detail: repo === null ? `GitHub repository ${config.repo.owner}/${config.repo.name} was not found` : `GitHub repo id ${String(repo.id)} does not match recorded ${config.repo.id}` }
    : { pass: true, detail: `GitHub repo id ${String(repo.id)} matches recorded id` };

  const scripts = await cfClient.listWorkerScripts();
  parts.worker_script = scripts.some((script) => script.id === config.worker.name)
    ? { pass: true, detail: `Worker ${config.worker.name} is listed` }
    : { pass: false, detail: `Worker ${config.worker.name} is not listed among ${String(scripts.length)} scripts` };

  const domains = await cfClient.listWorkerDomains();
  const unattached = config.worker.custom_domains.filter((hostname) => {
    const domain = domains.find((entry) => entry.hostname === hostname);
    return domain === undefined || domain.service !== config.worker.name;
  });
  parts.worker_domains = unattached.length === 0
    ? { pass: true, detail: `${String(config.worker.custom_domains.length)} domains attached to ${config.worker.name}` }
    : { pass: false, detail: `domains not attached to ${config.worker.name}: ${unattached.join(", ")}` };

  const routes = config.worker.liveness_routes ?? ["/"];
  const checks: Array<{ url: string; status: number | "error" }> = [];
  for (const hostname of config.worker.custom_domains) {
    for (const route of routes) {
      const url = `https://${hostname}${route.startsWith("/") ? route : `/${route}`}`;
      try {
        const response = await fetch(url, { method: "GET", redirect: "follow", signal: AbortSignal.timeout(10000) });
        checks.push({ url, status: response.status });
      } catch {
        checks.push({ url, status: "error" });
      }
    }
  }
  const failing = checks.filter((check) => check.status !== 200);
  parts.liveness_routes = failing.length === 0
    ? { pass: true, detail: `${String(checks.length)} route checks returned 200` }
    : { pass: false, detail: failing.map((check) => `${check.url} -> ${String(check.status)}`).join("; ") };

  return { pass: Object.values(parts).every((part) => part.pass), parts, checkedAt: new Date().toISOString() };
};

export const deployModeFor = (
  config: ProjectDeployConfig | null,
  hubCheck: HubCheckResult | null,
): "create" | "join" => {
  if (config === null || config.go_live.completed_at === undefined) return "create";
  if (hubCheck?.pass) return "join";
  const failed = hubCheck === null
    ? "hub check absent"
    : Object.entries(hubCheck.parts).filter(([, part]) => !part.pass).map(([name, part]) => `${name}: ${part.detail}`).join("; ");
  return halt("HUB_CHECK_FAILED", "Recorded hub did not verify live; join mode requires a live hub and never falls back to create", HUB_CHECK_PHASE, { failed_parts: failed });
};
