import fs from "node:fs";
import path from "node:path";
import Ajv from "ajv";
import addFormats from "ajv-formats";
import { parse as parseToml } from "smol-toml";
import { parse as parseJsonc, printParseErrorCode, type ParseError } from "jsonc-parser";

type Disposition = "live-route" | "redirect" | "merged" | "external" | "excluded";

interface Inventory {
  version: "1.1.0";
  origin: string;
  sources: Array<{ kind: string; label: string; path: string; sha256?: string; run_id?: string; crawl_end?: string; kept: number; collapsed: number; refused: number }>;
  entries: Array<{ source: string; found_in: string[] }>;
}

interface MapEntry {
  source: string;
  disposition: Disposition;
  target?: string;
  reason?: string;
  confirmed?: true;
}

interface ApprovedMap {
  version: "1.0.0";
  origin: string;
  route_patterns: string[];
  entries: MapEntry[];
}

interface Rule {
  source: string;
  target: string;
  status: string;
}

interface ParsedRule extends Rule {
  region: boolean;
}

export const REGION_BEGIN = "# tamdoma:redirects:begin";
export const REGION_END = "# tamdoma:redirects:end";

export interface CoverageReport {
  version: "1.0.0";
  verdict: "PASS" | "FAIL";
  coverage_basis: {
    scope: "census" | "sample";
    surface: string;
    renditions: string[];
  };
  classified_200_count: number;
  emitted_rule_count: number;
  excluded_200: string[];
  wrangler_config?: { status: "checked" | "skipped"; path?: string; reason?: string };
  errors: string[];
}

export interface VerifyInputs {
  inventoryPath: string;
  approvedMapPath: string;
  publicRedirectsPath: string;
  distRoot: string;
  wranglerConfigPath?: string;
}

const readValidated = <T>(filePath: string, schemaPath: string): T => {
  const value = JSON.parse(fs.readFileSync(filePath, "utf8")) as object;
  const schema = JSON.parse(fs.readFileSync(schemaPath, "utf8")) as object;
  const ajv = new Ajv({ allErrors: true, strict: true });
  addFormats(ajv);
  const validate = ajv.compile(schema);
  if (!validate(value)) throw new Error(`Schema validation failed: ${JSON.stringify({ filePath, schemaPath, errors: validate.errors })}`);
  return value as T;
};

const normalizePath = (input: string): string => {
  const trimmed = input.trim();
  assertValidPathSyntax(trimmed, input);
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) return normalizeAbsolutePath(trimmed, input);
  return normalizeRelativePath(trimmed);
};

const assertValidPathSyntax = (trimmed: string, input: string): void => {
  const controlChars = new RegExp('[\\u0000-\\u001f\\u007f]');
  const invalid = [controlChars.test(trimmed), trimmed.includes("#"), trimmed.includes("\\")];
  if (invalid.some(Boolean)) throw new Error(`Invalid redirect path: ${JSON.stringify({ input })}`);
};

const normalizeAbsolutePath = (trimmed: string, input: string): string => {
  const url = new URL(trimmed);
  const invalidScheme = !new Set(["http:", "https:"]).has(url.protocol);
  if ([invalidScheme, url.username.length > 0, url.password.length > 0].some(Boolean)) {
    throw new Error(`Invalid redirect URL: ${JSON.stringify({ input })}`);
  }
  return `${url.pathname.replace(/\/{2,}/g, "/")}${url.search}`;
};

const normalizeRelativePath = (trimmed: string): string => {
  const queryIndex = trimmed.indexOf("?");
  const pathname = queryIndex === -1 ? trimmed : trimmed.slice(0, queryIndex);
  const query = queryIndex === -1 ? "" : trimmed.slice(queryIndex);
  return `${(pathname.startsWith("/") ? pathname : `/${pathname}`).replace(/\/{2,}/g, "/")}${query}`;
};

const isPathLike = (source: string): boolean => {
  const segment = source.split("/").filter(Boolean).at(-1) ?? "";
  return source !== "/" && !segment.includes(".");
};

const expectedForms = (source: string, entry: MapEntry, exactUrls: Set<string>): string[] => {
  if (!isPathLike(source)) return [source];
  const base = source.replace(/\/$/, "");
  const targetPath = entry.disposition === "external" ? undefined : normalizePath(entry.target as string).split("?", 1)[0];
  return [base, `${base}/`].filter((variant) => entry.disposition === "external" || (variant !== targetPath && (variant === source || !exactUrls.has(variant))));
};

