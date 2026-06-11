import { ProjectDeployConfig, ResolvedCloudflareAccount } from "./contracts";
import { halt } from "./halt-codes";
import { redact } from "../../../_shared/libraries/secret-env";

export type CfRestClient = {
  connectRepository(config: ProjectDeployConfig): Promise<string>;
  listBuildTokens(): Promise<Array<{ build_token_uuid: string; build_token_name?: string }>>;
  listWorkerScripts(): Promise<Array<{ id: string; tag: string }>>;
  createBuildTrigger(input: BuildTriggerInput): Promise<string>;
  triggerBuild(triggerUuid: string, branch: string): Promise<string>;
  buildStatus(buildUuid: string): Promise<BuildPollStatus>;
  dnsRecords(zoneId: string, hostname: string): Promise<Array<{ id: string; name: string; type: string; content: string; proxied: boolean }>>;
  attachCustomDomain(config: ProjectDeployConfig, hostname: string): Promise<string>;
  createCanonicalRedirect(config: ProjectDeployConfig): Promise<string>;
};

type CfResponse<T> = {
  success: boolean;
  result: T;
  errors?: Array<{ code: number; message: string }>;
};

export type BuildTriggerInput = {
  external_script_id: string;
  repo_connection_uuid: string;
  build_token_uuid: string;
  trigger_name: string;
  build_command: string;
  deploy_command: string;
  root_directory: string;
  branch_includes: string[];
  branch_excludes: string[];
  path_includes: string[];
  path_excludes: string[];
};

export type BuildPollStatus = "pending" | "success" | "failed" | "canceled";

type BuildGetResponse = {
  build_outcome?: "success" | "fail" | "skipped" | "cancelled" | "terminated" | null;
  status?: string | null;
};

const quotaExhausted = (value: string): boolean =>
  /quota|too many workers|worker limit|script limit/i.test(value);

const haltCodeForPhase = (phase: string): "BUILDS_CONNECTION_FAILED" | "CF_CUSTOM_DOMAIN_FAILED" | "CANONICAL_REDIRECT_FAILED" =>
  phase === "connectors/canonical-redirect"
    ? "CANONICAL_REDIRECT_FAILED"
    : phase === "connectors/custom-domain-attach"
      ? "CF_CUSTOM_DOMAIN_FAILED"
      : "BUILDS_CONNECTION_FAILED";

type RestFailureCode = ReturnType<typeof haltCodeForPhase> | "GITHUB_APP_NOT_CONNECTED" | "BUILDS_TRIGGER_FAILED" | "BUILD_POLL_FAILED";

const githubAppDisconnected = (value: string): boolean =>
  /github app|app not installed|installation|repository not connected/i.test(value);

const haltRestFailure = (failureCode: RestFailureCode, body: string, phase: string, status?: number): never => {
  if (failureCode === "BUILDS_CONNECTION_FAILED" && githubAppDisconnected(body)) {
    halt("GITHUB_APP_NOT_CONNECTED", body, phase, status === undefined ? {} : { status });
  }
  halt(failureCode, body, phase, status === undefined ? {} : { status });
};

const normalizeBuildStatus = (build: BuildGetResponse, buildUuid: string): BuildPollStatus => {
  if (build.build_outcome === "success") return "success";
  if (build.build_outcome === "fail") return "failed";
  if (build.build_outcome === "skipped" || build.build_outcome === "cancelled" || build.build_outcome === "terminated") return "canceled";
  if (build.status === "initializing" || build.status === "queued" || build.status === "running" || build.status === "stopped") return "pending";
  halt("BUILD_POLL_FAILED", "Cloudflare response missing build outcome and queue status", "validation/build-poll", { build_uuid: buildUuid });
};

