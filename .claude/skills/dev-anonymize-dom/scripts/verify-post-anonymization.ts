import { readFile, stat, writeFile } from "fs/promises";
import path from "path";
import patterns from "../data/generator-fingerprint-patterns.json";
import reportSchema from "../schemas/anonymizer-report.schema.json";
import summarySchema from "../schemas/anonymizer-summary.schema.json";
import failureSchema from "../schemas/anonymizer-failure.schema.json";
import { collectStructuralSignature, getAttr, HtmlNode, parseHtml, parseHtmlFragment, StructuralSignature, walkHtml } from "../libraries/dom-utils";
import { ErrorContext, haltPipelineFailed } from "../libraries/halt";
import { validateWithSchema } from "../libraries/json-schema";
import { listFiles } from "../../_shared/libraries/tree-hash";
import { isSemanticCarrierToken } from "../../_shared/schemas/semantic-carrier-contract";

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

type HtmlPage = {
  filePath: string;
  pagePath: string;
  source: string;
  document: HtmlNode;
};

type CheckResult = {
  passed: boolean;
  context: ErrorContext;
};

const readHtmlPages = async (distPath: string): Promise<HtmlPage[]> =>
  Promise.all((await listFiles(distPath, [])).filter((value) => value.endsWith(".html")).map(async (filePath) => {
    const source = await readFile(filePath, "utf8");
    return {
      filePath,
      pagePath: path.relative(distPath, filePath).split(path.sep).join("/"),
      source,
      document: parseHtml(source),
    };
  }));

const htmlResiduals = async (distPath: string, pages: HtmlPage[]): Promise<{ generator: boolean; primitive: boolean }> => {
  let generator = false;
  let primitive = false;
  const documents = [
    ...pages.map((page) => page.document),
    ...await Promise.all((await listFiles(distPath, [])).filter((value) => value.endsWith(".svg")).map(async (filePath) =>
      parseHtml(await readFile(filePath, "utf8")))),
  ];
  for (const document of documents) {
    walkHtml(document, (node) => {
      const attrs = node.attrs ?? [];
      const metaName = attrs.find((attr) => attr.name === "name")?.value;
      generator = generator
        || (node.tagName === "meta" && fingerprintPatterns.meta_names.includes(metaName ?? ""))
        || attrs.some((attr) => fingerprintPatterns.attribute_prefixes.some((prefix) => attr.name.startsWith(prefix)));
      primitive = primitive || (getAttr(node, "class")?.value.split(/\s+/).filter(Boolean).some((token) => primitiveClassPattern.test(token) && !isSemanticCarrierToken(token)) ?? false);
    });
  }
  return { generator, primitive };
};

type AstroResidualMatch = { found: boolean; marker: string; path: string };

const astroResidualMarker = (source: string): string =>
  source.includes("_astro/") ? "_astro/" : source.includes("data-astro") ? "data-astro" : "";

const residualAstroReferences = async (distPath: string, pages: HtmlPage[]): Promise<AstroResidualMatch> => {
  for (const page of pages) {
    const marker = astroResidualMarker(page.source);
    if (marker) return { found: true, marker, path: page.pagePath };
  }
  for (const filePath of (await listFiles(distPath, [])).filter((value) => /\.(svg|css|js)$/.test(value))) {
    const marker = astroResidualMarker(await readFile(filePath, "utf8"));
    if (marker) return { found: true, marker, path: path.relative(distPath, filePath).split(path.sep).join("/") };
  }
  return { found: false, marker: "", path: "" };
};

const directElementChild = (node: HtmlNode, tagName: string): HtmlNode | undefined =>
  node.childNodes?.find((child) => child.tagName === tagName);

const signatureFailureDetail = (signature: StructuralSignature): string | null => {
  if (!signature.valid) return `scanner invalid: ${signature.errors.join(",")}`;
  if (signature.close.head !== 1) return `head.close expected 1 actual ${signature.close.head}`;
  if (signature.open.body !== 1) return `body.open expected 1 actual ${signature.open.body}`;
  const unbalanced = Object.keys(signature.open).find((tagName) =>
    signature.open[tagName as keyof typeof signature.open] !== signature.close[tagName as keyof typeof signature.close]);
  if (!unbalanced) return null;
  return `${unbalanced}.open ${signature.open[unbalanced as keyof typeof signature.open]} != ${unbalanced}.close ${signature.close[unbalanced as keyof typeof signature.close]}`;
};

const parsedStructureFailureDetail = (document: HtmlNode): string | null => {
  const html = directElementChild(document, "html");
  if (!html) return "parsed html must directly own head and body";
  const head = directElementChild(html, "head");
  const body = directElementChild(html, "body");
  if (!head || !body) return "parsed html must directly own head and body";

  const pageContainerTags = new Set(["header", "main", "footer"]);
  let headOwnsPageContainer = false;
  walkHtml(head, (node) => {
    if (pageContainerTags.has(node.tagName ?? "")) headOwnsPageContainer = true;
  });
  return headOwnsPageContainer ? "head contains a page container" : null;
};

const htmlStructureIntact = (pages: HtmlPage[]): CheckResult => {
  for (const page of pages) {
    const signatureDetail = signatureFailureDetail(collectStructuralSignature(page.source));
    if (signatureDetail) {
      return {
        passed: false,
        context: { page: page.pagePath, detail: signatureDetail },
      };
    }

    const parsedDetail = parsedStructureFailureDetail(page.document);
    if (parsedDetail) {
      return {
        passed: false,
        context: { page: page.pagePath, detail: parsedDetail },
      };
    }
  }
  return { passed: true, context: {} };
};

type StylesheetRef = { kind: "remote" } | { kind: "escapes-dist" } | { kind: "local"; resolved: string };