const exactSuggestion = (candidate: string, exactUrls: Set<string>): string | undefined => [
  `${candidate}/`,
  candidate.replace(/\/$/, ""),
  candidate.replace(/\.html$/, ""),
  candidate.replace(/\/index\.html$/, "/"),
].find((form) => exactUrls.has(form));

interface ParsedRedirects {
  rules: ParsedRule[];
  regionRules: ParsedRule[];
  dynamicRules: ParsedRule[];
  staticLineCount: number;
}

const parseRedirects = (content: string, errors: string[]): ParsedRedirects => {
  const rules: ParsedRule[] = [];
  const regionRules: ParsedRule[] = [];
  const dynamicRules: ParsedRule[] = [];
  let inRegion = false;
  let regionSeen = false;
  let regionBeginLine = 0;
  let foreignTextLines = 0;
  content.split(/\r?\n/).forEach((raw, index) => {
    const line = raw.trim();
    const lineNumber = index + 1;
    if (line === REGION_BEGIN) {
      if (inRegion || regionSeen) errors.push(`Repeated redirect region begin marker: line ${lineNumber}`);
      else { inRegion = true; regionSeen = true; regionBeginLine = lineNumber; }
      return;
    }
    if (line === REGION_END) {
      if (!inRegion) errors.push(`Stray redirect region end marker: line ${lineNumber}`);
      else inRegion = false;
      return;
    }
    if (line.length === 0 || line.startsWith("#")) return;
    const fields = line.split(/\s+/);
    if (!inRegion) {
      if (fields.length !== 3) {
        foreignTextLines += 1;
        return;
      }
      const rule: ParsedRule = { source: fields[0], target: fields[1], status: fields[2], region: false };
      rules.push(rule);
      if (rule.source.includes("*") || rule.source.includes(":")) dynamicRules.push(rule);
      return;
    }
    if (fields.length !== 3) {
      errors.push(`Malformed redirect rule: ${line}`);
      return;
    }
    const canonicalSourcePattern = new RegExp('^/[^?#\\u0000-\\u001f\\u007f\\\\]*$');
    const canonicalSource = canonicalSourcePattern.test(fields[0]) && !fields[0].includes("//");
    if (!canonicalSource) {
      errors.push(`Redirect rule source is not canonical path-only syntax: ${fields[0]}`);
      return;
    }
    const rule: ParsedRule = { source: normalizePath(fields[0]), target: fields[1], status: fields[2], region: true };
    rules.push(rule);
    regionRules.push(rule);
  });
  if (inRegion) errors.push(`Unclosed redirect region begin marker: line ${regionBeginLine}`);
  return { rules, regionRules, dynamicRules, staticLineCount: rules.length - dynamicRules.length + foreignTextLines };
};

const walkFiles = (root: string): string[] => fs.readdirSync(root, { withFileTypes: true })
  .flatMap((entry) => {
    const filePath = path.join(root, entry.name);
    return entry.isDirectory() ? walkFiles(filePath) : [filePath];
  });

interface BuiltTargets {
  exactUrls: Set<string>;
  terminalFiles: Set<string>;
}

const builtTargets = (distRoot: string): BuiltTargets => {
  if (!fs.existsSync(distRoot)) throw new Error(`Built dist directory is missing: ${JSON.stringify({ distRoot })}`);
  const exactUrls = new Set<string>();
  const terminalFiles = new Set<string>();
  for (const filePath of walkFiles(distRoot)) {
    const relative = path.relative(distRoot, filePath).replace(/\\/g, "/");
    if (relative.endsWith("/index.html") || relative === "index.html") {
      exactUrls.add(normalizePath(relative.replace(/(^|\/)index\.html$/, "/")));
    } else if (relative.endsWith(".html")) {
      exactUrls.add(normalizePath(relative.replace(/\.html$/, "")));
    } else {
      terminalFiles.add(normalizePath(relative));
    }
  }
  return { exactUrls, terminalFiles };
};

const WRANGLER_CONFIG_NAMES = ["wrangler.json", "wrangler.jsonc", "wrangler.toml"];

