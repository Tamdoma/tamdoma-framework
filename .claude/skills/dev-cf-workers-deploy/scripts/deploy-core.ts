import { copyFile, mkdir, readdir, readFile, rm, writeFile } from "fs/promises";
import type { Dirent } from "fs";
import { createRequire } from "module";
import path from "path";
import { XMLValidator } from "fast-xml-parser";
import { load, YAMLException } from "js-yaml";
import { parse, type HTMLElement } from "node-html-parser";
import {
  REVIEW_RUNTIME_URL,
  REVIEW_WIDGET_URL,
  ReviewCspSyntaxError,
  evaluatePolicyOccurrences,
  parsePolicyOccurrences,
  type ReviewCspPolicyOccurrence,
} from "../../../../integrations/lens/review-csp-contract";
import deployHandoffSchema from "../data/deploy-handoff.schema.json";
import deployErrorSchema from "../data/deploy-error.schema.json";
import deployLogSchema from "../data/deploy-log.schema.json";
import precutoverSnapshotSchema from "../data/precutover-snapshot.schema.json";
import { readJsonFile, writeJsonAtomic, writeYamlAtomic } from "../../_shared/libraries/atomic-write";
import { normalizePath, resolveRepoPathField } from "../../_shared/libraries/repo-paths";
import { assertValidSchema, validateForHalt } from "./libraries/json-schema";
import { BRING_UP_EVIDENCE_NAME, DEPLOY_ERROR_NAME, GO_LIVE_EVIDENCE_NAME, PREP_EVIDENCE_NAME, REVIEW_DEPLOY_EVIDENCE_NAME, REVIEW_OFF_EVIDENCE_NAME, WORKERS_GO_LIVE_PRECUTOVER_SNAPSHOT_NAME, WRANGLER_CONFIG_NAME } from "./libraries/paths";
import {
  BringUpEvidence,
  BringUpHandoff,
  ConfigSyncSmoke,
  CutoverPlanEntry,
  DeployAccountsRegistry,
  DeployError,
  CustomDomainReadiness,
  DnsRecord,
  GoLiveEvidence,
  GoLiveHandoff,
  HttpLivenessCheck,
  Handoff,
  PrepEvidence,
  PrepHandoff,
  PrecutoverSnapshot,
  PersistProjectDeployBuildResource,
  PROJECT_DEPLOY_OWNED_REGIONS,
  ProjectDeployBuildIdentifiers,
  ProjectDeployConfig,
  ProjectDeployOwnedProjection,
  ProjectDeployOwnedRegion,
  DryRunReviewProbe,
  ReviewAbsentProbe,
  ReviewDeployEvidence,
  ReviewDeployHandoff,
  ReviewOffEvidence,
  ReviewProbePlacement,
  ResolvedCloudflareAccount,
  RecoveryResources,
  VerifiedReviewProbe,
  VerifiedReviewProof,
} from "./libraries/contracts";
import { CfRestClient, createCfRestClient } from "./libraries/cf-rest";
import {
  collectCustomDomainReadiness,
  createDefaultReadinessDependencies,
  haltCodeForReadiness,
  allPlaceholderBacked,
  isPlaceholderRecordContent,
  normalizeReadinessTarget,
  type CustomDomainReadinessDependencies,
} from "./libraries/domain-readiness";
import { resolveAccount } from "./libraries/env-resolver";
import { DeployHalt, ReadinessHalt, halt } from "./libraries/halt-codes";
import { assertWranglerVersion, createWranglerRunner } from "./libraries/wrangler-runner";
import registrySchema from "../data/deploy-accounts.schema.json";
import projectDeploySchema from "../data/project-deploy.schema.json";
import { renderWorkersStaticAssetsConfig, WorkersStaticAssetsConfig } from "../../_shared/libraries/cf-workers-deploy";
import { commitExactFiles, pushProductionBranch, resolveTransportRemote, type TransportRemote, verifyRemoteProductionCommit } from "./libraries/repo-provision";

type WranglerStaticAssetsConfig = Omit<WorkersStaticAssetsConfig, "routes" | "workers_dev">;
type WranglerGoLiveConfig = WorkersStaticAssetsConfig;
export type WranglerReviewConfigCandidate = WranglerStaticAssetsConfig & {
  main: string;
  assets: WranglerStaticAssetsConfig["assets"] & {
    binding?: string;
    run_worker_first?: boolean | string[];
  };
};
type WranglerReviewConfig = WranglerReviewConfigCandidate & {
  assets: WranglerReviewConfigCandidate["assets"] & {
    binding: "ASSETS";
    run_worker_first: true;
  };
};
type PackageScripts = { scripts: Record<string, string> };
type SitemapFinalizerCheck = {
  ok: boolean;
  message: string;
  files: Array<{ file: string; line: number; detail: string }>;
};

const { checkSitemapFinalizer, EXPECTED_FINALIZER_CONTRACT_VERSION } = createRequire(import.meta.url)(
  "../../dev-build-astro/scripts/lib/architecture/sitemap-finalizer-check.js",
) as {
  checkSitemapFinalizer: (projectPath: string) => SitemapFinalizerCheck;
  EXPECTED_FINALIZER_CONTRACT_VERSION: string;
};
const finalizerContractVersion = EXPECTED_FINALIZER_CONTRACT_VERSION as "1.0.0";
const packageScriptsSchema = {
  type: "object",
  required: ["scripts"],
  properties: {
    scripts: {
      type: "object",
      additionalProperties: { type: "string" },
    },
  },
};

const requiredWranglerVersion = async (): Promise<string> =>
  (await readFile(new URL("../data/wrangler-version.txt", import.meta.url), "utf8")).trim();

const deployRunId = (action: string): string => `${action}-${Date.now()}-${process.pid}`;

const defaultBuildPollBudgetSeconds = 20 * 60;
const buildPollIntervalSeconds = 15;
const reviewWrapperName = "lens-review-worker.mjs";
const reviewContractName = "review-csp-contract.ts";

const resolveDeployPathField = (value: string): string => {
  const normalized: string = normalizePath(value);
  const resolved: string = resolveRepoPathField(value);
  if (path.isAbsolute(normalized) && resolved === path.resolve(value)) {
    halt("INVALID_HANDOFF", `native absolute paths unsupported: ${value}`, "validation/preflight", { path: value });
  }
  return resolved;
};

const parseHandoff = async (handoffPath: string): Promise<Handoff> => {
  const resolvedHandoffPath: string = resolveDeployPathField(handoffPath);
  const handoff: Handoff = await readJsonFile<Handoff>(resolvedHandoffPath);
  const validation = validateForHalt(deployHandoffSchema, handoff);
  if (!validation.ok) halt("INVALID_HANDOFF", `handoff schema validation failed: ${validation.errors}`, "validation/preflight");
  const inputs: Record<string, unknown> = handoff.inputs as Record<string, unknown>;
  return {
    ...handoff,
    inputs: {
      ...inputs,
      project_root: resolveDeployPathField(handoff.inputs.project_root),
      project_config_path: resolveDeployPathField(handoff.inputs.project_config_path),
      ...(typeof inputs.registry_path === "string" ? { registry_path: resolveDeployPathField(inputs.registry_path) } : {}),
      ...(typeof inputs.analytics_config_path === "string"
        ? { analytics_config_path: resolveDeployPathField(inputs.analytics_config_path) }
        : {}),
    },
    outputs: {
      ...handoff.outputs,
      log_path: resolveDeployPathField(handoff.outputs.log_path),
    },
  } as Handoff;
};

const isPrepHandoff = (handoff: Handoff): handoff is PrepHandoff => handoff.inputs.deploy_action === "prep";
const isBringUpHandoff = (handoff: Handoff): handoff is BringUpHandoff => handoff.inputs.deploy_action === "bring_up";
const isGoLiveHandoff = (handoff: Handoff): handoff is GoLiveHandoff => handoff.inputs.deploy_action === "go_live";
const isReviewDeployHandoff = (handoff: Handoff): handoff is ReviewDeployHandoff => handoff.inputs.deploy_action === "review_deploy";

const requirePrepHandoff = async (handoffPath: string): Promise<PrepHandoff> => {
  const handoff = await parseHandoff(handoffPath);
  if (isPrepHandoff(handoff)) return handoff;
  halt("INVALID_HANDOFF", "expected deploy_action prep", "prep/emit-deploy-config");
};

const requireBringUpHandoff = async (handoffPath: string): Promise<BringUpHandoff> => {
  const handoff = await parseHandoff(handoffPath);
  if (isBringUpHandoff(handoff)) return handoff;
  halt("INVALID_HANDOFF", "expected deploy_action bring_up", "phases/bring-up");
};

const requireGoLiveHandoff = async (handoffPath: string): Promise<GoLiveHandoff> => {
  const handoff = await parseHandoff(handoffPath);
  if (isGoLiveHandoff(handoff)) return handoff;
  halt("INVALID_HANDOFF", "expected deploy_action go_live", "phases/go-live");
};

const requireReviewDeployHandoff = async (handoffPath: string): Promise<ReviewDeployHandoff> => {
  const handoff = await parseHandoff(handoffPath);
  if (isReviewDeployHandoff(handoff)) return handoff;
  halt("INVALID_HANDOFF", "expected deploy_action review_deploy", "phases/review-deploy");
};

const writeDone = async (logPath: string, evidencePath: string): Promise<void> => {
  await mkdir(path.dirname(logPath), { recursive: true });
  await writeFile(logPath, `DONE\nLog: ${evidencePath}\n`);
};

const writeFailure = async (
  logPath: string,
  runId: string,
  error: DeployHalt,
  readiness?: CustomDomainReadiness,
  recovery?: RecoveryResources,
  wranglerInvocations?: BringUpEvidence["wrangler_invocations"],
): Promise<void> => {
  const payload: DeployError = {
    _schema_version: "1.2.0",
    error_code: error.code,
    error_message: error.message,
    phase: error.phase,
    _deploy_run_id: runId,
    iso_timestamp: new Date().toISOString(),
    ...(typeof error.context.build_uuid === "string" ? { build_uuid: error.context.build_uuid } : {}),
    ...(Object.keys(error.context).length === 0 ? {} : { context: error.context }),
    ...(readiness === undefined ? {} : { custom_domain_readiness: readiness }),
    ...(recovery === undefined ? {} : { recovery }),
    ...(wranglerInvocations === undefined || wranglerInvocations.length === 0 ? {} : { wrangler_invocations: wranglerInvocations }),
  };
  const errorPath = path.join(path.dirname(logPath), DEPLOY_ERROR_NAME);
  await writeJsonAtomic(errorPath, payload, deployErrorSchema);
};

const readYaml = async <T>(filePath: string, schema: object): Promise<T> => {
  const value = load(await readFile(filePath, "utf8"));
  assertValidSchema(schema, value, filePath);
  return value as T;
};

type ProjectDeploySchemaNode = object & {
  readonly properties?: Record<string, ProjectDeploySchemaNode>;
};

type PathValue =
  | { readonly present: false }
  | { readonly present: true; readonly value: unknown };