export const createCfRestClient = (
  account: ResolvedCloudflareAccount,
  dryRun: boolean,
): CfRestClient => {
  const retries = 5;
  const initialBackoff = 2;
  const maxBackoff = 60;
  const accountBase = `https://api.cloudflare.com/client/v4/accounts/${account.resolved_account_id}`;
  const zoneBase = (zoneId: string): string => `https://api.cloudflare.com/client/v4/zones/${zoneId}`;

  const request = async <T>(base: string, path: string, init: RequestInit, phase: string, dryRunResult: T, failureCode: RestFailureCode = haltCodeForPhase(phase)): Promise<CfResponse<T>> => {
    if (dryRun) return { success: true, result: dryRunResult };
    let lastBody = "";
    for (let attempt = 0; attempt <= retries; attempt += 1) {
      const response = await fetch(`${base}${path}`, {
        ...init,
        headers: {
          Authorization: `Bearer ${account.resolved_api_token}`,
          "Content-Type": "application/json",
        },
      });
      const body = await response.text();
      lastBody = redact(body);
      if (response.ok) {
        const payload = JSON.parse(body) as CfResponse<T>;
        if (!payload.success) {
          const errors = redact(JSON.stringify(payload.errors ?? []));
          if (quotaExhausted(errors)) halt("CF_ACCOUNT_QUOTA_EXHAUSTED", errors, phase, { status: response.status });
          haltRestFailure(failureCode, errors, phase, response.status);
        }
        return payload;
      }
      if (quotaExhausted(body)) halt("CF_ACCOUNT_QUOTA_EXHAUSTED", lastBody, phase, { status: response.status });
      if (response.status === 429) {
        if (attempt === retries) halt("CF_API_RATE_LIMIT_EXCEEDED", lastBody, phase, { status: response.status });
        const retryAfter = Number(response.headers.get("Retry-After") ?? initialBackoff);
        await Bun.sleep(Math.min(retryAfter, maxBackoff) * 1000);
      } else if (response.status >= 500 && attempt < retries) {
        await Bun.sleep(Math.min(initialBackoff * 2 ** attempt, maxBackoff) * 1000);
      } else {
        haltRestFailure(failureCode, lastBody, phase, response.status);
      }
    }
    haltRestFailure(failureCode, lastBody, phase);
    throw new Error("unreachable");
  };

  return {
    async connectRepository(config: ProjectDeployConfig): Promise<string> {
      const response = await request<{ repo_connection_uuid?: string }>(
        accountBase,
        "/builds/repos/connections",
        {
          method: "PUT",
          body: JSON.stringify({
            provider_type: "github",
            provider_account_id: account.github_provider_account_id,
            provider_account_name: account.github_owner,
            repo_id: config.repo.id,
            repo_name: config.repo.name,
          }),
        },
        "connectors/builds-wiring",
        { repo_connection_uuid: "dry-run-repo-connection" },
      );
      return response.result.repo_connection_uuid ?? halt("BUILDS_CONNECTION_FAILED", "Cloudflare response missing repo_connection_uuid", "connectors/builds-wiring");
    },

    async listBuildTokens(): Promise<Array<{ build_token_uuid: string; build_token_name?: string }>> {
      const response = await request<Array<{ build_token_uuid: string; build_token_name?: string }>>(
        accountBase,
        "/builds/tokens",
        { method: "GET" },
        "validation/preflight",
        [{ build_token_uuid: "dry-run-build-token", build_token_name: "dry-run" }],
      );
      return response.result;
    },

    async listWorkerScripts(): Promise<Array<{ id: string; tag: string }>> {
      const response = await request<Array<{ id: string; tag: string }>>(
        accountBase,
        "/workers/scripts",
        { method: "GET" },
        "connectors/worker-establish",
        [{ id: "dry-run-worker", tag: "dry-run-worker-tag" }],
      );
      return response.result;
    },

    async createBuildTrigger(input: BuildTriggerInput): Promise<string> {
      const response = await request<{ trigger_uuid?: string; uuid?: string }>(
        accountBase,
        "/builds/triggers",
        { method: "POST", body: JSON.stringify(input) },
        "connectors/builds-wiring",
        { trigger_uuid: `dry-run-${input.trigger_name.toLowerCase().replaceAll(" ", "-")}` },
      );
      return response.result.trigger_uuid ?? response.result.uuid ?? halt("BUILDS_CONNECTION_FAILED", "Cloudflare response missing trigger_uuid", "connectors/builds-wiring");
    },

    async triggerBuild(triggerUuid: string, branch: string): Promise<string> {
      const response = await request<{ build_uuid?: string; uuid?: string }>(
        accountBase,
        `/builds/triggers/${triggerUuid}/builds`,
        { method: "POST", body: JSON.stringify({ branch }) },
        "validation/build-poll",
        { build_uuid: "dry-run-build" },
        "BUILDS_TRIGGER_FAILED",
      );
      return response.result.build_uuid ?? response.result.uuid ?? halt("BUILDS_TRIGGER_FAILED", "Cloudflare response missing build_uuid", "validation/build-poll");
    },

    async buildStatus(buildUuid: string): Promise<BuildPollStatus> {
      const response = await request<BuildGetResponse>(
        accountBase,
        `/builds/builds/${buildUuid}`,
        { method: "GET" },
        "validation/build-poll",
        { build_outcome: "success", status: "stopped" },
      );
      return normalizeBuildStatus(response.result, buildUuid);
    },

    async dnsRecords(zoneId: string, hostname: string): Promise<Array<{ id: string; name: string; type: string; content: string; proxied: boolean }>> {
      const response = await request<Array<{ id: string; name: string; type: string; content: string; proxied: boolean }>>(
        zoneBase(zoneId),
        `/dns_records?name=${encodeURIComponent(hostname)}`,
        { method: "GET" },
        "validation/dns-cutover-preview",
        [],
      );
      return response.result;
    },

    async attachCustomDomain(config: ProjectDeployConfig, hostname: string): Promise<string> {
      const response = await request<{ id?: string; status?: string }>(
        accountBase,
        "/workers/domains",
        {
          method: "POST",
          body: JSON.stringify({
            hostname,
            service: config.worker.name,
            environment: "production",
            zone_id: config.worker.zone_id,
          }),
        },
        "connectors/custom-domain-attach",
        { id: `dry-run-domain-${hostname}`, status: "active" },
      );
      const errors = JSON.stringify(response.errors ?? []);
      if (quotaExhausted(errors)) halt("CF_ACCOUNT_QUOTA_EXHAUSTED", redact(errors), "connectors/custom-domain-attach");
      if (!response.success) halt("CF_CUSTOM_DOMAIN_FAILED", redact(errors), "connectors/custom-domain-attach");
      return response.result.status ?? halt("CF_CUSTOM_DOMAIN_FAILED", "Cloudflare response missing custom domain status", "connectors/custom-domain-attach", { hostname });
    },

    async createCanonicalRedirect(config: ProjectDeployConfig): Promise<string> {
      const redirectHosts = config.worker.custom_domains.filter((hostname) => hostname !== config.worker.canonical_host);
      if (redirectHosts.length === 0) return "skipped_no_redirect_hosts";
      const response = await request<{ id?: string }>(
        zoneBase(config.worker.zone_id),
        "/rulesets/phases/http_request_dynamic_redirect/entrypoint",
        {
          method: "PUT",
          body: JSON.stringify({
            name: "Tamdoma canonical host redirect",
            kind: "zone",
            phase: "http_request_dynamic_redirect",
            rules: redirectHosts.map((hostname) => ({
              action: "redirect",
              action_parameters: {
                from_value: {
                  status_code: 301,
                  target_url: { expression: `concat("https://${config.worker.canonical_host}", http.request.uri.path)` },
                  preserve_query_string: true,
                },
              },
              expression: `http.host eq "${hostname}"`,
              description: `Redirect ${hostname} to ${config.worker.canonical_host}`,
              enabled: true,
            })),
          }),
        },
        "connectors/canonical-redirect",
        { id: "dry-run-redirect-rule" },
      );
      return response.result.id ?? halt("CANONICAL_REDIRECT_FAILED", "Cloudflare response missing redirect ruleset id", "connectors/canonical-redirect");
    },
  };
};