interface WranglerSelection {
  status: "checked" | "skipped";
  path?: string;
  reason?: string;
}

const selectWranglerConfig = (inputs: VerifyInputs, errors: string[]): WranglerSelection | undefined => {
  if (inputs.wranglerConfigPath !== undefined) {
    if (!fs.existsSync(inputs.wranglerConfigPath)) {
      errors.push(`Declared Wrangler config is missing: ${inputs.wranglerConfigPath}`);
      return undefined;
    }
    return { status: "checked", path: inputs.wranglerConfigPath };
  }
  const parent = path.dirname(inputs.distRoot);
  const found = WRANGLER_CONFIG_NAMES.filter((name) => fs.existsSync(path.join(parent, name)));
  if (found.length === 0) {
    return { status: "skipped", reason: `No ${WRANGLER_CONFIG_NAMES.join(", ")} beside ${parent}; the static-assets shape was not checked` };
  }
  if (found.length > 1) {
    errors.push(`Multiple Wrangler configs beside ${parent}: ${found.join(", ")}`);
    return undefined;
  }
  return { status: "checked", path: path.join(parent, found[0]) };
};

const parseWranglerConfig = (configPath: string, errors: string[]): Record<string, unknown> | undefined => {
  const extension = path.extname(configPath).toLowerCase();
  if (extension !== ".toml" && extension !== ".json" && extension !== ".jsonc") {
    errors.push(`Unsupported Wrangler config extension: ${configPath}`);
    return undefined;
  }
  let content: string;
  try {
    content = fs.readFileSync(configPath, "utf8");
  } catch (error) {
    errors.push(`Wrangler config could not be read: ${configPath}: ${error instanceof Error ? error.message : String(error)}`);
    return undefined;
  }
  let parsed: unknown;
  if (extension === ".toml") {
    try {
      parsed = parseToml(content);
    } catch (error) {
      errors.push(`Wrangler config TOML parse failed: ${configPath}: ${error instanceof Error ? error.message : String(error)}`);
      return undefined;
    }
  } else {
    const parseErrors: ParseError[] = [];
    parsed = parseJsonc(content, parseErrors, { allowTrailingComma: true });
    if (parseErrors.length > 0) {
      errors.push(`Wrangler config JSON parse failed: ${configPath}: ${parseErrors.map((entry) => printParseErrorCode(entry.error)).join("; ")}`);
      return undefined;
    }
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    errors.push(`Wrangler config is not a plain object: ${configPath}`);
    return undefined;
  }
  return parsed as Record<string, unknown>;
};

const validateWrangler = (configPath: string, distRoot: string, errors: string[]): void => {
  const config = parseWranglerConfig(configPath, errors);
  if (config === undefined) return;
  const typed = config as { main?: unknown; assets?: unknown };
  if (typed.main !== undefined) errors.push(`Custom Worker entrypoint can serve covered paths: ${String(typed.main)}`);
  const assets = typeof typed.assets === "object" && typed.assets !== null
    ? typed.assets as { directory?: unknown; run_worker_first?: unknown }
    : undefined;
  if (typeof assets?.directory !== "string") {
    errors.push(`Wrangler config is missing the required [assets] directory shape: ${configPath}`);
  } else if (path.resolve(path.dirname(configPath), assets.directory) !== path.resolve(distRoot)) {
    errors.push(`Wrangler config is not the expected static-assets dist shape: ${configPath}`);
  }
  if (assets?.run_worker_first === true) errors.push(`Wrangler assets.run_worker_first must not route covered paths through Worker code: ${configPath}`);
};

const HOP_STATUSES = new Set(["301", "302", "303", "307", "308"]);

const dynamicMatches = (pattern: string, candidate: string): boolean => {
  const expression: string = pattern.split(/(\*|:[A-Za-z]\w*)/).map((part: string): string =>
    part === "*" ? ".*" : /^:[A-Za-z]\w*$/.test(part) ? "[^/]+" : part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
  ).join("");
  return new RegExp(`^${expression}$`).test(candidate);
};

