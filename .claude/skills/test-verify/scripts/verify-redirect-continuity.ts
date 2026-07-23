import fs from "node:fs";
import path from "node:path";
import Ajv from "ajv";
import addFormats from "ajv-formats";

type Disposition = "live-route" | "redirect" | "merged" | "external" | "excluded";

interface Inventory {
  version: "1.0.0";
  origin: string;
  entries: Array<{ source: string; status: 200 }>;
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

export interface CoverageReport {
  version: "1.0.0";
  verdict: "PASS" | "FAIL";
  classified_200_count: number;
  emitted_rule_count: number;
  excluded_200: string[];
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
  if (/[\u0000-\u001f\u007f]/.test(input) || input.includes("#") || input.includes("\\")) {
    throw new Error(`Invalid redirect path: ${JSON.stringify({ input })}`);
  }
  const trimmed = input.trim();
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) {
    const url = new URL(trimmed);
    if (!new Set(["http:", "https:"]).has(url.protocol) || url.username || url.password) {
      throw new Error(`Invalid redirect URL: ${JSON.stringify({ input })}`);
    }
    return `${url.pathname.replace(/\/{2,}/g, "/")}${url.search}`;
  }
  const queryIndex = trimmed.indexOf("?");
  const pathname = queryIndex === -1 ? trimmed : trimmed.slice(0, queryIndex);
  const query = queryIndex === -1 ? "" : trimmed.slice(queryIndex);
  return `${(pathname.startsWith("/") ? pathname : `/${pathname}`).replace(/\/{2,}/g, "/")}${query}`;
};

const isPathLike = (source: string): boolean => {
  const pathname = source.split("?", 1)[0];
  const segment = pathname.split("/").filter(Boolean).at(-1) ?? "";
  return pathname !== "/" && !segment.includes(".");
};

const expectedSources = (source: string): string[] => {
  if (!isPathLike(source)) return [source];
  const queryIndex = source.indexOf("?");
  const pathname = queryIndex === -1 ? source : source.slice(0, queryIndex);
  const query = queryIndex === -1 ? "" : source.slice(queryIndex);
  const base = pathname.replace(/\/$/, "");
  return [`${base}${query}`, `${base}/${query}`];
};

const parseRules = (content: string, errors: string[]): Rule[] => content.split(/\r?\n/)
  .map((line) => line.trim())
  .filter((line) => line.length > 0 && !line.startsWith("#"))
  .flatMap((line): Rule[] => {
    const fields = line.split(/\s+/);
    if (fields.length !== 3) {
      errors.push(`Malformed redirect rule: ${line}`);
      return [];
    }
    return [{ source: normalizePath(fields[0]), target: fields[1], status: fields[2] }];
  });

const walkFiles = (root: string): string[] => fs.readdirSync(root, { withFileTypes: true })
  .flatMap((entry) => {
    const filePath = path.join(root, entry.name);
    return entry.isDirectory() ? walkFiles(filePath) : [filePath];
  });

const builtTargets = (distRoot: string): Set<string> => {
  if (!fs.existsSync(distRoot)) throw new Error(`Built dist directory is missing: ${JSON.stringify({ distRoot })}`);
  const targets = new Set<string>();
  for (const filePath of walkFiles(distRoot)) {
    const relative = path.relative(distRoot, filePath).replace(/\\/g, "/");
    targets.add(normalizePath(relative));
    if (relative.endsWith("/index.html") || relative === "index.html") {
      const route = normalizePath(relative.replace(/(^|\/)index\.html$/, ""));
      targets.add(route);
      if (route !== "/") targets.add(`${route.replace(/\/$/, "")}/`);
    } else if (relative.endsWith(".html")) {
      targets.add(normalizePath(relative.replace(/\.html$/, "")));
    }
  }
  return targets;
};