export const resolveProjectDeploySchemaFragment = (
  schema: ProjectDeploySchemaNode,
  schemaPath: readonly string[],
): ProjectDeploySchemaNode =>
  schemaPath.reduce((fragment, segment) => {
    const next = fragment.properties?.[segment];
    if (next === undefined) throw new Error(`project deploy owned-region schema path does not resolve: ${schemaPath.join(".")}`);
    return next;
  }, schema);

const valueAtPath = (value: unknown, valuePath: readonly string[]): PathValue => {
  if (valuePath.length === 0) return { present: true, value };
  if (typeof value !== "object" || value === null) return { present: false };
  const [head, ...tail] = valuePath;
  if (!Object.prototype.hasOwnProperty.call(value, head)) return { present: false };
  return valueAtPath((value as Record<string, unknown>)[head], tail);
};

const parseProjectConfigYaml = async (configPath: string): Promise<unknown> => {
  const source = await readFile(configPath, "utf8");
  try {
    return load(source);
  } catch (error) {
    if (error instanceof YAMLException) {
      halt("INVALID_CONFIG", `project deploy config is not valid YAML: ${error.message}`, "validation/preflight", {
        config_path: configPath,
      });
    }
    throw error;
  }
};

const readProjectDeployOwnedProjection = async (configPath: string): Promise<ProjectDeployOwnedProjection> => {
  let artifact: unknown;
  try {
    artifact = await parseProjectConfigYaml(configPath);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return {};
    throw error;
  }

  const entries = Object.entries(PROJECT_DEPLOY_OWNED_REGIONS) as Array<[
    ProjectDeployOwnedRegion,
    (typeof PROJECT_DEPLOY_OWNED_REGIONS)[ProjectDeployOwnedRegion],
  ]>;
  const projectedEntries = entries.flatMap(([region, definition]) => {
    const fragment = resolveProjectDeploySchemaFragment(
      projectDeploySchema as ProjectDeploySchemaNode,
      definition.path,
    );
    const regionValue = valueAtPath(artifact, definition.path);
    if (!regionValue.present) {
      if (definition.presence === "required") {
        halt("INVALID_CONFIG", "existing project deploy config is missing a required owned region", "validation/preflight", {
          config_path: configPath,
          region,
        });
      }
      return [];
    }
    const validation = validateForHalt(fragment, regionValue.value);
    if (!validation.ok) {
      halt("INVALID_CONFIG", `project deploy owned-region validation failed: ${validation.errors}`, "validation/preflight", {
        config_path: configPath,
        region,
        validation_errors: validation.errors,
      });
    }
    return [[region, regionValue.value] as const];
  });
  return Object.fromEntries(projectedEntries) as ProjectDeployOwnedProjection;
};

const normalizeRepoSubdirectory = (value: string | undefined): string => {
  if (value === undefined || value === "." || value === "/") return "/";
  const stripped = value.replace(/^\.\//, "").replace(/\/+$/, "");
  if (stripped === "" || stripped.startsWith("/") || stripped.split("/").includes("..")) {
    halt("INVALID_CONFIG", "repo_subdirectory must be a repo-relative path without '..' segments", "validation/preflight", {
      repo_subdirectory: value ?? null,
    });
  }
  return stripped;
};

const assetsDirectoryFor = (worker: ProjectDeployConfig["worker"]): string => {
  if (worker.repo_subdirectory === "/") return worker.output_dir;
  const relative = path.posix.relative(worker.repo_subdirectory, worker.output_dir);
  if (relative === "") return ".";
  if (relative.startsWith("..") || path.posix.isAbsolute(relative)) {
    halt("INVALID_CONFIG", "output_dir must resolve inside repo_subdirectory", "validation/preflight", {
      output_dir: worker.output_dir,
      repo_subdirectory: worker.repo_subdirectory,
    });
  }
  return relative;
};

const projectConfigFromPrep = (
  handoff: PrepHandoff,
  preserved: ProjectDeployOwnedProjection,
  allNoindex: boolean,
): ProjectDeployConfig => ({
  _schema_version: "4.0.0",
  account_label: handoff.inputs.account_label,
  repo: {
    owner: handoff.inputs.repo_owner,
    name: handoff.inputs.repo_name,
    id: handoff.inputs.repo_id,
  },
  worker: {
    name: handoff.inputs.worker_name,
    production_branch: handoff.inputs.production_branch,
    compatibility_date: handoff.inputs.compatibility_date,
    build_command: handoff.inputs.build_command,
    output_dir: handoff.inputs.output_dir,
    repo_subdirectory: normalizeRepoSubdirectory(handoff.inputs.repo_subdirectory),
    artifact_authority: {
      mode: "canonical_build_closure",
      ...(allNoindex ? {} : { finalizer_contract_version: finalizerContractVersion }),
    },
    workers_dev_url: handoff.inputs.workers_dev_url,
    ...(handoff.inputs.liveness_routes === undefined ? {} : { liveness_routes: handoff.inputs.liveness_routes }),
    zone_id: handoff.inputs.zone_id,
    custom_domains: handoff.inputs.custom_domains,
    canonical_host: handoff.inputs.canonical_host,
    workers_dev_post_go_live: "disable_after_config_sync",
    ...(handoff.inputs.build_poll_budget_seconds === undefined ? {} : { build_poll_budget_seconds: handoff.inputs.build_poll_budget_seconds }),
  },
  builds: preserved.builds ?? {},
  go_live: {
    durability_model: "config_declared",
    ...(preserved["go_live.config_sync_smoke"] === undefined
      ? {}
      : { config_sync_smoke: preserved["go_live.config_sync_smoke"] }),
  },
  ...(preserved.review === undefined ? {} : { review: preserved.review }),
});

const reviewWrapperPath = (projectRoot: string): string =>
  path.join(projectRoot, reviewWrapperName);

const reviewWrapperRelativePath = (projectRoot: string): string =>
  path.relative(projectRoot, reviewWrapperPath(projectRoot)).replace(/\\/g, "/");

const reviewContractPath = (wrapperPath: string): string => path.join(path.dirname(wrapperPath), reviewContractName);

const reviewContractRelativePath = (projectRoot: string): string =>
  path.relative(projectRoot, reviewContractPath(reviewWrapperPath(projectRoot))).replace(/\\/g, "/");

const reviewInstalledFiles = (projectRoot: string): string[] => [
  reviewWrapperRelativePath(projectRoot),
  reviewContractRelativePath(projectRoot),
];

export const assertReviewWrapperMatchesKit = async (wrapperPath: string): Promise<void> => {
  const contractPath = reviewContractPath(wrapperPath);
  const [kitBytes, projectBytes, contractSourceBytes, contractProjectBytes] = await Promise.all([
    readFile(new URL(`../kit/${reviewWrapperName}`, import.meta.url)),
    readFile(wrapperPath),
    readFile(new URL(`../../../../integrations/lens/${reviewContractName}`, import.meta.url)),
    readFile(contractPath),
  ]);
  if (!kitBytes.equals(projectBytes) || !contractSourceBytes.equals(contractProjectBytes)) {
    halt("REVIEW_WRAPPER_MISMATCH", "consumer review wrapper or CSP contract differs from its owned source", "validation/review-wrapper", {
      wrapper_path: wrapperPath,
      contract_path: contractPath,
    });
  }
};

const installReviewWrapper = async (projectRoot: string): Promise<string> => {
  const wrapperPath = reviewWrapperPath(projectRoot);
  await mkdir(path.dirname(wrapperPath), { recursive: true });
  await Promise.all([
    copyFile(new URL(`../kit/${reviewWrapperName}`, import.meta.url), wrapperPath),
    copyFile(new URL(`../../../../integrations/lens/${reviewContractName}`, import.meta.url), reviewContractPath(wrapperPath)),
  ]);
  await assertReviewWrapperMatchesKit(wrapperPath);
  return wrapperPath;
};

const packageScriptName = (buildCommand: string): string => {
  const match = /^(?:bun|npm) run ([A-Za-z0-9:_-]+)$/.exec(buildCommand.trim());
  return match?.[1] ?? halt("INVALID_CONFIG", "build_command must be `bun run <script>` or `npm run <script>` for artifact-authority proof", "validation/preflight", {
    build_command: buildCommand,
  });
};

const readPackageScripts = async (buildRoot: string): Promise<PackageScripts> => {
  const packagePath = path.join(buildRoot, "package.json");
  let source: string;
  try {
    source = await readFile(packagePath, "utf8");
  } catch (error) {
    halt("INVALID_CONFIG", `failed to read package.json: ${error instanceof Error ? error.message : String(error)}`, "validation/preflight", {
      build_root: buildRoot,
      package_path: packagePath,
    });
  }

  let packageJson: PackageScripts;
  try {
    packageJson = JSON.parse(source) as PackageScripts;
  } catch (error) {
    if (error instanceof SyntaxError) {
      halt("INVALID_CONFIG", `package.json is not valid JSON: ${error.message}`, "validation/preflight", {
        build_root: buildRoot,
        package_path: packagePath,
      });
    }
    throw error;
  }

  const validation = validateForHalt(packageScriptsSchema, packageJson);
  if (!validation.ok) halt("INVALID_CONFIG", `package.json scripts validation failed: ${validation.errors}`, "validation/preflight", {
    build_root: buildRoot,
    package_path: packagePath,
  });
  return packageJson;
};

const assertSitemapFinalizerPair = (handoff: PrepHandoff): void => {
  const buildRoot = handoff.inputs.project_root;
  const pair = checkSitemapFinalizer(buildRoot);
  if (!pair.ok) halt("INVALID_CONFIG", pair.message, "validation/preflight", {
    build_root: buildRoot,
    finalizer_findings: pair.files.map((entry) => `${entry.file}: ${entry.detail}`).join("; "),
  });
};

const assertAstroBuildScript = async (handoff: PrepHandoff): Promise<void> => {
  const packageJson = await readPackageScripts(handoff.inputs.project_root);
  const scriptName = packageScriptName(handoff.inputs.build_command);
  const script = packageJson.scripts[scriptName];
  if (script === undefined || !/(?:^|&&\s*|\|\|\s*|;\s*)astro\s+build(?:\s|$)/.test(script)) {
    halt("INVALID_CONFIG", "resolved package script must invoke `astro build`", "validation/preflight", {
      build_command: handoff.inputs.build_command,
      package_script: scriptName,
      resolved_script: script ?? null,
    });
  }
};

const collectDistPages = async (dir: string, phase: string): Promise<string[]> => {
  let entries: Dirent[];
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch (error) {
    halt("INVALID_CONFIG", `failed to read dist directory: ${error instanceof Error ? error.message : String(error)}`, phase, { path: dir });
  }
  const nested = await Promise.all(
    entries.filter((entry) => entry.isDirectory()).map((entry) => collectDistPages(path.join(dir, entry.name), phase)),
  );
  return [
    ...entries
      .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith(".html"))
      .map((entry) => path.join(dir, entry.name)),
    ...nested.flat(),
  ];
};