const detectChains = (rules: ParsedRule[], dynamicRules: ParsedRule[], errors: string[]): void => {
  const staticBySource = new Map<string, ParsedRule>();
  const dynamicSet = new Set<ParsedRule>(dynamicRules);
  for (const rule of rules) if (!dynamicSet.has(rule) && !staticBySource.has(rule.source)) staticBySource.set(rule.source, rule);
  const lookup = (candidate: string): ParsedRule | undefined =>
    staticBySource.get(candidate) ?? dynamicRules.find((rule) => dynamicMatches(rule.source, candidate));
  for (const start of new Set(rules.map((rule: ParsedRule): string => rule.source))) {
    const visited = [start];
    let cursor = start;
    let hops = 0;
    let regionInvolved = false;
    let loopDetected = false;
    for (;;) {
      const rule = lookup(cursor);
      if (rule === undefined) break;
      if (!HOP_STATUSES.has(rule.status)) break;
      hops += 1;
      regionInvolved = regionInvolved || rule.region;
      if (/^https?:/i.test(rule.target)) {
        visited.push(rule.target);
        break;
      }
      const target = normalizePath(rule.target.split("#", 1)[0]);
      const revisit = visited.indexOf(target);
      if (revisit !== -1) {
        loopDetected = true;
        if (regionInvolved) errors.push(`Redirect loop detected: ${[...visited.slice(revisit), target].join(" -> ")}`);
        break;
      }
      visited.push(target);
      cursor = target;
    }
    if (!loopDetected && hops >= 2 && regionInvolved) {
      errors.push(`Redirect chain detected: ${visited.join(" -> ")}`);
    }
  }
};

const validateRedirectArtifacts = (inputs: VerifyInputs, errors: string[]): Buffer => {
  const distRedirectsPath = path.join(inputs.distRoot, "_redirects");
  if (!fs.existsSync(inputs.publicRedirectsPath)) errors.push(`public/_redirects is missing: ${inputs.publicRedirectsPath}`);
  if (!fs.existsSync(distRedirectsPath)) errors.push(`dist/_redirects is missing: ${distRedirectsPath}`);
  const publicBytes = fs.existsSync(inputs.publicRedirectsPath) ? fs.readFileSync(inputs.publicRedirectsPath) : Buffer.alloc(0);
  const distBytes = fs.existsSync(distRedirectsPath) ? fs.readFileSync(distRedirectsPath) : Buffer.alloc(0);
  if (fs.existsSync(inputs.publicRedirectsPath) && fs.existsSync(distRedirectsPath) && !publicBytes.equals(distBytes)) {
    errors.push("dist/_redirects is not byte-equal to public/_redirects");
  }
  return publicBytes;
};

const validateRules = (parsed: ParsedRedirects, errors: string[]): Map<string, Rule> => {
  if (parsed.staticLineCount > 2_000) errors.push(`Static redirect rule budget exceeded: ${parsed.staticLineCount} static > 2000`);
  if (parsed.dynamicRules.length > 100) errors.push(`Dynamic redirect rule budget exceeded: ${parsed.dynamicRules.length} dynamic > 100`);
  const ruleBySource = new Map<string, Rule>();
  const seenBySource = new Map<string, ParsedRule>();
  for (const rule of parsed.rules) {
    if (rule.region && rule.status !== "301") errors.push(`Redirect rule is not 301: ${rule.source} ${rule.status}`);
    const seen = seenBySource.get(rule.source);
    if (seen !== undefined && ((seen.region && rule.region) || (seen.region !== rule.region && (seen.target !== rule.target || seen.status !== rule.status)))) {
      errors.push(`Duplicate redirect rule source: ${rule.source}`);
    }
    if (seen === undefined) seenBySource.set(rule.source, rule);
    if (rule.region && !ruleBySource.has(rule.source)) ruleBySource.set(rule.source, rule);
  }
  detectChains(parsed.rules, parsed.dynamicRules, errors);
  return ruleBySource;
};

interface ApprovedContext {
  mapBySource: Map<string, MapEntry>;
  expectedRuleSources: Set<string>;
}

const buildApprovedContext = (approved: ApprovedMap, exactUrls: Set<string>, errors: string[]): ApprovedContext => {
  const mapBySource = new Map<string, MapEntry>();
  const expectedRuleSources = new Set<string>();
  for (const entry of approved.entries) {
    const source = normalizePath(entry.source);
    if (mapBySource.has(source)) errors.push(`Duplicate approved-map source: ${source}`);
    mapBySource.set(source, entry);
    if (entry.disposition === "redirect" || entry.disposition === "merged" || entry.disposition === "external") {
      for (const form of expectedForms(source, entry, exactUrls)) expectedRuleSources.add(form);
    }
  }
  return { mapBySource, expectedRuleSources };
};