const localStylesheetPath = (distPath: string, page: HtmlPage, href: string): StylesheetRef => {
  if (href.startsWith("//") || /^[a-z][a-z0-9+.-]*:/i.test(href)) return { kind: "remote" };
  const cleanHref = href.split(/[?#]/, 1)[0];
  if (!cleanHref) return { kind: "remote" };
  const resolved = cleanHref.startsWith("/")
    ? path.resolve(distPath, cleanHref.slice(1))
    : path.resolve(path.dirname(page.filePath), cleanHref);
  const relative = path.relative(distPath, resolved);
  return relative === "" || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)
    ? { kind: "escapes-dist" }
    : { kind: "local", resolved };
};

const isFile = async (filePath: string): Promise<boolean> =>
  stat(filePath).then((value) => value.isFile()).catch((error: NodeJS.ErrnoException) => {
    if (error.code === "ENOENT") return false;
    throw error;
  });

const stylesheetsResolvable = async (distPath: string, pages: HtmlPage[]): Promise<CheckResult> => {
  for (const page of pages) {
    const hrefs: string[] = [];
    let hasInlineStyle = false;
    walkHtml(page.document, (node) => {
      const rel = getAttr(node, "rel")?.value.toLowerCase().split(/\s+/).filter(Boolean) ?? [];
      const href = getAttr(node, "href")?.value;
      if (node.tagName === "link" && rel.includes("stylesheet") && href) hrefs.push(href);
      if (node.tagName === "style" && (node.childNodes ?? []).map((child) => child.value ?? child.data ?? "").join("").trim()) hasInlineStyle = true;
    });
    const candidates = hrefs.map((href) => ({ href, ref: localStylesheetPath(distPath, page, href) }));
    const unresolvable: typeof candidates = [];
    for (const candidate of candidates) {
      if (candidate.ref.kind === "escapes-dist" || (candidate.ref.kind === "local" && !(await isFile(candidate.ref.resolved)))) {
        unresolvable.push(candidate);
      }
    }
    if (unresolvable.length > 0) {
      return {
        passed: false,
        context: {
          page: page.pagePath,
          detail: `unresolvable stylesheet hrefs: ${unresolvable.map(({ href }) => href).join(", ")}`,
        },
      };
    }
    if (!hasInlineStyle && hrefs.length === 0) {
      return {
        passed: false,
        context: {
          page: page.pagePath,
          detail: "no applied inline style or stylesheet link",
        },
      };
    }
  }
  return { passed: true, context: {} };
};

const svgRootPreserved = async (distPath: string): Promise<CheckResult> => {
  for (const filePath of (await listFiles(distPath, [])).filter((value) => value.endsWith(".svg"))) {
    const source = await readFile(filePath, "utf8");
    const signature = collectStructuralSignature(source);
    const root = parseHtmlFragment(source).childNodes?.find((child) => child.tagName);
    const wrapper = (["html", "head", "body"] as const).find((tagName) => signature.open[tagName] !== 0);
    if (signature.open.html !== 0 || signature.open.head !== 0 || signature.open.body !== 0 || root?.tagName !== "svg") {
      return {
        passed: false,
        context: {
          path: path.relative(distPath, filePath).split(path.sep).join("/"),
          expected_root: "svg",
          actual_root: wrapper ?? root?.tagName ?? "none",
        },
      };
    }
  }
  return { passed: true, context: {} };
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
  const pages = await readHtmlPages(distPath);
  const residuals = await htmlResiduals(distPath, pages);
  const structureCheck = htmlStructureIntact(pages);
  const stylesheetCheck = await stylesheetsResolvable(distPath, pages);
  const svgRootCheck = await svgRootPreserved(distPath);
  const astroResidualMatch = await residualAstroReferences(distPath, pages);
  const artifactRoot = options.artifactRoot ?? path.dirname(distPath);
  const requireSuccessArtifacts = options.requireSuccessArtifacts ?? true;
  const checks = {
    generator_fingerprints_absent: !residuals.generator,
    astro_references_absent: !astroResidualMatch.found,
    primitive_classes_absent: !residuals.primitive,
    html_structure_intact: structureCheck.passed,
    stylesheets_resolvable: stylesheetCheck.passed,
    svg_root_preserved: svgRootCheck.passed,
    summary_schema_valid: requireSuccessArtifacts ? await validateRequiredArtifact(path.join(artifactRoot, "anonymizer-summary.json"), summarySchema) : true,
    report_schema_valid: requireSuccessArtifacts ? await validateRequiredArtifact(path.join(artifactRoot, "anonymizer-report.json"), reportSchema) : true,
    failure_schema_valid_when_present: await validateOptionalArtifact(path.join(artifactRoot, "anonymizer-failure.json"), failureSchema),
    ledger_path_configured: Boolean(options.ledgerPath),
  };
  const report: VerificationReport = { _schema_version: "1.0.0", checks };
  if (options.emitReportPath) await writeFile(options.emitReportPath, `${JSON.stringify(report, null, 2)}\n`);
  const failed = Object.entries(checks).find(([, passed]) => !passed);
  if (failed) {
    const contexts: Record<string, ErrorContext> = {
      astro_references_absent: astroResidualMatch.found ? { detail: `${astroResidualMatch.marker} in ${astroResidualMatch.path}` } : {},
      html_structure_intact: structureCheck.context,
      stylesheets_resolvable: stylesheetCheck.context,
      svg_root_preserved: svgRootCheck.context,
    };
    haltPipelineFailed(failed[0], contexts[failed[0]] ?? {});
  }
  return report;
};

if (import.meta.main) {
  await verifyPostAnonymization(path.resolve(process.argv[2]), {
    artifactRoot: process.argv[3],
    emitReportPath: process.argv[4],
  });
}
