import { DnsRecord, ProjectDeployConfig, ResolvedCloudflareAccount } from "./contracts";
import type { CertificatePackLookup } from "./domain-readiness";
import { DeployHalt, halt } from "./halt-codes";
import { redact } from "../../../_shared/libraries/secret-env";
import { type CfEnvelope, CfTransportError, quotaExhausted, requestCf } from "../../../_shared/libraries/cf-transport";

export type CfRestClient = {
  connectRepository(config: ProjectDeployConfig): Promise<string>;
  listBuildTokens(): Promise<Array<{ build_token_uuid: string; build_token_name?: string }>>;
  listWorkerScripts(): Promise<Array<{ id: string; tag: string }>>;
  listDeployments(scriptName: string): Promise<Array<{ id: string; created_on: string; versions?: DeploymentVersion[] }>>;
  listWorkerTriggers(workerTag: string): Promise<WorkerTriggerRow[]>;
  listWorkerBuilds(workerTag: string): Promise<WorkerBuildRow[]>;
  listWorkerDomains(): Promise<Array<{ hostname: string; service: string }>>;
  createBuildTrigger(input: BuildTriggerInput): Promise<string>;
  setTriggerBuildVariables(triggerUuid: string, vars: Record<string, string>): Promise<TriggerBuildVariableReadback>;
  setTriggerBuildVariableEntries(triggerUuid: string, entries: Record<string, TriggerBuildVariableEntry>): Promise<TriggerBuildVariableReadback>;
  setTriggerBuildEnvironment(triggerUuid: string, site: string, declared?: Record<string, string>): Promise<void>;
  deleteBuildTrigger(triggerUuid: string): Promise<void>;
  listD1Databases(): Promise<Array<{ uuid: string; name: string }>>;
  listR2Buckets(): Promise<Array<{ name: string }>>;
  listKvNamespaces(): Promise<Array<{ id: string; title: string }>>;
  listAccessApps(): Promise<Array<{ id: string }>>;
  listAccessServiceTokens(): Promise<Array<{ id: string }>>;
  createAccessServiceToken(name: string, duration: string): Promise<AccessServiceTokenCreated>;
  deleteAccessServiceToken(id: string): Promise<void>;
  createAccessApp(input: AccessAppInput): Promise<{ id: string }>;
  getAccessApp(id: string): Promise<AccessAppReadback>;
  deleteAccessApp(id: string): Promise<void>;
  workerSettings(scriptName: string): Promise<{ vars: Record<string, string>; bindings: Array<{ type: string; name: string }> }>;
  zoneByName(name: string): Promise<string | null>;
  listEmailSendingSubdomains(zoneId: string): Promise<Array<{ name: string; enabled: boolean }>>;
  accountSubscriptions(): Promise<Array<{ rate_plan: { id: string }; product: { name: string }; state: string }>>;
  triggerBuild(triggerUuid: string, branch: string, commitHash: string): Promise<string>;
  buildStatus(buildUuid: string): Promise<BuildPollStatus>;
  buildCommit(buildUuid: string): Promise<string>;
  dnsRecords(zoneId: string, hostname: string): Promise<DnsRecord[]>;
  deleteDnsRecord(zoneId: string, recordId: string): Promise<string>;
  createDnsRecord(zoneId: string, record: DnsRecord): Promise<DnsRecord>;
  listCertificatePacks(zoneId: string): Promise<CertificatePackLookup>;
  attachCustomDomain(config: ProjectDeployConfig, hostname: string, zoneId: string): Promise<string>;
  createCanonicalRedirect(config: ProjectDeployConfig, zoneId: string): Promise<string>;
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

export type TriggerBuildVariableEntry = { value: string; is_secret: boolean };
// Cloudflare reads secret entries back with value null, so the read-back shape
// admits null even though only the written entries can carry a value.
export type TriggerBuildVariableReadback = Record<string, { value: string | null; is_secret?: boolean }>;

export type DeploymentVersion = { version_id: string; percentage: number };
export type WorkerTriggerRow = { trigger_uuid?: string; uuid?: string };
export type WorkerBuildRow = { build_uuid?: string; uuid?: string; status?: string | null; build_outcome?: string | null };

export type AccessDestination = { type: "worker"; worker_id: string } | { type: "public"; uri: string };
export type AccessInlinePolicy =
  | { name: string; decision: "allow"; include: [{ email: { email: string } }] }
  | { name: string; decision: "non_identity"; include: [{ service_token: { token_id: string } }] }
  | { name: string; decision: "bypass"; include: [{ everyone: {} }] };
export type AccessAppInput = { name: string; type: "self_hosted"; destinations: AccessDestination[]; policies: AccessInlinePolicy[]; session_duration: string };
export type AccessServiceTokenCreated = { id: string; client_id: string; client_secret: string };
export type AccessAppReadback = { id: string; destinations: AccessDestination[]; policies: AccessInlinePolicy[] };

type WorkerSettingsResponse = {
  bindings?: Array<{ type: string; name: string; text?: string }>;
};

type BuildGetResponse = {
  build_outcome?: "success" | "fail" | "skipped" | "cancelled" | "terminated" | null;
  status?: string | null;
  build_trigger_metadata?: { commit_hash?: string | null } | null;
};

type CertificatePack = {
  status: string;
  hosts?: string[];
  certificates?: Array<{ hosts?: string[] }>;
};

const haltCodeForPhase = (phase: string): "BUILDS_CONNECTION_FAILED" | "CF_CUSTOM_DOMAIN_FAILED" | "CANONICAL_REDIRECT_FAILED" =>
  phase === "connectors/canonical-redirect"
    ? "CANONICAL_REDIRECT_FAILED"
    : phase === "connectors/custom-domain-attach"
      ? "CF_CUSTOM_DOMAIN_FAILED"
      : phase === "connectors/dns-record-mutate"
        ? "CF_CUSTOM_DOMAIN_FAILED"
        : "BUILDS_CONNECTION_FAILED";

type RestFailureCode =
  | ReturnType<typeof haltCodeForPhase>
  | "GITHUB_APP_NOT_CONNECTED"
  | "BUILDS_TRIGGER_FAILED"
  | "BUILD_POLL_FAILED"
  | "ACCESS_CREATE_FAILED"
  | "ACCESS_DELETE_UNPROVEN";

const githubAppDisconnected = (value: string): boolean =>
  /github app|app not installed|installation|repository not connected/i.test(value);

const haltRestFailure = (failureCode: RestFailureCode, body: string, phase: string, status?: number): never => {
  if (failureCode === "BUILDS_CONNECTION_FAILED" && githubAppDisconnected(body)) {
    return halt("GITHUB_APP_NOT_CONNECTED", body, phase, status === undefined ? {} : { status });
  }
  return halt(failureCode, body, phase, status === undefined ? {} : { status });
};

const certificatePackHosts = (packs: CertificatePack[]): string[] =>
  packs.flatMap((pack) => [
    ...(pack.hosts ?? []),
    ...((pack.certificates ?? []).flatMap((certificate) => certificate.hosts ?? [])),
  ]);

const toDnsRecordContract = (record: DnsRecord): DnsRecord => ({
  id: record.id,
  name: record.name,
  type: record.type,
  content: record.content,
  proxied: record.proxied,
  ttl: record.ttl,
});

const normalizeBuildStatus = (build: BuildGetResponse, buildUuid: string): BuildPollStatus => {
  if (build.build_outcome === "success") return "success";
  if (build.build_outcome === "fail") return "failed";
  if (build.build_outcome === "skipped" || build.build_outcome === "cancelled" || build.build_outcome === "terminated") return "canceled";
  if (build.status === "initializing" || build.status === "queued" || build.status === "running" || build.status === "stopped") return "pending";
  return halt("BUILD_POLL_FAILED", "Cloudflare response missing build outcome and queue status", "validation/build-poll", { build_uuid: buildUuid });
};

export const createCfRestClient = (
  account: ResolvedCloudflareAccount,
  dryRun: boolean,
): CfRestClient => {
  const accountBase = `https://api.cloudflare.com/client/v4/accounts/${account.resolved_account_id}`;
  const zoneBase = (zoneId: string): string => `https://api.cloudflare.com/client/v4/zones/${zoneId}`;

  const request = async <T>(
    base: string,
    path: string,
    init: RequestInit,
    phase: string,
    dryRunResult: T,
    failureCode: RestFailureCode = haltCodeForPhase(phase),
    requestDryRun: boolean = dryRun,
  ): Promise<CfEnvelope<T>> => {
    try {
      return await requestCf<T>({
        auth: { apiToken: account.resolved_api_token, baseUrl: base },
        path,
        init,
        operation: phase,
        dryRun: requestDryRun,
        dryRunResult,
      });
    } catch (error) {
      if (!(error instanceof CfTransportError)) throw error;
      if (error.kind === "quota") halt("CF_ACCOUNT_QUOTA_EXHAUSTED", error.body, phase, error.status === null ? {} : { status: error.status });
      if (error.kind === "rate_limit") halt("CF_API_RATE_LIMIT_EXCEEDED", error.body, phase, error.status === null ? {} : { status: error.status });
      return haltRestFailure(failureCode, error.body, phase, error.status === null ? undefined : error.status);
    }
  };

  const listPaginated = async <T>(listPath: string, phase: string, dryRunResult: T[]): Promise<T[]> => {
    // Continue while a page arrives full (per_page=50; /subscriptions rejects more), stop at the first short page.
    const items: T[] = [];
    for (let page = 1; ; page += 1) {
      const response = await request<T[]>(accountBase, listPath + "?per_page=50&page=" + page, { method: "GET" }, phase, dryRunResult);
      items.push(...response.result);
      if (response.result.length < 50) return items;
    }
  };

  const setTriggerBuildVariableEntries = async (triggerUuid: string, entries: Record<string, TriggerBuildVariableEntry>): Promise<TriggerBuildVariableReadback> => {
    const envVarsPath = `/builds/triggers/${triggerUuid}/environment_variables`;
    // Rate-limit and quota halts escape request() before the failureCode mapping;
    // here they must still surface as BUILDS_TRIGGER_FAILED so callers roll back.
    try {
      await request<Record<string, never>>(
        accountBase,
        envVarsPath,
        {
          method: "PATCH",
          body: JSON.stringify(entries),
        },
        "connectors/builds-wiring",
        {},
        "BUILDS_TRIGGER_FAILED",
      );
      const response = await request<TriggerBuildVariableReadback>(
        accountBase,
        envVarsPath,
        { method: "GET" },
        "connectors/builds-wiring",
        {},
        "BUILDS_TRIGGER_FAILED",
      );
      return response.result;
    } catch (error) {
      if (
        error instanceof DeployHalt &&
        (error.code === "CF_API_RATE_LIMIT_EXCEEDED" || error.code === "CF_ACCOUNT_QUOTA_EXHAUSTED")
      ) {
        return halt("BUILDS_TRIGGER_FAILED", error.message, "connectors/builds-wiring", error.context);
      }
      throw error;
    }
  };

  const setTriggerBuildVariables = async (triggerUuid: string, vars: Record<string, string>): Promise<TriggerBuildVariableReadback> =>
    setTriggerBuildVariableEntries(
      triggerUuid,
      Object.fromEntries(Object.entries(vars).map(([key, value]) => [key, { value, is_secret: false }])),
    );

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

    async listDeployments(scriptName: string): Promise<Array<{ id: string; created_on: string; versions?: DeploymentVersion[] }>> {
      const response = await request<{ deployments?: Array<{ id: string; created_on: string; versions?: DeploymentVersion[] }> }>(
        accountBase,
        `/workers/scripts/${encodeURIComponent(scriptName)}/deployments`,
        { method: "GET" },
        "validation/hub-check",
        { deployments: [{ id: "dry-run-deployment", created_on: "1970-01-01T00:00:00.000Z", versions: [{ version_id: "dry-run-version", percentage: 100 }] }] },
        "BUILD_POLL_FAILED",
      );
      const deployments = response.result.deployments;
      if (!Array.isArray(deployments)) {
        halt("BUILD_POLL_FAILED", "Cloudflare deployments response has no deployments array", "validation/hub-check", {
          worker_name: scriptName,
          observed_keys: Object.keys(response.result ?? {}).join(","),
        });
      }
      return deployments.map((deployment) => ({ id: deployment.id, created_on: deployment.created_on, ...(deployment.versions === undefined ? {} : { versions: deployment.versions }) }));
    },

    async listWorkerTriggers(workerTag: string): Promise<WorkerTriggerRow[]> {
      const rows: WorkerTriggerRow[] = [];
      for (let page = 1; ; page += 1) {
        const response = await request<WorkerTriggerRow[]>(
          accountBase,
          `/builds/workers/${encodeURIComponent(workerTag)}/triggers?per_page=100&page=${page}`,
          { method: "GET" },
          "connectors/builds-wiring",
          [],
          "BUILDS_TRIGGER_FAILED",
        );
        rows.push(...response.result);
        if (response.result.length < 100) return rows;
      }
    },

    async listWorkerBuilds(workerTag: string): Promise<WorkerBuildRow[]> {
      const rows: WorkerBuildRow[] = [];
      for (let page = 1; ; page += 1) {
        const response = await request<WorkerBuildRow[]>(
          accountBase,
          `/builds/workers/${encodeURIComponent(workerTag)}/builds?per_page=100&page=${page}`,
          { method: "GET" },
          "validation/build-poll",
          [],
        );
        rows.push(...response.result);
        if (response.result.length < 100) return rows;
      }
    },

    async listWorkerDomains(): Promise<Array<{ hostname: string; service: string }>> {
      const response = await request<Array<{ hostname: string; service: string }>>(
        accountBase,
        "/workers/domains",
        { method: "GET" },
        "validation/hub-check",
        [{ hostname: "dry-run.example.com", service: "dry-run-worker" }],
        "CF_CUSTOM_DOMAIN_FAILED",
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

    setTriggerBuildVariables,
    setTriggerBuildVariableEntries,

    async setTriggerBuildEnvironment(triggerUuid: string, site: string, declared?: Record<string, string>): Promise<void> {
      await setTriggerBuildVariableEntries(triggerUuid, {
        SITE: { value: site, is_secret: false },
        ...Object.fromEntries(Object.entries(declared ?? {}).map(([key, value]) => [key, { value, is_secret: true }])),
      });
    },

    async deleteBuildTrigger(triggerUuid: string): Promise<void> {
      try {
        await request<Record<string, never>>(
          accountBase,
          `/builds/triggers/${triggerUuid}`,
          { method: "DELETE" },
          "connectors/builds-wiring",
          {},
          "BUILDS_TRIGGER_FAILED",
        );
      } catch (error) {
        if (error instanceof DeployHalt && error.code === "BUILDS_TRIGGER_FAILED" && /12019/.test(error.message)) return;
        throw error;
      }
    },

    async listD1Databases(): Promise<Array<{ uuid: string; name: string }>> {
      return listPaginated<{ uuid: string; name: string }>("/d1/database", "validation/emdash-preflight", []);
    },

    async listR2Buckets(): Promise<Array<{ name: string }>> {
      const buckets: Array<{ name: string }> = [];
      let listPath = "/r2/buckets";
      for (;;) {
        const response = await request<{ buckets: Array<{ name: string }> }>(
          accountBase,
          listPath,
          { method: "GET" },
          "validation/emdash-preflight",
          { buckets: [] },
        );
        buckets.push(...(response.result.buckets ?? []));
        const cursor = response.result_info?.cursor;
        if (cursor === undefined) return buckets;
        listPath = `/r2/buckets?cursor=${encodeURIComponent(cursor)}`;
      }
    },

    async listKvNamespaces(): Promise<Array<{ id: string; title: string }>> {
      return listPaginated<{ id: string; title: string }>("/storage/kv/namespaces", "validation/emdash-preflight", []);
    },

    async listAccessApps(): Promise<Array<{ id: string }>> {
      return listPaginated<{ id: string }>("/access/apps", "validation/emdash-preflight", []);
    },

    async listAccessServiceTokens(): Promise<Array<{ id: string }>> {
      return listPaginated<{ id: string }>("/access/service_tokens", "validation/emdash-preflight", []);
    },

    async createAccessServiceToken(name: string, duration: string): Promise<AccessServiceTokenCreated> {
      const response = await request<AccessServiceTokenCreated>(
        accountBase,
        "/access/service_tokens",
        { method: "POST", body: JSON.stringify({ name, duration }) },
        "access-gate",
        { id: "dry-run-token", client_id: "dry-run-id", client_secret: "dry-run-secret" },
        "ACCESS_CREATE_FAILED",
      );
      return response.result;
    },

    async deleteAccessServiceToken(id: string): Promise<void> {
      await request<Record<string, never>>(
        accountBase,
        `/access/service_tokens/${encodeURIComponent(id)}`,
        { method: "DELETE" },
        "access-gate",
        {},
        "ACCESS_DELETE_UNPROVEN",
      );
    },

    async createAccessApp(input: AccessAppInput): Promise<{ id: string }> {
      const response = await request<{ id?: string }>(
        accountBase,
        "/access/apps",
        { method: "POST", body: JSON.stringify(input) },
        "access-gate",
        { id: "dry-run-app" },
        "ACCESS_CREATE_FAILED",
      );
      return { id: response.result.id ?? halt("ACCESS_CREATE_FAILED", "Cloudflare response missing access app id", "access-gate") };
    },

    async getAccessApp(id: string): Promise<AccessAppReadback> {
      const response = await request<AccessAppReadback>(
        accountBase,
        `/access/apps/${encodeURIComponent(id)}`,
        { method: "GET" },
        "access-gate",
        { id, destinations: [], policies: [] },
        "ACCESS_CREATE_FAILED",
      );
      return response.result;
    },

    async deleteAccessApp(id: string): Promise<void> {
      await request<Record<string, never>>(
        accountBase,
        `/access/apps/${encodeURIComponent(id)}`,
        { method: "DELETE" },
        "access-gate",
        {},
        "ACCESS_DELETE_UNPROVEN",
      );
    },

    async workerSettings(scriptName: string): Promise<{ vars: Record<string, string>; bindings: Array<{ type: string; name: string }> }> {
      const response = await request<WorkerSettingsResponse>(
        accountBase,
        `/workers/scripts/${encodeURIComponent(scriptName)}/settings`,
        { method: "GET" },
        "validation/emdash-preflight",
        { bindings: [] },
      );
      const bindings = response.result.bindings ?? [];
      const vars: Record<string, string> = {};
      for (const binding of bindings) {
        if (binding.type === "plain_text") vars[binding.name] = binding.text ?? "";
      }
      return { vars, bindings: bindings.map(({ type, name }) => ({ type, name })) };
    },

    async zoneByName(name: string): Promise<string | null> {
      const response = await request<Array<{ id: string }>>(
        "https://api.cloudflare.com/client/v4",
        `/zones?name=${encodeURIComponent(name)}`,
        { method: "GET" },
        "validation/emdash-preflight",
        [{ id: "dry-run-zone" }],
      );
      return response.result[0]?.id ?? null;
    },

    async listEmailSendingSubdomains(zoneId: string): Promise<Array<{ name: string; enabled: boolean }>> {
      const response = await request<Array<{ name: string; enabled: boolean }>>(
        zoneBase(zoneId),
        "/email/sending/subdomains",
        { method: "GET" },
        "validation/emdash-preflight",
        [],
      );
      return response.result;
    },

    async accountSubscriptions(): Promise<Array<{ rate_plan: { id: string }; product: { name: string }; state: string }>> {
      return listPaginated<{ rate_plan: { id: string }; product: { name: string }; state: string }>("/subscriptions", "validation/emdash-preflight", []);
    },

    async triggerBuild(triggerUuid: string, branch: string, commitHash: string): Promise<string> {
      const response = await request<{ build_uuid?: string; uuid?: string }>(
        accountBase,
        `/builds/triggers/${triggerUuid}/builds`,
        { method: "POST", body: JSON.stringify({ branch, commit_hash: commitHash }) },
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

    async buildCommit(buildUuid: string): Promise<string> {
      const response = await request<BuildGetResponse>(
        accountBase,
        `/builds/builds/${buildUuid}`,
        { method: "GET" },
        "validation/build-poll",
        {},
      );
      return response.result.build_trigger_metadata?.commit_hash ?? "";
    },

    async dnsRecords(zoneId: string, hostname: string): Promise<DnsRecord[]> {
      const response = await request<DnsRecord[]>(
        zoneBase(zoneId),
        `/dns_records?name=${encodeURIComponent(hostname)}`,
        { method: "GET" },
        "validation/dns-cutover-preview",
        [],
        haltCodeForPhase("validation/dns-cutover-preview"),
        false,
      );
      return response.result.map(toDnsRecordContract);
    },

    async deleteDnsRecord(zoneId: string, recordId: string): Promise<string> {
      const response = await request<{ id?: string }>(
        zoneBase(zoneId),
        `/dns_records/${encodeURIComponent(recordId)}`,
        { method: "DELETE" },
        "connectors/dns-record-mutate",
        { id: recordId },
      );
      return response.result.id ?? recordId;
    },

    async createDnsRecord(zoneId: string, record: DnsRecord): Promise<DnsRecord> {
      const response = await request<DnsRecord>(
        zoneBase(zoneId),
        "/dns_records",
        {
          method: "POST",
          body: JSON.stringify({
            type: record.type,
            name: record.name,
            content: record.content,
            proxied: record.proxied,
            ttl: record.ttl,
          }),
        },
        "connectors/dns-record-mutate",
        record,
      );
      return toDnsRecordContract(response.result);
    },

    async listCertificatePacks(zoneId: string): Promise<CertificatePackLookup> {
      try {
        const response = await requestCf<CertificatePack[]>({
          auth: { apiToken: account.resolved_api_token, baseUrl: zoneBase(zoneId) },
          path: "/ssl/certificate_packs?status=all",
          init: { method: "GET" },
          operation: "validation/custom-domain-cert-pack",
          dryRun,
          dryRunResult: [{ status: "active", hosts: [] }],
        });
        const hosts = certificatePackHosts(response.result);
        if (response.result.some((pack) => pack.status === "active" || pack.status === "universal_active")) {
          return { status: "available", hosts };
        }
        if (response.result.some((pack) => pack.status === "pending_validation" || pack.status === "pending_issuance")) {
          return { status: "pending", hosts };
        }
        return { status: "missing", hosts };
      } catch (error) {
        if (!(error instanceof CfTransportError)) throw error;
        if (error.status === 403) return { status: "permission_missing" };
        if (error.kind === "quota") halt("CF_ACCOUNT_QUOTA_EXHAUSTED", error.body, "validation/custom-domain-cert-pack", error.status === null ? {} : { status: error.status });
        if (error.kind === "rate_limit") halt("CF_API_RATE_LIMIT_EXCEEDED", error.body, "validation/custom-domain-cert-pack", error.status === null ? {} : { status: error.status });
        return haltRestFailure("CF_CUSTOM_DOMAIN_FAILED", error.body, "validation/custom-domain-cert-pack", error.status === null ? undefined : error.status);
      }
    },

    async attachCustomDomain(config: ProjectDeployConfig, hostname: string, zoneId: string): Promise<string> {
      const response = await request<{ id?: string; hostname?: string }>(
        accountBase,
        "/workers/domains",
        {
          method: "PUT",
          body: JSON.stringify({
            hostname,
            service: config.worker.name,
            environment: "production",
            zone_id: zoneId,
          }),
        },
        "connectors/custom-domain-attach",
        { id: `dry-run-domain-${hostname}`, hostname },
      );
      const errors = JSON.stringify(response.errors ?? []);
      if (quotaExhausted(errors)) halt("CF_ACCOUNT_QUOTA_EXHAUSTED", redact(errors), "connectors/custom-domain-attach");
      if (!response.success) halt("CF_CUSTOM_DOMAIN_FAILED", redact(errors), "connectors/custom-domain-attach");
      return response.result.hostname ?? halt("CF_CUSTOM_DOMAIN_FAILED", "Cloudflare response missing custom domain hostname", "connectors/custom-domain-attach", { hostname });
    },

    async createCanonicalRedirect(config: ProjectDeployConfig, zoneId: string): Promise<string> {
      const redirectHosts = config.worker.custom_domains.filter((hostname) => hostname !== config.worker.canonical_host);
      if (redirectHosts.length === 0) return "skipped_no_redirect_hosts";
      const response = await request<{ id?: string }>(
        zoneBase(zoneId),
        "/rulesets/phases/http_request_dynamic_redirect/entrypoint",
        {
          method: "PUT",
          body: JSON.stringify({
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