export const detectAllNoindexDist = async (distDir: string, phase: string): Promise<{ allNoindex: boolean; pageCount: number }> => {
  const rootEntries: Dirent[] | null = await readdir(distDir, { withFileTypes: true }).catch((error: unknown) => {
    if (error instanceof Error && "code" in error && (error.code === "ENOENT" || error.code === "ENOTDIR")) return null;
    halt("INVALID_CONFIG", `failed to read dist directory: ${error instanceof Error ? error.message : String(error)}`, phase, { path: distDir });
  });
  if (rootEntries === null) return { allNoindex: false, pageCount: 0 };
  const pages = [
    ...rootEntries
      .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith(".html"))
      .map((entry) => path.join(distDir, entry.name)),
    ...(await Promise.all(
      rootEntries
        .filter((entry) => entry.isDirectory())
        .map((entry) => collectDistPages(path.join(distDir, entry.name), phase)),
    )).flat(),
  ];
  if (pages.length === 0) return { allNoindex: false, pageCount: 0 };
  for (const page of pages) {
    const html = await readFile(page, "utf8").catch((error: unknown) => {
      halt("INVALID_CONFIG", `failed to read built page: ${error instanceof Error ? error.message : String(error)}`, phase, { path: page });
    });
    const isNoindex = parse(html).querySelectorAll("meta").some(
      (meta) => (meta.getAttribute("name") ?? "").toLowerCase() === "robots"
        && (meta.getAttribute("content") ?? "").split(/[,\s]+/).some((token) => token.toLowerCase() === "noindex"),
    );
    if (!isNoindex) return { allNoindex: false, pageCount: pages.length };
  }
  return { allNoindex: true, pageCount: pages.length };
};

const wranglerConfigFromProject = (config: ProjectDeployConfig): WranglerStaticAssetsConfig => {
  const rendered = renderWorkersStaticAssetsConfig({
    workerName: config.worker.name,
    compatibilityDate: config.worker.compatibility_date,
    assetsDirectory: assetsDirectoryFor(config.worker),
    customDomains: [],
    workersDev: false,
  });
  return {
    name: rendered.name,
    compatibility_date: rendered.compatibility_date,
    assets: rendered.assets,
  };
};

const wranglerGoLiveConfigFromProject = (config: ProjectDeployConfig): WranglerGoLiveConfig => ({
  ...renderWorkersStaticAssetsConfig({
    workerName: config.worker.name,
    compatibilityDate: config.worker.compatibility_date,
    assetsDirectory: assetsDirectoryFor(config.worker),
    customDomains: config.worker.custom_domains,
    workersDev: config.worker.workers_dev_post_go_live === "keep_enabled",
  }),
});

export const wranglerReviewConfigFromProject = (config: ProjectDeployConfig): WranglerReviewConfig => {
  if (config.review?.mode !== "on") {
    halt("INVALID_CONFIG", "review_deploy requires project review mode on", "validation/preflight");
  }
  const staticConfig = wranglerConfigFromProject(config);
  return {
    ...staticConfig,
    main: config.review.wrapper_path,
    assets: { ...staticConfig.assets, binding: "ASSETS", run_worker_first: true },
  };
};

const forbiddenRoutingKeys = (value: object): string[] =>
  ["routes", "custom_domains", "workers_dev"].filter((key) => Object.prototype.hasOwnProperty.call(value, key));

export const assertReviewConfig = (
  candidate: WranglerReviewConfigCandidate,
  wrapperPath: string,
  projectRoot: string,
): asserts candidate is WranglerReviewConfig => {
  if (path.resolve(projectRoot, candidate.main) !== path.resolve(wrapperPath)) {
    halt("INVALID_CONFIG", "review Wrangler config main does not match the verified wrapper", "validation/preflight", {
      member: "main",
      observed_value: candidate.main,
    });
  }
  if (candidate.assets.binding !== "ASSETS") {
    halt("INVALID_CONFIG", "review Wrangler config assets.binding must be ASSETS", "validation/preflight", {
      member: "assets.binding",
      observed_value: candidate.assets.binding ?? null,
    });
  }
  if (candidate.assets.run_worker_first !== true) {
    halt("INVALID_CONFIG", "review Wrangler config assets.run_worker_first must be true", "validation/preflight", {
      member: "assets.run_worker_first",
      observed_value: candidate.assets.run_worker_first === undefined
        ? null
        : Array.isArray(candidate.assets.run_worker_first)
          ? JSON.stringify(candidate.assets.run_worker_first)
          : candidate.assets.run_worker_first,
    });
  }
};

const readProjectConfig = async (configPath: string): Promise<ProjectDeployConfig> => {
  const value = await parseProjectConfigYaml(configPath);
  const validation = validateForHalt(projectDeploySchema, value);
  if (!validation.ok) {
    halt("INVALID_CONFIG", `project deploy config schema validation failed: ${validation.errors}`, "validation/preflight", {
      config_path: configPath,
      validation_errors: validation.errors,
    });
  }
  return value as ProjectDeployConfig;
};

const readRegistry = async (registryPath: string): Promise<DeployAccountsRegistry> =>
  await readYaml<DeployAccountsRegistry>(registryPath, registrySchema);

const workerTagFor = (scripts: Array<{ id: string; tag: string }>, workerName: string): string =>
  scripts.find((script) => script.id === workerName)?.tag ?? halt("WORKER_ESTABLISH_FAILED", "worker was not found after wrangler deploy", "connectors/worker-establish", { worker_name: workerName });

const firstBuildToken = async (client: ReturnType<typeof createCfRestClient>, accountToken: string | null): Promise<string> => {
  if (accountToken !== null) return accountToken;
  const tokens = await client.listBuildTokens();
  return tokens[0]?.build_token_uuid ?? halt("BUILDS_TOKEN_MISSING", "no Workers Builds token available", "validation/preflight");
};

const persistBuildResource: PersistProjectDeployBuildResource = async (
  configPath,
  config,
  key,
  value,
) => {
  const builds: ProjectDeployConfig["builds"] = { ...config.builds, [key]: value };
  const nextConfig: ProjectDeployConfig = { ...config, builds };
  await writeYamlAtomic(configPath, nextConfig, projectDeploySchema);
  return nextConfig;
};

const persistProvisionedBuilds = async (
  configPath: string,
  config: ProjectDeployConfig,
  identifiers: ProjectDeployBuildIdentifiers,
): Promise<ProjectDeployConfig> => {
  const nextConfig: ProjectDeployConfig = {
    ...config,
    builds: { ...identifiers, provisioned: true },
  };
  await writeYamlAtomic(configPath, nextConfig, projectDeploySchema);
  return nextConfig;
};

const persistConfigSyncSmoke = async (
  configPath: string,
  config: ProjectDeployConfig,
  smoke: ConfigSyncSmoke,
): Promise<ProjectDeployConfig> => {
  const nextConfig: ProjectDeployConfig = {
    ...config,
    go_live: {
      ...config.go_live,
      config_sync_smoke: smoke,
    },
  };
  await writeYamlAtomic(configPath, nextConfig, projectDeploySchema);
  return nextConfig;
};

const pollBuild = async (client: ReturnType<typeof createCfRestClient>, buildUuid: string, budgetSeconds: number): Promise<string> => {
  const attempts = Math.ceil(budgetSeconds / buildPollIntervalSeconds);
  let lastStatus = "pending";
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const status = await client.buildStatus(buildUuid);
    lastStatus = status;
    if (["success", "failed", "canceled"].includes(status)) return status;
    await Bun.sleep(buildPollIntervalSeconds * 1000);
  }
  halt("BUILD_POLL_FAILED", "first build did not reach a terminal state before the poll budget elapsed", "validation/build-poll", {
    build_uuid: buildUuid,
    budget_seconds: budgetSeconds,
    last_status: lastStatus,
  });
};

const assertConfigSyncSmokeSettled = (config: ProjectDeployConfig, dryRun: boolean): void => {
  if (dryRun) return;
  const smoke = config.go_live.config_sync_smoke;
  if (smoke === undefined) {
    halt("CONFIG_SYNC_SMOKE_REQUIRED", "go_live requires recorded config-sync smoke evidence before external mutation", "validation/preflight");
  }
  if (smoke.durability_model !== config.go_live.durability_model) {
    halt("CONFIG_SYNC_SMOKE_REQUIRED", "config-sync smoke durability model does not match project go_live model", "validation/preflight", {
      smoke_durability_model: smoke.durability_model,
      configured_durability_model: config.go_live.durability_model,
    });
  }
  if (smoke.workers_dev_post_go_live !== config.worker.workers_dev_post_go_live) {
    halt("CONFIG_SYNC_SMOKE_REQUIRED", "config-sync smoke workers.dev policy does not match project config", "validation/preflight", {
      smoke_workers_dev_post_go_live: smoke.workers_dev_post_go_live,
      configured_workers_dev_post_go_live: config.worker.workers_dev_post_go_live,
    });
  }
};

type LivenessRouteEvidence = {
  path: string;
  status_code: number;
  attempts: number;
  duration_seconds: number;
};

type LivenessProbeEvidence = LivenessRouteEvidence & {
  url: string;
};

export const checkLiveness = async (baseUrl: string, routes: string[], phase: string): Promise<BringUpEvidence["liveness_check"]> => {
  const routeEvidence: LivenessProbeEvidence[] = [];
  for (const route of routes) {
    const url = new URL(route, baseUrl).toString();
    const routeEvidenceCount = routeEvidence.length;
    for (let attempt = 1; attempt <= 5; attempt += 1) {
      const started = performance.now();
      try {
        const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
        const contentType = response.headers.get("content-type") ?? "";
        if (response.status !== 200) halt("LIVENESS_HTTP_ERROR", `expected HTTP 200 from ${url}, got ${response.status}`, phase, { status_code: response.status, url, path: route });
        if (!contentType.toLowerCase().includes("text/html")) halt("LIVENESS_HTTP_ERROR", `expected text/html from ${url}`, phase, { status_code: response.status, url, path: route });
        routeEvidence.push({
          path: route,
          attempts: attempt,
          status_code: response.status,
          url,
          duration_seconds: Math.max(0, (performance.now() - started) / 1000),
        });
        break;
      } catch (error) {
        if (error instanceof DeployHalt) throw error;
        if (attempt < 5) await Bun.sleep(15000);
      }
    }
    if (routeEvidence.length === routeEvidenceCount) halt("WORKERS_DEV_LIVENESS_FAILED", `failed to fetch ${url}`, phase, { url, path: route });
  }
  const firstRoute = routeEvidence[0];
  return {
    skipped: false,
    attempts: firstRoute.attempts,
    status_code: firstRoute.status_code,
    url: firstRoute.url,
    title: "ok",
    duration_seconds: firstRoute.duration_seconds,
    routes: routeEvidence.map(({ path, status_code, attempts, duration_seconds }) => ({ path, status_code, attempts, duration_seconds })),
  };
};

type SitemapFetchResult =
  | { kind: "response"; url: string; status: number; body: string; attempts: number }
  | { kind: "transport_failure"; url: string; attempts: number; last_error: string };

type SitemapRetryWarning = {
  url: string;
  attempt: number;
  status: number | null;
  error: string | null;
};

