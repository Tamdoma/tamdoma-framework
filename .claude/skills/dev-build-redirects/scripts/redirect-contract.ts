import fs from "node:fs";
import path from "node:path";
import Ajv, { type ErrorObject } from "ajv";
import addFormats from "ajv-formats";
import yaml from "js-yaml";

export type Disposition = "live-route" | "redirect" | "merged" | "external" | "excluded" | "unresolved";

export interface InventoryEntry {
  source: string;
  found_in: string[];
}

export interface ExistingUrlInventory {
  version: "1.1.0";
  origin: string;
  sources: Array<{ kind: string; label: string; path: string; sha256?: string; run_id?: string; crawl_end?: string; kept: number; collapsed: number; refused: number }>;
  entries: InventoryEntry[];
}

export interface RedirectEntry {
  source: string;
  disposition: Disposition;
  target?: string;
  confirmed?: true;
  reason?: string;
}

export interface MappingDecisions {
  version: "1.0.0";
  decisions: RedirectEntry[];
}

export interface RedirectMap {
  version: "1.0.0";
  origin: string;
  route_patterns: string[];
  entries: RedirectEntry[];
}

export interface RouteInventory {
  routes: Set<string>;
  patterns: string[];
}

const ajv = new Ajv({ allErrors: true, strict: true });
addFormats(ajv);

export const parseDocument = (filePath: string): object => {
  const content = fs.readFileSync(filePath, "utf8");
  return (filePath.endsWith(".yaml") || filePath.endsWith(".yml")
    ? yaml.load(content)
    : JSON.parse(content)) as object;
};

const formatErrors = (errors: ErrorObject[] | null | undefined): string =>
  (errors ?? []).map((error) => `${error.instancePath || "/"} ${error.message ?? "invalid"}`).join("; ");

const validatorForSchema = (schemaPath: string) => {
  const schema = JSON.parse(fs.readFileSync(schemaPath, "utf8")) as { $id?: string };
  return (schema.$id === undefined ? undefined : ajv.getSchema(schema.$id)) ?? ajv.compile(schema);
};

export const readSchemaValidated = <T>(filePath: string, schemaPath: string): T => {
  const validate = validatorForSchema(schemaPath);
  const value = parseDocument(filePath);
  if (!validate(value)) {
    throw new Error(`Schema validation failed: ${JSON.stringify({ filePath, schemaPath, errors: formatErrors(validate.errors) })}`);
  }
  return value as T;
};

export const validateValue = <T>(value: object, schemaPath: string): T => {
  const validate = validatorForSchema(schemaPath);
  if (!validate(value)) {
    throw new Error(`Schema validation failed: ${JSON.stringify({ schemaPath, errors: formatErrors(validate.errors) })}`);
  }
  return value as T;
};

interface ParsedRedirectPath {
  pathname: string;
  query: string;
}

const parseRedirectPath = (input: string): ParsedRedirectPath => {
  const controlChars = new RegExp('[\\u0000-\\u001f\\u007f]');
  const invalidSyntax = [
    { invalid: controlChars.test(input), reason: "control characters" },
    { invalid: input.includes("#"), reason: "a fragment" },
    { invalid: input.includes("\\"), reason: "a backslash" },
  ].find((check) => check.invalid);
  if (invalidSyntax) throw new Error(`Redirect path contains ${invalidSyntax.reason}: ${JSON.stringify({ input })}`);
  const trimmed = input.trim();
  const absolute = /^[a-z][a-z0-9+.-]*:/i.test(trimmed);
  if (absolute) {
    const url = new URL(trimmed);
    const invalid = [!new Set(["http:", "https:"]).has(url.protocol), url.username.length > 0, url.password.length > 0];
    if (invalid.some(Boolean)) {
      throw new Error(`Redirect path uses an invalid scheme or credentials: ${JSON.stringify({ input })}`);
    }
    return { pathname: url.pathname, query: url.search };
  }
  const queryIndex = trimmed.indexOf("?");
  return {
    pathname: queryIndex === -1 ? trimmed : trimmed.slice(0, queryIndex),
    query: queryIndex === -1 ? "" : trimmed.slice(queryIndex),
  };
};

const normalizePathname = (pathname: string): string => {
  const rooted = pathname.startsWith("/") ? pathname : `/${pathname}`;
  return rooted.replace(/\/{2,}/g, "/") || "/";
};

export const normalizeRedirectPath = (input: string): string => normalizePathname(parseRedirectPath(input).pathname);

const normalizeRedirectTargetPath = (input: string): string => {
  const parsed = parseRedirectPath(input);
  return `${normalizePathname(parsed.pathname)}${parsed.query}`;
};

