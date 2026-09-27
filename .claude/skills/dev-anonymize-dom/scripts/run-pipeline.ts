import { mkdir, open, readFile, rename, rm, writeFile } from "fs/promises";
import path from "path";
import { resolveRepoPathField } from "../../../hooks/infrastructure/paths";
import { AnonymizerFailure, AnonymizerReport, AnonymizerSummary, NetworkConfig, PassResult } from "../libraries/contracts";
import { collectDomShape, getAttr, parseHtml, walkHtml } from "../libraries/dom-utils";
import { AnonymizerHaltError, haltDriftDetected, haltManifestCorrupted, haltStructuralIntegrity } from "../libraries/halt";
import { parseHandoff } from "../libraries/parse-handoff";
import { parseNetworkConfig } from "../libraries/parse-network-config";
import { readAndAppendLedger } from "../libraries/atomic-ledger";
import { sha256Hex } from "../libraries/site-prng";
import { listFiles, treeHash } from "../../_shared/libraries/tree-hash";
import { ANONYMIZER_VERSION } from "../libraries/version";
import reportSchema from "../schemas/anonymizer-report.schema.json";
import exclusionsFile from "../data/idempotency-exclusions.json";
import { validateWithSchema } from "../libraries/json-schema";
import { stripGeneratorFingerprints } from "./strip-generator-fingerprints";
import { hashCssClasses } from "./hash-css-classes";
import { hashAssetFilenames } from "./hash-asset-filenames";
import { reSaltInnerContentHashes } from "./re-salt-inner-content-hashes";
import { permuteNonSemanticDom } from "./permute-non-semantic-dom";
import { emitSummary } from "./emit-summary";
import { emitManifest } from "./emit-manifest";
import { emitFailure } from "./emit-failure";
import { verifyPostAnonymization } from "./verify-post-anonymization";

type ExclusionFile = {
  exclusions: string[];
};

export type PipelineResult = {
  status: "ok" | "already_anonymized";
  summaryPath: string;
  reportPath: string;
};

const baseExclusions = (exclusionsFile as ExclusionFile).exclusions;

const artifactRoot = (distPath: string): string => path.dirname(distPath);

const artifactPaths = (distPath: string): { summaryPath: string; reportPath: string; failurePath: string } => {
  const root = artifactRoot(distPath);
  return {
    summaryPath: path.join(root, "anonymizer-summary.json"),
    reportPath: path.join(root, "anonymizer-report.json"),
    failurePath: path.join(root, "anonymizer-failure.json"),
  };
};

const mergeCounts = (results: PassResult[]): Record<string, number> =>
  Object.assign({}, ...results.map((result) => result.counts));

const allWarnings = (results: PassResult[]): string[] => results.flatMap((result) => result.warnings);

const domShapeHash = async (distPath: string): Promise<string> => {
  const files = (await listFiles(distPath, [])).filter((filePath) => filePath.endsWith(".html"));
  const shapes = await Promise.all(files.map(async (filePath) => collectDomShape(await readFile(filePath, "utf8")).join("/")));
  return sha256Hex(shapes.sort().join("\n"));
};

export const stylesheetCounts = async (distPath: string): Promise<Map<string, number>> => {
  const counts = new Map<string, number>();
  for (const filePath of (await listFiles(distPath, [])).filter((value) => value.endsWith(".html"))) {
    const document = parseHtml(await readFile(filePath, "utf8"));
    let count = 0;
    walkHtml(document, (node) => {
      const rel = getAttr(node, "rel")?.value.toLowerCase().split(/\s+/).filter(Boolean) ?? [];
      if (node.tagName === "link" && rel.includes("stylesheet")) count += 1;
    });
    counts.set(path.relative(distPath, filePath).split(path.sep).join("/"), count);
  }
  return counts;
};

export const verifyStylesheetCounts = (expected: Map<string, number>, actual: Map<string, number>): void => {
  const pages = [...new Set([...expected.keys(), ...actual.keys()])].sort();
  const page = pages.find((value) => expected.get(value) !== actual.get(value));
  if (page) {
    haltStructuralIntegrity("stylesheet-count-baseline", page, {
      expected_stylesheet_count: expected.has(page) ? String(expected.get(page)) : "missing",
      actual_stylesheet_count: actual.has(page) ? String(actual.get(page)) : "missing",
    });
  }
};

const readExistingReport = async (reportPath: string): Promise<AnonymizerReport | null> =>
  readFile(reportPath, "utf8")
    .then((content) => {
      const parsed = JSON.parse(content) as AnonymizerReport;
      if (!validateWithSchema(reportSchema, parsed)) haltManifestCorrupted(reportPath);
      return parsed;
    })
    .catch((error: NodeJS.ErrnoException | SyntaxError) => {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
      if (error instanceof SyntaxError) haltManifestCorrupted(reportPath);
      throw error;
    });

const validateExistingState = async (distPath: string, reportPath: string, exclusions: string[]): Promise<"first_run" | "already" | "rerun_source"> => {
  const report = await readExistingReport(reportPath);
  if (!report) return "first_run";
  const currentHash = await treeHash(distPath, exclusions);
  if (currentHash === report.output_dist_hash) return "already";
  if (currentHash === report.source_dist_hash) return "rerun_source";
  haltDriftDetected(distPath);
};

const writeLog = async (logPath: string | undefined, result: PipelineResult): Promise<void> => {
  if (logPath) {
    await mkdir(path.dirname(logPath), { recursive: true });
    await writeFile(logPath, `status: ${result.status}\nsummary: ${result.summaryPath}\nreport: ${result.reportPath}\n`);
  }
};