type SitemapResourceContext = {
  resolvedUrl: string;
  phase: string;
};

type SitemapCanonicalContext = SitemapResourceContext & {
  canonicalHost: string;
};

const sitemapFetchAttempts = 3;
const sitemapFetchRetryDelayMs = 1000;

const retryableSitemapStatus = (status: number): boolean => status === 429 || status >= 500;

const warnSitemapRetry = (warning: SitemapRetryWarning): void => {
  console.warn(JSON.stringify({ event: "sitemap_fetch_retry", ...warning }));
};

const fetchSitemapResource = async (url: string): Promise<SitemapFetchResult> => {
  let lastError = "transport failed without an error message";
  for (let attempt = 1; attempt <= sitemapFetchAttempts; attempt += 1) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
      if (retryableSitemapStatus(response.status) && attempt < sitemapFetchAttempts) {
        warnSitemapRetry({ url, attempt, status: response.status, error: null });
        await Bun.sleep(sitemapFetchRetryDelayMs);
        continue;
      }
      return {
        kind: "response",
        url,
        status: response.status,
        body: response.status === 200 ? await response.text() : "",
        attempts: attempt,
      };
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
      if (attempt < sitemapFetchAttempts) {
        warnSitemapRetry({ url, attempt, status: null, error: lastError });
        await Bun.sleep(sitemapFetchRetryDelayMs);
      }
    }
  }
  return { kind: "transport_failure", url, attempts: sitemapFetchAttempts, last_error: lastError };
};

const requireSitemapResponses = (
  flat: SitemapFetchResult,
  index: SitemapFetchResult,
  phase: string,
): { flat: Extract<SitemapFetchResult, { kind: "response" }>; index: Extract<SitemapFetchResult, { kind: "response" }> } => {
  if (flat.kind === "transport_failure") {
    return halt("SITEMAP_FETCH_FAILED", "sitemap root retrieval exhausted its transport retries", phase, {
      failed_url: flat.url,
      attempts: flat.attempts,
      last_error: flat.last_error,
    });
  }
  if (index.kind === "transport_failure") {
    return halt("SITEMAP_FETCH_FAILED", "sitemap root retrieval exhausted its transport retries", phase, {
      failed_url: index.url,
      attempts: index.attempts,
      last_error: index.last_error,
    });
  }
  return { flat, index };
};

const classifySitemapRoots = (
  flat: Extract<SitemapFetchResult, { kind: "response" }>,
  index: Extract<SitemapFetchResult, { kind: "response" }>,
  phase: string,
): { shape: "flat"; root: typeof flat } | { shape: "index"; root: typeof index } => {
  if (flat.status === 200 && index.status === 404) return { shape: "flat", root: flat };
  if (flat.status === 404 && index.status === 200) return { shape: "index", root: index };
  if (flat.status === 200 && index.status === 200) halt("SITEMAP_MULTIPLE_ARTIFACTS", "both sitemap root artifacts are served", phase, {
    flat_status: flat.status,
    index_status: index.status,
  });
  if (flat.status === 404 && index.status === 404) halt("SITEMAP_MISSING", "neither sitemap root artifact is served", phase, {
    flat_status: flat.status,
    index_status: index.status,
  });
  return halt("SITEMAP_HTTP_ERROR", "sitemap root request returned an unexpected HTTP status", phase, {
    flat_status: flat.status,
    index_status: index.status,
  });
};

const assertWellFormedSitemapXml = (body: string, context: SitemapResourceContext): void => {
  const validation = XMLValidator.validate(body);
  if (validation !== true) halt("SITEMAP_MALFORMED", "sitemap response is not well-formed XML", context.phase, {
    resolved_url: context.resolvedUrl,
    xml_error_code: validation.err.code,
    xml_error_line: validation.err.line,
    xml_error_column: validation.err.col,
  });
};

const sitemapLocs = (body: string, container: "urlset" | "sitemapindex", context: SitemapResourceContext): string[] => {
  if (body.trim() === "") halt("SITEMAP_EMPTY", "sitemap response body is empty", context.phase, { resolved_url: context.resolvedUrl });
  assertWellFormedSitemapXml(body, context);
  const containers = body.match(new RegExp(`<${container}\\b[\\s\\S]*?<\\/${container}>`, "gi")) ?? [];
  const otherContainer = container === "urlset" ? "sitemapindex" : "urlset";
  const otherContainers = body.match(new RegExp(`<${otherContainer}\\b[\\s\\S]*?<\\/${otherContainer}>`, "gi")) ?? [];
  if (containers.length !== 1 || otherContainers.length !== 0) halt("SITEMAP_MALFORMED", `expected exactly one ${container} container`, context.phase, {
    resolved_url: context.resolvedUrl,
    container_count: containers.length,
    other_container_count: otherContainers.length,
  });
  const locs = [...containers[0]!.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/gi)].map((match) => match[1].trim());
  if (locs.length === 0) halt("SITEMAP_EMPTY", "sitemap container has no loc entries", context.phase, { resolved_url: context.resolvedUrl });
  return locs;
};

const canonicalSitemapUrls = (locs: string[], context: SitemapCanonicalContext): URL[] =>
  locs.map((entry) => {
    if (!URL.canParse(entry)) halt("SITEMAP_MALFORMED", "sitemap loc entry is not an absolute URL", context.phase, {
      resolved_url: context.resolvedUrl,
      observed_entry: entry,
    });
    const url = new URL(entry);
    if (url.protocol !== "http:" && url.protocol !== "https:") halt("SITEMAP_MALFORMED", "sitemap loc entry must use HTTP or HTTPS", context.phase, {
      resolved_url: context.resolvedUrl,
      observed_entry: entry,
    });
    if (url.host !== context.canonicalHost) halt("SITEMAP_HOST_MISMATCH", "sitemap loc host does not match the canonical host", context.phase, {
      resolved_url: context.resolvedUrl,
      expected_host: context.canonicalHost,
      observed_entry: entry,
      observed_host: url.host,
    });
    return url;
  });

const requireChunkResponse = (result: SitemapFetchResult, phase: string): Extract<SitemapFetchResult, { kind: "response" }> => {
  if (result.kind === "transport_failure") return halt("SITEMAP_FETCH_FAILED", "sitemap chunk retrieval exhausted its transport retries", phase, {
    failed_url: result.url,
    attempts: result.attempts,
    last_error: result.last_error,
  });
  if (result.status !== 200) return halt("SITEMAP_HTTP_ERROR", "sitemap chunk request returned an unexpected HTTP status", phase, {
    chunk_url: result.url,
    status_code: result.status,
  });
  return result;
};

export const verifyDeployedSitemap = async (baseUrl: string, canonicalHost: string, phase: string): Promise<BringUpEvidence["sitemap_verification"]> => {
  const flatUrl = new URL("/sitemap.xml", baseUrl).toString();
  const indexUrl = new URL("/sitemap-index.xml", baseUrl).toString();
  const [flatResult, indexResult] = await Promise.all([fetchSitemapResource(flatUrl), fetchSitemapResource(indexUrl)]);
  const roots = requireSitemapResponses(flatResult, indexResult, phase);
  const artifact = classifySitemapRoots(roots.flat, roots.index, phase);
  if (artifact.shape === "flat") {
    const context = { resolvedUrl: artifact.root.url, canonicalHost, phase };
    const locs = sitemapLocs(artifact.root.body, "urlset", context);
    canonicalSitemapUrls(locs, context);
    return {
      skipped: false,
      shape: "flat",
      resolved_url: artifact.root.url,
      expected_host: canonicalHost,
      chunk_count: 0,
      leaf_entry_count: locs.length,
      status: "ok",
    };
  }

  const indexContext = { resolvedUrl: artifact.root.url, canonicalHost, phase };
  const chunkLocs = sitemapLocs(artifact.root.body, "sitemapindex", indexContext);
  const canonicalChunkUrls = canonicalSitemapUrls(chunkLocs, indexContext);
  const chunkResults = await Promise.all(canonicalChunkUrls.map((url) =>
    fetchSitemapResource(new URL(url.pathname, baseUrl).toString())));
  let leafEntryCount = 0;
  for (const result of chunkResults) {
    const chunk = requireChunkResponse(result, phase);
    const chunkContext = { resolvedUrl: chunk.url, canonicalHost, phase };
    const leafLocs = sitemapLocs(chunk.body, "urlset", chunkContext);
    canonicalSitemapUrls(leafLocs, chunkContext);
    leafEntryCount += leafLocs.length;
  }
  return {
    skipped: false,
    shape: "index",
    resolved_url: artifact.root.url,
    expected_host: canonicalHost,
    chunk_count: chunkResults.length,
    leaf_entry_count: leafEntryCount,
    status: "ok",
  };
};

const expectedCustomDomainTarget = (config: ProjectDeployConfig, account: ResolvedCloudflareAccount): string =>
  `${config.worker.name}.${account.workers_dev_subdomain}.workers.dev`;

const normalizedDnsName = (value: string): string =>
  value.toLowerCase().replace(/\.$/, "");

const isApexWebRecord = (hostname: string, record: DnsRecord): boolean =>
  normalizedDnsName(record.name) === normalizedDnsName(hostname) && ["A", "AAAA", "CNAME"].includes(record.type);

const recordAlreadyCorrectForWorker = (record: DnsRecord, expectedTarget: string): boolean =>
  normalizeReadinessTarget(record.content) === normalizeReadinessTarget(expectedTarget)
  || isPlaceholderRecordContent(record.content);

const buildCutoverPlan = (hostname: string, zoneId: string, records: DnsRecord[], expectedTarget: string): CutoverPlanEntry => {
  const deletedRecords = records.filter((record) => isApexWebRecord(hostname, record) && !recordAlreadyCorrectForWorker(record, expectedTarget));
  const preservedRecords = records.filter((record) => !deletedRecords.some((deletedRecord) => deletedRecord.id === record.id));
  return {
    hostname,
    zone_id: zoneId,
    action: "attach_worker_custom_domain",
    deleted_records: deletedRecords,
    preserved_records: preservedRecords,
  };
};

const flattenRecords = (plans: CutoverPlanEntry[], key: "deleted_records" | "preserved_records"): DnsRecord[] =>
  plans.flatMap((plan) => plan[key]);

const writePrecutoverSnapshot = async (
  evidenceDir: string,
  zoneId: string,
  hostnames: string[],
  deletedRecords: DnsRecord[],
  isoTimestamp: string,
): Promise<string> => {
  const snapshot: PrecutoverSnapshot = {
    _schema_version: "1.0.0",
    zone_id: zoneId,
    hostnames,
    deleted_records: deletedRecords,
    iso_timestamp: isoTimestamp,
  };
  const snapshotPath = path.join(evidenceDir, WORKERS_GO_LIVE_PRECUTOVER_SNAPSHOT_NAME);
  await writeJsonAtomic(snapshotPath, snapshot, precutoverSnapshotSchema);
  return snapshotPath;
};

