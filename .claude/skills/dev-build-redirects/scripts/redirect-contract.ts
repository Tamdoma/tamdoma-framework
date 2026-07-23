import fs from "node:fs";
import path from "node:path";
import Ajv, { type ErrorObject } from "ajv";
import addFormats from "ajv-formats";
import yaml from "js-yaml";

export type Disposition = "live-route" | "redirect" | "merged" | "external" | "excluded" | "unresolved";

export interface InventoryEntry {
  source: string;
  status: 200;
}

export interface ExistingUrlInventory {
  version: "1.0.0";
  origin: string;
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

const parseDocument = (filePath: string): object => {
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

export const normalizeRedirectPath = (input: string): string => {
  if (/[\u0000-\u001f\u007f]/.test(input)) {
    throw new Error(`Redirect path contains control characters: ${JSON.stringify({ input })}`);
  }
  if (input.includes("#")) {
    throw new Error(`Redirect path contains a fragment: ${JSON.stringify({ input })}`);
  }
  if (input.includes("\\")) {
    throw new Error(`Redirect path contains a backslash: ${JSON.stringify({ input })}`);
  }

  const trimmed = input.trim();
  const absolute = /^[a-z][a-z0-9+.-]*:/i.test(trimmed);
  if (absolute) {
    const url = new URL(trimmed);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      throw new Error(`Redirect path uses a non-HTTP(S) scheme: ${JSON.stringify({ input })}`);
    }
    if (url.username || url.password) {
      throw new Error(`Redirect path contains credentials: ${JSON.stringify({ input })}`);
    }
    return normalizePathAndQuery(`${url.pathname}${url.search}`);
  }
  return normalizePathAndQuery(trimmed);
};

const normalizePathAndQuery = (input: string): string => {
  const queryIndex = input.indexOf("?");
  const pathname = queryIndex === -1 ? input : input.slice(0, queryIndex);
  const query = queryIndex === -1 ? "" : input.slice(queryIndex);
  const rooted = pathname.startsWith("/") ? pathname : `/${pathname}`;
  const normalizedPath = rooted.replace(/\/{2,}/g, "/");
  return `${normalizedPath || "/"}${query}`;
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
    return { ...entry, source, target: normalizeRedirectPath(entry.target) };
  }
  return { ...entry, source };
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