export const normalizeTarget = (entry: RedirectEntry): RedirectEntry => {
  const source = normalizeRedirectPath(entry.source);
  if (entry.disposition === "external") {
    const target = new URL(entry.target as string);
    if (target.protocol !== "https:" || target.username || target.password || target.hash) {
      throw new Error(`External redirect target must be credential-free HTTPS without a fragment: ${JSON.stringify({ source, target: entry.target })}`);
    }
    return { ...entry, source, target: target.toString() };
  }
  if (entry.target !== undefined) {
    return { ...entry, source, target: normalizeRedirectTargetPath(entry.target) };
  }
  return { ...entry, source };
};

export interface FanInSource {
  source: string;
  disposition: Disposition;
  reason: string;
}

export interface FanInRow {
  target: string;
  count: number;
  share_of_all: number;
  share_of_redirected: number;
  sources: FanInSource[];
}

export interface FanIn {
  fan_in: FanInRow[];
  live_routes: string[];
}

export const RULE_EMITTING = new Set<Disposition>(["redirect", "merged", "external"]);

export const buildFanIn = (entries: RedirectEntry[]): FanIn => {
  const ruleEmitting = entries.filter((entry) => RULE_EMITTING.has(entry.disposition));
  const byTarget = new Map<string, RedirectEntry[]>();
  for (const entry of ruleEmitting) {
    const target = entry.target as string;
    const group = byTarget.get(target) ?? [];
    group.push(entry);
    byTarget.set(target, group);
  }
  const fan_in: FanInRow[] = [...byTarget.entries()]
    .map(([target, group]) => ({
      target,
      count: group.length,
      share_of_all: group.length / entries.length,
      share_of_redirected: group.length / ruleEmitting.length,
      sources: group.map((entry) => ({ source: entry.source, disposition: entry.disposition, reason: entry.reason as string })),
    }))
    .sort((left, right) => right.count - left.count || left.target.localeCompare(right.target));
  const live_routes = entries.filter((entry) => entry.disposition === "live-route").map((entry) => entry.source);
  return { fan_in, live_routes };
};

export const assertUniqueSources = (entries: RedirectEntry[], label: string): void => {
  const seen = new Set<string>();
  for (const entry of entries) {
    if (seen.has(entry.source)) {
      throw new Error(`Duplicate normalized redirect source: ${JSON.stringify({ label, source: entry.source })}`);
    }
    seen.add(entry.source);
  }
};

const walkFiles = (root: string): string[] => fs.readdirSync(root, { withFileTypes: true })
  .sort((left, right) => left.name.localeCompare(right.name))
  .flatMap((entry) => {
    const filePath = path.join(root, entry.name);
    return entry.isDirectory() ? walkFiles(filePath) : [filePath];
  });

export const collectAstroRoutes = (pagesRoot: string): RouteInventory => {
  if (!fs.existsSync(pagesRoot)) {
    throw new Error(`Astro pages directory is missing: ${JSON.stringify({ pagesRoot })}`);
  }
  const routes = new Set<string>();
  const patterns: string[] = [];
  const extensions = new Set([".astro", ".html", ".md", ".mdx"]);
  for (const filePath of walkFiles(pagesRoot)) {
    if (!extensions.has(path.extname(filePath))) continue;
    const relative = path.relative(pagesRoot, filePath).replace(/\\/g, "/").replace(/\.[^.]+$/, "");
    const withoutIndex = relative === "index" ? "" : relative.replace(/\/index$/, "");
    const route = normalizeRedirectPath(withoutIndex);
    if (/\[[^\]]+\]/.test(route)) patterns.push(route);
    else routes.add(route);
  }
  return { routes, patterns: [...new Set(patterns)].sort() };
};

export const writeJsonAtomic = (filePath: string, value: object): void => {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tempPath = `${filePath}.tmp`;
  fs.writeFileSync(tempPath, `${JSON.stringify(value, null, 2)}\n`, "utf8");
  fs.renameSync(tempPath, filePath);
};

export const parseCliArgs = (argv: string[]): Map<string, string> => {
  const args = new Map<string, string>();
  for (let index = 0; index < argv.length; index += 2) {
    const key = argv[index];
    const value = argv[index + 1];
    if (!key?.startsWith("--") || value === undefined) {
      throw new Error(`Invalid CLI arguments: ${JSON.stringify({ argv })}`);
    }
    args.set(key.slice(2), value);
  }
  return args;
};

export const requiredArg = (args: Map<string, string>, key: string): string => {
  const value = args.get(key);
  if (value === undefined) throw new Error(`Missing required argument: ${JSON.stringify({ key })}`);
  return value;
};