const customDomainLivenessFromReadiness = (hostname: string, readiness: CustomDomainReadiness): HttpLivenessCheck => {
  if (readiness.skipped) return { skipped: true, reason: readiness.reason };
  const route = readiness.routes[0];
  if (route === undefined) return { skipped: true, reason: "custom_domain_readiness_not_ready" };
  return {
    skipped: false,
    attempts: 1,
    status_code: route.status,
    url: new URL(route.path, `https://${hostname}`).toString(),
    title: "ok",
    duration_seconds: 0,
    routes: readiness.routes.map((entry) => ({
      path: entry.path,
      status_code: entry.status,
      attempts: 1,
      duration_seconds: 0,
    })),
  };
};

const assertReadyCustomDomain = (readiness: CustomDomainReadiness): void => {
  if (readiness.skipped || readiness.verdict === "ready") return;
  throw new ReadinessHalt(
    haltCodeForReadiness(readiness),
    `custom domain readiness failed: ${readiness.verdict}`,
    "validation/custom-domain-liveness",
    readiness,
  );
};

export const createGoLiveReadinessDependencies = (
  client: ReturnType<typeof createCfRestClient>,
): CustomDomainReadinessDependencies =>
  createDefaultReadinessDependencies(
    async (input) => {
      const records = await client.dnsRecords(input.zone_id, input.hostname);
      const webRecords = records.filter((record) => isApexWebRecord(input.hostname, record));
      const contents = webRecords.map((record) => record.content);
      const observedTarget = normalizeReadinessTarget(contents.join(","));
      const placeholderBacked = allPlaceholderBacked(contents);
      return {
        hostname: input.hostname,
        expected_target: input.expected_target,
        observed_target: observedTarget,
        matches_expected: placeholderBacked
          || webRecords.some((record) => normalizeReadinessTarget(record.content) === normalizeReadinessTarget(input.expected_target)),
        placeholder_backed: placeholderBacked,
      };
    },
    async (input) => await client.listCertificatePacks(input.zone_id),
  );

type GoLiveDependencies = {
  createCfRestClient: (account: ResolvedCloudflareAccount, dryRun: boolean) => CfRestClient;
  commitExactFiles?: typeof commitExactFiles;
  pushProductionBranch?: typeof pushProductionBranch;
  resolveTransportRemote?: typeof resolveTransportRemote;
  verifyRemoteProductionCommit?: typeof verifyRemoteProductionCommit;
  probeReviewWidget?: (url: string, expected: "absent") => Promise<ReviewAbsentProbe>;
};

type RollbackState =
  | { status: "not_started" }
  | { status: "active"; client: CfRestClient; zone_id: string; deleted_records: DnsRecord[] };

const defaultGoLiveDependencies: GoLiveDependencies = {
  createCfRestClient,
};

export type ReviewDeployDependencies = {
  createCfRestClient?: (account: ResolvedCloudflareAccount, dryRun: boolean) => CfRestClient;
  assertReviewConfig?: typeof assertReviewConfig;
  commitExactFiles?: typeof commitExactFiles;
  pushProductionBranch?: typeof pushProductionBranch;
  resolveTransportRemote?: typeof resolveTransportRemote;
  verifyRemoteProductionCommit?: typeof verifyRemoteProductionCommit;
  probeReviewWidget?: (url: string, expected: "present") => Promise<VerifiedReviewProbe>;
};

const shouldRestoreAfter = (error: DeployHalt): boolean =>
  error.code === "WRANGLER_DEPLOY_FAILED" || error.code === "CF_CUSTOM_DOMAIN_FAILED";

const restoreDeletedRecords = async (state: RollbackState): Promise<void> => {
  if (state.status !== "active") return;
  for (const record of state.deleted_records) await state.client.createDnsRecord(state.zone_id, record);
};

const analyticsSecurityHeaders = (artifact: unknown, configPath: string): Record<string, string> | null => {
  if (typeof artifact !== "object" || artifact === null || !("security" in artifact)) return null;
  const security = (artifact as Record<string, unknown>).security;
  if (typeof security !== "object" || security === null || !("headers" in security)) return null;
  const headers = (security as Record<string, unknown>).headers;
  const malformed = typeof headers !== "object"
    || headers === null
    || Array.isArray(headers)
    || Object.values(headers).some((value) => typeof value !== "string");
  if (malformed) {
    halt("INVALID_CONFIG", "analytics config security.headers must be a map of header name to string value", "prep/emit-deploy-config", {
      config_path: configPath,
    });
  }
  return headers as Record<string, string>;
};

const loadAnalyticsHeaders = async (configPath: string): Promise<Record<string, string> | null> => {
  let artifact: unknown;
  try {
    artifact = load(await readFile(configPath, "utf8"));
  } catch (error) {
    if (error instanceof YAMLException) {
      halt("INVALID_CONFIG", `analytics config is not valid YAML: ${error.message}`, "prep/emit-deploy-config", {
        config_path: configPath,
      });
    }
    throw error;
  }
  return analyticsSecurityHeaders(artifact, configPath);
};

const mergePublicHeaders = (existing: string | null, headers: Record<string, string>): string => {
  const isBlockStart = (line: string): boolean => line.trim() !== "" && !line.startsWith(" ") && !line.startsWith("\t") && !line.trimStart().startsWith("#");
  if (existing === null) {
    return ["/*", ...Object.entries(headers).map(([name, value]) => `  ${name}: ${value}`), ""].join("\n");
  }
  const lines = existing.split("\n");
  const blockStart = lines.findIndex((line) => isBlockStart(line) && line.trim() === "/*");
  if (blockStart === -1) {
    const block = ["/*", ...Object.entries(headers).map(([name, value]) => `  ${name}: ${value}`)];
    const separator = existing.endsWith("\n") ? "" : "\n";
    return `${existing}${separator}${block.join("\n")}\n`;
  }
  const blockEndOffset = lines.slice(blockStart + 1).findIndex(isBlockStart);
  const blockEnd = blockEndOffset === -1 ? lines.length : blockStart + 1 + blockEndOffset;
  const remaining = new Map(Object.entries(headers));
  for (let index = blockStart + 1; index < blockEnd; index += 1) {
    const match = /^(\s*)([^:\s][^:]*):/.exec(lines[index]);
    if (match === null) continue;
    const name = match[2].trim();
    const value = remaining.get(name);
    if (value === undefined) continue;
    lines[index] = `${match[1]}${name}: ${value}`;
    remaining.delete(name);
  }
  if (remaining.size > 0) {
    let insertAt = blockEnd;
    while (insertAt > blockStart + 1 && lines[insertAt - 1].trim() === "") insertAt -= 1;
    lines.splice(insertAt, 0, ...[...remaining.entries()].map(([name, value]) => `  ${name}: ${value}`));
  }
  return lines.join("\n");
};

const writePublicHeaders = async (projectRoot: string, headers: Record<string, string>): Promise<void> => {
  const publicDir = path.join(projectRoot, "public");
  const headersPath = path.join(publicDir, "_headers");
  let existing: string | null;
  try {
    existing = await readFile(headersPath, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      existing = null;
    } else {
      throw error;
    }
  }
  await mkdir(publicDir, { recursive: true });
  await writeFile(headersPath, mergePublicHeaders(existing, headers));
};

export const runPrep = async (handoffPath: string): Promise<PrepEvidence> => {
  const runId = deployRunId("prep");
  const handoff = await requirePrepHandoff(handoffPath);
  try {
    const noindex = await detectAllNoindexDist(path.join(handoff.inputs.project_root, handoff.inputs.output_dir), "validation/preflight");
    if (!noindex.allNoindex) assertSitemapFinalizerPair(handoff);
    await assertAstroBuildScript(handoff);
    if (handoff.inputs.analytics_config_path !== undefined) {
      const headers = await loadAnalyticsHeaders(handoff.inputs.analytics_config_path);
      if (headers === null) {
        console.warn(JSON.stringify({
          event: "analytics_security_headers_absent",
          config_path: handoff.inputs.analytics_config_path,
        }));
      } else if (Object.keys(headers).length > 0) {
        await writePublicHeaders(handoff.inputs.project_root, headers);
      }
    }
    const preserved = await readProjectDeployOwnedProjection(handoff.inputs.project_config_path);
    const projectConfig = projectConfigFromPrep(handoff, preserved, noindex.allNoindex);
    await installReviewWrapper(handoff.inputs.project_root);
    const wranglerConfig = wranglerConfigFromProject(projectConfig);
    assertValidSchema(projectDeploySchema, projectConfig, handoff.inputs.project_config_path);
    const forbiddenKeys = forbiddenRoutingKeys(wranglerConfig);
    const wranglerConfigPath = path.join(handoff.inputs.project_root, WRANGLER_CONFIG_NAME);
    await writeFile(wranglerConfigPath, `${JSON.stringify(wranglerConfig, null, 2)}\n`);
    await writeYamlAtomic(handoff.inputs.project_config_path, projectConfig, projectDeploySchema);
    const evidence: PrepEvidence = {
      _schema_version: "3.0.0",
      _deploy_run_id: runId,
      deploy_action: "prep",
      dry_run: handoff.inputs.dry_run === true,
      wrangler_config_path: wranglerConfigPath,
      project_config_path: handoff.inputs.project_config_path,
      worker_name: projectConfig.worker.name,
      forbidden_routing_keys_present: forbiddenKeys,
      ...(noindex.allNoindex ? { sitemap_skip: { reason: "all_noindex" as const, page_count: noindex.pageCount } } : {}),
      iso_timestamp: new Date().toISOString(),
    };
    const evidencePath = path.join(path.dirname(handoff.outputs.log_path), PREP_EVIDENCE_NAME);
    await writeJsonAtomic(evidencePath, evidence, deployLogSchema);
    await writeDone(handoff.outputs.log_path, evidencePath);
    return evidence;
  } catch (error) {
    if (error instanceof DeployHalt) await writeFailure(handoff.outputs.log_path, runId, error);
    throw error;
  }
};

const reviewWidgetProbeAttempts = 3;
const reviewWidgetProbeRetryDelayMs = 1000;

type ReviewScriptInspection = Pick<ReviewProbePlacement, "runtime_count" | "widget_count" | "runtime_in_head" | "widget_in_body">;

const inspectReviewDocument = (body: string): { root: HTMLElement; scripts: ReviewScriptInspection } => {
  const root = parse(body);
  const scripts = root.querySelectorAll("script");
  const runtimeScripts = scripts.filter((script) => script.getAttribute("src") === REVIEW_RUNTIME_URL);
  const widgetScripts = scripts.filter((script) => script.getAttribute("src") === REVIEW_WIDGET_URL);
  return {
    root,
    scripts: {
      runtime_count: runtimeScripts.length,
      widget_count: widgetScripts.length,
      runtime_in_head: root.querySelectorAll(`head script[src="${REVIEW_RUNTIME_URL}"]`).length === 1,
      widget_in_body: root.querySelectorAll(`body script[src="${REVIEW_WIDGET_URL}"]`).length === 1,
    },
  };
};