const validateEmittedSources = (rules: Rule[], expectedSourcesSet: Set<string>, errors: string[]): void => {
  for (const rule of rules) {
    if (!expectedSourcesSet.has(rule.source)) errors.push(`Unexpected emitted rule source: ${rule.source}`);
  }
};

interface RedirectValidationContext {
  source: string;
  entry: MapEntry;
  ruleBySource: Map<string, Rule>;
  exactUrls: Set<string>;
  terminalFiles: Set<string>;
  errors: string[];
}

const validateRedirectEntry = (context: RedirectValidationContext): void => {
  const target = context.entry.target as string;
  for (const form of expectedForms(context.source, context.entry, context.exactUrls)) {
    const rule = context.ruleBySource.get(form);
    if (!rule) context.errors.push(`Missing emitted rule for ${form}`);
    else if (rule.target !== target) context.errors.push(`Emitted target mismatch for ${form}: expected ${target}, got ${rule.target}`);
  }
  if (/^https:/i.test(target)) return;
  const targetPath = normalizePath(target).split("?", 1)[0];
  if (!context.exactUrls.has(targetPath) && !context.terminalFiles.has(targetPath)) {
    const suggestion = exactSuggestion(targetPath, context.exactUrls);
    context.errors.push(`Redirect target is not terminal in rebuilt dist: ${context.source} -> ${target}${suggestion === undefined ? "" : `; use ${suggestion}`}`);
  }
};

interface InventoryEntryValidationContext {
  inventoryEntry: Inventory["entries"][number];
  approved: ApprovedContext;
  ruleBySource: Map<string, Rule>;
  exactUrls: Set<string>;
  terminalFiles: Set<string>;
  excluded: string[];
  errors: string[];
}

const validateInventoryEntry = (context: InventoryEntryValidationContext): boolean => {
  const source = normalizePath(context.inventoryEntry.source);
  const entry = context.approved.mapBySource.get(source);
  if (!entry) {
    context.errors.push(`Inventory URL is unclassified: ${source}`);
    return false;
  }
  if (entry.disposition === "excluded") context.excluded.push(source);
  if (entry.disposition === "live-route" && !context.exactUrls.has(source) && !context.terminalFiles.has(source)) {
    const suggestion = exactSuggestion(source, context.exactUrls);
    context.errors.push(`Live-route source is not present in rebuilt dist: ${source}${suggestion === undefined ? "" : `; use ${suggestion}`}`);
  }
  if (["redirect", "merged", "external"].includes(entry.disposition)) {
    validateRedirectEntry({ source, entry, ruleBySource: context.ruleBySource, exactUrls: context.exactUrls, terminalFiles: context.terminalFiles, errors: context.errors });
  }
  return true;
};

interface CoverageResult {
  classified: number;
  excluded: string[];
  inventorySources: Set<string>;
}

interface InventoryCoverageContext {
  inventory: Inventory;
  approved: ApprovedContext;
  ruleBySource: Map<string, Rule>;
  exactUrls: Set<string>;
  terminalFiles: Set<string>;
  errors: string[];
}

const validateInventoryCoverage = (context: InventoryCoverageContext): CoverageResult => {
  const excluded: string[] = [];
  let classified = 0;
  const inventorySources = new Set<string>();
  for (const inventoryEntry of context.inventory.entries) {
    const source = normalizePath(inventoryEntry.source);
    if (inventorySources.has(source)) context.errors.push(`Duplicate inventory source: ${source}`);
    inventorySources.add(source);
    const valid = validateInventoryEntry({
      inventoryEntry,
      approved: context.approved,
      ruleBySource: context.ruleBySource,
      exactUrls: context.exactUrls,
      terminalFiles: context.terminalFiles,
      excluded,
      errors: context.errors,
    });
    if (valid) classified += 1;
  }
  return { classified, excluded, inventorySources };
};

const validateMapInventoryParity = (mapBySource: Map<string, MapEntry>, inventorySources: Set<string>, errors: string[]): void => {
  for (const source of mapBySource.keys()) {
    if (!inventorySources.has(source)) errors.push(`Approved-map source is absent from the inventory: ${source}`);
  }
};