const stripJsonComments = (content: string): string => content
  .replace(/\/\*[\s\S]*?\*\//g, "")
  .replace(/^\s*\/\/.*$/gm, "");

const validateWrangler = (configPath: string, errors: string[]): void => {
  if (!fs.existsSync(configPath)) return;
  const config = JSON.parse(stripJsonComments(fs.readFileSync(configPath, "utf8"))) as {
    main?: string;
    assets?: { directory?: string; run_worker_first?: boolean };
  };
  if (config.main !== undefined) errors.push(`Custom Worker entrypoint can serve covered paths: ${config.main}`);
  if (!config.assets || typeof config.assets.directory !== "string" || path.basename(config.assets.directory) !== "dist") {
    errors.push(`Wrangler config is not the expected static-assets dist shape: ${configPath}`);
  }
  if (config.assets?.run_worker_first === true) errors.push(`Wrangler assets.run_worker_first must not route covered paths through Worker code: ${configPath}`);
};

const detectChains = (rules: Rule[], errors: string[]): void => {
  const internal = new Map(rules.filter((rule) => !/^https:/i.test(rule.target)).map((rule) => [rule.source, normalizePath(rule.target)]));
  for (const source of internal.keys()) {
    const visited = new Set([source]);
    let cursor = source;
    let depth = 0;
    let loopDetected = false;
    while (internal.has(cursor)) {
      const target = internal.get(cursor)!;
      depth += 1;
      if (visited.has(target)) {
        errors.push(`Redirect loop detected from ${source}`);
        loopDetected = true;
        break;
      }
      visited.add(target);
      cursor = target;
    }
    if (!loopDetected && depth > 1) {
      errors.push(`Redirect chain detected from ${source}`);
    }
  }
};

export const verifyRedirectContinuity = (inputs: VerifyInputs): CoverageReport => {
  const skillRoot = path.resolve(import.meta.dir, "..");
  const inventory = readValidated<Inventory>(inputs.inventoryPath, path.resolve(skillRoot, "../test-audit-technical-seo/schemas/existing-url-inventory.schema.json"));
  const approved = readValidated<ApprovedMap>(inputs.approvedMapPath, path.resolve(skillRoot, "../dev-build-redirects/schemas/approved-redirect-map.schema.json"));
  const distRedirectsPath = path.join(inputs.distRoot, "_redirects");
  const errors: string[] = [];
  if (!fs.existsSync(inputs.publicRedirectsPath)) errors.push(`public/_redirects is missing: ${inputs.publicRedirectsPath}`);
  if (!fs.existsSync(distRedirectsPath)) errors.push(`dist/_redirects is missing: ${distRedirectsPath}`);
  const publicBytes = fs.existsSync(inputs.publicRedirectsPath) ? fs.readFileSync(inputs.publicRedirectsPath) : Buffer.alloc(0);
  const distBytes = fs.existsSync(distRedirectsPath) ? fs.readFileSync(distRedirectsPath) : Buffer.alloc(0);
  if (fs.existsSync(inputs.publicRedirectsPath) && fs.existsSync(distRedirectsPath) && !publicBytes.equals(distBytes)) {
    errors.push("dist/_redirects is not byte-equal to public/_redirects");
  }
  const rules = parseRules(publicBytes.toString("utf8"), errors);
  if (rules.length > 2_000) errors.push(`Redirect rule budget exceeded: ${rules.length} > 2000`);
  const ruleBySource = new Map<string, Rule>();
  for (const rule of rules) {
    if (rule.status !== "301") errors.push(`Redirect rule is not 301: ${rule.source} ${rule.status}`);
    if (ruleBySource.has(rule.source)) errors.push(`Duplicate redirect rule source: ${rule.source}`);
    ruleBySource.set(rule.source, rule);
  }
  detectChains(rules, errors);
  const targets = builtTargets(inputs.distRoot);
  const mapBySource = new Map<string, MapEntry>();
  const expectedRuleSources = new Set<string>();
  for (const entry of approved.entries) {
    const source = normalizePath(entry.source);
    if (mapBySource.has(source)) errors.push(`Duplicate approved-map source: ${source}`);
    mapBySource.set(source, entry);
    if (entry.disposition === "redirect" || entry.disposition === "merged" || entry.disposition === "external") {
      for (const expectedSource of expectedSources(source)) expectedRuleSources.add(expectedSource);
    }
  }
  for (const rule of rules) {
    if (!expectedRuleSources.has(rule.source)) errors.push(`Unexpected emitted rule source: ${rule.source}`);
  }
  const excluded: string[] = [];
  let classified = 0;
  const inventorySources = new Set<string>();
  for (const inventoryEntry of inventory.entries) {
    const source = normalizePath(inventoryEntry.source);
    if (inventorySources.has(source)) errors.push(`Duplicate inventory source: ${source}`);
    inventorySources.add(source);
    const entry = mapBySource.get(source);
    if (!entry) {
      errors.push(`Crawled 200 URL is unclassified: ${source}`);
      continue;
    }
    classified += 1;
    if (entry.disposition === "excluded") excluded.push(source);
    if (entry.disposition === "live-route" && !targets.has(source) && !targets.has(source.replace(/\/$/, ""))) {
      errors.push(`Live-route source is not present in rebuilt dist: ${source}`);
    }
    if (entry.disposition === "redirect" || entry.disposition === "merged" || entry.disposition === "external") {
      const target = entry.target as string;
      for (const expectedSource of expectedSources(source)) {
        const rule = ruleBySource.get(expectedSource);
        if (!rule) errors.push(`Missing emitted rule for ${expectedSource}`);
        else if (rule.target !== target) errors.push(`Emitted target mismatch for ${expectedSource}: expected ${target}, got ${rule.target}`);
      }
      if (!/^https:/i.test(target)) {
        const normalizedTarget = normalizePath(target).split("?", 1)[0];
        if (!targets.has(normalizedTarget) && !targets.has(normalizedTarget.replace(/\/$/, ""))) {
          errors.push(`Redirect target is not terminal in rebuilt dist: ${source} -> ${target}`);
        }
      }
    }
  }
  for (const source of mapBySource.keys()) {
    if (!inventorySources.has(source)) errors.push(`Approved-map source is absent from the crawled inventory: ${source}`);
  }
  if (inputs.wranglerConfigPath) validateWrangler(inputs.wranglerConfigPath, errors);
  return {
    version: "1.0.0",
    verdict: errors.length === 0 ? "PASS" : "FAIL",
    classified_200_count: classified,
    emitted_rule_count: rules.length,
    excluded_200: excluded.sort(),
    errors,
  };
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
  const reportSchema = path.resolve(import.meta.dir, "../schemas/redirect-coverage-report.schema.json");
  const schema = JSON.parse(fs.readFileSync(reportSchema, "utf8")) as object;
  const ajv = new Ajv({ allErrors: true, strict: true });
  const validate = ajv.compile(schema);
  if (!validate(report)) throw new Error(`Coverage report schema validation failed: ${JSON.stringify({ reportSchema, errors: validate.errors })}`);
  fs.mkdirSync(path.dirname(reportPath), { recursive: true });
  fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`, "utf8");
  console.log(`${report.verdict}\n${report.errors.map((error) => `- ${error}`).join("\n")}`.trim());
  if (report.verdict === "FAIL") process.exitCode = 1;
}