const collectReviewCspOccurrences = (headerPolicyList: string | null, root: HTMLElement): ReviewCspPolicyOccurrence[] => {
  const metaPolicyTexts = root.querySelectorAll("meta[http-equiv]")
    .filter((element) => element.getAttribute("http-equiv")?.toLowerCase() === "content-security-policy")
    .flatMap((element) => {
      const content = element.getAttribute("content");
      return content === undefined ? [] : [content];
    });
  return parsePolicyOccurrences(headerPolicyList, metaPolicyTexts);
};

const verifiedCspProof = (headerPolicyList: string | null, root: HTMLElement): VerifiedReviewProof => {
  const result = evaluatePolicyOccurrences(collectReviewCspOccurrences(headerPolicyList, root));
  return { status: "verified", policies: result.policies, verdicts: result.verdicts };
};

type ReviewProbeObservation = ReviewProbePlacement & {
  csp_proof: VerifiedReviewProof | ReviewAbsentProbe["csp_proof"] | null;
};

const reviewPlacementValid = (evidence: ReviewProbeObservation, expected: "present" | "absent"): boolean => expected === "present"
  ? evidence.runtime_count === 1 && evidence.widget_count === 1 && evidence.runtime_in_head && evidence.widget_in_body
  : evidence.runtime_count === 0 && evidence.widget_count === 0;

const reviewResponseEligible = (evidence: ReviewProbeObservation): boolean => evidence.status_code === 200
  && evidence.content_type.toLowerCase().includes("text/html");

const verifiedReviewProbeValid = (evidence: ReviewProbeObservation): evidence is VerifiedReviewProbe =>
  reviewResponseEligible(evidence)
  && reviewPlacementValid(evidence, "present")
  && evidence.csp_proof?.status === "verified"
  && evidence.csp_proof.verdicts.every((verdict) => verdict.allowed);

const absentReviewProbeValid = (evidence: ReviewProbeObservation): evidence is ReviewAbsentProbe =>
  reviewResponseEligible(evidence)
  && reviewPlacementValid(evidence, "absent")
  && evidence.csp_proof?.status === "not-required"
  && evidence.csp_proof.reason === "review_absent";

const scalarProbeContext = (evidence: ReviewProbeObservation): Record<string, string | number | boolean | null> => ({
  status_code: evidence.status_code,
  content_type: evidence.content_type,
  runtime_count: evidence.runtime_count,
  widget_count: evidence.widget_count,
  runtime_in_head: evidence.runtime_in_head,
  widget_in_body: evidence.widget_in_body,
  csp_status: evidence.csp_proof?.status ?? "not_observed",
});

type ReviewProbeFailureContext = {
  url: string;
  expected: "present" | "absent";
  evidence: ReviewProbeObservation | null;
  error: Error | null;
};

const reviewProbeErrorContext = (error: Error | null): Record<string, string | number | boolean | null> => error === null
  ? {}
  : { error: error.message };

const haltIneligibleReviewResponse = ({ url, expected, evidence, error }: ReviewProbeFailureContext): never =>
  halt("REVIEW_WIDGET_PROBE_FAILED", `staging widget probe did not prove review mode ${expected}`, "validation/review-widget", {
    url,
    ...(evidence === null ? {
      status_code: 0,
      content_type: "",
      runtime_count: 0,
      widget_count: 0,
      runtime_in_head: false,
      widget_in_body: false,
      csp_status: "not_observed",
    } : scalarProbeContext(evidence)),
    ...reviewProbeErrorContext(error),
  });

const haltReviewProbeFailure = ({ url, expected, evidence, error }: ReviewProbeFailureContext): never => {
  if (evidence === null || !reviewResponseEligible(evidence)) {
    return haltIneligibleReviewResponse({ url, expected, evidence, error });
  }
  if (error instanceof ReviewCspSyntaxError) {
    halt("REVIEW_CSP_REFUSED", "staging CSP could not be evaluated", "validation/review-csp", { url, error: error.message });
  }
  const cspProof = evidence.csp_proof;
  if (expected === "present" && cspProof?.status === "verified" && cspProof.verdicts.some((verdict) => !verdict.allowed)) {
    const failingVerdicts = cspProof.verdicts.filter((verdict) => !verdict.allowed);
    const failingRequestKinds = [...new Set(failingVerdicts.map((verdict) => verdict.request_kind))];
    halt("REVIEW_CSP_REFUSED", "staging CSP refuses required Lens requests", "validation/review-csp", {
      url,
      policies: JSON.stringify(cspProof.policies),
      failing_request_kinds: JSON.stringify(failingRequestKinds),
      failing_verdicts: JSON.stringify(failingVerdicts),
    });
  }
  return halt("REVIEW_WIDGET_PROBE_FAILED", `staging widget probe did not prove review mode ${expected}`, "validation/review-widget", {
    url,
    ...scalarProbeContext(evidence),
    ...reviewProbeErrorContext(error),
  });
};

export function probeReviewWidget(url: string, expected: "present"): Promise<VerifiedReviewProbe>;
export function probeReviewWidget(url: string, expected: "absent"): Promise<ReviewAbsentProbe>;
export async function probeReviewWidget(
  url: string,
  expected: "present" | "absent",
): Promise<VerifiedReviewProbe | ReviewAbsentProbe> {
  let lastEvidence: ReviewProbeObservation | null = null;
  let lastError: Error | null = null;
  for (let attempt = 1; attempt <= reviewWidgetProbeAttempts; attempt += 1) {
    lastEvidence = null;
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
      const body = await response.text();
      const inspection = inspectReviewDocument(body);
      lastEvidence = {
        status_code: response.status,
        content_type: response.headers.get("content-type") ?? "",
        ...inspection.scripts,
        csp_proof: null,
      };
      lastError = null;
      if (reviewResponseEligible(lastEvidence)) {
        lastEvidence.csp_proof = expected === "present"
          ? verifiedCspProof(response.headers.get("content-security-policy"), inspection.root)
          : { status: "not-required", reason: "review_absent" };
      }
      if (expected === "present" && verifiedReviewProbeValid(lastEvidence)) return lastEvidence;
      if (expected === "absent" && absentReviewProbeValid(lastEvidence)) return lastEvidence;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
    }
    if (attempt < reviewWidgetProbeAttempts) {
      console.warn(JSON.stringify({
        event: "review_widget_probe_retry",
        url,
        expected,
        attempt,
        ...(lastEvidence === null ? reviewProbeErrorContext(lastError) : lastEvidence),
      }));
      await Bun.sleep(reviewWidgetProbeRetryDelayMs);
    }
  }
  return haltReviewProbeFailure({ url, expected, evidence: lastEvidence, error: lastError });
}

type ReviewCommitContext = {
  handoff: ReviewDeployHandoff;
  config: ProjectDeployConfig;
  remote: TransportRemote;
  dryRun: boolean;
  dependencies: ReviewDeployDependencies;
};

const expectedReviewCommit = async ({
  handoff,
  config,
  remote,
  dryRun,
  dependencies,
}: ReviewCommitContext): Promise<{ commitSha: string; remoteCommitVerified: boolean }> => {
  const exactFiles = [
    WRANGLER_CONFIG_NAME,
    ...reviewInstalledFiles(handoff.inputs.project_root),
    ...handoff.inputs.affected_files,
  ];
  const commitSha = await (dependencies.commitExactFiles ?? commitExactFiles)({
    project_root: handoff.inputs.project_root,
    files: exactFiles,
    message: "chore(deploy): refresh Lens site review",
    dry_run: dryRun,
  });
  await (dependencies.pushProductionBranch ?? pushProductionBranch)({
    project_root: handoff.inputs.project_root,
    production_branch: config.worker.production_branch,
    remote,
    dry_run: dryRun,
  });
  const remoteCommitVerified = await (dependencies.verifyRemoteProductionCommit ?? verifyRemoteProductionCommit)({
    project_root: handoff.inputs.project_root,
    production_branch: config.worker.production_branch,
    remote,
    expected_commit: commitSha,
    dry_run: dryRun,
  });
  return { commitSha, remoteCommitVerified };
};

export const runReviewDeploy = async (
  handoffPath: string,
  dependencies: ReviewDeployDependencies = {},
): Promise<ReviewDeployEvidence> => {
  const runId = deployRunId("review-deploy");
  const handoff = await requireReviewDeployHandoff(handoffPath);
  try {
    let config = await readProjectConfig(handoff.inputs.project_config_path);
    const registry = await readRegistry(handoff.inputs.registry_path);
    const account = resolveAccount(registry, config);
    const remote = await (dependencies.resolveTransportRemote ?? resolveTransportRemote)({
      account,
      owner: config.repo.owner,
      name: config.repo.name,
      project_root: handoff.inputs.project_root,
      production_branch: config.worker.production_branch,
    });
    const dryRun = handoff.inputs.dry_run === true;
    const wrapperPath = reviewWrapperPath(handoff.inputs.project_root);
    await assertReviewWrapperMatchesKit(wrapperPath);
    const evidencePath = path.join(path.dirname(handoff.outputs.log_path), REVIEW_DEPLOY_EVIDENCE_NAME);
    const reviewOnConfig: ProjectDeployConfig = {
      ...config,
      review: {
        mode: "on",
        wrapper_path: reviewWrapperRelativePath(handoff.inputs.project_root),
      },
    };
    const wranglerConfig = wranglerReviewConfigFromProject(reviewOnConfig);
    const assertRenderedReviewConfig: typeof assertReviewConfig = dependencies.assertReviewConfig ?? assertReviewConfig;
    assertRenderedReviewConfig(wranglerConfig, wrapperPath, handoff.inputs.project_root);
    await writeYamlAtomic(handoff.inputs.project_config_path, reviewOnConfig, projectDeploySchema);
    config = reviewOnConfig;
    const wranglerConfigPath = path.join(handoff.inputs.project_root, WRANGLER_CONFIG_NAME);
    await writeFile(wranglerConfigPath, `${JSON.stringify(wranglerConfig, null, 2)}\n`);
    const { commitSha, remoteCommitVerified } = await expectedReviewCommit({ handoff, config, remote, dryRun, dependencies });
    const productionTriggerUuid = config.builds.production_trigger_uuid
      ?? halt("BUILDS_TRIGGER_FAILED", "review_deploy requires the established production build trigger", "validation/preflight");
    const client = (dependencies.createCfRestClient ?? createCfRestClient)(account, dryRun);
    const buildUuid = await client.triggerBuild(productionTriggerUuid, config.worker.production_branch);
    const buildStatus = await pollBuild(client, buildUuid, config.worker.build_poll_budget_seconds ?? defaultBuildPollBudgetSeconds);
    if (buildStatus !== "success") {
      halt("BUILD_POLL_FAILED", "review Workers Build reached a non-success terminal state", "validation/build-poll", {
        build_uuid: buildUuid,
        status: buildStatus,
      });
    }
    const affectedFiles = [
      ...reviewInstalledFiles(handoff.inputs.project_root),
      ...handoff.inputs.affected_files,
    ];
    const evidenceFields = {
      _schema_version: "3.0.0",
      _deploy_run_id: runId,
      deploy_action: "review_deploy",
      worker_name: config.worker.name,
      wrangler_config_path: wranglerConfigPath,
      wrapper_path: wrapperPath,
      affected_files: affectedFiles,
      commit_sha: commitSha,
      remote_commit_verified: remoteCommitVerified,
      build_uuid: buildUuid,
      build_status: buildStatus,
      workers_dev_url: config.worker.workers_dev_url,
      iso_timestamp: new Date().toISOString(),
    } as const;
    const evidence: ReviewDeployEvidence = dryRun
      ? {
        ...evidenceFields,
        dry_run: true,
        widget_probe: {
          status_code: 0,
          content_type: "dry_run",
          runtime_count: 0,
          widget_count: 0,
          runtime_in_head: false,
          widget_in_body: false,
          csp_proof: { status: "not-required", reason: "dry_run" },
        } satisfies DryRunReviewProbe,
      }
      : {
        ...evidenceFields,
        dry_run: false,
        widget_probe: await (dependencies.probeReviewWidget ?? probeReviewWidget)(config.worker.workers_dev_url, "present"),
      };
    await writeJsonAtomic(evidencePath, evidence, deployLogSchema);
    await writeYamlAtomic(handoff.inputs.project_config_path, {
      ...config,
      review: {
        ...config.review!,
        build_evidence_path: evidencePath,
        probe_evidence_path: evidencePath,
      },
    }, projectDeploySchema);
    await writeDone(handoff.outputs.log_path, evidencePath);
    return evidence;
  } catch (error) {
    if (error instanceof DeployHalt) await writeFailure(handoff.outputs.log_path, runId, error);
    throw error;
  }
};

