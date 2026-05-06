import { readFile, writeFile } from "fs/promises";
import path from "path";
import patterns from "../data/generator-fingerprint-patterns.json";
import reportSchema from "../schemas/anonymizer-report.schema.json";
import summarySchema from "../schemas/anonymizer-summary.schema.json";
import failureSchema from "../schemas/anonymizer-failure.schema.json";
import { getAttr, parseHtml, walkHtml } from "../libraries/dom-utils";
import { haltPipelineFailed } from "../libraries/halt";
import { validateWithSchema } from "../libraries/json-schema";
import { listFiles } from "../libraries/tree-hash";

type FingerprintPatterns = {
  meta_names: string[];
  attribute_prefixes: string[];
};

export type VerificationOptions = {
  artifactRoot?: string;
  ledgerPath?: string;
  emitReportPath?: string;
  requireSuccessArtifacts?: boolean;
};

export type VerificationReport = {
  _schema_version: "1.0.0";
  checks: Record<string, boolean>;
};

const fingerprintPatterns = patterns as FingerprintPatterns;
const primitiveClassPattern = /^(bg|text|p[xytrbl]?|m[xytrbl]?|flex|grid|w-|h-|rounded|shadow|border)/;

const htmlResiduals = async (distPath: string): Promise<{ generator: boolean; primitive: boolean }> => {
  let generator = false;
  let primitive = false;
  for (const filePath of (await listFiles(distPath, [])).filter((value) => value.endsWith(".html") || value.endsWith(".svg"))) {
    const document = parseHtml(await readFile(filePath, "utf8"));
    walkHtml(document, (node) => {
      const attrs = node.attrs ?? [];
      const metaName = attrs.find((attr) => attr.name === "name")?.value;
      generator = generator
        || (node.tagName === "meta" && fingerprintPatterns.meta_names.includes(metaName ?? ""))
        || attrs.some((attr) => fingerprintPatterns.attribute_prefixes.some((prefix) => attr.name.startsWith(prefix)));
      primitive = primitive || (getAttr(node, "class")?.value.split(/\s+/).filter(Boolean).some((token) => primitiveClassPattern.test(token)) ?? false);
    });
  }
  return { generator, primitive };
};

const residualAstroReferences = async (distPath: string): Promise<boolean> => {
  for (const filePath of (await listFiles(distPath, [])).filter((value) => /\.(html|svg|css|js)$/.test(value))) {
    if ((await readFile(filePath, "utf8")).includes("_astro/")) return true;
  }
  return false;
};

const readOptionalArtifact = async (filePath: string): Promise<string | null> =>
  readFile(filePath, "utf8").catch((error: NodeJS.ErrnoException) => {
    if (error.code === "ENOENT") return null;
    throw error;
  });

const validateArtifactContent = (content: string, schema: object): boolean => {
  try {
    return validateWithSchema(schema, JSON.parse(content));
  } catch (error) {
    if (error instanceof SyntaxError) return false;
    throw error;
  }
};

const validateRequiredArtifact = async (filePath: string, schema: object): Promise<boolean> => {
  const content = await readOptionalArtifact(filePath);
  return content === null ? false : validateArtifactContent(content, schema);
};

const validateOptionalArtifact = async (filePath: string, schema: object): Promise<boolean> => {
  const content = await readOptionalArtifact(filePath);
  return content === null ? true : validateArtifactContent(content, schema);
};

export const verifyPostAnonymization = async (distPath: string, options: VerificationOptions = {}): Promise<VerificationReport> => {
  const residuals = await htmlResiduals(distPath);
  const artifactRoot = options.artifactRoot ?? path.dirname(distPath);
  const requireSuccessArtifacts = options.requireSuccessArtifacts ?? true;
  const checks = {
    generator_fingerprints_absent: !residuals.generator,
    astro_references_absent: !(await residualAstroReferences(distPath)),
    primitive_classes_absent: !residuals.primitive,
    summary_schema_valid: requireSuccessArtifacts ? await validateRequiredArtifact(path.join(artifactRoot, "anonymizer-summary.json"), summarySchema) : true,
    report_schema_valid: requireSuccessArtifacts ? await validateRequiredArtifact(path.join(artifactRoot, "anonymizer-report.json"), reportSchema) : true,
    failure_schema_valid_when_present: await validateOptionalArtifact(path.join(artifactRoot, "anonymizer-failure.json"), failureSchema),
    ledger_path_configured: Boolean(options.ledgerPath),
  };
  const report: VerificationReport = { _schema_version: "1.0.0", checks };
  if (options.emitReportPath) await writeFile(options.emitReportPath, `${JSON.stringify(report, null, 2)}\n`);
  const failed = Object.entries(checks).find(([, passed]) => !passed);
  if (failed) haltPipelineFailed(failed[0]);
  return report;
};

if (import.meta.main) {
  await verifyPostAnonymization(path.resolve(process.argv[2]), {
    artifactRoot: process.argv[3],
    emitReportPath: process.argv[4],
  });
}