export const verifyRedirectContinuity = (inputs: VerifyInputs): CoverageReport => {
  const skillRoot = path.resolve(import.meta.dir, "..");
  const inventory = readValidated<Inventory>(inputs.inventoryPath, path.resolve(skillRoot, "../test-audit-technical-seo/schemas/existing-url-inventory.schema.json"));
  const approved = readValidated<ApprovedMap>(inputs.approvedMapPath, path.resolve(skillRoot, "../dev-build-redirects/schemas/approved-redirect-map.schema.json"));
  const errors: string[] = [];
  if (inventory.origin !== approved.origin) errors.push(`Inventory and approved-map origins do not match: ${inventory.origin} !== ${approved.origin}`);
  const publicBytes = validateRedirectArtifacts(inputs, errors);
  const parsed = parseRedirects(publicBytes.toString("utf8"), errors);
  const ruleBySource = validateRules(parsed, errors);
  const { exactUrls, terminalFiles } = builtTargets(inputs.distRoot);
  const context = buildApprovedContext(approved, exactUrls, errors);
  validateEmittedSources(parsed.regionRules, context.expectedRuleSources, errors);
  for (const rule of parsed.regionRules) {
    if (exactUrls.has(rule.source)) errors.push(`Emitted rule source shadows a built page: ${rule.source}`);
  }
  const coverage = validateInventoryCoverage({ inventory, approved: context, ruleBySource, exactUrls, terminalFiles, errors });
  validateMapInventoryParity(context.mapBySource, coverage.inventorySources, errors);
  const wranglerConfig = selectWranglerConfig(inputs, errors);
  if (wranglerConfig?.status === "checked" && wranglerConfig.path !== undefined) validateWrangler(wranglerConfig.path, inputs.distRoot, errors);
  return {
    version: "1.0.0",
    verdict: errors.length === 0 ? "PASS" : "FAIL",
    coverage_basis: {
      scope: "census",
      surface: "eligible prior HTML and PDF server paths classified against the approved redirect map and every emitted _redirects rule",
      renditions: ["public/_redirects", "dist/_redirects", "rebuilt dist file tree"],
    },
    classified_200_count: coverage.classified,
    emitted_rule_count: parsed.regionRules.length,
    excluded_200: coverage.excluded.sort(),
    ...(wranglerConfig !== undefined ? { wrangler_config: wranglerConfig } : {}),
    errors,
  };
};

export const validateCoverageReport = (report: unknown): void => {
  const reportSchema = path.resolve(import.meta.dir, "../schemas/redirect-coverage-report.schema.json");
  const schema = JSON.parse(fs.readFileSync(reportSchema, "utf8")) as object;
  const ajv = new Ajv({ allErrors: true, strict: true });
  const validate = ajv.compile(schema);
  if (!validate(report)) throw new Error(`Coverage report schema validation failed: ${JSON.stringify({ reportSchema, errors: validate.errors })}`);
};

const parseArgs = (argv: string[]): Map<string, string> => {
  const args = new Map<string, string>();
  for (let index = 0; index < argv.length; index += 2) {
    const key = argv[index];
    const value = argv[index + 1];
    if (!key?.startsWith("--") || value === undefined) throw new Error(`Invalid CLI arguments: ${JSON.stringify({ argv })}`);
    args.set(key.slice(2), value);
  }
  return args;
};

const required = (args: Map<string, string>, key: string): string => {
  const value = args.get(key);
  if (value === undefined) throw new Error(`Missing required argument: ${JSON.stringify({ key })}`);
  return value;
};

if (import.meta.main) {
  const args = parseArgs(Bun.argv.slice(2));
  const reportPath = required(args, "report");
  const report = verifyRedirectContinuity({
    inventoryPath: required(args, "inventory"),
    approvedMapPath: required(args, "approved"),
    publicRedirectsPath: required(args, "public-redirects"),
    distRoot: required(args, "dist-root"),
    wranglerConfigPath: args.get("wrangler-config"),
  });
  validateCoverageReport(report);
  fs.mkdirSync(path.dirname(reportPath), { recursive: true });
  fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`, "utf8");
  console.log(`${report.verdict}\n${report.errors.map((error) => `- ${error}`).join("\n")}`.trim());
  if (report.verdict === "FAIL") process.exitCode = 1;
}