export const runBringUp = async (handoffPath: string): Promise<BringUpEvidence> => {
  const runId = deployRunId("bring-up");
  const handoff = await requireBringUpHandoff(handoffPath);
  const recovery: RecoveryResources = { readback_status: "not_attempted_recorded_state_primary" };
  try {
    let config = await readProjectConfig(handoff.inputs.project_config_path);
    const registry = await readRegistry(handoff.inputs.registry_path);
    const account = resolveAccount(registry, config);
    const dryRun = handoff.inputs.dry_run === true;
    const wranglerVersion = await requiredWranglerVersion();
    if (!dryRun) await assertWranglerVersion(wranglerVersion);
    const wrangler = createWranglerRunner(account, dryRun);
    await wrangler.text(["deploy", "--config", path.join(handoff.inputs.project_root, WRANGLER_CONFIG_NAME)], "connectors/worker-establish", "WRANGLER_DEPLOY_FAILED");
    const client = createCfRestClient(account, dryRun);
    const workerTag = dryRun ? "dry-run-worker-tag" : workerTagFor(await client.listWorkerScripts(), config.worker.name);
    recovery.worker_tag = workerTag;
    const repoConnectionUuid = config.builds.repo_connection_uuid ?? await client.connectRepository(config);
    recovery.repo_connection_uuid = repoConnectionUuid;
    if (config.builds.repo_connection_uuid !== repoConnectionUuid) config = await persistBuildResource(handoff.inputs.project_config_path, config, "repo_connection_uuid", repoConnectionUuid);
    const buildTokenUuid = await firstBuildToken(client, account.resolved_build_token_uuid ?? config.builds.build_token_uuid ?? null);
    recovery.build_token_uuid = buildTokenUuid;
    if (config.builds.build_token_uuid !== buildTokenUuid) config = await persistBuildResource(handoff.inputs.project_config_path, config, "build_token_uuid", buildTokenUuid);
    const productionTriggerUuid = config.builds.production_trigger_uuid ?? await client.createBuildTrigger({
      external_script_id: workerTag,
      repo_connection_uuid: repoConnectionUuid,
      build_token_uuid: buildTokenUuid,
      trigger_name: "Deploy production",
      build_command: config.worker.build_command,
      deploy_command: "npx wrangler deploy",
      root_directory: config.worker.repo_subdirectory,
      branch_includes: [config.worker.production_branch],
      branch_excludes: [],
      path_includes: ["*"],
      path_excludes: [],
    });
    recovery.production_trigger_uuid = productionTriggerUuid;
    if (config.builds.production_trigger_uuid !== productionTriggerUuid) config = await persistBuildResource(handoff.inputs.project_config_path, config, "production_trigger_uuid", productionTriggerUuid);
    await client.setTriggerBuildEnvironment(productionTriggerUuid, `https://${config.worker.canonical_host}`);
    const previewTriggerUuid = config.builds.preview_trigger_uuid ?? await client.createBuildTrigger({
      external_script_id: workerTag,
      repo_connection_uuid: repoConnectionUuid,
      build_token_uuid: buildTokenUuid,
      trigger_name: "Deploy preview branches",
      build_command: config.worker.build_command,
      deploy_command: "npx wrangler versions upload",
      root_directory: config.worker.repo_subdirectory,
      branch_includes: ["*"],
      branch_excludes: [config.worker.production_branch],
      path_includes: ["*"],
      path_excludes: [],
    });
    recovery.preview_trigger_uuid = previewTriggerUuid;
    if (config.builds.preview_trigger_uuid !== previewTriggerUuid) config = await persistBuildResource(handoff.inputs.project_config_path, config, "preview_trigger_uuid", previewTriggerUuid);
    if (config.builds.provisioned !== true) {
      config = await persistProvisionedBuilds(handoff.inputs.project_config_path, config, {
        repo_connection_uuid: repoConnectionUuid,
        production_trigger_uuid: productionTriggerUuid,
        preview_trigger_uuid: previewTriggerUuid,
        build_token_uuid: buildTokenUuid,
      });
    }
    const firstBuildUuid = await client.triggerBuild(productionTriggerUuid, config.worker.production_branch);
    recovery.first_build_uuid = firstBuildUuid;
    const firstBuildStatus = await pollBuild(client, firstBuildUuid, config.worker.build_poll_budget_seconds ?? defaultBuildPollBudgetSeconds);
    if (firstBuildStatus !== "success") halt("BUILD_POLL_FAILED", "first Workers Build reached a non-success terminal state", "validation/build-poll", { build_uuid: firstBuildUuid, status: firstBuildStatus });
    const livenessCheck = dryRun ? { skipped: true as const, reason: "dry_run" } : await checkLiveness(config.worker.workers_dev_url, config.worker.liveness_routes ?? ["/"], "validation/workers-dev-liveness");
    const sitemapVerification = dryRun
      ? { skipped: true as const, reason: "dry_run" }
      : (await detectAllNoindexDist(path.join(handoff.inputs.project_root, config.worker.output_dir), "validation/sitemap-host")).allNoindex
        ? { skipped: true as const, reason: "all_noindex" }
        : await verifyDeployedSitemap(config.worker.workers_dev_url, config.worker.canonical_host, "validation/sitemap-host");
    const livenessObservedAt = new Date().toISOString();
    if (!livenessCheck.skipped) {
      config = await persistConfigSyncSmoke(handoff.inputs.project_config_path, config, {
        durability_model: config.go_live.durability_model,
        workers_dev_post_go_live: config.worker.workers_dev_post_go_live,
        smoke_target: livenessCheck.url,
        observed_at: livenessObservedAt,
      });
    }
    const evidence: BringUpEvidence = {
      _schema_version: "2.0.0",
      _deploy_run_id: runId,
      deploy_action: "bring_up",
      dry_run: dryRun,
      _wrangler_version: wranglerVersion,
      account_label: account.label,
      cf_account_id: account.resolved_account_id,
      worker_name: config.worker.name,
      worker_tag: workerTag,
      repo_connection_uuid: repoConnectionUuid,
      production_trigger_uuid: productionTriggerUuid,
      preview_trigger_uuid: previewTriggerUuid,
      first_build_uuid: firstBuildUuid,
      first_build_status: firstBuildStatus,
      workers_dev_url: config.worker.workers_dev_url,
      liveness_check: livenessCheck,
      sitemap_verification: sitemapVerification,
      wrangler_invocations: wrangler.invocations,
      iso_timestamp: livenessObservedAt,
    };
    const evidencePath = path.join(path.dirname(handoff.outputs.log_path), BRING_UP_EVIDENCE_NAME);
    await writeJsonAtomic(evidencePath, evidence, deployLogSchema);
    await writeDone(handoff.outputs.log_path, evidencePath);
    return evidence;
  } catch (error) {
    if (error instanceof DeployHalt) await writeFailure(handoff.outputs.log_path, runId, error, undefined, recovery);
    throw error;
  }
};

type ReviewOffContext = {
  runId: string;
  handoff: GoLiveHandoff;
  config: ProjectDeployConfig;
  account: ResolvedCloudflareAccount;
  client: CfRestClient;
  evidenceDir: string;
  dependencies: GoLiveDependencies;
};

type ReviewOffSourceContext = {
  context: ReviewOffContext;
  staticConfig: WranglerStaticAssetsConfig;
  remote: TransportRemote;
};

type ReviewOffSourceEvidence = {
  commitSha: string;
  remoteCommitVerified: true;
};

type WranglerStaticReviewOffCandidate = WranglerStaticAssetsConfig & {
  main?: string;
  assets: WranglerStaticAssetsConfig["assets"] & {
    binding?: string;
    run_worker_first?: boolean | string[];
  };
};

export const assertStaticReviewOffConfig = (candidate: WranglerStaticReviewOffCandidate): void => {
  const assets = candidate.assets;
  if (
    Object.prototype.hasOwnProperty.call(candidate, "main")
    || Object.prototype.hasOwnProperty.call(assets, "binding")
    || Object.prototype.hasOwnProperty.call(assets, "run_worker_first")
  ) {
    halt("REVIEW_MODE_ACTIVE", "static review-off config still declares review Worker routing", "validation/review-off", {
      review_mode_active: true,
    });
  }
};

const staticReviewOffConfig = (config: ProjectDeployConfig): WranglerStaticAssetsConfig => {
  const staticConfig = wranglerConfigFromProject(config);
  assertStaticReviewOffConfig(staticConfig);
  return staticConfig;
};

const persistReviewOffSource = async ({
  context,
  staticConfig,
  remote,
}: ReviewOffSourceContext): Promise<ReviewOffSourceEvidence> => {
  const { handoff, config, dependencies } = context;
  const wranglerConfigPath = path.join(handoff.inputs.project_root, WRANGLER_CONFIG_NAME);
  await writeFile(wranglerConfigPath, `${JSON.stringify(staticConfig, null, 2)}\n`);
  const commitSha = await (dependencies.commitExactFiles ?? commitExactFiles)({
    project_root: handoff.inputs.project_root,
    files: [WRANGLER_CONFIG_NAME],
    message: "chore(deploy): disable Lens site review",
    dry_run: false,
  });
  await (dependencies.pushProductionBranch ?? pushProductionBranch)({
    project_root: handoff.inputs.project_root,
    production_branch: config.worker.production_branch,
    remote,
    dry_run: false,
  });
  const remoteCommitVerified = await (dependencies.verifyRemoteProductionCommit ?? verifyRemoteProductionCommit)({
    project_root: handoff.inputs.project_root,
    production_branch: config.worker.production_branch,
    remote,
    expected_commit: commitSha,
    dry_run: false,
  });
  if (!remoteCommitVerified) {
    halt("REVIEW_MODE_ACTIVE", "review-off remote commit could not be verified", "validation/review-off", {
      review_mode_active: true,
      expected_commit: commitSha,
    });
  }
  return { commitSha, remoteCommitVerified: true };
};