const finalAssetFilenames = async (distPath: string, assetDirPrefix: string): Promise<string[]> => {
  const assetDir = path.join(distPath, assetDirPrefix);
  return (await listFiles(assetDir, [])).map((filePath) => path.basename(filePath));
};

const syncDistFiles = async (distPath: string): Promise<void> => {
  for (const filePath of await listFiles(distPath, [])) {
    const handle = await open(filePath, "r+");
    await handle.sync();
    await handle.close();
  }
};

export const runPipelineFromParts = async (
  distPath: string,
  siteSeed: string,
  config: NetworkConfig,
  siteId: string,
  logPath?: string,
): Promise<PipelineResult> => {
  const { summaryPath, reportPath, failurePath } = artifactPaths(distPath);
  const exclusions = [...baseExclusions, ...config.idempotency_exclusion_extra];
  const state = await validateExistingState(distPath, reportPath, exclusions);
  if (state === "already") {
    await rm(failurePath, { force: true });
    const result = { status: "already_anonymized" as const, summaryPath, reportPath };
    await writeLog(logPath, result);
    return result;
  }

  const sourceDistHash = await treeHash(distPath, exclusions);
  const seedFingerprint = sha256Hex(siteSeed);
  const configFingerprint = sha256Hex(JSON.stringify(config));
  const sourceStylesheetCounts = await stylesheetCounts(distPath);
  const stripped = await stripGeneratorFingerprints(distPath);
  await syncDistFiles(distPath);
  const classRewrite = await hashCssClasses(distPath, siteSeed, config, config.reversibility_map_emit, siteId);
  await syncDistFiles(distPath);
  const assetRename = await hashAssetFilenames(distPath, siteSeed, config);
  await syncDistFiles(distPath);
  const innerResalt = await reSaltInnerContentHashes(distPath, siteSeed, assetRename.assetDirPrefix, assetRename.mapping);
  await syncDistFiles(distPath);
  const domPermutation = await permuteNonSemanticDom(distPath, siteSeed, config);
  await syncDistFiles(distPath);
  verifyStylesheetCounts(sourceStylesheetCounts, await stylesheetCounts(distPath));
  const shapeAfter = await domShapeHash(distPath);

  const filenames = await finalAssetFilenames(distPath, assetRename.assetDirPrefix);
  await readAndAppendLedger(config.network_filename_ledger_path, filenames);
  await verifyPostAnonymization(distPath, {
    artifactRoot: artifactRoot(distPath),
    ledgerPath: config.network_filename_ledger_path,
    emitReportPath: path.join(artifactRoot(distPath), "verification-report.json"),
    requireSuccessArtifacts: false,
  });

  const outputDistHash = await treeHash(distPath, exclusions);
  const passResults = [stripped, classRewrite, assetRename, innerResalt, domPermutation];
  const summary: AnonymizerSummary = {
    _schema_version: "1.0.0",
    site_id: siteId,
    dom_shape_hash: shapeAfter,
    asset_dir_prefix: assetRename.assetDirPrefix,
    class_hash_prefix: classRewrite.classHashPrefix,
    inner_filename_count: innerResalt.innerFilenameCount,
    status: "ok",
  };
  const report: AnonymizerReport = {
    ...summary,
    status: "ok",
    transformation_counts: mergeCounts(passResults),
    class_token_snapshot: classRewrite.classTokenSnapshot,
    source_dist_hash: sourceDistHash,
    output_dist_hash: outputDistHash,
    seed_fingerprint: seedFingerprint,
    config_fingerprint: configFingerprint,
    _anonymizer_version: ANONYMIZER_VERSION,
    exclusions_applied: exclusions,
    warnings: allWarnings(passResults),
  };

  await rm(failurePath, { force: true });
  await emitSummary(summaryPath, summary);
  await emitManifest(reportPath, report);
  const result = { status: "ok" as const, summaryPath, reportPath };
  await writeLog(logPath, result);
  return result;
};

export const runPipeline = async (handoffPath: string): Promise<PipelineResult> => {
  const handoff = await parseHandoff(handoffPath);
  const config = await parseNetworkConfig(resolveRepoPathField(handoff.inputs.network_config_path));
  const siteId = handoff.inputs.site_id ?? sha256Hex(handoff.inputs.site_seed).slice(0, 12);
  const distPath = resolveRepoPathField(handoff.inputs.dist_path);
  const { failurePath } = artifactPaths(distPath);
  const logPath = handoff.outputs?.log_path === undefined ? undefined : resolveRepoPathField(handoff.outputs.log_path);

  try {
    return await runPipelineFromParts(distPath, handoff.inputs.site_seed, config, siteId, logPath);
  } catch (error) {
    if (error instanceof AnonymizerHaltError) {
      const failedDistPath = path.join(artifactRoot(distPath), `dist.failed.${new Date().toISOString().replace(/[:]/g, "-")}`);
      await rename(distPath, failedDistPath);
      const failure: AnonymizerFailure = {
        _schema_version: "1.0.0",
        site_id: siteId,
        failed_pass: error.failedPass,
        error_code: error.errorCode,
        error_context: error.errorContext,
        failed_dist_path: failedDistPath,
        status: "failed",
      };
      await emitFailure(failurePath, failure);
    }
    throw error;
  }
};

if (import.meta.main) {
  await runPipeline(path.resolve(process.argv[2]));
}
