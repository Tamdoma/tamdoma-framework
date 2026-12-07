import { copyFile, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "fs/promises";
import { existsSync, type Dirent } from "fs";
import { spawnSync } from "child_process";
import { createRequire } from "module";
import os from "os";
import path from "path";
import { XMLValidator } from "fast-xml-parser";
import Ajv from "ajv";
import addFormats from "ajv-formats";
import { load, YAMLException } from "js-yaml";
import { parse, type HTMLElement } from "node-html-parser";
import { writeLogFacts } from "../../../hooks/infrastructure/log-facts";
import {
  REVIEW_RUNTIME_URL,
  REVIEW_WIDGET_URL,
  ReviewCspSyntaxError,
  evaluatePolicyOccurrences,
  parsePolicyList,
  parsePolicyOccurrences,
  type ReviewCspPolicy,
  type ReviewCspPolicyOccurrence,
} from "../../../../integrations/lens/review-csp-contract";
import deployHandoffSchema from "../data/deploy-handoff.schema.json";
import deployErrorSchema from "../data/deploy-error.schema.json";
import deployLogSchema from "../data/deploy-log.schema.json";
import precutoverSnapshotSchema from "../data/precutover-snapshot.schema.json";
import { readJsonFile, writeJsonAtomic, writeYamlAtomic } from "../../_shared/libraries/atomic-write";
import { normalizePath, resolveRepoPathField } from "../../_shared/libraries/repo-paths";
import { parseSecurityHeaders } from "../../_shared/libraries/csp/security-headers";
import { assertValidSchema, validateForHalt } from "./libraries/json-schema";
import { BRING_UP_EVIDENCE_NAME, DEPLOY_ERROR_NAME, GO_LIVE_EVIDENCE_NAME, PREP_EVIDENCE_NAME, REVIEW_DEPLOY_EVIDENCE_NAME, REVIEW_OFF_EVIDENCE_NAME, WORKERS_GO_LIVE_PRECUTOVER_SNAPSHOT_NAME, WRANGLER_CONFIG_NAME } from "./libraries/paths";
import {
  BringUpEvidence,
  CspServedPolicyCheck,
  BringUpHandoff,
  ConfigSyncSmoke,
  CutoverPlanEntry,
  DeployAccountsRegistry,
  DeployError,
  CustomDomainReadiness,
  DnsRecord,
  EmdashConfig,
  EmdashEntryProof,
  EmdashLocationHint,
  EmdashPreflightEvidence,
  EmdashResources,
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
  MediaCheckEvidence,
  MediaCheckResult,
  OldUrlCheckVerdict,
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
import { DeployHalt, OldUrlCheckHalt, ReadinessHalt, halt } from "./libraries/halt-codes";
import { assertWranglerVersion, createWranglerRunner, type WranglerRunner } from "./libraries/wrangler-runner";
import { ensureR2Rule, parseLifecycleRules } from "./libraries/r2-lifecycle";
import {
  assertEmdashDeployedConfig,
  assertNoSiteUrlRefusal,
  EMDASH_REQUIRED_BINDINGS,
  parseDryRunGzipSize,
  renderEmdashWranglerConfig,
  resolveEmdashAccount,
  runEmdashPreflight,
  translateAllocationFailure,
} from "./libraries/emdash-profile";
import { readSecret, redact } from "../../_shared/libraries/secret-env";
import type { FormDeliveryReport } from "../../_shared/libraries/form-delivery/verify-form-delivery";
import registrySchema from "../data/deploy-accounts.schema.json";
import projectDeploySchema from "../data/project-deploy.schema.json";
import uploadKitSettingsJson from "../kit/upload-settings.json";
import { renderWorkersStaticAssetsConfig, WorkersStaticAssetsConfig } from "../../_shared/libraries/cf-workers-deploy";
import { commitExactFiles, pushProductionBranch, resolveGithubToken, resolveTransportRemote, type TransportRemote, verifyRemoteProductionCommit } from "./libraries/repo-provision";
import { createGithubRestClient, type GithubRestClient } from "./libraries/github-rest";
import { deployModeFor, HUB_CHECK_FILE_NAME, runHubCheck, writeHubCheck, type HubCheckResult } from "./libraries/hub-check";
import { buildAtCommit, captureSite, compareSites, discardBuildTree, folderUrlPrefixes, normalizeRoute, type DeclaredAdditions, type GateResult, type SiteCapture } from "./libraries/unchanged-output";
import { buildDeployedRedirectRequests, deployedRedirectVerdict, type DeployedRedirectObservation } from "../../test-verify/scripts/verify-deployed-redirects";
import type { RedirectMap } from "../../dev-build-redirects/scripts/redirect-contract";
import approvedRedirectMapSchema from "../../dev-build-redirects/schemas/approved-redirect-map.schema.json";

export type WranglerUploadFields = {
  main?: string;
  assets?: {
    binding?: string;
    run_worker_first?: boolean | string[];
  };
  r2_buckets?: Array<{ binding: string; bucket_name: string }>;
  ratelimits?: Array<{ name: string; namespace_id: string; simple: { limit: number; period: number } }>;
};
type WranglerStaticAssetsConfig = Omit<WorkersStaticAssetsConfig, "routes" | "workers_dev"> & WranglerUploadFields;
type WranglerGoLiveConfig = WorkersStaticAssetsConfig & WranglerUploadFields;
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
const { MEDIA_ROUTE_PATTERNS, isMediaPath } = createRequire(import.meta.url)(
  "../kit/media-range.mjs",
) as {
  MEDIA_ROUTE_PATTERNS: string[];
  isMediaPath: (pathname: string) => boolean;
};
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

const requiredWranglerVersion = async (runtime: "static" | "emdash"): Promise<string> =>
  (await readFile(
    new URL(runtime === "emdash" ? "../data/wrangler-emdash-version.txt" : "../data/wrangler-version.txt", import.meta.url),
    "utf8",
  )).trim();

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
  const resolvedLogPath: string = resolveDeployPathField(handoff.outputs.log_path);
  const resolved: Handoff = {
    ...handoff,
    inputs: {
      ...inputs,
      project_root: resolveDeployPathField(handoff.inputs.project_root),
      project_config_path: resolveDeployPathField(handoff.inputs.project_config_path),
      ...(typeof inputs.registry_path === "string" ? { registry_path: resolveDeployPathField(inputs.registry_path) } : {}),
      ...(typeof inputs.approved_redirect_map_path === "string" ? { approved_redirect_map_path: resolveDeployPathField(inputs.approved_redirect_map_path) } : {}),
      ...(typeof inputs.existing_url_inventory_path === "string" ? { existing_url_inventory_path: resolveDeployPathField(inputs.existing_url_inventory_path) } : {}),
      ...(typeof inputs.dist_root === "string"
        ? { dist_root: resolveDeployPathField(inputs.dist_root) }
        : {}),
    },
    outputs: {
      ...handoff.outputs,
      log_path: resolvedLogPath,
    },
  } as Handoff;
  await rm(resolvedLogPath, { force: true });
  return resolved;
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

const writeDone = async (logPath: string, evidencePath: string, handoffId: string): Promise<void> => {
  await rm(path.join(path.dirname(logPath), DEPLOY_ERROR_NAME), { force: true });
  await writeLogFacts(logPath, {
    skill: "dev-cf-workers-deploy", outcome: "DONE", coverage: { kind: "complete" }, units: [], inventory: [], local_plans: [],
  }, `DONE\nLog: ${evidencePath}\n`, handoffId);
};

const writeFailure = async (
  logPath: string,
  handoffId: string,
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
    ...(error instanceof OldUrlCheckHalt ? { old_url_verdict: error.verdict as OldUrlCheckVerdict } : {}),
    ...(recovery === undefined ? {} : { recovery }),
    ...(wranglerInvocations === undefined || wranglerInvocations.length === 0 ? {} : { wrangler_invocations: wranglerInvocations }),
  };
  const errorPath = path.join(path.dirname(logPath), DEPLOY_ERROR_NAME);
  await rm(logPath, { force: true });
  await writeJsonAtomic(errorPath, payload, deployErrorSchema);
  await writeLogFacts(logPath, {
    skill: "dev-cf-workers-deploy", outcome: "FAILED", coverage: { kind: "complete" }, units: [], inventory: [], local_plans: [],
  }, `HALT: ${error.message}\nPhase: ${error.phase}\nError: ${errorPath}\n`, handoffId);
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

export const formsYamlPathForConfig = (configPath: string): string =>
  path.join(path.dirname(path.dirname(configPath)), "deliverables", "development", "forms", "forms.yaml");

const formsYamlPathFor = (handoff: PrepHandoff): string =>
  formsYamlPathForConfig(handoff.inputs.project_config_path);

const readUploadDeclaration = async (handoff: PrepHandoff): Promise<boolean> => {
  const formsPath = formsYamlPathFor(handoff);
  let artifact: unknown;
  try {
    artifact = load(await readFile(formsPath, "utf8"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return false;
    if (error instanceof YAMLException) {
      halt("INVALID_CONFIG", `forms.yaml is not valid YAML: ${error.message}`, "validation/preflight", {
        forms_path: formsPath,
      });
    }
    throw error;
  }
  const forms = (artifact as { forms?: unknown } | null)?.forms;
  if (forms === undefined || forms === null) return false;
  if (!Array.isArray(forms)) {
    halt("INVALID_CONFIG", "forms.yaml `forms` is not a list", "validation/preflight", {
      forms_path: formsPath,
    });
  }
  return forms.some((entry) =>
    typeof entry === "object" && entry !== null
    && typeof (entry as { file_upload_field?: unknown }).file_upload_field === "string"
    && ((entry as { file_upload_field: string }).file_upload_field.length > 0));
};

const assertUploadScope = (scope: {
  runtime: "static" | "emdash";
  uploadsDeclared: boolean;
  bucketName: string | null;
  offerSlug?: string;
}): void => {
  const context = {
    offer_slug: scope.offerSlug ?? null,
    bucket_name: scope.bucketName,
  };
  if (scope.offerSlug !== undefined && scope.uploadsDeclared) {
    halt("UPLOAD_SCOPE_UNSUPPORTED", `offer ${scope.offerSlug} declares file upload fields; uploads are only supported on static create deploys`, "validation/upload-scope", {
      ...context,
      mode: "join",
    });
  }
  if (scope.runtime === "emdash" && (scope.uploadsDeclared || scope.bucketName !== null)) {
    const reason = scope.uploadsDeclared ? "upload declarations" : "a recorded worker.uploads bucket";
    halt("UPLOAD_SCOPE_UNSUPPORTED", `runtime "emdash" does not support ${reason}; a previous emdash prep may already have set worker.runtime: "emdash" and review.mode: "off" in the project deploy config; undo that locally before rerunning`, "validation/upload-scope", {
      ...context,
      mode: "emdash",
    });
  }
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

const assetsDirectoryFor = (worker: Pick<ProjectDeployConfig["worker"], "output_dir" | "repo_subdirectory">): string => {
  if (worker.repo_subdirectory === "/") return worker.output_dir;
  const relative = path.posix.relative(worker.repo_subdirectory, worker.output_dir);
  if (relative === "") return ".";
  if (relative.startsWith("..") || path.posix.isAbsolute(relative)) {
    const joined = path.posix.join(worker.repo_subdirectory, worker.output_dir);
    const joinable = !path.posix.isAbsolute(worker.output_dir)
      && !path.posix.relative(worker.repo_subdirectory, joined).startsWith("..");
    halt("INVALID_CONFIG", `output_dir is counted from the repo clone root and must resolve inside repo_subdirectory${joinable ? ` (expected output_dir ${joined})` : ""}`, "validation/preflight", {
      output_dir: worker.output_dir,
      repo_subdirectory: worker.repo_subdirectory,
      ...(joinable ? { expected_output_dir: joined } : {}),
    });
  }
  return relative;
};

type VerifyFormDelivery = (distRoot: string) => Promise<FormDeliveryReport>;

const runFormDeliveryGate = async (
  worker: Pick<ProjectDeployConfig["worker"], "output_dir" | "repo_subdirectory">,
  projectRoot: string,
  dryRun: boolean,
  verify: VerifyFormDelivery | undefined,
  phase: string,
): Promise<void> => {
  const assetsDirectory = assetsDirectoryFor(worker);
  const distPath = path.join(projectRoot, assetsDirectory);
  const distPresent = existsSync(distPath) && (await readdir(distPath)).length > 0;
  if (!distPresent) {
    halt("FORM_DELIVERY_DIST_MISSING", "form delivery check cannot run: the configured build output is missing; rerun the canonical build before deploying", phase, {
      dry_run: dryRun,
      build_path: assetsDirectory,
    });
  }
  const report = await verify?.(distPath) ?? await (await import("../../_shared/libraries/form-delivery/verify-form-delivery")).verifyFormDelivery(distPath);
  if (report.findings.length > 0) {
    halt("FORM_DELIVERY_FAILED", `form delivery check reported ${report.findings.length} finding(s)`, phase, {
      findings: JSON.stringify(report.findings),
      dist_root: report.dist_root,
      policy_status: report.policy_status,
    });
  }
};

const projectConfigFromPrep = async (
  handoff: PrepHandoff,
  preserved: ProjectDeployOwnedProjection,
  allNoindex: boolean,
  uploadsDeclared: boolean,
): Promise<{ config: ProjectDeployConfig; zoneIdReplaced: string | undefined }> => {
  const submittedZoneId = handoff.inputs.zone_id;
  const zoneIdReplaced = submittedZoneId === "" || (typeof submittedZoneId === "string" && submittedZoneId.startsWith("UNSET_"))
    ? submittedZoneId
    : undefined;
  const uploads = preserved.uploads ?? (uploadsDeclared
    ? { bucket_name: `${handoff.inputs.worker_name}-uploads` }
    : undefined);
  const emdash: EmdashConfig | undefined = handoff.inputs.runtime === "emdash"
    ? {
      d1_database_name: `${handoff.inputs.worker_name}-emdash`,
      media_bucket_name: `${handoff.inputs.worker_name}-emdash-media`,
      session_kv_title: `${handoff.inputs.worker_name}-emdash-session`,
      placement: handoff.inputs.emdash_placement ?? halt(
        "INVALID_CONFIG",
        "emdash prep requires handoff input emdash_placement",
        "validation/preflight",
        { member: "emdash_placement" },
      ),
      site_url: handoff.inputs.workers_dev_url.replace(/\/+$/, ""),
      bun_version: await resolvePrepBunVersion(handoff.inputs.project_root),
      alert_inbox: handoff.inputs.emdash_alert_inbox ?? halt(
        "INVALID_CONFIG",
        "emdash prep requires handoff input emdash_alert_inbox",
        "validation/preflight",
        { member: "emdash_alert_inbox" },
      ),
      ...(preserved.emdash_location === undefined && handoff.inputs.emdash_location === undefined
        ? {}
        : { location: preserved.emdash_location ?? handoff.inputs.emdash_location }),
      ...(preserved.emdash_resources === undefined ? {} : { resources: preserved.emdash_resources }),
    }
    : undefined;
  const config: ProjectDeployConfig = {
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
      ...(handoff.inputs.build_env === undefined ? {} : { build_env: handoff.inputs.build_env }),
      zone_id: zoneIdReplaced === undefined ? submittedZoneId : null,
      custom_domains: handoff.inputs.custom_domains,
      canonical_host: handoff.inputs.canonical_host,
      workers_dev_post_go_live: "disable_after_config_sync",
      ...(handoff.inputs.build_poll_budget_seconds === undefined ? {} : { build_poll_budget_seconds: handoff.inputs.build_poll_budget_seconds }),
      ...(emdash === undefined ? {} : { runtime: "emdash" as const, emdash }),
      ...(uploads === undefined ? {} : { uploads }),
    },
    builds: preserved.builds ?? {},
    go_live: {
      durability_model: "config_declared",
      ...(preserved["go_live.config_sync_smoke"] === undefined
        ? {}
        : { config_sync_smoke: preserved["go_live.config_sync_smoke"] }),
    },
    ...(preserved.review === undefined
      ? {}
      : emdash === undefined
        ? { review: preserved.review }
        : { review: { ...preserved.review, mode: "off" as const } }),
  };
  return { config, zoneIdReplaced };
};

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
  ...MEDIA_KIT_FILES,
];

const UPLOAD_KIT_FILES = ["upload-worker.mjs", "upload-settings.json"] as const;
const UPLOAD_KIT_INSTALLED = [...UPLOAD_KIT_FILES, "media-range.mjs"] as const;
const MEDIA_KIT_FILES = ["media-range.mjs", "media-worker.mjs"] as const;
const REVIEW_WRAPPER_FILES = [reviewWrapperName, reviewContractName, ...MEDIA_KIT_FILES] as const;

const REVIEW_WRAPPER_SOURCES: ReadonlyArray<{ name: string; kitUrl: URL }> = [
  { name: reviewWrapperName, kitUrl: new URL(`../kit/${reviewWrapperName}`, import.meta.url) },
  { name: reviewContractName, kitUrl: new URL(`../../../../integrations/lens/${reviewContractName}`, import.meta.url) },
  ...MEDIA_KIT_FILES.map((name) => ({ name, kitUrl: new URL(`../kit/${name}`, import.meta.url) })),
];

export const assertReviewWrapperMatchesKit = async (wrapperPath: string): Promise<void> => {
  const projectRoot = path.dirname(wrapperPath);
  const pairs = await Promise.all(REVIEW_WRAPPER_SOURCES.map(async ({ name, kitUrl }) => ({
    name,
    kit: await readFile(kitUrl),
    project: await readFile(path.join(projectRoot, name)).catch(() => null),
  })));
  if (pairs.some(({ kit, project }) => project === null || !kit.equals(project))) {
    halt("REVIEW_WRAPPER_MISMATCH", "consumer review wrapper, CSP contract or media kit differs from its owned source", "validation/review-wrapper", {
      wrapper_path: wrapperPath,
      files: REVIEW_WRAPPER_SOURCES.map(({ name }) => name).join(","),
    });
  }
};

const installReviewWrapper = async (projectRoot: string): Promise<string> => {
  const wrapperPath = reviewWrapperPath(projectRoot);
  await mkdir(path.dirname(wrapperPath), { recursive: true });
  await Promise.all(REVIEW_WRAPPER_SOURCES.map(({ name, kitUrl }) =>
    copyFile(kitUrl, path.join(projectRoot, name))));
  await assertReviewWrapperMatchesKit(wrapperPath);
  return wrapperPath;
};

const uploadInstalledFiles = (projectRoot: string): string[] => [...UPLOAD_KIT_INSTALLED];

const projectHasUploads = (config: ProjectDeployConfig): boolean =>
  config.worker.uploads !== undefined && (config.worker.runtime ?? "static") === "static";

export type UploadKitSettings = typeof uploadKitSettingsJson;
export const uploadKitSettings: UploadKitSettings = uploadKitSettingsJson;

const uploadRatelimits = (): NonNullable<WranglerUploadFields["ratelimits"]> =>
  Object.values(uploadKitSettings.rateLimits).map((limit) => ({
    name: limit.binding,
    namespace_id: limit.namespaceId,
    simple: { limit: limit.limit, period: limit.period },
  }));

const uploadWranglerFields = (
  config: ProjectDeployConfig,
  assets: WorkersStaticAssetsConfig["assets"],
): Omit<WranglerUploadFields, "assets"> & {
  assets: WorkersStaticAssetsConfig["assets"] & { binding: "ASSETS"; run_worker_first: string[] };
} => ({
  main: UPLOAD_KIT_FILES[0],
  assets: {
    ...assets,
    binding: "ASSETS",
    run_worker_first: [uploadKitSettings.uploadPath, uploadKitSettings.downloadPrefix + "*", ...MEDIA_ROUTE_PATTERNS],
  },
  r2_buckets: [{ binding: uploadKitSettings.r2Binding, bucket_name: config.worker.uploads!.bucket_name }],
  ratelimits: uploadRatelimits(),
});

const uploadKitMismatch = (file: string, state: string, phase: string): never =>
  halt("UPLOAD_KIT_MISMATCH", `upload kit file ${file} differs from its owned source (${state})`, phase, {
    file,
    state,
  });

export const assertUploadKitWorkingBytes = async (projectRoot: string, phase: string): Promise<void> => {
  for (const name of UPLOAD_KIT_INSTALLED) {
    const kitBytes = await readFile(new URL(`../kit/${name}`, import.meta.url));
    let projectBytes: Buffer;
    try {
      projectBytes = await readFile(path.join(projectRoot, name));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") uploadKitMismatch(name, "working_differs", phase);
      throw error;
    }
    if (!kitBytes.equals(projectBytes)) uploadKitMismatch(name, "working_differs", phase);
  }
};

export const assertUploadKitHeadBytes = async (projectRoot: string, phase: string): Promise<void> => {
  for (const name of UPLOAD_KIT_INSTALLED) {
    const proc = Bun.spawn(["git", "show", `HEAD:./${name}`], { cwd: projectRoot, stdout: "pipe", stderr: "pipe" });
    const [exitCode, stdout] = await Promise.all([
      proc.exited,
      new Response(proc.stdout).arrayBuffer(),
      new Response(proc.stderr).text(),
    ]);
    if (exitCode !== 0) uploadKitMismatch(name, "uncommitted", phase);
    const kitBytes = await readFile(new URL(`../kit/${name}`, import.meta.url));
    if (!kitBytes.equals(Buffer.from(stdout))) uploadKitMismatch(name, "head_differs", phase);
  }
};

const installUploadKit = async (projectRoot: string, phase: string): Promise<void> => {
  await Promise.all(UPLOAD_KIT_INSTALLED.map((name) =>
    copyFile(new URL(`../kit/${name}`, import.meta.url), path.join(projectRoot, name))));
  await assertUploadKitWorkingBytes(projectRoot, phase);
};

const mediaKitMismatch = (file: string, state: string, phase: string): never =>
  halt("MEDIA_KIT_MISMATCH", `media kit file ${file} differs from its owned source (${state})`, phase, {
    file,
    state,
  });

const assertMediaKitWorkingBytes = async (projectRoot: string, phase: string): Promise<void> => {
  for (const name of MEDIA_KIT_FILES) {
    const kitBytes = await readFile(new URL(`../kit/${name}`, import.meta.url));
    const projectBytes = await readFile(path.join(projectRoot, name)).catch(() => null);
    if (projectBytes === null || !kitBytes.equals(projectBytes)) mediaKitMismatch(name, "working_differs", phase);
  }
};

const assertMediaKitHeadBytes = async (projectRoot: string, phase: string): Promise<void> => {
  const tree = await Bun.spawn(["git", "cat-file", "-t", "HEAD:./"], { cwd: projectRoot, stdout: "pipe", stderr: "pipe" });
  const [treeExitCode, treeType] = await Promise.all([tree.exited, new Response(tree.stdout).text(), new Response(tree.stderr).text()]);
  // No committed site tree: nothing to compare against; the source-tree
  // guard reports missing_tree (or the working-byte check reports the kit).
  if (treeExitCode !== 0 || treeType.trim() !== "tree") return;
  for (const name of MEDIA_KIT_FILES) {
    const proc = Bun.spawn(["git", "show", `HEAD:./${name}`], { cwd: projectRoot, stdout: "pipe", stderr: "pipe" });
    const [exitCode, stdout] = await Promise.all([
      proc.exited,
      new Response(proc.stdout).arrayBuffer(),
      new Response(proc.stderr).text(),
    ]);
    if (exitCode !== 0) mediaKitMismatch(name, "uncommitted", phase);
    const kitBytes = await readFile(new URL(`../kit/${name}`, import.meta.url));
    if (!kitBytes.equals(Buffer.from(stdout))) mediaKitMismatch(name, "head_differs", phase);
  }
};

const installMediaKit = async (projectRoot: string, phase: string): Promise<void> => {
  await Promise.all(MEDIA_KIT_FILES.map((name) =>
    copyFile(new URL(`../kit/${name}`, import.meta.url), path.join(projectRoot, name))));
  await assertMediaKitWorkingBytes(projectRoot, phase);
};

const buildCommandMatch = /^((?:bun|npm)) run ([A-Za-z0-9:_-]+)$/;

const buildCommandParts = (buildCommand: string): readonly [tool: "bun" | "npm", script: string] => {
  const match = buildCommandMatch.exec(buildCommand.trim());
  if (match === null) {
    halt("INVALID_CONFIG", "build_command must be `bun run <script>` or `npm run <script>` for artifact-authority proof", "validation/preflight", {
      build_command: buildCommand,
    });
  }
  return [match[1] as "bun" | "npm", match[2]!];
};

const packageScriptName = (buildCommand: string): string => buildCommandParts(buildCommand)[1];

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

const packageManagerBunVersion = async (projectRoot: string): Promise<string | null> => {
  const source = await readFile(path.join(projectRoot, "package.json"), "utf8");
  const parsed = JSON.parse(source) as { packageManager?: string };
  return /^bun@([0-9]+\.[0-9]+\.[0-9]+)/.exec(parsed.packageManager ?? "")?.[1] ?? null;
};

const runningBunVersion = async (): Promise<string | null> => {
  try {
    const proc = Bun.spawn({ cmd: ["bun", "--version"], stdout: "pipe", stderr: "pipe" });
    const [stdout, , exitCode] = await Promise.all([
      new Response(proc.stdout).text(),
      new Response(proc.stderr).text(),
      proc.exited,
    ]);
    if (exitCode !== 0) return null;
    const version = stdout.trim();
    return /^\d+\.\d+\.\d+$/.test(version) ? version : null;
  } catch {
    return null;
  }
};

const resolvePrepBunVersion = async (projectRoot: string): Promise<string> => {
  const declared = await packageManagerBunVersion(projectRoot);
  const running = await runningBunVersion();
  if (declared !== null && running !== null && declared !== running) {
    halt("INVALID_CONFIG", "package.json packageManager bun version does not match the running bun", "validation/preflight", {
      declared_bun_version: declared,
      running_bun_version: running,
    });
  }
  return declared ?? running ?? halt(
    "INVALID_CONFIG",
    "emdash bun_version requires a bun@<version> packageManager field or a runnable bun binary",
    "validation/preflight",
  );
};

const assertEmdashWorkerEntry = (projectRoot: string): void => {
  const workerEntry = path.join(projectRoot, "src", "worker.ts");
  if (!existsSync(workerEntry)) {
    halt("EMDASH_ENTRY_PROOF_FAILED", "emdash prep requires src/worker.ts", "validation/emdash-entry-proof", {
      worker_entry: workerEntry,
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

export type DistScanResult = {
  status: "missing" | "empty" | "scanned";
  allNoindex: boolean;
  pageCount: number;
};

export const detectAllNoindexDist = async (distDir: string, phase: string): Promise<DistScanResult> => {
  const rootEntries: Dirent[] | null = await readdir(distDir, { withFileTypes: true }).catch((error: unknown) => {
    if (error instanceof Error && "code" in error && (error.code === "ENOENT" || error.code === "ENOTDIR")) return null;
    halt("INVALID_CONFIG", `failed to read dist directory: ${error instanceof Error ? error.message : String(error)}`, phase, { path: distDir });
  });
  if (rootEntries === null) return { status: "missing", allNoindex: false, pageCount: 0 };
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
  if (pages.length === 0) return { status: "empty", allNoindex: false, pageCount: 0 };
  for (const page of pages) {
    const html = await readFile(page, "utf8").catch((error: unknown) => {
      halt("INVALID_CONFIG", `failed to read built page: ${error instanceof Error ? error.message : String(error)}`, phase, { path: page });
    });
    const isNoindex = parse(html).querySelectorAll("meta").some(
      (meta) => (meta.getAttribute("name") ?? "").toLowerCase() === "robots"
        && (meta.getAttribute("content") ?? "").split(/[,\s]+/).some((token) => token.toLowerCase() === "noindex"),
    );
    if (!isNoindex) return { status: "scanned", allNoindex: false, pageCount: pages.length };
  }
  return { status: "scanned", allNoindex: true, pageCount: pages.length };
};

const wranglerConfigFromProject = (config: ProjectDeployConfig): WranglerStaticAssetsConfig => {
  const rendered = renderWorkersStaticAssetsConfig({
    workerName: config.worker.name,
    compatibilityDate: config.worker.compatibility_date,
    assetsDirectory: assetsDirectoryFor(config.worker),
    customDomains: [],
    workersDev: false,
  });
  if (projectHasUploads(config)) {
    const uploadFields = uploadWranglerFields(config, rendered.assets);
    return {
      name: rendered.name,
      compatibility_date: rendered.compatibility_date,
      ...uploadFields,
    };
  }
  return {
    name: rendered.name,
    compatibility_date: rendered.compatibility_date,
    assets: { ...rendered.assets, binding: "ASSETS", run_worker_first: MEDIA_ROUTE_PATTERNS },
    main: "media-worker.mjs",
  };
};

export const wranglerGoLiveConfigFromProject = (config: ProjectDeployConfig): WranglerGoLiveConfig => {
  const rendered = renderWorkersStaticAssetsConfig({
    workerName: config.worker.name,
    compatibilityDate: config.worker.compatibility_date,
    assetsDirectory: assetsDirectoryFor(config.worker),
    customDomains: config.worker.custom_domains,
    workersDev: config.worker.workers_dev_post_go_live === "keep_enabled",
  });
  if (projectHasUploads(config)) {
    return { ...rendered, ...uploadWranglerFields(config, rendered.assets) };
  }
  return {
    ...rendered,
    assets: { ...rendered.assets, binding: "ASSETS", run_worker_first: MEDIA_ROUTE_PATTERNS },
    main: "media-worker.mjs",
  };
};

export const wranglerReviewConfigFromProject = (config: ProjectDeployConfig): WranglerReviewConfig => {
  if (config.review?.mode !== "on") {
    halt("INVALID_CONFIG", "review_deploy requires project review mode on", "validation/preflight");
  }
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
    assets: { ...rendered.assets, binding: "ASSETS", run_worker_first: true },
    main: config.review.wrapper_path,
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

const readRegistry = async (registryPath: string): Promise<DeployAccountsRegistry> => {
  let value: unknown;
  try {
    value = load(await readFile(registryPath, "utf8"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      halt("INVALID_CONFIG", "deploy accounts registry is missing", "validation/preflight", { registry_path: registryPath });
    }
    if (error instanceof YAMLException) {
      halt("INVALID_CONFIG", `deploy accounts registry is not valid YAML: ${error.message}`, "validation/preflight", { registry_path: registryPath });
    }
    throw error;
  }
  const validation = validateForHalt(registrySchema, value);
  if (!validation.ok) {
    halt("INVALID_CONFIG", `deploy accounts registry schema validation failed: ${validation.errors}`, "validation/preflight", {
      registry_path: registryPath,
      validation_errors: validation.errors,
    });
  }
  return value as DeployAccountsRegistry;
};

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

export const persistConfigSyncSmoke = async (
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

// Reads the build's recorded commit once after a successful poll and requires it
// to equal the commit the trigger request was pinned to. An empty or different
// record means the build compiled the wrong source, so nothing is recorded live.
export const assertBuildCommit = async (
  client: CfRestClient,
  buildUuid: string,
  expected: string,
  dryRun: boolean,
): Promise<void> => {
  if (dryRun) return;
  const recorded = await client.buildCommit(buildUuid);
  if (recorded !== expected) {
    halt("BUILD_COMMIT_MISMATCH", "the build record's commit differs from the pinned commit", "validation/build-poll", {
      build_uuid: buildUuid,
      expected,
      recorded,
    });
  }
};

const assertConfigSyncSmokeSettled = (config: ProjectDeployConfig): void => {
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

type LivenessOptions = {
  headers?: Record<string, string>;
  timeoutMs?: number;
  attempts?: number;
  fetch?: typeof globalThis.fetch;
};

export const checkLiveness = async (
  baseUrl: string,
  routes: string[],
  phase: string,
  opts: LivenessOptions = {},
): Promise<BringUpEvidence["liveness_check"]> => {
  const timeoutMs = opts.timeoutMs ?? 30000;
  const maxAttempts = opts.attempts ?? 5;
  const fetchImpl = opts.fetch ?? fetch;
  const routeEvidence: LivenessProbeEvidence[] = [];
  for (const route of routes) {
    const url = new URL(route, baseUrl).toString();
    const routeEvidenceCount = routeEvidence.length;
    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      const started = performance.now();
      try {
        const response = await fetchImpl(url, { redirect: "manual", headers: opts.headers, signal: AbortSignal.timeout(timeoutMs) });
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
        if (attempt < maxAttempts) await Bun.sleep(15000);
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
  | { kind: "response"; url: string; status: number; body: string; attempts: number; location: string | null }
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
      const response = await fetch(url, { signal: AbortSignal.timeout(30000), redirect: "manual" });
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
        location: response.headers.get("location"),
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
  if (sitemapAliasTargets(flat, index)) return { shape: "index", root: index };
  if (sitemapAliasTargets(index, flat)) return { shape: "flat", root: flat };
  return halt("SITEMAP_HTTP_ERROR", "sitemap root request returned an unexpected HTTP status", phase, {
    flat_status: flat.status,
    index_status: index.status,
    flat_location: flat.location,
    index_location: index.location,
  });
};

const sitemapAliasTargetStatuses = new Set([301, 302, 303, 307, 308]);

const sitemapAliasTargets = (
  side: Extract<SitemapFetchResult, { kind: "response" }>,
  other: Extract<SitemapFetchResult, { kind: "response" }>,
): boolean =>
  sitemapAliasTargetStatuses.has(side.status)
  && side.location !== null
  && URL.canParse(side.location, side.url)
  && new URL(side.location, side.url).toString() === other.url
  && other.status === 200;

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
    location: result.location,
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

const mediaLiveHalt = (message: string, phase: string, context: Record<string, string | number | boolean | null>): never =>
  halt("MEDIA_RANGE_FAILED", `${message}; the deployment is live, verify before retrying`, phase, context);

export const checkMediaRange = async (
  projectRoot: string,
  commitSha: string,
  baseUrl: string,
  phase: string,
  fetchImpl: typeof fetch = fetch,
): Promise<MediaCheckEvidence> => {
  const mediaGit = (args: string[]): Buffer => {
    const result = spawnSync("git", args, { cwd: projectRoot, maxBuffer: 64 * 1024 * 1024 });
    if (result.status !== 0) {
      mediaLiveHalt(`git ${args[0]} failed in ${projectRoot}: ${result.stderr.toString("utf8").trim()}`, phase, {
        git_args: args.join(" "),
        commit_sha: commitSha,
      });
    }
    return result.stdout;
  };
  const tree = mediaGit(["ls-tree", "-r", "--name-only", commitSha, "--", "public/"]).toString("utf8").split("\n")
    .filter((line) => line.length > 0);
  const mediaPaths = tree.filter((line) => line.startsWith("public/") && isMediaPath(line.slice("public".length)));
  if (mediaPaths.length === 0) return { status: "none", commit_sha: commitSha };

  const results: MediaCheckResult[] = [];
  for (const repoPath of mediaPaths) {
    const mediaPath = repoPath.slice("public".length);
    const url = new URL(mediaPath, baseUrl).toString();
    const expected = mediaGit(["show", `${commitSha}:./${repoPath}`]);
    const fullResponse = await fetchImpl(url);
    if (fullResponse.status !== 200) {
      mediaLiveHalt(`deployed media ${url} answered ${fullResponse.status}`, phase, {
        url, status: fullResponse.status, commit_sha: commitSha,
      });
    }
    const fullBody = new Uint8Array(await fullResponse.arrayBuffer());
    const length = fullBody.byteLength;
    if (fullBody.length !== expected.length || !fullBody.every((byte, index) => byte === expected[index])) {
      mediaLiveHalt(`deployed media ${url} differs from the committed file`, phase, {
        url,
        bytes: fullBody.byteLength,
        committed_bytes: expected.length,
        commit_sha: commitSha,
      });
    }
    const midStart = Math.floor(length / 2);
    const midEnd = Math.min(length - 1, midStart + 1023);
    const suffixLength = Math.min(1024, length);
    const windows: Array<{ range: string; start: number; end: number }> = [
      { range: `bytes=${midStart}-${midEnd}`, start: midStart, end: midEnd },
      { range: `bytes=-${suffixLength}`, start: length - suffixLength, end: length - 1 },
    ];
    for (const { range, start, end } of windows) {
      const rangeResponse = await fetchImpl(url, { headers: { Range: range } });
      const rangeBody = new Uint8Array(await rangeResponse.arrayBuffer());
      const contentRange = rangeResponse.headers.get("content-range");
      const expectedContentRange = `bytes ${start}-${end}/${length}`;
      const bytesEqual = rangeBody.length === end - start + 1 && rangeBody.every((byte, index) => byte === fullBody[start + index] && byte === expected[start + index]);
      const result: MediaCheckResult = {
        path: repoPath,
        url,
        range,
        status: rangeResponse.status,
        content_range: contentRange,
        bytes: rangeBody.byteLength,
        bytes_equal: bytesEqual,
        length,
        commit_sha: commitSha,
      };
      results.push(result);
      if (
        rangeResponse.status !== 206
        || contentRange !== expectedContentRange
        || !bytesEqual
      ) {
        mediaLiveHalt(`deployed media ${url} did not serve the requested window`, phase, {
          url,
          range,
          status: rangeResponse.status,
          content_range: contentRange,
          expected_content_range: expectedContentRange,
          bytes_equal: bytesEqual,
          commit_sha: commitSha,
        });
      }
    }
  }
  return { status: "checked", results };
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
  fetchServedCsp?: (url: string) => Promise<Response>;
  checkMediaRange?: typeof checkMediaRange;
  verifyFormDelivery?: VerifyFormDelivery;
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
  checkMediaRange?: typeof checkMediaRange;
  verifyFormDelivery?: VerifyFormDelivery;
};

const shouldRestoreAfter = (error: DeployHalt): boolean =>
  error.code === "WRANGLER_DEPLOY_FAILED"
  || error.code === "CF_CUSTOM_DOMAIN_FAILED"
  || error.code === "EMDASH_BUILD_FAILED"
  || error.code === "SOURCE_COMMIT_FAILED"
  || error.code === "GITHUB_PUSH_FAILED"
  || error.code === "REMOTE_COMMIT_MISMATCH"
  || error.code === "BUILDS_TRIGGER_FAILED"
  || error.code === "BUILD_POLL_FAILED";

const restoreDeletedRecords = async (state: RollbackState): Promise<void> => {
  if (state.status !== "active") return;
  for (const record of state.deleted_records) await state.client.createDnsRecord(state.zone_id, record);
};

export const loadAnalyticsHeaders = async (configPath: string): Promise<Record<string, string> | null> => {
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
  const parsed = parseSecurityHeaders(artifact);
  if (!parsed.ok) {
    halt("INVALID_CONFIG", "analytics config " + parsed.detail, "prep/emit-deploy-config", {
      config_path: configPath,
    });
  }
  return parsed.headers;
};

export const loadBuiltHeaders = async (distRoot: string): Promise<Buffer | null> => {
  try {
    return await readFile(path.join(distRoot, "_headers"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
};

type OfferSlugInputs = { offer_slug?: string };

const offerSlugOf = (inputs: object): string | undefined => (inputs as OfferSlugInputs).offer_slug;

export type JoinRouteStatus = { url: string; status: number; detail?: string };

export type JoinPrepEvidence = {
  _schema_version: "3.0.0";
  _deploy_run_id: string;
  deploy_action: "prep";
  offer_slug: string;
  candidate_sha: string;
  prep_at: string;
  hub_check_path: string;
  gate_result_path: string;
  branch_head_read: boolean;
  emitted_optional_routes: string[];
  form_delivery?: { policy_status: "headers" | "no_headers"; pages: number };
  iso_timestamp: string;
};

export type JoinBringUpEvidence = {
  _schema_version: "2.0.0";
  _deploy_run_id: string;
  deploy_action: "bring_up";
  worker_name: string;
  offer_slug: string;
  deployment_id: string;
  candidate_sha: string;
  prep_at: string;
  route_statuses: JoinRouteStatus[];
  correlation_limit: string;
  join_stage?: "draft";
  iso_timestamp: string;
};

export type JoinGoLiveEvidence = {
  _schema_version: "2.0.0";
  _deploy_run_id: string;
  deploy_action: "go_live";
  worker_name: string;
  offer_slug: string;
  route_statuses: JoinRouteStatus[];
  old_url_check: "not run (join mode)";
  iso_timestamp: string;
};

export type OfferEntry = {
  slug: string;
  folders: string[];
  routes: string[];
  optional_routes?: string[];
  sitemap_urls?: string[];
  form_entries?: string[];
  forms_key_env?: string;
  forms_source_ref?: string;
};

export type OffersFile = {
  $schema: "offers-v1";
  offers: OfferEntry[];
};

const offersFileSchema = {
  type: "object",
  required: ["$schema", "offers"],
  properties: {
    $schema: { const: "offers-v1" },
    offers: {
      type: "array",
      items: {
        type: "object",
        required: ["slug", "folders", "routes"],
        properties: {
          slug: { type: "string" },
          folders: { type: "array", items: { type: "string" } },
          routes: { type: "array", items: { type: "string" } },
          optional_routes: { type: "array", items: { type: "string" } },
          sitemap_urls: { type: "array", items: { type: "string" } },
          form_entries: { type: "array", items: { type: "string" } },
          forms_key_env: { type: "string" },
          forms_source_ref: { type: "string" },
        },
      },
    },
  },
} as const;

const gateResultSchema = {
  type: "object",
  required: ["pass", "routesCompared", "notBuilt", "diffs"],
  properties: {
    pass: { type: "boolean" },
    routesCompared: { type: "integer" },
    notBuilt: { type: "array", items: { type: "string" } },
    uncompared: { type: "array", items: { type: "string" } },
    diffs: {
      type: "array",
      items: {
        type: "object",
        required: ["route", "kind", "detail"],
        properties: {
          route: { type: "string" },
          kind: { enum: ["html", "asset", "missing", "undeclared"] },
          detail: { type: "string" },
        },
      },
    },
  },
} as const;

const UNCHANGED_OUTPUT_NAME = "unchanged-output.json";
const JOIN_CORRELATION_LIMIT = "no proven read ties a deployment id to a commit sha; a manual deploy or rollback after prep_at is not detected";

const specRootForConfig = (configPath: string): string => path.dirname(path.dirname(path.dirname(path.dirname(configPath))));

const joinRegistryPath = (configPath: string): string =>
  path.join(specRootForConfig(configPath), "shared", "infrastructure", "deploy-accounts.yaml");

const offersYamlPathFor = (configPath: string): string =>
  path.join(path.dirname(path.dirname(configPath)), "deliverables", "development", "offers.yaml");

export const readJoinOffersFile = async (configPath: string): Promise<OffersFile> => {
  const offersPath = offersYamlPathFor(configPath);
  let artifact: unknown;
  try {
    artifact = load(await readFile(offersPath, "utf8"));
  } catch (error) {
    if (error instanceof YAMLException) {
      halt("INVALID_CONFIG", `offers.yaml is not valid YAML: ${error.message}`, "validation/join-prep", { offers_path: offersPath });
    }
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      halt("INVALID_CONFIG", "join mode requires the offer's offers.yaml entry", "validation/join-prep", { offers_path: offersPath });
    }
    throw error;
  }
  const validation = validateForHalt(offersFileSchema, artifact);
  if (!validation.ok) {
    halt("INVALID_CONFIG", `offers.yaml validation failed: ${validation.errors}`, "validation/join-prep", { offers_path: offersPath });
  }
  return artifact as OffersFile;
};

const offerEntryFor = (offers: OffersFile, offerSlug: string, configPath: string): OfferEntry =>
  offers.offers.find((entry) => entry.slug === offerSlug)
    ?? halt("INVALID_CONFIG", `offers.yaml has no entry for offer ${offerSlug}`, "validation/join-prep", {
      offers_path: offersYamlPathFor(configPath),
      offer_slug: offerSlug,
    });

export const declaredAdditionsFor = (entry: OfferEntry): DeclaredAdditions => ({
  routes: [...entry.routes, ...(entry.optional_routes ?? [])],
  folders: entry.folders,
  sitemapUrls: entry.sitemap_urls ?? [],
  formEntries: entry.form_entries ?? [],
});

type JoinRoutes = { required: string[]; optional: string[] };

export const emittedOptionalRoutes = (optional: string[], candidateRoutes: string[]): string[] => {
  const built = new Set(candidateRoutes.map(normalizeRoute));
  return optional.filter((route) => built.has(normalizeRoute(route)));
};

const joinRoutesFor = (config: ProjectDeployConfig, offers: OffersFile, offerSlug: string, configPath: string): JoinRoutes => {
  const required = new Set([
    ...offerEntryFor(offers, offerSlug, configPath).routes,
    ...offers.offers.filter((entry) => entry.slug !== offerSlug).flatMap((entry) => entry.routes),
    ...(config.worker.liveness_routes ?? []),
  ]);
  const optional = new Set(
    offers.offers.flatMap((entry) => entry.optional_routes ?? []),
  );
  for (const route of required) optional.delete(route);
  return { required: [...required], optional: [...optional] };
};

type JoinRouteExpectation = "required" | "optional" | "draft";

const joinRouteStatusFails = (status: number, expectation: JoinRouteExpectation): boolean => {
  if (expectation === "draft") return status !== 404;
  if (expectation === "optional") return status !== 200 && status !== 404;
  return status !== 200;
};

// Optional routes the candidate emitted must be live (200); optional routes it
// did not emit (shared-privacy case) may 404. Prep evidence without a valid
// emission record halts, so unknown emission never tolerates a 404.

const applyEmittedOptional = (routes: JoinRoutes, emittedOptional: string[]): JoinRoutes => {
  const emitted = new Set(emittedOptional.map(normalizeRoute));
  return {
    required: [...routes.required, ...routes.optional.filter((route) => emitted.has(normalizeRoute(route)))],
    optional: routes.optional.filter((route) => !emitted.has(normalizeRoute(route))),
  };
};

export const fetchJoinRouteStatuses = async (hostnames: string[], routes: JoinRoutes, phase: string, draftRoutes: string[] = []): Promise<{ statuses: JoinRouteStatus[]; failing: JoinRouteStatus[] }> => {
  const draft = new Set(draftRoutes.map(normalizeRoute));
  const checks = hostnames.flatMap((hostname) =>
    [
      ...routes.required.map((route) => ({ route, expectation: draft.has(normalizeRoute(route)) ? "draft" as const : "required" as const })),
      ...routes.optional.map((route) => ({ route, expectation: "optional" as const })),
    ].map(({ route, expectation }) => ({ url: new URL(route, `https://${hostname}`).toString(), expectation })));
  const statuses: JoinRouteStatus[] = [];
  const failing: JoinRouteStatus[] = [];
  for (const { url, expectation } of checks) {
    let status = 0;
    let detail: string | undefined;
    for (let attempt = 1; attempt <= 5; attempt += 1) {
      try {
        const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
        status = response.status;
        detail = undefined;
        if (!joinRouteStatusFails(status, expectation)) break;
      } catch (error) {
        status = 0;
        detail = error instanceof Error ? error.message : String(error);
      }
      if (attempt < 5) await Bun.sleep(15000);
    }
    const entry: JoinRouteStatus = { url, status, ...(detail === undefined ? {} : { detail }) };
    statuses.push(entry);
    if (joinRouteStatusFails(status, expectation)) {
      failing.push(entry);
      console.warn(JSON.stringify({ event: "join_route_check_failed", url, status, phase, ...(detail === undefined ? {} : { detail }) }));
    }
  }
  return { statuses, failing };
};

const specRootedInputPath = (ref: string, projectRoot: string, configPath: string): string => {
  const normalized = normalizePath(ref);
  return normalized.startsWith("/.spec/")
    ? path.join(specRootForConfig(configPath), ...normalized.replace(/^\/+/, "").split("/").slice(1))
    : path.join(projectRoot, ...normalized.replace(/^\/+/, "").split("/"));
};

const gitCapture = async (args: string[], projectRoot: string): Promise<{ exit_code: number; stdout: string }> => {
  const proc = Bun.spawn({ cmd: ["git", ...args], cwd: projectRoot, stdout: "pipe", stderr: "pipe" });
  const [stdout, exitCode] = await Promise.all([
    new Response(proc.stdout).text(),
    proc.exited,
    new Response(proc.stderr).text(),
  ]);
  return { exit_code: exitCode, stdout };
};

type BringUpSourceProof = {
  commit_sha: string;
  remote_commit_verified: true;
};

const assertSourceTreeCommitted = async (config: ProjectDeployConfig, projectRoot: string): Promise<void> => {
  const missingTree = (): never => halt(
    "SOURCE_COMMIT_FAILED",
    "the project root does not carry a committed source tree at HEAD",
    "phases/bring-up",
    { reason: "missing_tree", project_root: projectRoot, repo_subdirectory: config.worker.repo_subdirectory },
  );
  const status = await gitCapture(["status", "--porcelain", "--", "."], projectRoot);
  if (status.exit_code !== 0) missingTree();
  const dirtyPaths = status.stdout.split("\n").map((line) => line.slice(3).trim()).filter((line) => line.length > 0);
  if (dirtyPaths.length > 0) {
    halt("SOURCE_COMMIT_FAILED", "the project root has uncommitted changes", "phases/bring-up", {
      reason: "dirty_source",
      project_root: projectRoot,
      repo_subdirectory: config.worker.repo_subdirectory,
      dirty_paths: dirtyPaths.join(", "),
    });
  }
  const tree = await gitCapture(["cat-file", "-t", "HEAD:./"], projectRoot);
  if (tree.exit_code !== 0 || tree.stdout.trim() !== "tree") missingTree();
};

const proveBringUpSource = async (
  account: ResolvedCloudflareAccount,
  config: ProjectDeployConfig,
  projectRoot: string,
  deps: BringUpDependencies,
): Promise<BringUpSourceProof> => {
  await assertSourceTreeCommitted(config, projectRoot);
  const sourceCommitSha = await localHeadSha(projectRoot, "phases/bring-up");
  const remote = await (deps.resolveTransportRemote ?? resolveTransportRemote)({
    account,
    owner: config.repo.owner,
    name: config.repo.name,
    project_root: projectRoot,
    production_branch: config.worker.production_branch,
  });
  await (deps.pushProductionBranch ?? pushProductionBranch)({
    project_root: projectRoot,
    production_branch: config.worker.production_branch,
    remote,
    dry_run: false,
  });
  await (deps.verifyRemoteProductionCommit ?? verifyRemoteProductionCommit)({
    project_root: projectRoot,
    production_branch: config.worker.production_branch,
    remote,
    expected_commit: sourceCommitSha,
    dry_run: false,
  });
  return { commit_sha: sourceCommitSha, remote_commit_verified: true };
};

const localHeadSha = async (projectRoot: string, phase: string): Promise<string> => {
  const proc = Bun.spawn({ cmd: ["git", "rev-parse", "HEAD"], cwd: projectRoot, stdout: "pipe", stderr: "pipe" });
  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  if (exitCode !== 0) halt("SOURCE_COMMIT_FAILED", "failed to read the candidate HEAD sha", phase, { stderr });
  return stdout.trim();
};

const persistLiveCommit = async (
  configPath: string,
  config: ProjectDeployConfig,
  liveCommitSha: string,
  liveCommitAt: string,
): Promise<ProjectDeployConfig> => {
  const nextConfig: ProjectDeployConfig = { ...config, live_commit_sha: liveCommitSha, live_commit_at: liveCommitAt };
  await writeYamlAtomic(configPath, nextConfig, projectDeploySchema);
  return nextConfig;
};

type JoinContext = {
  config: ProjectDeployConfig;
  account: ResolvedCloudflareAccount;
  cfClient: CfRestClient;
  githubClient: GithubRestClient;
  hubCheck: HubCheckResult;
};

const joinConfigOrNull = async (projectConfigPath: string): Promise<ProjectDeployConfig | null> => {
  let artifact: unknown;
  try {
    artifact = await parseProjectConfigYaml(projectConfigPath);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
  const recorded = artifact as Pick<ProjectDeployConfig, "go_live"> | null;
  if (typeof recorded !== "object" || recorded === null || recorded.go_live?.completed_at === undefined) return null;
  return await readProjectConfig(projectConfigPath);
};

const joinContextFor = async (projectConfigPath: string, evidenceDir: string, dryRun: boolean, joinStage?: "draft"): Promise<JoinContext | null> => {
  const config = await joinConfigOrNull(projectConfigPath);
  if (joinStage === "draft" && (config === null || config.worker.runtime !== "emdash")) {
    halt("INVALID_HANDOFF", "join_stage draft requires a recorded emdash join hub", "validation/join-bring-up", {});
  }
  if (config === null) return null;
  const registry = await readRegistry(joinRegistryPath(projectConfigPath));
  const account = resolveAccount(registry, config);
  const githubToken = resolveGithubToken(account)
    ?? (dryRun
      ? "dry-run"
      : halt("MISSING_ENV", "join mode requires github_token_env on the deploy registry account", "validation/preflight", { env_var: "github_token_env" }));
  const githubClient = createGithubRestClient(githubToken, dryRun);
  const cfClient = createCfRestClient(account, dryRun);
  const hubCheck = await runHubCheck(config, account, cfClient, githubClient);
  await writeHubCheck(path.join(evidenceDir, HUB_CHECK_FILE_NAME), hubCheck);
  return { config, account, cfClient, githubClient, hubCheck };
};

const recordedHubCheckAt = async (evidenceDir: string): Promise<HubCheckResult | null> => {
  const filePath = path.join(evidenceDir, HUB_CHECK_FILE_NAME);
  if (!existsSync(filePath)) return null;
  return await readJsonFile<HubCheckResult>(filePath);
};

type JoinGoLiveContext = {
  config: ProjectDeployConfig;
  hubCheck: HubCheckResult;
};

// Join go-live mutates nothing, so it reuses the hub check recorded at prep
// when present and only calls the Cloudflare or GitHub APIs when it is absent.
const joinGoLiveContextFor = async (projectConfigPath: string, evidenceDir: string, dryRun: boolean): Promise<JoinGoLiveContext | null> => {
  const config = await joinConfigOrNull(projectConfigPath);
  if (config === null) return null;
  const recorded = await recordedHubCheckAt(evidenceDir);
  if (recorded !== null) return { config, hubCheck: recorded };
  return await joinContextFor(projectConfigPath, evidenceDir, dryRun);
};

export const formFindingOwner = (page: string, entries: OfferEntry[]): string =>
  (entries.find((entry) =>
    [...entry.routes, ...(entry.optional_routes ?? [])].map(normalizeRoute).includes(page))?.slug
  ?? (entries
    .flatMap((entry) => [...entry.routes, ...(entry.optional_routes ?? [])].map(normalizeRoute)
      .filter((route) => page.startsWith(route === "/" ? "/" : route + "/"))
      .map((route) => ({ slug: entry.slug, route })))
    .reduce((longest, candidate) => (candidate.route.length > longest.route.length ? candidate : longest), { slug: "", route: "" })
    .slug
  || entries.find((entry) => folderUrlPrefixes(entry.folders).some((prefix) => page.startsWith(prefix)))?.slug
  || "hub"));

export const runJoinPrep = async (
  runId: string,
  handoff: PrepHandoff,
  offerSlug: string,
  join: JoinContext,
  dependencies: PrepDependencies = {},
): Promise<JoinPrepEvidence> => {
  assertUploadScope({
    runtime: join.config.worker.runtime ?? "static",
    uploadsDeclared: await readUploadDeclaration(handoff),
    bucketName: join.config.worker.uploads?.bucket_name ?? null,
    offerSlug,
  });
  if (projectHasUploads(join.config)) {
    await assertUploadKitWorkingBytes(handoff.inputs.project_root, "validation/upload-kit");
  }
  const evidenceDir = path.dirname(handoff.outputs.log_path);
  const hubCheckPath = path.join(evidenceDir, HUB_CHECK_FILE_NAME);
  const offers = await readJoinOffersFile(handoff.inputs.project_config_path);
  const offer = offerEntryFor(offers, offerSlug, handoff.inputs.project_config_path);
  const declaredFormKeys = offer.form_entries ?? [];
  if (declaredFormKeys.length > 0) {
    const receiptPath = offer.forms_source_ref === undefined
      ? undefined
      : specRootedInputPath(offer.forms_source_ref, handoff.inputs.project_root, handoff.inputs.project_config_path);
    if (receiptPath === undefined || !existsSync(receiptPath)) {
      halt("FORM_RECEIPT_MISSING", `offer form receipt missing: ${offer.forms_source_ref ?? "forms_source_ref unset"}`, "validation/join-prep", {
        offer_slug: offerSlug,
        forms_source_ref: offer.forms_source_ref ?? "",
      });
    }
    let receipt: unknown;
    try {
      receipt = load(await readFile(receiptPath, "utf8"));
    } catch (error) {
      if (!(error instanceof YAMLException)) throw error;
      halt("FORM_RECEIPT_NOT_READY", `offer form receipt is not readable: ${error.message}`, "validation/join-prep", {
        offer_slug: offerSlug,
        forms_source_ref: offer.forms_source_ref ?? "",
        receipt_error: error.message,
      });
    }
    const entries = ((receipt as { entries?: Array<{ key?: string; protection?: string }> } | null)?.entries) ?? [];
    const protectionByKey = new Map(entries.flatMap((entry) => (entry.key === undefined ? [] : [[entry.key, entry.protection ?? "unknown"] as const])));
    const missingKeys = declaredFormKeys.filter((key) => !protectionByKey.has(key));
    if (missingKeys.length > 0) {
      halt("FORM_RECEIPT_NOT_READY", `offer form receipt lacks declared form keys: ${missingKeys.join(", ")}`, "validation/join-prep", {
        offer_slug: offerSlug,
        forms_source_ref: offer.forms_source_ref ?? "",
        missing: missingKeys.join(","),
      });
    }
    const notReady = declaredFormKeys
      .filter((key) => protectionByKey.get(key) !== "ready")
      .map((key) => `${key}:${protectionByKey.get(key)}`);
    if (notReady.length > 0) {
      halt("FORM_RECEIPT_NOT_READY", `offer form receipt keys not ready: ${notReady.join(", ")}`, "validation/join-prep", {
        offer_slug: offerSlug,
        forms_source_ref: offer.forms_source_ref ?? "",
        protection: notReady.join(","),
      });
    }
  }
  const config = join.config;
  const branchHeadRead = config.live_commit_sha === undefined;
  const liveCommitSha = config.live_commit_sha ?? await join.githubClient.getBranchHead(config.repo.owner, config.repo.name, config.worker.production_branch);
  if (branchHeadRead) {
    await persistLiveCommit(handoff.inputs.project_config_path, config, liveCommitSha, new Date().toISOString());
  }
  const candidateSha = await localHeadSha(handoff.inputs.project_root, "validation/join-prep");
  const gateResultPath = path.join(evidenceDir, UNCHANGED_OUTPUT_NAME);
  let liveDist: string | null = null;
  let candidateDist: string | null = null;
  let captureBrowser: Awaited<ReturnType<(typeof import("@playwright/test"))["chromium"]["launch"]>> | undefined;
  let live: SiteCapture;
  let candidate: SiteCapture;
  let gate: GateResult;
  let candidateRoutes: string[] = [];
  let formReport: FormDeliveryReport | null = null;
  try {
    liveDist = await buildAtCommit(handoff.inputs.project_root, liveCommitSha);
    candidateDist = await buildAtCommit(handoff.inputs.project_root, candidateSha);
    if (dependencies.captureSite !== undefined) {
      const seam = dependencies.captureSite;
      live = await seam(liveDist);
      candidate = await seam(candidateDist);
    } else {
      const { chromium } = await import("@playwright/test");
      const { launchTestBrowser } = await import("../../_shared/libraries/browser-owner/index.mjs");
      captureBrowser = await launchTestBrowser(chromium, { headless: true } as Record<string, unknown>);
      live = await captureSite({ distDir: liveDist, browser: captureBrowser });
      candidate = await captureSite({ distDir: candidateDist, browser: captureBrowser });
    }
    candidateRoutes = Object.keys(candidate.routes);
    gate = compareSites(live, candidate, declaredAdditionsFor(offer), joinRoutesFor(config, offers, offerSlug, handoff.inputs.project_config_path).required);
    if (handoff.inputs.dry_run !== true && (config.worker.runtime ?? "static") === "static") {
      formReport = await (dependencies.verifyFormDelivery ?? (await import("../../_shared/libraries/form-delivery/verify-form-delivery")).verifyFormDelivery)(candidateDist);
    }
  } finally {
    await captureBrowser?.close();
    if (candidateDist !== null) await discardBuildTree(candidateDist);
    if (liveDist !== null) await discardBuildTree(liveDist);
  }
  const protectedRoutes = new Set(
    joinRoutesFor(config, offers, offerSlug, handoff.inputs.project_config_path).required
      .map(normalizeRoute)
      .filter((route) => !offer.routes.map(normalizeRoute).includes(route)),
  );
  const uncompared = [...protectedRoutes].filter((route) => {
    const comparedOk = (capture?: { documentStatus: number | null }): boolean =>
      capture !== undefined && capture.documentStatus !== null && capture.documentStatus >= 200 && capture.documentStatus < 300;
    return !(comparedOk(live.routes[route]) && comparedOk(candidate.routes[route]));
  }).sort();
  if (config.worker.runtime === "emdash" && uncompared.length > 0) {
    await writeJsonAtomic(gateResultPath, { ...gate, pass: false, uncompared }, gateResultSchema);
  } else {
    await writeJsonAtomic(gateResultPath, gate, gateResultSchema);
  }
  if (config.worker.runtime === "emdash" && uncompared.length > 0) {
    halt("UNCHANGED_OUTPUT_NOT_COMPARED", "candidate build leaves running-offer routes uncompared on the emdash runtime: " + uncompared.join(", "), "validation/unchanged-output", {
      gate_result_path: gateResultPath,
      uncompared_routes: uncompared.join(","),
    });
  }
  if (!gate.pass) {
    halt("UNCHANGED_OUTPUT_FAILED", "candidate build changed running-offer output beyond the declared additions", "validation/unchanged-output", {
      gate_result_path: gateResultPath,
      diffs: gate.diffs.length,
    });
  }
  if (formReport !== null && formReport.findings.length > 0) {
    halt("FORM_DELIVERY_FAILED", `form delivery check reported ${formReport.findings.length} finding(s)`, "validation/join-prep", {
      offer_slug: offerSlug,
      candidate_sha: candidateSha,
      policy_status: formReport.policy_status,
      findings: JSON.stringify(formReport.findings.map((finding) => ({ ...finding, owner: formFindingOwner(normalizeRoute(finding.page), offers.offers) }))),
    });
  }
  const prepAt = new Date().toISOString();
  const emitted_optional_routes = emittedOptionalRoutes(
    joinRoutesFor(config, offers, offerSlug, handoff.inputs.project_config_path).optional,
    candidateRoutes,
  );
  const evidence: JoinPrepEvidence = {
    _schema_version: "3.0.0",
    _deploy_run_id: runId,
    deploy_action: "prep",
    offer_slug: offerSlug,
    candidate_sha: candidateSha,
    prep_at: prepAt,
    hub_check_path: hubCheckPath,
    gate_result_path: gateResultPath,
    branch_head_read: branchHeadRead,
    emitted_optional_routes,
    ...(formReport === null ? {} : { form_delivery: { policy_status: formReport.policy_status, pages: formReport.pages.length } }),
    iso_timestamp: prepAt,
  };
  const evidencePath = path.join(evidenceDir, PREP_EVIDENCE_NAME);
  await writeJsonAtomic(evidencePath, evidence, deployLogSchema);
  await writeDone(handoff.outputs.log_path, evidencePath, handoff.id);
  return evidence;
};

const readJoinPrepEvidence = async (evidenceDir: string): Promise<{ candidate_sha: string; prep_at: string; emitted_optional_routes: string[] }> => {
  const evidencePath = path.join(evidenceDir, PREP_EVIDENCE_NAME);
  let artifact: unknown;
  try {
    artifact = await readJsonFile(evidencePath);
  } catch (error) {
    halt("INVALID_CONFIG", `join phase requires join prep evidence: ${error instanceof Error ? error.message : String(error)}`, "validation/join-bring-up", {
      prep_evidence_path: evidencePath,
    });
  }
  const candidateSha = (artifact as { candidate_sha?: unknown }).candidate_sha;
  const prepAt = (artifact as { prep_at?: unknown }).prep_at;
  const emittedRaw = (artifact as { emitted_optional_routes?: unknown }).emitted_optional_routes;
  if (typeof candidateSha !== "string" || typeof prepAt !== "string") {
    halt("INVALID_CONFIG", "join prep evidence lacks candidate_sha or prep_at", "validation/join-bring-up", {
      prep_evidence_path: evidencePath,
    });
  }
  if (!Array.isArray(emittedRaw) || !emittedRaw.every((entry): entry is string => typeof entry === "string")) {
    halt("INVALID_CONFIG", "join prep evidence lacks a valid emitted_optional_routes list; rerun join prep", "validation/join-bring-up", {
      prep_evidence_path: evidencePath,
    });
  }
  return { candidate_sha: candidateSha, prep_at: prepAt, emitted_optional_routes: emittedRaw };
};

const deploymentPollIntervalSeconds = 15;

const pollJoinDeployment = async (
  client: CfRestClient,
  workerName: string,
  prepAt: string,
  budgetSeconds: number,
  dryRun: boolean,
): Promise<{ id: string; created_on: string }> => {
  let deployments: Array<{ id: string; created_on: string }> = [];
  for (let attempt = 0; attempt <= Math.ceil(budgetSeconds / deploymentPollIntervalSeconds); attempt += 1) {
    deployments = await client.listDeployments(workerName);
    const arrived = deployments.filter((deployment) => dryRun || deployment.created_on > prepAt);
    if (arrived.length > 0) {
      return arrived.reduce((latest, deployment) => (deployment.created_on > latest.created_on ? deployment : latest));
    }
    await Bun.sleep(deploymentPollIntervalSeconds * 1000);
  }
  halt("BUILD_POLL_FAILED", "no Worker deployment created after prep_at before the poll budget elapsed", "validation/deployment-poll", {
    worker_name: workerName,
    prep_at: prepAt,
    last_deployments: JSON.stringify(deployments),
  });
};

export const runJoinBringUp = async (
  runId: string,
  handoff: BringUpHandoff,
  offerSlug: string,
  join: JoinContext,
): Promise<JoinBringUpEvidence> => {
  const joinStage = handoff.inputs.join_stage;
  if (joinStage !== undefined && joinStage !== "draft") {
    halt("INVALID_HANDOFF", 'join_stage is only "draft"', "validation/join-bring-up", { join_stage: String(joinStage) });
  }
  if (joinStage === "draft" && join.config.worker.runtime !== "emdash") {
    halt("INVALID_HANDOFF", "join_stage draft requires an emdash worker runtime", "validation/join-bring-up", {});
  }
  if (projectHasUploads(join.config)) {
    await assertUploadKitHeadBytes(handoff.inputs.project_root, "validation/upload-kit");
  }
  const dryRun = handoff.inputs.dry_run === true;
  const evidenceDir = path.dirname(handoff.outputs.log_path);
  const { candidate_sha: candidateSha, prep_at: prepAt, emitted_optional_routes: emittedOptional } = await readJoinPrepEvidence(evidenceDir);
  const assertCandidateIsHead = async (): Promise<void> => {
    const head = dryRun
      ? candidateSha
      : await join.githubClient.getBranchHead(join.config.repo.owner, join.config.repo.name, join.config.worker.production_branch);
    if (head !== candidateSha) {
      halt("JOIN_HEAD_MOVED", "production branch head differs from the candidate sha join prep recorded", "validation/join-bring-up", {
        candidate_sha: candidateSha,
        branch_head: head,
        production_branch: join.config.worker.production_branch,
      });
    }
  };
  await assertCandidateIsHead();
  const deployment = await pollJoinDeployment(
    join.cfClient,
    join.config.worker.name,
    prepAt,
    join.config.worker.build_poll_budget_seconds ?? defaultBuildPollBudgetSeconds,
    dryRun,
  );
  await assertCandidateIsHead();
  const offers = await readJoinOffersFile(handoff.inputs.project_config_path);
  const draftRoutes = joinStage === "draft"
    ? offerEntryFor(offers, offerSlug, handoff.inputs.project_config_path).routes.map(normalizeRoute)
    : [];
  const routes = applyEmittedOptional(joinRoutesFor(join.config, offers, offerSlug, handoff.inputs.project_config_path), emittedOptional);
  const { statuses: routeStatuses, failing } = dryRun
    ? { statuses: [] as JoinRouteStatus[], failing: [] as JoinRouteStatus[] }
    : await fetchJoinRouteStatuses([join.config.worker.canonical_host], routes, "validation/join-bring-up", draftRoutes);
  const evidence: JoinBringUpEvidence = {
    _schema_version: "2.0.0",
    _deploy_run_id: runId,
    deploy_action: "bring_up",
    worker_name: join.config.worker.name,
    offer_slug: offerSlug,
    deployment_id: deployment.id,
    candidate_sha: candidateSha,
    prep_at: prepAt,
    route_statuses: routeStatuses,
    correlation_limit: JOIN_CORRELATION_LIMIT,
    ...(joinStage === undefined ? {} : { join_stage: joinStage }),
    iso_timestamp: new Date().toISOString(),
  };
  const evidencePath = path.join(evidenceDir, BRING_UP_EVIDENCE_NAME);
  await writeJsonAtomic(evidencePath, evidence, deployLogSchema);
  if (!dryRun) {
    await persistLiveCommit(handoff.inputs.project_config_path, join.config, candidateSha, deployment.created_on);
  }
  if (failing.length > 0) {
    halt("CUSTOM_DOMAIN_HTTP_FAILED", "join bring_up route checks failed on the custom domain", "validation/join-bring-up", {
      failed_routes: failing.map((entry) => `${entry.url} -> ${entry.status}${entry.detail === undefined ? "" : ` (${entry.detail})`}`).join(", "),
    });
  }
  await writeDone(handoff.outputs.log_path, evidencePath, handoff.id);
  return evidence;
};

export const runJoinGoLive = async (
  runId: string,
  handoff: GoLiveHandoff,
  offerSlug: string,
  join: JoinGoLiveContext,
): Promise<JoinGoLiveEvidence> => {
  const dryRun = handoff.inputs.dry_run === true;
  const confirmed = handoff.inputs.confirm_cutover === true;
  const offers = await readJoinOffersFile(handoff.inputs.project_config_path);
  const { emitted_optional_routes: emittedOptional } = await readJoinPrepEvidence(path.dirname(handoff.outputs.log_path));
  const routes = applyEmittedOptional(joinRoutesFor(join.config, offers, offerSlug, handoff.inputs.project_config_path), emittedOptional);
  const { statuses: routeStatuses, failing } = dryRun
    ? { statuses: [] as JoinRouteStatus[], failing: [] as JoinRouteStatus[] }
    : await fetchJoinRouteStatuses(join.config.worker.custom_domains, routes, "validation/join-go-live");
  const evidence: JoinGoLiveEvidence = {
    _schema_version: "2.0.0",
    _deploy_run_id: runId,
    deploy_action: "go_live",
    worker_name: join.config.worker.name,
    offer_slug: offerSlug,
    route_statuses: routeStatuses,
    old_url_check: "not run (join mode)",
    iso_timestamp: new Date().toISOString(),
  };
  const evidenceDir = path.dirname(handoff.outputs.log_path);
  const evidencePath = path.join(evidenceDir, GO_LIVE_EVIDENCE_NAME);
  await writeJsonAtomic(evidencePath, evidence, deployLogSchema);
  if (confirmed && !dryRun && failing.length === 0) {
    const nextConfig: ProjectDeployConfig = {
      ...join.config,
      go_live: { ...join.config.go_live, completed_at: new Date().toISOString() },
    };
    await writeYamlAtomic(handoff.inputs.project_config_path, nextConfig, projectDeploySchema);
  }
  await writeDone(handoff.outputs.log_path, evidencePath, handoff.id);
  if (confirmed && failing.length > 0) {
    halt("CUSTOM_DOMAIN_HTTP_FAILED", "join go-live route checks failed on the custom domains", "validation/join-go-live", {
      failed_routes: failing.map((entry) => `${entry.url} -> ${entry.status}`).join(", "),
    });
  }
  return evidence;
};

export type PrepDependencies = {
  verifyFormDelivery?: VerifyFormDelivery;
  // A capture seam beside verifyFormDelivery: join prep compares live and
  // candidate dists through captureSite, which drives a real browser. Tests
  // inject a browser-free dist reader here; production callers leave it
  // unset and the real browser capture runs.
  captureSite?: (distDir: string) => Promise<SiteCapture>;
};

export const runPrep = async (handoffPath: string, dependencies: PrepDependencies = {}): Promise<PrepEvidence | JoinPrepEvidence> => {
  const runId = deployRunId("prep");
  const handoff = await requirePrepHandoff(handoffPath);
  try {
    const offerSlug = offerSlugOf(handoff.inputs);
    const join = offerSlug === undefined
      ? null
      : await joinContextFor(handoff.inputs.project_config_path, path.dirname(handoff.outputs.log_path), handoff.inputs.dry_run === true);
    if (deployModeFor(join?.config ?? null, join?.hubCheck ?? null) === "join" && join !== null && offerSlug !== undefined) {
      return await runJoinPrep(runId, handoff, offerSlug, join, dependencies);
    }
    const registryPath = joinRegistryPath(handoff.inputs.project_config_path);
    const registry = await readRegistry(registryPath);
    const registryAccount = registry.accounts.find((account) => account.label === handoff.inputs.account_label)
      ?? halt("INVALID_CONFIG", "account_label not found in deploy registry", "validation/preflight", {
        account_label: handoff.inputs.account_label,
        registry_path: registryPath,
      });
    const workersDevUrl = handoff.inputs.workers_dev_url;
    const observedHost = URL.canParse(workersDevUrl) ? new URL(workersDevUrl).host : "";
    const expectedHost = `${handoff.inputs.worker_name}.${registryAccount.workers_dev_subdomain}.workers.dev`;
    if (observedHost !== expectedHost) {
      halt("INVALID_CONFIG", `workers_dev_url host ${observedHost || "<unparseable>"} does not match ${expectedHost}`, "validation/preflight", {
        workers_dev_url: workersDevUrl,
        observed_host: observedHost,
        expected_host: expectedHost,
        registry_path: registryPath,
      });
    }
    const emdash = handoff.inputs.runtime === "emdash";
    const distScan = emdash
      ? null
      : await detectAllNoindexDist(
        path.join(handoff.inputs.project_root, assetsDirectoryFor({
          output_dir: handoff.inputs.output_dir,
          repo_subdirectory: normalizeRepoSubdirectory(handoff.inputs.repo_subdirectory),
        })),
        "validation/preflight",
      );
    const allNoindex = distScan?.allNoindex === true;
    if (emdash) {
      assertEmdashWorkerEntry(handoff.inputs.project_root);
    } else if (!allNoindex) {
      assertSitemapFinalizerPair(handoff);
    }
    await assertAstroBuildScript(handoff);
    const uploadsDeclared = await readUploadDeclaration(handoff);
    const preserved = await readProjectDeployOwnedProjection(handoff.inputs.project_config_path);
    assertUploadScope({ runtime: emdash ? "emdash" : "static", uploadsDeclared, bucketName: preserved.uploads?.bucket_name ?? null });
    if (!emdash && preserved.uploads !== undefined && !uploadsDeclared) {
      halt("UPLOAD_DECLARATION_MISSING", `recorded worker.uploads bucket ${preserved.uploads.bucket_name} has no file_upload_field declaration: the field was removed, or forms.yaml is missing or stale; clear worker.uploads in the project deploy config to confirm removal`, "validation/preflight", {
        bucket_name: preserved.uploads.bucket_name,
        causes: "field_removed,forms_missing_or_stale",
      });
    }
    if (handoff.inputs.dist_root !== undefined && !emdash) {
      const distRoot = handoff.inputs.dist_root;
      const publicDir = path.join(handoff.inputs.project_root, "public");
      const distHeadersPath = path.join(distRoot, "_headers");
      const publicHeadersPath = path.join(publicDir, "_headers");
      const context = { dist_root: distRoot, public_headers: publicHeadersPath };
      const builtHeaders = await loadBuiltHeaders(distRoot);
      const publicHeaders = await loadBuiltHeaders(publicDir);
      if (builtHeaders === null) {
        halt("HEADERS_STALE", `no _headers in the build output at ${distHeadersPath} to compare with ${publicHeadersPath}`, "prep/emit-deploy-config", context);
      }
      if (publicHeaders === null) {
        halt("HEADERS_STALE", `${publicHeadersPath} is missing: publish the build _headers as public/_headers before prep`, "prep/emit-deploy-config", context);
      }
      if (!builtHeaders.equals(publicHeaders)) {
        halt("HEADERS_STALE", `${publicHeadersPath} differs from ${distHeadersPath}: publish the build _headers as public/_headers before prep`, "prep/emit-deploy-config", context);
      }
    }
    const { config: projectConfig, zoneIdReplaced } = await projectConfigFromPrep(handoff, preserved, allNoindex || emdash, uploadsDeclared);
    let wranglerConfigPath: string | undefined;
    let forbiddenKeys: string[] = [];
    if (emdash) {
      assertValidSchema(projectDeploySchema, projectConfig, handoff.inputs.project_config_path);
    } else {
      await installReviewWrapper(handoff.inputs.project_root);
      if (projectHasUploads(projectConfig)) await installUploadKit(handoff.inputs.project_root, "prep/emit-deploy-config");
      const wranglerConfig = wranglerConfigFromProject(projectConfig);
      assertValidSchema(projectDeploySchema, projectConfig, handoff.inputs.project_config_path);
      forbiddenKeys = forbiddenRoutingKeys(wranglerConfig);
      wranglerConfigPath = path.join(handoff.inputs.project_root, WRANGLER_CONFIG_NAME);
      await writeFile(wranglerConfigPath, `${JSON.stringify(wranglerConfig, null, 2)}\n`);
    }
    await writeYamlAtomic(handoff.inputs.project_config_path, projectConfig, projectDeploySchema);
    const evidence: PrepEvidence = {
      _schema_version: "3.0.0",
      _deploy_run_id: runId,
      deploy_action: "prep",
      dry_run: handoff.inputs.dry_run === true,
      ...(wranglerConfigPath === undefined ? {} : { wrangler_config_path: wranglerConfigPath }),
      project_config_path: handoff.inputs.project_config_path,
      worker_name: projectConfig.worker.name,
      forbidden_routing_keys_present: forbiddenKeys,
      ...(zoneIdReplaced === undefined ? {} : { zone_id_replaced: zoneIdReplaced }),
      ...(distScan === null ? {} : { dist_scan: { status: distScan.status, page_count: distScan.pageCount } }),
      ...(allNoindex && distScan !== null ? { sitemap_skip: { reason: "all_noindex" as const, page_count: distScan.pageCount } } : {}),
      iso_timestamp: new Date().toISOString(),
    };
    const evidencePath = path.join(path.dirname(handoff.outputs.log_path), PREP_EVIDENCE_NAME);
    await writeJsonAtomic(evidencePath, evidence, deployLogSchema);
    await writeDone(handoff.outputs.log_path, evidencePath, handoff.id);
    return evidence;
  } catch (error) {
    if (error instanceof DeployHalt) await writeFailure(handoff.outputs.log_path, handoff.id, runId, error);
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
    ...(projectHasUploads(config) ? uploadInstalledFiles(handoff.inputs.project_root) : []),
    ...handoff.inputs.affected_files,
  ];
  const commitSha = await (dependencies.commitExactFiles ?? commitExactFiles)({
    project_root: handoff.inputs.project_root,
    files: exactFiles,
    message: "chore(deploy): refresh Lens site review",
    dry_run: dryRun,
  });
  if (projectHasUploads(config)) {
    await assertUploadKitHeadBytes(handoff.inputs.project_root, "validation/upload-kit");
  }
  if (!dryRun) await assertMediaKitHeadBytes(handoff.inputs.project_root, "validation/media-kit");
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
    const dryRun = handoff.inputs.dry_run === true;
    if (!dryRun && (config.worker.runtime ?? "static") === "static") {
      await runFormDeliveryGate(config.worker, handoff.inputs.project_root, dryRun, dependencies.verifyFormDelivery, "phases/review-deploy");
    }
    const registry = await readRegistry(handoff.inputs.registry_path);
    const account = resolveAccount(registry, config);
    const remote = await (dependencies.resolveTransportRemote ?? resolveTransportRemote)({
      account,
      owner: config.repo.owner,
      name: config.repo.name,
      project_root: handoff.inputs.project_root,
      production_branch: config.worker.production_branch,
    });
    const wrapperPath = reviewWrapperPath(handoff.inputs.project_root);
    await assertReviewWrapperMatchesKit(wrapperPath);
    if (projectHasUploads(config)) {
      await assertUploadKitWorkingBytes(handoff.inputs.project_root, "validation/upload-kit");
    }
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
    const buildUuid = await client.triggerBuild(productionTriggerUuid, config.worker.production_branch, commitSha);
    const buildStatus = await pollBuild(client, buildUuid, config.worker.build_poll_budget_seconds ?? defaultBuildPollBudgetSeconds);
    if (buildStatus !== "success") {
      halt("BUILD_POLL_FAILED", "review Workers Build reached a non-success terminal state", "validation/build-poll", {
        build_uuid: buildUuid,
        status: buildStatus,
      });
    }
    await assertBuildCommit(client, buildUuid, commitSha, dryRun);
    const affectedFiles = [
      ...reviewInstalledFiles(handoff.inputs.project_root),
      ...handoff.inputs.affected_files,
    ];
    const media: MediaCheckEvidence = dryRun
      ? { status: "not-checked", reason: "dry_run" }
      : await (dependencies.checkMediaRange ?? checkMediaRange)(
        handoff.inputs.project_root,
        commitSha,
        config.worker.workers_dev_url,
        "validation/media-range",
        fetch,
      );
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
      media,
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
    await writeDone(handoff.outputs.log_path, evidencePath, handoff.id);
    return evidence;
  } catch (error) {
    if (error instanceof DeployHalt) await writeFailure(handoff.outputs.log_path, handoff.id, runId, error);
    throw error;
  }
};

export type BringUpDependencies = {
  accessHeaders?: Record<string, string>;
  createCfRestClient?: (account: ResolvedCloudflareAccount, dryRun: boolean) => CfRestClient;
  commitExactFiles?: typeof commitExactFiles;
  pushProductionBranch?: typeof pushProductionBranch;
  resolveTransportRemote?: typeof resolveTransportRemote;
  verifyRemoteProductionCommit?: typeof verifyRemoteProductionCommit;
  checkMediaRange?: typeof checkMediaRange;
  fetch?: typeof globalThis.fetch;
  verifyFormDelivery?: VerifyFormDelivery;
};

const EMDASH_CRON = "* * * * *";
export const EMDASH_LIVENESS_TIMEOUT_MS = 120000;
export const EMDASH_LIVENESS_ATTEMPTS = 2;
const EMDASH_SITE_URL_POLL_BUDGET_MS = 180000;
const EMDASH_SITE_URL_POLL_INTERVAL_MS = 10000;

const emdashWorker = (config: ProjectDeployConfig): EmdashConfig =>
  config.worker.emdash ?? halt(
    "INVALID_CONFIG",
    "worker.runtime is emdash but the project deploy config has no worker.emdash block",
    "validation/preflight",
    { config_path_hint: "worker.emdash" },
  );

const runAllocationCommand = async (wrangler: WranglerRunner, args: string[], surface: string): Promise<void> => {
  try {
    await wrangler.text(args, "bring_up/allocation", "EMDASH_RESOURCE_CREATE_FAILED");
  } catch (error) {
    translateAllocationFailure(error, surface);
  }
};

const allocateEmdashResources = async (
  client: CfRestClient,
  wrangler: WranglerRunner,
  emdash: EmdashConfig,
  dryRun: boolean,
): Promise<{ resources: EmdashResources; d1_location: EmdashLocationHint | null }> => {
  const persisted = emdash.resources ?? {};
  let d1Location: EmdashLocationHint | null = null;

  const listedD1 = await client.listD1Databases();
  const persistedD1 = persisted.d1_database_id;
  let d1DatabaseId = persistedD1 !== undefined && listedD1.some((entry) => entry.uuid === persistedD1)
    ? persistedD1
    : undefined;
  if (d1DatabaseId === undefined) {
    if (dryRun && persistedD1 !== undefined) {
      d1DatabaseId = persistedD1;
    } else {
      if (!listedD1.some((entry) => entry.name === emdash.d1_database_name)) {
        const location = emdash.location ?? halt(
          "INVALID_CONFIG",
          "creating a new emdash d1 database requires a location hint",
          "bring_up/allocation",
          { config_path_hint: "worker.emdash.location" },
        );
        d1Location = location;
        await runAllocationCommand(wrangler, ["d1", "create", emdash.d1_database_name, "--location", location], "d1");
      }
      d1DatabaseId = (await client.listD1Databases())
        .find((entry) => entry.name === emdash.d1_database_name)?.uuid
        ?? (dryRun ? `dry-run-d1-${emdash.d1_database_name}` : undefined);
      if (d1DatabaseId === undefined) {
        halt("EMDASH_RESOURCE_CREATE_FAILED", "d1 database was not found after create", "bring_up/allocation", { surface: "d1" });
      }
    }
  }

  const listedKv = await client.listKvNamespaces();
  const persistedKv = persisted.session_kv_id;
  let sessionKvId = persistedKv !== undefined && listedKv.some((entry) => entry.id === persistedKv)
    ? persistedKv
    : undefined;
  if (sessionKvId === undefined) {
    if (dryRun && persistedKv !== undefined) {
      sessionKvId = persistedKv;
    } else {
      if (!listedKv.some((entry) => entry.title === emdash.session_kv_title)) {
        await runAllocationCommand(wrangler, ["kv", "namespace", "create", emdash.session_kv_title], "kv");
      }
      sessionKvId = (await client.listKvNamespaces())
        .find((entry) => entry.title === emdash.session_kv_title)?.id
        ?? (dryRun ? `dry-run-kv-${emdash.session_kv_title}` : undefined);
      if (sessionKvId === undefined) {
        halt("EMDASH_RESOURCE_CREATE_FAILED", "kv namespace was not found after create", "bring_up/allocation", { surface: "kv" });
      }
    }
  }

  let r2Buckets = await client.listR2Buckets();
  if (!r2Buckets.some((bucket) => bucket.name === emdash.media_bucket_name)) {
    await runAllocationCommand(wrangler, ["r2", "bucket", "create", emdash.media_bucket_name], "r2");
    r2Buckets = await client.listR2Buckets();
  }
  if (!dryRun && !r2Buckets.some((bucket) => bucket.name === emdash.media_bucket_name)) {
    halt("EMDASH_RESOURCE_CREATE_FAILED", "r2 bucket was not found after create", "bring_up/allocation", { surface: "r2" });
  }

  return { resources: { d1_database_id: d1DatabaseId, session_kv_id: sessionKvId }, d1_location: d1Location };
};

const persistEmdashResources = async (
  configPath: string,
  config: ProjectDeployConfig,
  emdash: EmdashConfig,
  resources: EmdashResources,
): Promise<ProjectDeployConfig> => {
  const nextConfig: ProjectDeployConfig = {
    ...config,
    worker: { ...config.worker, emdash: { ...emdash, resources } },
  };
  await writeYamlAtomic(configPath, nextConfig, projectDeploySchema);
  return nextConfig;
};

export const buildEmdashProject = async (
  projectRoot: string,
  buildCommand: string,
  envOverrides: Record<string, string | undefined> = {},
): Promise<{ stderr: string }> => {
  const [tool, script] = buildCommandParts(buildCommand);
  const proc = Bun.spawn({ cmd: [tool, "run", script], cwd: projectRoot, env: { ...process.env, ...envOverrides }, stdout: "pipe", stderr: "pipe" });
  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  const requireIsNotDefined: boolean = stderr.includes("require is not defined") || stdout.includes("require is not defined");
  if (exitCode !== 0) {
    halt("EMDASH_BUILD_FAILED", `project build failed with exit code ${exitCode}: ${redact(stderr.length > 0 ? stderr : stdout)}`, "bring_up/build", { exit_code: exitCode, require_is_not_defined: requireIsNotDefined });
  }
  return { stderr };
};

const assertEmdashBundleSize = async (wrangler: WranglerRunner, projectRoot: string): Promise<void> => {
  const outdir = await mkdtemp(path.join(os.tmpdir(), "emdash-dry-run-"));
  try {
    const stdout = await wrangler.text(["deploy", "--dry-run", "--outdir", outdir], "validation/emdash-preflight", "EMDASH_BUILD_FAILED");
    const size = parseDryRunGzipSize(stdout);
    if (!size.withinCap) {
      halt("EMDASH_BUILD_FAILED", `worker bundle gzip size ${size.gzipKib} KiB exceeds the 10 MiB cap`, "validation/emdash-preflight", { gzip_kib: size.gzipKib });
    }
  } finally {
    await rm(outdir, { recursive: true, force: true });
  }
};

// The Builds API exposes no trigger list or read, only delete. The audit deletes
// the persisted preview trigger and trusts the resolved production trigger,
// whose pipeline is proven by the successful first build below. EmDash creates
// no preview trigger, so nothing is persisted there.
const auditEmdashTriggers = async (
  client: CfRestClient,
  config: ProjectDeployConfig,
): Promise<boolean> => {
  const previewTriggerUuid = config.builds.preview_trigger_uuid;
  if (previewTriggerUuid !== undefined) await client.deleteBuildTrigger(previewTriggerUuid);
  return previewTriggerUuid !== undefined;
};

const assertEmdashTriggerVars = async (
  client: CfRestClient,
  productionTriggerUuid: string,
  siteUrl: string,
  bunVersion: string,
  declared?: Record<string, string>,
): Promise<void> => {
  const expected: Record<string, string> = { SITE: siteUrl, BUN_VERSION: bunVersion };
  // Rate-limit and quota halts escape the client's failureCode mapping; the
  // emdash rollback gate keys on BUILDS_TRIGGER_FAILED, so re-classify them here.
  let readBack: Awaited<ReturnType<typeof client.setTriggerBuildVariableEntries>>;
  try {
    readBack = await client.setTriggerBuildVariableEntries(productionTriggerUuid, {
      SITE: { value: siteUrl, is_secret: false },
      BUN_VERSION: { value: bunVersion, is_secret: false },
      ...Object.fromEntries(Object.entries(declared ?? {}).map(([key, value]) => [key, { value, is_secret: true }])),
    });
  } catch (error) {
    if (
      error instanceof DeployHalt &&
      (error.code === "CF_API_RATE_LIMIT_EXCEEDED" || error.code === "CF_ACCOUNT_QUOTA_EXHAUSTED")
    ) {
      return halt("BUILDS_TRIGGER_FAILED", error.message, "connectors/builds-wiring", error.context);
    }
    throw error;
  }
  for (const [key, value] of Object.entries(expected)) {
    if (readBack[key]?.value !== value) {
      halt("BUILDS_TRIGGER_FAILED", `production trigger env var ${key} did not read back the deployed value`, "connectors/builds-wiring", { env_var: key });
    }
  }
};

// Declared build_env values read exactly once per run, before any Cloudflare
// mutation, so a missing secret halts ahead of the wrangler deploy and trigger
// wiring rather than mid-attach. Callers gate the read on the mutating paths:
// dry-run and unconfirmed go-live never reach this helper.
const readBuildEnvValues = (names: string[] | undefined): Record<string, string> =>
  Object.fromEntries(
    (names ?? []).map((name) => {
      const read = readSecret(name);
      return [
        name,
        read.ok ? read.value : halt("MISSING_ENV", name, "validation/preflight", { env_var: name }),
      ] as [string, string];
    }),
  );

const proveEmdashEmailBinding = async (client: CfRestClient, workerName: string): Promise<void> => {
  const hasEmail = async (): Promise<boolean> =>
    (await client.workerSettings(workerName)).bindings.some(
      (binding) => binding.type === "send_email" && binding.name === "EMAIL",
    );
  if (await hasEmail()) return;
  await Bun.sleep(15000);
  if (!(await hasEmail())) {
    halt("EMDASH_ENTRY_PROOF_FAILED", "deployed worker settings do not declare the send_email binding EMAIL", "validation/emdash-entry-proof", {
      binding: "EMAIL",
    });
  }
};

const assertEmdashSetupReachable = async (
  siteUrl: string,
  headers: Record<string, string> | undefined,
  fetchImpl: typeof globalThis.fetch,
): Promise<void> => {
  const url = new URL("/_emdash/admin/setup", siteUrl).toString();
  let response: Response | null = null;
  let lastError: string | null = null;
  // A freshly deployed worker can outlast one request window; transport errors
  // retry with the same wait as proveEmdashEmailBinding. A completed response is
  // judged immediately so redirects and denials stay fail-closed.
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      response = await fetchImpl(url, { redirect: "manual", headers, signal: AbortSignal.timeout(30000) });
      lastError = null;
      break;
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
      if (attempt < 2) await Bun.sleep(15000);
    }
  }
  if (response === null) {
    halt("EMDASH_ENTRY_PROOF_FAILED", `setup page request failed: ${lastError ?? "fetch rejected"}`, "validation/emdash-entry-proof", { url });
  }
  if (response.status !== 200) {
    halt("EMDASH_ENTRY_PROOF_FAILED", `setup page returned HTTP ${response.status}`, "validation/emdash-entry-proof", {
      url,
      status_code: response.status,
    });
  }
  assertNoSiteUrlRefusal(await response.text());
};

type EmdashBringUpContext = {
  runId: string;
  handoff: BringUpHandoff;
  config: ProjectDeployConfig;
  registry: DeployAccountsRegistry;
  account: ResolvedCloudflareAccount;
  dryRun: boolean;
  wranglerVersion: string;
  deps: BringUpDependencies;
  recovery: RecoveryResources;
  buildEnvValues: Record<string, string>;
};

const runEmdashBringUp = async (context: EmdashBringUpContext): Promise<BringUpEvidence> => {
  assertUploadScope({ runtime: "emdash", uploadsDeclared: false, bucketName: context.config.worker.uploads?.bucket_name ?? null });
  const { runId, handoff, registry, account, dryRun, wranglerVersion, deps, recovery } = context;
  const projectRoot = handoff.inputs.project_root;
  let config = context.config;
  const emdash = emdashWorker(config);
  const client = (deps.createCfRestClient ?? createCfRestClient)(account, dryRun);
  const emdashAccount = dryRun ? null : resolveEmdashAccount(registry, config);
  const preflight: EmdashPreflightEvidence | null = emdashAccount === null
    ? null
    : await runEmdashPreflight(client, emdashAccount, projectRoot);
  const workerTag = dryRun ? "dry-run-worker-tag" : workerTagFor(await client.listWorkerScripts(), config.worker.name);
  recovery.worker_tag = workerTag;
  const wrangler = createWranglerRunner(account, dryRun, projectRoot);
  const allocation = await allocateEmdashResources(client, wrangler, emdash, dryRun);
  const { resources } = allocation;
  config = await persistEmdashResources(handoff.inputs.project_config_path, config, emdash, { ...resources, worker_tag: workerTag });
  const wranglerConfig = renderEmdashWranglerConfig({
    name: config.worker.name,
    compatibilityDate: config.worker.compatibility_date,
    d1Name: emdash.d1_database_name,
    d1Id: resources.d1_database_id!,
    mediaBucket: emdash.media_bucket_name,
    kvId: resources.session_kv_id!,
    placement: emdash.placement,
    siteUrl: emdash.site_url,
    crons: [EMDASH_CRON],
    workersDev: true,
    routes: [],
  });
  await writeFile(path.join(projectRoot, WRANGLER_CONFIG_NAME), `${JSON.stringify(wranglerConfig, null, 2)}\n`);
  let entryProof: EmdashEntryProof | null = null;
  if (!dryRun) {
    await buildEmdashProject(projectRoot, config.worker.build_command, { SITE: emdash.site_url });
    entryProof = await assertEmdashDeployedConfig(projectRoot, EMDASH_REQUIRED_BINDINGS);
    await assertEmdashBundleSize(wrangler, projectRoot);
  }
  await wrangler.text(["deploy"], "connectors/worker-establish", "WRANGLER_DEPLOY_FAILED");
  if (emdashAccount !== null) {
    for (const secretName of emdashAccount.workerSecretEnvs) {
      await wrangler.secretPut(secretName, secretName);
    }
  }
  const remote: TransportRemote = dryRun
    ? { mode: "configured", name: "origin" }
    : await (deps.resolveTransportRemote ?? resolveTransportRemote)({
      account,
      owner: config.repo.owner,
      name: config.repo.name,
      project_root: projectRoot,
      production_branch: config.worker.production_branch,
    });
  const configCommitSha = await (deps.commitExactFiles ?? commitExactFiles)({
    project_root: projectRoot,
    files: [WRANGLER_CONFIG_NAME],
    message: "chore(deploy): emdash worker config",
    dry_run: dryRun,
  });
  await (deps.pushProductionBranch ?? pushProductionBranch)({
    project_root: projectRoot,
    production_branch: config.worker.production_branch,
    remote,
    dry_run: dryRun,
  });
  await (deps.verifyRemoteProductionCommit ?? verifyRemoteProductionCommit)({
    project_root: projectRoot,
    production_branch: config.worker.production_branch,
    remote,
    expected_commit: configCommitSha,
    dry_run: dryRun,
  });
  if (!dryRun) await assertEmdashSetupReachable(emdash.site_url, deps.accessHeaders, deps.fetch ?? fetch);
  const repoConnectionUuid = config.builds.repo_connection_uuid ?? await client.connectRepository(config);
  recovery.repo_connection_uuid = repoConnectionUuid;
  if (config.builds.repo_connection_uuid !== repoConnectionUuid) {
    config = await persistBuildResource(handoff.inputs.project_config_path, config, "repo_connection_uuid", repoConnectionUuid);
  }
  const buildTokenUuid = await firstBuildToken(client, account.resolved_build_token_uuid ?? config.builds.build_token_uuid ?? null);
  recovery.build_token_uuid = buildTokenUuid;
  if (config.builds.build_token_uuid !== buildTokenUuid) {
    config = await persistBuildResource(handoff.inputs.project_config_path, config, "build_token_uuid", buildTokenUuid);
  }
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
  if (config.builds.production_trigger_uuid !== productionTriggerUuid) {
    config = await persistBuildResource(handoff.inputs.project_config_path, config, "production_trigger_uuid", productionTriggerUuid);
  }
  let previewTriggerRemoved = false;
  if (!dryRun) {
    previewTriggerRemoved = await auditEmdashTriggers(client, config);
    if (preflight !== null) preflight.trigger_count = 1;
    await assertEmdashTriggerVars(client, productionTriggerUuid, emdash.site_url, emdash.bun_version, context.buildEnvValues);
  }
  const firstBuildUuid = await client.triggerBuild(productionTriggerUuid, config.worker.production_branch, configCommitSha);
  recovery.first_build_uuid = firstBuildUuid;
  const firstBuildStatus = await pollBuild(client, firstBuildUuid, config.worker.build_poll_budget_seconds ?? defaultBuildPollBudgetSeconds);
  if (firstBuildStatus !== "success") {
    halt("EMDASH_BUILD_FAILED", "first Workers Build reached a non-success terminal state", "validation/build-poll", {
      build_uuid: firstBuildUuid,
      status: firstBuildStatus,
    });
  }
  await assertBuildCommit(client, firstBuildUuid, configCommitSha, dryRun);
  if (!dryRun) await proveEmdashEmailBinding(client, config.worker.name);
  const livenessCheck = { skipped: true as const, reason: "emdash_launch_post_import" };
  const observedAt = new Date().toISOString();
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
    first_build_uuid: firstBuildUuid,
    first_build_status: firstBuildStatus,
    emdash_resources: { d1_database_id: resources.d1_database_id, session_kv_id: resources.session_kv_id },
    ...(emdashAccount === null ? {} : { emdash_secret_names: emdashAccount.workerSecretEnvs }),
    emdash_bun_version: emdash.bun_version,
    emdash_d1_location: allocation.d1_location,
    ...(previewTriggerRemoved ? { preview_trigger_removed: true } : {}),
    ...(entryProof === null ? {} : { emdash_entry_proof: entryProof }),
    ...(preflight === null ? {} : { emdash_preflight: preflight }),
    workers_dev_url: config.worker.workers_dev_url,
    liveness_check: livenessCheck,
    sitemap_verification: { skipped: true, reason: "emdash_profile" },
    wrangler_invocations: wrangler.invocations,
    media: { status: "not-checked", reason: "emdash_runtime" },
    iso_timestamp: observedAt,
  };
  const evidencePath = path.join(path.dirname(handoff.outputs.log_path), BRING_UP_EVIDENCE_NAME);
  await writeJsonAtomic(evidencePath, evidence, deployLogSchema);
  await writeDone(handoff.outputs.log_path, evidencePath, handoff.id);
  return evidence;
};

export const runBringUp = async (
  handoffPath: string,
  deps: BringUpDependencies = {},
): Promise<BringUpEvidence | JoinBringUpEvidence> => {
  const runId = deployRunId("bring-up");
  const handoff = await requireBringUpHandoff(handoffPath);
  const recovery: RecoveryResources = { readback_status: "not_attempted_recorded_state_primary" };
  try {
    const offerSlug = offerSlugOf(handoff.inputs);
    if (handoff.inputs.join_stage !== undefined && offerSlug === undefined) {
      halt("INVALID_HANDOFF", "join_stage requires offer_slug", "phases/bring-up", {});
    }
    const join = offerSlug === undefined
      ? null
      : await joinContextFor(handoff.inputs.project_config_path, path.dirname(handoff.outputs.log_path), handoff.inputs.dry_run === true, handoff.inputs.join_stage);
    if (deployModeFor(join?.config ?? null, join?.hubCheck ?? null) === "join" && join !== null && offerSlug !== undefined) {
      return await runJoinBringUp(runId, handoff, offerSlug, join);
    }
    let config = await readProjectConfig(handoff.inputs.project_config_path);
    const registry = await readRegistry(handoff.inputs.registry_path);
    const account = resolveAccount(registry, config);
    const dryRun = handoff.inputs.dry_run === true;
    const buildEnvValues = dryRun ? {} : readBuildEnvValues(config.worker.build_env);
    const runtime = config.worker.runtime ?? "static";
    const wranglerVersion = await requiredWranglerVersion(runtime);
    if (runtime === "emdash") {
      return await runEmdashBringUp({ runId, handoff, config, registry, account, dryRun, wranglerVersion, deps, recovery, buildEnvValues });
    }
    if (!dryRun) {
      await runFormDeliveryGate(config.worker, handoff.inputs.project_root, dryRun, deps.verifyFormDelivery, "phases/bring-up");
    }
    if (!dryRun) await assertWranglerVersion(wranglerVersion, handoff.inputs.project_root);
    if (projectHasUploads(config)) {
      await assertUploadKitWorkingBytes(handoff.inputs.project_root, "validation/upload-kit");
      await assertUploadKitHeadBytes(handoff.inputs.project_root, "validation/upload-kit");
    } else {
      await assertMediaKitWorkingBytes(handoff.inputs.project_root, "validation/media-kit");
      if (!dryRun) await assertMediaKitHeadBytes(handoff.inputs.project_root, "validation/media-kit");
    }
    const sourceProof: BringUpSourceProof | null = dryRun
      ? null
      : await proveBringUpSource(account, config, handoff.inputs.project_root, deps);
    const wrangler = createWranglerRunner(account, dryRun, handoff.inputs.project_root);
    const client = (deps.createCfRestClient ?? createCfRestClient)(account, dryRun);
    if (projectHasUploads(config)) {
      const bucketName = config.worker.uploads!.bucket_name;
      if (!(await client.listR2Buckets()).some((bucket) => bucket.name === bucketName)) {
        await wrangler.text(["r2", "bucket", "create", bucketName], "r2/bucket", "UPLOAD_BUCKET_SETUP_FAILED");
      }
      const retentionDays = uploadKitSettings.retentionDays;
      const ruleName = `expire-${retentionDays}d`;
      await ensureR2Rule(
        wrangler,
        "lifecycle",
        bucketName,
        [ruleName, "--expire-days", String(retentionDays), "--force"],
        parseLifecycleRules,
        { name: ruleName, prefix: "(all prefixes)", days: retentionDays },
        "UPLOAD_BUCKET_SETUP_FAILED",
        !dryRun,
      );
    }
    await wrangler.text(["deploy", "--config", path.join(handoff.inputs.project_root, WRANGLER_CONFIG_NAME)], "connectors/worker-establish", "WRANGLER_DEPLOY_FAILED");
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
    await client.setTriggerBuildEnvironment(productionTriggerUuid, `https://${config.worker.canonical_host}`, buildEnvValues);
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
    if (Object.keys(buildEnvValues).length > 0) {
      await client.setTriggerBuildVariableEntries(
        previewTriggerUuid,
        Object.fromEntries(Object.entries(buildEnvValues).map(([key, value]) => [key, { value, is_secret: true }])),
      );
    }
    if (config.builds.provisioned !== true) {
      config = await persistProvisionedBuilds(handoff.inputs.project_config_path, config, {
        repo_connection_uuid: repoConnectionUuid,
        production_trigger_uuid: productionTriggerUuid,
        preview_trigger_uuid: previewTriggerUuid,
        build_token_uuid: buildTokenUuid,
      });
    }
    const pinnedCommit = sourceProof?.commit_sha ?? "dry-run";
    const firstBuildUuid = await client.triggerBuild(productionTriggerUuid, config.worker.production_branch, pinnedCommit);
    recovery.first_build_uuid = firstBuildUuid;
    const firstBuildStatus = await pollBuild(client, firstBuildUuid, config.worker.build_poll_budget_seconds ?? defaultBuildPollBudgetSeconds);
    if (firstBuildStatus !== "success") halt("BUILD_POLL_FAILED", "first Workers Build reached a non-success terminal state", "validation/build-poll", { build_uuid: firstBuildUuid, status: firstBuildStatus });
    await assertBuildCommit(client, firstBuildUuid, pinnedCommit, dryRun);
    if (!dryRun && sourceProof !== null) {
      config = await persistLiveCommit(handoff.inputs.project_config_path, config, sourceProof.commit_sha, new Date().toISOString());
    }
    const livenessCheck = dryRun ? { skipped: true as const, reason: "dry_run" } : await checkLiveness(config.worker.workers_dev_url, config.worker.liveness_routes ?? ["/"], "validation/workers-dev-liveness");
    const distScanDir = path.join(handoff.inputs.project_root, assetsDirectoryFor(config.worker));
    const distScan = dryRun ? null : await detectAllNoindexDist(distScanDir, "validation/sitemap-host");
    if (distScan?.status === "missing") {
      halt("BUILD_OUTPUT_MISSING", "required build output folder is missing", "validation/sitemap-host", { path: distScanDir });
    }
    const sitemapVerification = distScan === null
      ? { skipped: true as const, reason: "dry_run" }
      : distScan.allNoindex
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
      ...(sourceProof === null ? {} : sourceProof),
      repo_connection_uuid: repoConnectionUuid,
      production_trigger_uuid: productionTriggerUuid,
      preview_trigger_uuid: previewTriggerUuid,
      first_build_uuid: firstBuildUuid,
      first_build_status: firstBuildStatus,
      workers_dev_url: config.worker.workers_dev_url,
      liveness_check: livenessCheck,
      sitemap_verification: sitemapVerification,
      ...(distScan === null ? {} : { dist_scan: { status: distScan.status, page_count: distScan.pageCount } }),
      wrangler_invocations: wrangler.invocations,
      media: dryRun
        ? { status: "not-checked", reason: "dry_run" }
        : await (deps.checkMediaRange ?? checkMediaRange)(
          handoff.inputs.project_root,
          sourceProof!.commit_sha,
          config.worker.workers_dev_url,
          "validation/media-range",
          fetch,
        ),
      iso_timestamp: livenessObservedAt,
    };
    const evidencePath = path.join(path.dirname(handoff.outputs.log_path), BRING_UP_EVIDENCE_NAME);
    await writeJsonAtomic(evidencePath, evidence, deployLogSchema);
    await writeDone(handoff.outputs.log_path, evidencePath, handoff.id);
    return evidence;
  } catch (error) {
    if (error instanceof DeployHalt) await writeFailure(handoff.outputs.log_path, handoff.id, runId, error, undefined, recovery);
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
  const reviewOffHalt = (member: string, observedValue: unknown): never =>
    halt("REVIEW_MODE_ACTIVE", "static review-off config lost or changed a media worker field", "validation/review-off", {
      review_mode_active: true,
      member,
      observed_value: observedValue === undefined ? null : JSON.stringify(observedValue),
    });
  if (candidate.main !== "media-worker.mjs") reviewOffHalt("main", candidate.main);
  if (candidate.assets.binding !== "ASSETS") reviewOffHalt("assets.binding", candidate.assets.binding);
  if (JSON.stringify(candidate.assets.run_worker_first) !== JSON.stringify(MEDIA_ROUTE_PATTERNS)) {
    reviewOffHalt("assets.run_worker_first", candidate.assets.run_worker_first);
  }
};

export const assertStaticUploadReviewOffConfig = (candidate: WranglerStaticReviewOffCandidate): void => {
  const reviewOffHalt = (member: string, observedValue: unknown): never =>
    halt("REVIEW_MODE_ACTIVE", "upload review-off config lost or changed an upload worker field", "validation/review-off", {
      review_mode_active: true,
      member,
      observed_value: observedValue === undefined ? null : JSON.stringify(observedValue),
    });
  const expectedRunWorkerFirst = [uploadKitSettings.uploadPath, uploadKitSettings.downloadPrefix + "*", ...MEDIA_ROUTE_PATTERNS];
  if (candidate.main !== UPLOAD_KIT_FILES[0]) reviewOffHalt("main", candidate.main);
  if (candidate.assets.binding !== "ASSETS") reviewOffHalt("assets.binding", candidate.assets.binding);
  if (JSON.stringify(candidate.assets.run_worker_first) !== JSON.stringify(expectedRunWorkerFirst)) {
    reviewOffHalt("assets.run_worker_first", candidate.assets.run_worker_first);
  }
  const r2Bindings = (candidate.r2_buckets ?? []).map((bucket) => bucket.binding);
  if (!r2Bindings.includes(uploadKitSettings.r2Binding)) reviewOffHalt("r2_buckets", candidate.r2_buckets ?? null);
  const ratelimitNames = (candidate.ratelimits ?? []).map((entry) => entry.name);
  const expectedRatelimits = uploadRatelimits().map((entry) => entry.name);
  if (!expectedRatelimits.every((name) => ratelimitNames.includes(name)) || ratelimitNames.length !== expectedRatelimits.length) {
    reviewOffHalt("ratelimits", candidate.ratelimits ?? null);
  }
};

const staticReviewOffConfig = (config: ProjectDeployConfig): WranglerStaticAssetsConfig => {
  const staticConfig = wranglerConfigFromProject(config);
  if (projectHasUploads(config)) {
    assertStaticUploadReviewOffConfig(staticConfig);
  } else {
    assertStaticReviewOffConfig(staticConfig);
  }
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
    files: [
      WRANGLER_CONFIG_NAME,
      ...(projectHasUploads(config) ? uploadInstalledFiles(handoff.inputs.project_root) : [...MEDIA_KIT_FILES]),
    ],
    message: "chore(deploy): disable Lens site review",
    dry_run: false,
  });
  if (projectHasUploads(config)) {
    await assertUploadKitHeadBytes(handoff.inputs.project_root, "validation/upload-kit");
  } else {
    await assertMediaKitHeadBytes(handoff.inputs.project_root, "validation/media-kit");
  }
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
  const buildUuid = await client.triggerBuild(productionTriggerUuid, config.worker.production_branch, source.commitSha);
  const buildStatus = await pollBuild(client, buildUuid, config.worker.build_poll_budget_seconds ?? defaultBuildPollBudgetSeconds);
  if (buildStatus !== "success") {
    halt("REVIEW_MODE_ACTIVE", "review-off Workers Build did not succeed", "validation/review-off", {
      review_mode_active: true,
      build_uuid: buildUuid,
      status: buildStatus,
    });
  }
  await assertBuildCommit(client, buildUuid, source.commitSha, false);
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
    static_config_proof: projectHasUploads(config)
      ? {
          main: UPLOAD_KIT_FILES[0],
          run_worker_first: [uploadKitSettings.uploadPath, uploadKitSettings.downloadPrefix + "*", ...MEDIA_ROUTE_PATTERNS],
          r2_binding: uploadKitSettings.r2Binding,
          ratelimit_bindings: uploadRatelimits().map((entry) => entry.name),
        }
      : { main: "media-worker.mjs", run_worker_first: MEDIA_ROUTE_PATTERNS },
    workers_dev_url: config.worker.workers_dev_url,
    widget_probe: widgetProbe,
    media: await (dependencies.checkMediaRange ?? checkMediaRange)(
      handoff.inputs.project_root,
      source.commitSha,
      config.worker.workers_dev_url,
      "validation/media-range",
      fetch,
    ),
    iso_timestamp: new Date().toISOString(),
  };
};

const turnReviewModeOff = async (context: ReviewOffContext): Promise<{ config: ProjectDeployConfig; commitSha?: string }> => {
  const { handoff, config, account, evidenceDir } = context;
  if (config.review?.mode !== "on") return { config };
  const remote = await (context.dependencies.resolveTransportRemote ?? resolveTransportRemote)({
    account,
    owner: config.repo.owner,
    name: config.repo.name,
    project_root: handoff.inputs.project_root,
    production_branch: config.worker.production_branch,
  });
  const staticConfig = staticReviewOffConfig(config);
  const sourceEvidence = await persistReviewOffSource({ context, staticConfig, remote });
  const commitSha = sourceEvidence.commitSha;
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
  return { config: nextConfig, commitSha };
};

const readBackEmdashSiteUrl = async (
  client: CfRestClient,
  workerName: string,
  expected: string,
  context: Record<string, string>,
): Promise<string> => {
  const deadline = Date.now() + EMDASH_SITE_URL_POLL_BUDGET_MS;
  let observed: string | undefined;
  try {
    for (;;) {
      const settings = await client.workerSettings(workerName);
      observed = settings.vars.EMDASH_SITE_URL;
      if (observed === expected) return observed;
      if (Date.now() >= deadline) {
        halt("EMDASH_SITE_URL_MISMATCH", "worker settings did not report the expected EMDASH_SITE_URL within the poll budget", "validation/emdash-site-url", {
          expected_site_url: expected,
          observed_site_url: observed ?? null,
        });
      }
      await Bun.sleep(EMDASH_SITE_URL_POLL_INTERVAL_MS);
    }
  } catch (error) {
    if (error instanceof DeployHalt) Object.assign(error.context, context);
    throw error;
  }
};

type EmdashGoLiveContext = {
  config: ProjectDeployConfig;
  handoff: GoLiveHandoff;
  account: ResolvedCloudflareAccount;
  client: CfRestClient;
  dependencies: GoLiveDependencies;
  buildEnvValues: Record<string, string>;
};

const attachEmdashGoLiveConfig = async ({
  config,
  handoff,
  account,
  client,
  dependencies,
  buildEnvValues,
}: EmdashGoLiveContext): Promise<{ siteUrl: string; commitSha: string; buildUuid: string }> => {
  const projectRoot = handoff.inputs.project_root;
  const emdash = emdashWorker(config);
  const resources = emdash.resources ?? {};
  const siteUrl = `https://${config.worker.canonical_host}`;
  const wranglerConfig = renderEmdashWranglerConfig({
    name: config.worker.name,
    compatibilityDate: config.worker.compatibility_date,
    d1Name: emdash.d1_database_name,
    d1Id: resources.d1_database_id ?? halt("INVALID_CONFIG", "emdash go-live requires the allocated D1 database id", "validation/preflight", { member: "d1_database_id" }),
    mediaBucket: emdash.media_bucket_name,
    kvId: resources.session_kv_id ?? halt("INVALID_CONFIG", "emdash go-live requires the allocated session KV namespace id", "validation/preflight", { member: "session_kv_id" }),
    placement: emdash.placement,
    siteUrl,
    crons: [EMDASH_CRON],
    workersDev: config.worker.workers_dev_post_go_live === "keep_enabled",
    routes: config.worker.custom_domains,
  });
  await writeFile(path.join(projectRoot, WRANGLER_CONFIG_NAME), `${JSON.stringify(wranglerConfig, null, 2)}\n`);
  const remote = await (dependencies.resolveTransportRemote ?? resolveTransportRemote)({
    account,
    owner: config.repo.owner,
    name: config.repo.name,
    project_root: projectRoot,
    production_branch: config.worker.production_branch,
  });
  const commitSha = await (dependencies.commitExactFiles ?? commitExactFiles)({
    project_root: projectRoot,
    files: [WRANGLER_CONFIG_NAME],
    message: "chore(deploy): emdash worker config",
    dry_run: false,
  });
  await (dependencies.pushProductionBranch ?? pushProductionBranch)({
    project_root: projectRoot,
    production_branch: config.worker.production_branch,
    remote,
    dry_run: false,
  });
  await (dependencies.verifyRemoteProductionCommit ?? verifyRemoteProductionCommit)({
    project_root: projectRoot,
    production_branch: config.worker.production_branch,
    remote,
    expected_commit: commitSha,
    dry_run: false,
  });
  try {
    const productionTriggerUuid = config.builds.production_trigger_uuid
      ?? halt("BUILDS_TRIGGER_FAILED", "emdash go-live requires the established production build trigger", "validation/preflight");
    // The Astro site origin (sitemap, canonicals) is the build's SITE variable, so the go-live build must see the domain.
    await assertEmdashTriggerVars(client, productionTriggerUuid, siteUrl, emdash.bun_version, buildEnvValues);
    const buildUuid = await client.triggerBuild(productionTriggerUuid, config.worker.production_branch, commitSha);
    const buildStatus = await pollBuild(client, buildUuid, config.worker.build_poll_budget_seconds ?? defaultBuildPollBudgetSeconds);
    if (buildStatus !== "success") {
      halt("EMDASH_BUILD_FAILED", "emdash go-live Workers Build reached a non-success terminal state", "validation/build-poll", {
        build_uuid: buildUuid,
        status: buildStatus,
      });
    }
    await assertBuildCommit(client, buildUuid, commitSha, false);
    return { siteUrl: await readBackEmdashSiteUrl(client, config.worker.name, siteUrl, { commit_sha: commitSha, build_uuid: buildUuid }), commitSha, buildUuid };
  } catch (error) {
    if (error instanceof DeployHalt) error.context.commit_sha ??= commitSha;
    throw error;
  }
};

const PUBLISHED_BUILD_IDENTITY_FILE = ".build-published.json";

const serializeParsedCspPolicy = (policy: ReviewCspPolicy): string =>
  policy.directives.map((directive) => [directive.name, ...directive.sources].join(" ")).join("; ");

const normalizeServedCspText = (headerText: string): string | null => {
  try {
    return parsePolicyList(headerText).map(serializeParsedCspPolicy).join(", ");
  } catch (error) {
    if (error instanceof ReviewCspSyntaxError) return null;
    throw error;
  }
};

const readPublishedCspHeader = async (projectRoot: string): Promise<string> => {
  const identityPath = path.join(projectRoot, PUBLISHED_BUILD_IDENTITY_FILE);
  let parsed: unknown = null;
  try {
    parsed = JSON.parse(await readFile(identityPath, "utf8"));
  } catch {
    halt("GO_LIVE_CSP_IDENTITY_MISSING", "published build identity is absent or malformed", "validation/preflight", {
      identity_path: identityPath,
    });
  }
  const header = typeof parsed === "object" && parsed !== null && "csp" in parsed
    ? (parsed as { csp?: { header?: unknown } }).csp?.header
    : undefined;
  const normalized = typeof header === "string" ? normalizeServedCspText(header) : null;
  if (normalized === null || normalized === "") {
    halt("GO_LIVE_CSP_IDENTITY_MISSING", "published build identity carries no csp.header policy", "validation/preflight", {
      identity_path: identityPath,
    });
  }
  return normalized;
};

// The expected go-live CSP is the worker's committed policy for EmDash and the
// published build identity for static runtimes; both are pure local reads, so
// they gate at preflight before any Cloudflare client exists.
const readExpectedGoLiveCspHeader = async (config: ProjectDeployConfig, projectRoot: string): Promise<string> => {
  if ((config.worker.runtime ?? "static") !== "emdash") {
    return await readPublishedCspHeader(projectRoot);
  }
  const policyPath = "src/emdash/csp-policy.json";
  const identityMissing = (message: string): never =>
    halt("GO_LIVE_CSP_IDENTITY_MISSING", message, "validation/preflight", {
      path: policyPath,
      // The writer writes src/emdash/csp-policy.json itself when
      // src/emdash/ exists, so the remedy needs no output flags.
      remedy: `regenerate and commit ${policyPath}: bun .claude/skills/_shared/libraries/csp/scripts/write-policy.ts --project <project>`,
    });
  const result = spawnSync("git", ["show", `HEAD:./${policyPath}`], { cwd: projectRoot, maxBuffer: 64 * 1024 * 1024 });
  if (result.status !== 0) {
    identityMissing(`committed worker policy is absent: git show failed: ${result.stderr.toString("utf8").trim()}`);
  }
  let parsed: unknown = null;
  try {
    parsed = JSON.parse(result.stdout.toString("utf8"));
  } catch {
    identityMissing("committed worker policy is malformed JSON");
  }
  const header = typeof parsed === "object" && parsed !== null && "header" in parsed
    ? (parsed as { header?: unknown }).header
    : undefined;
  const normalized = typeof header === "string" ? normalizeServedCspText(header) : null;
  return normalized === null || normalized === "" ? identityMissing("committed worker policy carries no usable header") : normalized;
};

const verifyServedCsp = async (
  canonicalHost: string,
  routes: string[],
  expectedPolicy: string,
  fetchServed: (url: string) => Promise<Response>,
): Promise<Exclude<CspServedPolicyCheck, { skipped: true }>> => {
  const verdicts: Array<{
    path: string;
    url: string;
    status_code: number;
    served_policy: string | null;
    matches: boolean;
    error?: string;
  }> = [];
  for (const route of routes) {
    const url = new URL(route, `https://${canonicalHost}`).toString();
    let statusCode = 0;
    let servedPolicy: string | null = null;
    let error: string | undefined;
    try {
      const response = await fetchServed(url);
      statusCode = response.status;
      const servedHeader = response.headers.get("content-security-policy");
      servedPolicy = servedHeader === null ? null : normalizeServedCspText(servedHeader);
    } catch (caught) {
      error = caught instanceof Error ? caught.message : String(caught);
    }
    verdicts.push({
      path: route,
      url,
      status_code: statusCode,
      served_policy: servedPolicy,
      matches: servedPolicy !== null && servedPolicy === expectedPolicy,
      ...(error === undefined ? {} : { error }),
    });
  }
  return { skipped: false, expected_policy: expectedPolicy, routes: verdicts };
};

const UPLOAD_PROBE_PHASE = "connectors/upload-probe";
const UPLOAD_PROBE_HEADERS: Record<string, readonly string[]> = {
  "content-disposition": ["attachment"],
  "x-content-type-options": ["nosniff"],
  "x-robots-tag": ["noindex"],
  "cache-control": ["private", "no-store"],
};

const probeFetch = async (url: string, init: RequestInit): Promise<Response> => {
  try {
    return await fetch(url, { ...init, signal: AbortSignal.timeout(30000) });
  } catch (error) {
    halt("UPLOAD_PROBE_FAILED", `upload probe request failed: ${error instanceof Error ? error.message : String(error)}`, UPLOAD_PROBE_PHASE, { url });
  }
};

const probeUpload = async (siteOrigin: string): Promise<void> => {
  const origin = new URL(siteOrigin).origin;
  const postUrl = `${origin}${uploadKitSettings.uploadPath}`;
  const response = await probeFetch(postUrl, {
    method: "POST",
    headers: {
      "content-type": uploadKitSettings.types.dxf,
      origin,
      "x-file-name": encodeURIComponent("tamdoma-upload-probe.dxf"),
      "cf-connecting-ip": "127.0.0.1",
    },
    body: "0\nSECTION\n2\nEOF\n0\nENDSEC\n0\nEOF\n",
  });
  if (!response.ok) {
    halt("UPLOAD_PROBE_FAILED", `upload probe POST returned HTTP ${response.status}`, UPLOAD_PROBE_PHASE, { url: postUrl, status_code: response.status });
  }
  const body = await response.json().catch(() => null);
  const downloadUrl =
    typeof body === "object" && body !== null && "url" in body && typeof body.url === "string" ? body.url : null;
  const expectedPrefix = `${origin}${uploadKitSettings.downloadPrefix}`;
  if (downloadUrl === null || !downloadUrl.startsWith(expectedPrefix)) {
    halt("UPLOAD_PROBE_FAILED", "upload probe POST reply did not carry a download url under the download prefix", UPLOAD_PROBE_PHASE, { url: postUrl });
  }
  const download = await probeFetch(downloadUrl, { method: "GET" });
  if (download.status !== 200) {
    halt("UPLOAD_PROBE_FAILED", `upload probe download returned HTTP ${download.status}`, UPLOAD_PROBE_PHASE, { url: downloadUrl, status_code: download.status });
  }
  const missing = Object.entries(UPLOAD_PROBE_HEADERS).flatMap(([header, expectedTokens]) => {
    const value = download.headers.get(header);
    return expectedTokens.filter((token) => value === null || !value.toLowerCase().includes(token)).map((token) => `${header}: ${token}`);
  });
  if (missing.length > 0) {
    halt("UPLOAD_PROBE_FAILED", `upload probe download is missing required headers: ${missing.join(", ")}`, UPLOAD_PROBE_PHASE, { url: downloadUrl, status_code: download.status });
  }
};

const readApprovedRedirectMap = async (mapPath: string): Promise<RedirectMap> => {
  const value = await readJsonFile<RedirectMap>(mapPath);
  const ajv = new Ajv({ allErrors: true, strict: true });
  addFormats(ajv);
  const validate = ajv.compile(approvedRedirectMapSchema);
  if (!validate(value)) {
    halt("INVALID_HANDOFF", `approved redirect map failed schema validation: ${ajv.errorsText(validate.errors)}`, "phases/go-live", { approved_redirect_map_path: mapPath });
  }
  return value;
};

export const runGoLive = async (
  handoffPath: string,
  readinessDependencies?: CustomDomainReadinessDependencies,
  dependencies: GoLiveDependencies = defaultGoLiveDependencies,
): Promise<GoLiveEvidence | JoinGoLiveEvidence> => {
  const runId = deployRunId("go-live");
  const handoff = await requireGoLiveHandoff(handoffPath);
  let rollbackState: RollbackState = { status: "not_started" };
  const wranglerInvocations: BringUpEvidence["wrangler_invocations"] = [];
  let deployedContext: { commitSha: string; buildUuid?: string } | undefined;
  try {
    const offerSlug = offerSlugOf(handoff.inputs);
    const join = offerSlug === undefined
      ? null
      : await joinGoLiveContextFor(handoff.inputs.project_config_path, path.dirname(handoff.outputs.log_path), handoff.inputs.dry_run === true);
    if (deployModeFor(join?.config ?? null, join?.hubCheck ?? null) === "join" && join !== null && offerSlug !== undefined) {
      return await runJoinGoLive(runId, handoff, offerSlug, join);
    }
    let config = await readProjectConfig(handoff.inputs.project_config_path);
    const submittedZoneId = config.worker.zone_id;
    if (submittedZoneId === null || submittedZoneId === "" || submittedZoneId.startsWith("UNSET_")) {
      halt("INVALID_CONFIG", "go_live requires a real Cloudflare zone id", "validation/preflight", { member: "worker.zone_id", zone_id: submittedZoneId });
    }
    const zoneId: string = submittedZoneId;
    if (config.worker.custom_domains.length === 0) {
      halt("INVALID_CONFIG", "go_live requires at least one custom domain", "validation/preflight", { member: "worker.custom_domains" });
    }
    const dryRun = handoff.inputs.dry_run === true;
    const confirmed = handoff.inputs.confirm_cutover === true;
    // Everything below depends only on local inputs, so it gates in every mode
    // before the Cloudflare client and any external call exist.
    assertConfigSyncSmokeSettled(config);
    let expectedCspHeader = await readExpectedGoLiveCspHeader(config, handoff.inputs.project_root);
    const runtime = config.worker.runtime ?? "static";
    const configDeclaredEmdash = config.go_live.durability_model === "config_declared" && runtime === "emdash";
    if (configDeclaredEmdash) {
      const resources = config.worker.emdash?.resources ?? {};
      if (resources.d1_database_id === undefined) {
        halt("INVALID_CONFIG", "emdash go-live requires the allocated D1 database id", "validation/preflight", { member: "d1_database_id" });
      }
      if (resources.session_kv_id === undefined) {
        halt("INVALID_CONFIG", "emdash go-live requires the allocated session KV namespace id", "validation/preflight", { member: "session_kv_id" });
      }
      if (config.builds.production_trigger_uuid === undefined) {
        halt("BUILDS_TRIGGER_FAILED", "emdash go-live requires the established production build trigger", "validation/preflight");
      }
    }
    if (config.go_live.durability_model === "config_declared" && runtime !== "emdash") {
      const wranglerVersion = await requiredWranglerVersion(runtime);
      await assertWranglerVersion(wranglerVersion, handoff.inputs.project_root);
    }
    const registry = await readRegistry(handoff.inputs.registry_path);
    const account = resolveAccount(registry, config);
    const buildEnvValues = runtime === "emdash" && confirmed && !dryRun
      ? readBuildEnvValues(config.worker.build_env)
      : {};
    const client = dependencies.createCfRestClient(account, dryRun);
    rollbackState = { status: "active", client, zone_id: zoneId, deleted_records: [] };
    const wranglerConfigPath = path.join(handoff.inputs.project_root, WRANGLER_CONFIG_NAME);
    const expectedTarget = expectedCustomDomainTarget(config, account);
    const dnsPreview = await Promise.all(config.worker.custom_domains.map(async (hostname) => {
      const records = await client.dnsRecords(zoneId, hostname);
      return buildCutoverPlan(hostname, zoneId, records, expectedTarget);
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
      cspServedPolicy: CspServedPolicyCheck,
      customDomainReadiness: CustomDomainReadiness | undefined,
      wranglerInvocations: BringUpEvidence["wrangler_invocations"],
      media: MediaCheckEvidence,
      precutoverSnapshotPath?: string,
      emdashSiteUrl?: string,
      oldUrlVerdict?: OldUrlCheckVerdict,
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
        csp_served_policy: cspServedPolicy,
        media,
        old_url_check: dryRun ? "skipped (dry run)" : (!confirmed ? "skipped (cutover not confirmed)" : (oldUrlVerdict === undefined ? "not requested" : "run")),
        ...(oldUrlVerdict === undefined ? {} : { old_url_verdict: oldUrlVerdict }),
        ...(customDomainReadiness === undefined ? {} : { custom_domain_readiness: customDomainReadiness }),
        ...(emdashSiteUrl === undefined ? {} : { emdash_site_url: emdashSiteUrl }),
        ...(wranglerInvocations.length === 0 ? {} : { wrangler_invocations: wranglerInvocations }),
        iso_timestamp: new Date().toISOString(),
      };
      const evidencePath = path.join(evidenceDir, GO_LIVE_EVIDENCE_NAME);
      await writeJsonAtomic(evidencePath, evidence, deployLogSchema);
      await writeDone(handoff.outputs.log_path, evidencePath, handoff.id);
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
        { skipped: true, reason: dryRun ? "dry_run" : "cutover_not_confirmed" },
        [],
        { status: "not-checked", reason: dryRun ? "dry_run" : "cutover_not_confirmed" },
      );
    }
    if (runtime === "static") {
      await runFormDeliveryGate(config.worker, handoff.inputs.project_root, dryRun, dependencies.verifyFormDelivery, "phases/go-live");
    }
    if (projectHasUploads(config)) {
      await assertUploadKitWorkingBytes(handoff.inputs.project_root, "validation/upload-kit");
    }
    if ((config.worker.runtime ?? "static") === "static" && config.go_live.durability_model === "config_declared") {
      await assertMediaKitWorkingBytes(handoff.inputs.project_root, "validation/media-kit");
    }
    const reviewOff = await turnReviewModeOff({ runId, handoff, config, account, client, evidenceDir, dependencies });
    config = reviewOff.config;
    const reviewLiveCommitSha = reviewOff.commitSha ?? config.live_commit_sha;
    if (reviewLiveCommitSha !== undefined) deployedContext = { commitSha: reviewLiveCommitSha };
    if (!dryRun && projectHasUploads(config)) await probeUpload(config.worker.workers_dev_url);
    const precutoverSnapshotPath = plannedDeletedRecords.length === 0
      ? undefined
      : await writePrecutoverSnapshot(evidenceDir, zoneId, config.worker.custom_domains, plannedDeletedRecords, new Date().toISOString());
    for (const record of plannedDeletedRecords) {
      await client.deleteDnsRecord(zoneId, record.id);
      if (rollbackState.status === "active") {
        rollbackState = {
          ...rollbackState,
          deleted_records: [...rollbackState.deleted_records, record],
        };
      }
    }
    let customDomainResults: GoLiveEvidence["custom_domain_results"];
    let emdashSiteUrl: string | undefined;
    let attach: { siteUrl: string; commitSha: string; buildUuid: string } | undefined;
    if (configDeclaredEmdash) {
      attach = await attachEmdashGoLiveConfig({ config, handoff, account, client, dependencies, buildEnvValues });
      deployedContext = { commitSha: attach.commitSha, buildUuid: attach.buildUuid };
      emdashSiteUrl = attach.siteUrl;
      customDomainResults = config.worker.custom_domains.map((hostname) => ({
        hostname,
        status: "declared_in_wrangler_config",
      }));
    } else if (config.go_live.durability_model === "config_declared") {
      const tempWranglerConfigPath = path.join(handoff.inputs.project_root, `wrangler.go-live.${runId}.jsonc`);
      const wrangler = createWranglerRunner(account, dryRun, handoff.inputs.project_root);
      try {
        await writeFile(tempWranglerConfigPath, `${JSON.stringify(wranglerGoLiveConfigFromProject(config), null, 2)}\n`);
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
        status: await client.attachCustomDomain(config, hostname, zoneId),
      })));
    }
    const canonicalRedirectStatus = await client.createCanonicalRedirect(config, zoneId);
    const deps = readinessDependencies ?? createGoLiveReadinessDependencies(client);
    const readinessResult = await collectCustomDomainReadiness({
      hostname: config.worker.canonical_host,
      expected_target: expectedTarget,
      zone_id: zoneId,
      route_paths: config.worker.liveness_routes ?? ["/"],
      dry_run: dryRun,
    }, deps);
    const customDomainReadiness = readinessResult.readiness;
    const livenessCheck = customDomainLivenessFromReadiness(config.worker.canonical_host, customDomainReadiness);
    assertReadyCustomDomain(customDomainReadiness);
    // Domain readiness passed, so the deployed commit is now live; persist it
    // before the served-CSP verify, upload probe and media check so late halts
    // still name the live commit.
    const liveCommitSha = attach === undefined
      ? reviewOff.commitSha ?? config.live_commit_sha
      : attach.commitSha;
    if (liveCommitSha !== undefined) {
      config = await persistLiveCommit(handoff.inputs.project_config_path, config, liveCommitSha, new Date().toISOString());
    }
    let oldUrlVerdict: OldUrlCheckVerdict | undefined;
    if (!customDomainReadiness.skipped && customDomainReadiness.verified_address !== null && handoff.inputs.approved_redirect_map_path !== undefined) {
      const canonical = config.worker.canonical_host;
      const declaredHosts = config.worker.custom_domains.filter((host) => normalizeReadinessTarget(host) !== normalizeReadinessTarget(canonical));
      const map = await readApprovedRedirectMap(handoff.inputs.approved_redirect_map_path);
      const requests = buildDeployedRedirectRequests({ map, canonical_host: canonical, declared_hosts: declaredHosts });
      const probeResults = await deps.probeRoutes({
        hostname: canonical,
        address: customDomainReadiness.verified_address,
        route_paths: [],
        requests: requests.map((request) => ({ url: request.url })),
        declared_hosts: declaredHosts,
        resolveVerifiedAddress: readinessResult.resolveVerifiedAddress,
      });
      const observations: DeployedRedirectObservation[] = probeResults.map((result) => ({ url: result.path, hops: result.hops ?? [], ...(result.status === 0 ? { error: "route probe did not complete" } : {}) }));
      const verdict = deployedRedirectVerdict({ map, canonical_host: canonical, declared_hosts: declaredHosts, observations });
      oldUrlVerdict = {
        ...verdict,
        map_path: handoff.inputs.approved_redirect_map_path,
        ...(handoff.inputs.existing_url_inventory_path === undefined ? {} : {
          inventory_path: handoff.inputs.existing_url_inventory_path,
          next_step: `submit the old URLs from ${handoff.inputs.existing_url_inventory_path} to Search Console as a temporary sitemap`,
        }),
      };
      if (verdict.verdict === "FAIL") {
        const failed = verdict.urls.filter((entry) => entry.result === "fail" || entry.result === "not observed").map((entry) => entry.url);
        throw new OldUrlCheckHalt("OLD_URL_CHECK_FAILED", `deployed redirect check failed for ${failed.length} URL(s)`, "phases/go-live", oldUrlVerdict, { failed_urls: failed.join(", ") });
      }
    }
    if (runtime === "emdash") {
      expectedCspHeader = await readExpectedGoLiveCspHeader(config, handoff.inputs.project_root);
    }
    const cspServedPolicy = await verifyServedCsp(
      config.worker.canonical_host,
      config.worker.liveness_routes ?? ["/"],
      expectedCspHeader,
      dependencies.fetchServedCsp ?? fetch,
    );
    const cspMismatch = cspServedPolicy.routes.find((route) => !route.matches);
    if (cspMismatch !== undefined) {
      halt("GO_LIVE_CSP_MISMATCH", `served Content-Security-Policy on ${cspMismatch.url} differs from the published build identity`, "phases/go-live", {
        route: cspMismatch.path,
        url: cspMismatch.url,
        status_code: cspMismatch.status_code,
        expected_policy: cspServedPolicy.expected_policy,
        served_policy: cspMismatch.served_policy,
      });
    }
    if (!dryRun && projectHasUploads(config)) await probeUpload(`https://${config.worker.canonical_host}`);
    const media = runtime === "emdash"
      ? { status: "not-checked" as const, reason: "emdash_runtime" as const }
      : liveCommitSha === undefined
        ? { status: "not-checked" as const, reason: "no_live_commit" as const }
        : await (dependencies.checkMediaRange ?? checkMediaRange)(
          handoff.inputs.project_root,
          liveCommitSha,
          `https://${config.worker.canonical_host}`,
          "validation/media-range",
          fetch,
        );
    config = {
      ...config,
      go_live: { ...config.go_live, completed_at: new Date().toISOString() },
    };
    await writeYamlAtomic(handoff.inputs.project_config_path, config, projectDeploySchema);
    return await writeGoLiveEvidence(customDomainResults, canonicalRedirectStatus, livenessCheck, cspServedPolicy, customDomainReadiness, wranglerInvocations, media, precutoverSnapshotPath, emdashSiteUrl, oldUrlVerdict);
  } catch (error) {
    if (error instanceof DeployHalt && deployedContext !== undefined) {
      error.context.commit_sha ??= deployedContext.commitSha;
      if (deployedContext.buildUuid !== undefined) error.context.build_uuid ??= deployedContext.buildUuid;
    }
    if (error instanceof ReadinessHalt) await writeFailure(handoff.outputs.log_path, handoff.id, runId, error, error.readiness, undefined, wranglerInvocations);
    else if (error instanceof DeployHalt) {
      try {
        if (shouldRestoreAfter(error)) await restoreDeletedRecords(rollbackState);
      } finally {
        await writeFailure(handoff.outputs.log_path, handoff.id, runId, error, undefined, undefined, wranglerInvocations);
      }
    }
    throw error;
  }
};