const proveReviewOffDeployment = async (
  context: ReviewOffContext,
  source: ReviewOffSourceEvidence,
): Promise<ReviewOffEvidence> => {
  const { runId, handoff, config, client, dependencies } = context;
  const productionTriggerUuid = config.builds.production_trigger_uuid
    ?? halt("REVIEW_MODE_ACTIVE", "go_live cannot prove review-off without the production build trigger", "validation/review-off", {
      review_mode_active: true,
    });
  const buildUuid = await client.triggerBuild(productionTriggerUuid, config.worker.production_branch);
  const buildStatus = await pollBuild(client, buildUuid, config.worker.build_poll_budget_seconds ?? defaultBuildPollBudgetSeconds);
  if (buildStatus !== "success") {
    halt("REVIEW_MODE_ACTIVE", "review-off Workers Build did not succeed", "validation/review-off", {
      review_mode_active: true,
      build_uuid: buildUuid,
      status: buildStatus,
    });
  }
  let widgetProbe: ReviewAbsentProbe;
  try {
    widgetProbe = await (dependencies.probeReviewWidget ?? probeReviewWidget)(config.worker.workers_dev_url, "absent");
  } catch (error) {
    if (error instanceof DeployHalt && error.code === "REVIEW_WIDGET_PROBE_FAILED") {
      halt("REVIEW_MODE_ACTIVE", "staging still serves the Lens widget after the review-off build", "validation/review-off", {
        review_mode_active: true,
      });
    }
    throw error;
  }
  return {
    _schema_version: "3.0.0",
    _deploy_run_id: runId,
    deploy_action: "review_off",
    dry_run: false,
    worker_name: config.worker.name,
    wrangler_config_path: path.join(handoff.inputs.project_root, WRANGLER_CONFIG_NAME),
    commit_sha: source.commitSha,
    remote_commit_verified: source.remoteCommitVerified,
    build_uuid: buildUuid,
    build_status: "success",
    static_config_proof: { main_absent: true, assets_binding_absent: true },
    workers_dev_url: config.worker.workers_dev_url,
    widget_probe: widgetProbe,
    iso_timestamp: new Date().toISOString(),
  };
};

const turnReviewModeOff = async (context: ReviewOffContext): Promise<ProjectDeployConfig> => {
  const { handoff, config, account, evidenceDir } = context;
  if (config.review?.mode !== "on") return config;
  const remote = await (context.dependencies.resolveTransportRemote ?? resolveTransportRemote)({
    account,
    owner: config.repo.owner,
    name: config.repo.name,
    project_root: handoff.inputs.project_root,
    production_branch: config.worker.production_branch,
  });
  const staticConfig = staticReviewOffConfig(config);
  const sourceEvidence = await persistReviewOffSource({ context, staticConfig, remote });
  const evidence = await proveReviewOffDeployment(context, sourceEvidence);
  const proofPath = path.join(evidenceDir, REVIEW_OFF_EVIDENCE_NAME);
  await writeJsonAtomic(proofPath, evidence, deployLogSchema);
  const nextConfig: ProjectDeployConfig = {
    ...config,
    review: {
      ...config.review,
      mode: "off",
      build_evidence_path: proofPath,
      probe_evidence_path: proofPath,
    },
  };
  await writeYamlAtomic(handoff.inputs.project_config_path, nextConfig, projectDeploySchema);
  return nextConfig;
};

export const runGoLive = async (
  handoffPath: string,
  readinessDependencies?: CustomDomainReadinessDependencies,
  dependencies: GoLiveDependencies = defaultGoLiveDependencies,
): Promise<GoLiveEvidence> => {
  const runId = deployRunId("go-live");
  const handoff = await requireGoLiveHandoff(handoffPath);
  let rollbackState: RollbackState = { status: "not_started" };
  const wranglerInvocations: BringUpEvidence["wrangler_invocations"] = [];
  try {
    let config = await readProjectConfig(handoff.inputs.project_config_path);
    const dryRun = handoff.inputs.dry_run === true;
    const confirmed = handoff.inputs.confirm_cutover === true;
    if (confirmed) assertConfigSyncSmokeSettled(config, dryRun);
    const registry = await readRegistry(handoff.inputs.registry_path);
    const account = resolveAccount(registry, config);
    const client = dependencies.createCfRestClient(account, dryRun);
    rollbackState = { status: "active", client, zone_id: config.worker.zone_id, deleted_records: [] };
    const wranglerConfigPath = path.join(handoff.inputs.project_root, WRANGLER_CONFIG_NAME);
    const expectedTarget = expectedCustomDomainTarget(config, account);
    const dnsPreview = await Promise.all(config.worker.custom_domains.map(async (hostname) => {
      const records = await client.dnsRecords(config.worker.zone_id, hostname);
      return buildCutoverPlan(hostname, config.worker.zone_id, records, expectedTarget);
    }));
    const plannedDeletedRecords = flattenRecords(dnsPreview, "deleted_records");
    const plannedPreservedRecords = flattenRecords(dnsPreview, "preserved_records");
    const evidenceDir = path.dirname(handoff.outputs.log_path);
    const cutoverSummary = {
      deleted_records: plannedDeletedRecords,
      preserved_records: plannedPreservedRecords,
    };
    const writeGoLiveEvidence = async (
      customDomainResults: GoLiveEvidence["custom_domain_results"],
      canonicalRedirectStatus: string,
      livenessCheck: HttpLivenessCheck,
      customDomainReadiness: CustomDomainReadiness | undefined,
      wranglerInvocations: BringUpEvidence["wrangler_invocations"],
      precutoverSnapshotPath?: string,
    ): Promise<GoLiveEvidence> => {
      const evidence: GoLiveEvidence = {
        _schema_version: "2.0.0",
        _deploy_run_id: runId,
        deploy_action: "go_live",
        dry_run: dryRun,
        durability_model: config.go_live.durability_model,
        worker_name: config.worker.name,
        wrangler_config_path: config.go_live.durability_model === "config_declared" ? wranglerConfigPath : undefined,
        custom_domains: config.worker.custom_domains,
        canonical_host: config.worker.canonical_host,
        dns_preview: dnsPreview,
        cutover_summary: cutoverSummary,
        ...(precutoverSnapshotPath === undefined ? {} : { precutover_snapshot_path: precutoverSnapshotPath }),
        custom_domain_results: customDomainResults,
        canonical_redirect_status: canonicalRedirectStatus,
        liveness_check: livenessCheck,
        ...(customDomainReadiness === undefined ? {} : { custom_domain_readiness: customDomainReadiness }),
        ...(wranglerInvocations.length === 0 ? {} : { wrangler_invocations: wranglerInvocations }),
        iso_timestamp: new Date().toISOString(),
      };
      const evidencePath = path.join(evidenceDir, GO_LIVE_EVIDENCE_NAME);
      await writeJsonAtomic(evidencePath, evidence, deployLogSchema);
      await writeDone(handoff.outputs.log_path, evidencePath);
      return evidence;
    };
    if (!confirmed || dryRun) {
      const status = dryRun
        ? `dry_run_${config.go_live.durability_model}`
        : "planned_cutover_not_confirmed";
      return await writeGoLiveEvidence(
        config.worker.custom_domains.map((hostname) => ({ hostname, status })),
        dryRun ? "dry_run_skipped" : "skipped_cutover_not_confirmed",
        { skipped: true, reason: dryRun ? "dry_run" : "cutover_not_confirmed" },
        { skipped: true, reason: dryRun ? "dry_run" : "cutover_not_confirmed" },
        [],
      );
    }
    config = await turnReviewModeOff({ runId, handoff, config, account, client, evidenceDir, dependencies });
    const precutoverSnapshotPath = plannedDeletedRecords.length === 0
      ? undefined
      : await writePrecutoverSnapshot(evidenceDir, config.worker.zone_id, config.worker.custom_domains, plannedDeletedRecords, new Date().toISOString());
    for (const record of plannedDeletedRecords) {
      await client.deleteDnsRecord(config.worker.zone_id, record.id);
      if (rollbackState.status === "active") {
        rollbackState = {
          ...rollbackState,
          deleted_records: [...rollbackState.deleted_records, record],
        };
      }
    }
    let customDomainResults: GoLiveEvidence["custom_domain_results"];
    if (config.go_live.durability_model === "config_declared") {
      const tempWranglerConfigPath = path.join(handoff.inputs.project_root, `wrangler.go-live.${runId}.jsonc`);
      const wrangler = createWranglerRunner(account, dryRun);
      try {
        await writeFile(tempWranglerConfigPath, `${JSON.stringify(wranglerGoLiveConfigFromProject(config), null, 2)}\n`);
        const wranglerVersion = await requiredWranglerVersion();
        await assertWranglerVersion(wranglerVersion);
        await wrangler.text(["deploy", "--config", tempWranglerConfigPath], "connectors/custom-domain-attach", "WRANGLER_DEPLOY_FAILED");
        await writeFile(wranglerConfigPath, `${JSON.stringify(wranglerGoLiveConfigFromProject(config), null, 2)}\n`);
      } finally {
        wranglerInvocations.push(...wrangler.invocations);
        await rm(tempWranglerConfigPath, { force: true });
      }
      customDomainResults = config.worker.custom_domains.map((hostname) => ({
        hostname,
        status: "declared_in_wrangler_config",
      }));
    } else {
      customDomainResults = await Promise.all(config.worker.custom_domains.map(async (hostname) => ({
        hostname,
        status: await client.attachCustomDomain(config, hostname),
      })));
    }
    const canonicalRedirectStatus = await client.createCanonicalRedirect(config);
    const customDomainReadiness = await collectCustomDomainReadiness({
      hostname: config.worker.canonical_host,
      expected_target: expectedTarget,
      zone_id: config.worker.zone_id,
      route_paths: config.worker.liveness_routes ?? ["/"],
      dry_run: dryRun,
    }, readinessDependencies ?? createGoLiveReadinessDependencies(client));
    const livenessCheck = customDomainLivenessFromReadiness(config.worker.canonical_host, customDomainReadiness);
    assertReadyCustomDomain(customDomainReadiness);
    return await writeGoLiveEvidence(customDomainResults, canonicalRedirectStatus, livenessCheck, customDomainReadiness, wranglerInvocations, precutoverSnapshotPath);
  } catch (error) {
    if (error instanceof ReadinessHalt) await writeFailure(handoff.outputs.log_path, runId, error, error.readiness, undefined, wranglerInvocations);
    else if (error instanceof DeployHalt) {
      if (shouldRestoreAfter(error)) await restoreDeletedRecords(rollbackState);
      await writeFailure(handoff.outputs.log_path, runId, error, undefined, undefined, wranglerInvocations);
    }
    throw error;
  }
};
