import { existsSync, readFileSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import yaml from "js-yaml";
import { writeTextAtomic } from "./pull-rebuild.ts";

// The fixed prior-disavow place (prior-disavow-lookup): every run of a site
// shares seo/<slug>/disavow/ = prior.txt plus prior.yaml {status, source,
// date}, derived from the manifest path. The builder reads only this place;
// resolve-prior-disavow.ts inspects it, record-prior-list.ts records the
// operator's once-asked answer, record-prior-upload.ts stamps the confirmed
// upload.

export class PriorDisavowError extends Error {
  readonly code: string;
  readonly detail: string;

  constructor(code: string, detail: string) {
    super(`${code}: ${detail}`);
    this.name = "PriorDisavowError";
    this.code = code;
    this.detail = detail;
  }
}

export type PriorStatus = "uploaded" | "draft-not-submitted" | "none";
export const PRIOR_STATUSES: readonly PriorStatus[] = ["uploaded", "draft-not-submitted", "none"];

export interface PriorMeta {
  status: PriorStatus;
  source: string;
  date: string;
}

// absent: neither file exists. none: prior.yaml records status none.
// present: prior.txt exists with valid meta; meta null marks a txt-only place
// that callers must halt as prior-meta-malformed.
export type PriorPlace =
  | { state: "absent"; dir: string; priorFile: string }
  | { state: "none"; dir: string; priorFile: string; meta: PriorMeta }
  | { state: "present"; dir: string; priorFile: string; meta: PriorMeta | null };

// Repeats resolve-run-identity's tail check: the manifest must sit at
// seo/<slug>/backlink-pulls/<run>/manifest.json, so three dirname steps land
// on <slug>/ and the fixed place is its disavow/ sibling.
export const priorDisavowDir = (manifestPath: string): string => {
  const segments = resolve(manifestPath).split(/[\\/]/);
  const tail = segments.slice(-5);
  const [seoDir, , pullsDir, , fileName] = tail;
  const pathIsRunManifest =
    tail.length === 5 && seoDir === "seo" && pullsDir === "backlink-pulls" && fileName === "manifest.json";
  if (!pathIsRunManifest) throw new PriorDisavowError("prior-place-unresolvable", manifestPath);
  return join(dirname(dirname(dirname(resolve(manifestPath)))), "disavow");
};

const PRIOR_META_KEYS: ReadonlyArray<keyof PriorMeta> = ["status", "source", "date"];

export const readPriorMeta = (yamlPath: string): PriorMeta => {
  let parsed: unknown;
  try {
    parsed = yaml.load(readFileSync(yamlPath, "utf8"));
  } catch {
    throw new PriorDisavowError("prior-meta-malformed", `${yamlPath}: unparseable yaml`);
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new PriorDisavowError("prior-meta-malformed", `${yamlPath}: not a mapping`);
  }
  const record = parsed as Record<string, unknown>;
  const missing = PRIOR_META_KEYS.filter((key) => !(key in record));
  if (missing.length > 0) {
    throw new PriorDisavowError("prior-meta-malformed", `${yamlPath}: missing keys ${missing.join(", ")}`);
  }
  const status = record.status;
  if (typeof status !== "string" || !PRIOR_STATUSES.includes(status as PriorStatus)) {
    throw new PriorDisavowError("prior-meta-malformed", `${yamlPath}: unknown status ${String(status)}`);
  }
  const date = record.date;
  return {
    status: status as PriorStatus,
    source: String(record.source),
    // js-yaml reads an unquoted YYYY-MM-DD scalar as a Date; normalize to ISO.
    date: date instanceof Date ? date.toISOString().slice(0, 10) : String(date),
  };
};

export const readPriorPlace = (dir: string): PriorPlace => {
  const priorFile = join(dir, "prior.txt");
  const yamlPath = join(dir, "prior.yaml");
  const hasTxt = existsSync(priorFile);
  const hasYaml = existsSync(yamlPath);
  if (!hasTxt && !hasYaml) return { state: "absent", dir, priorFile };
  if (!hasYaml) return { state: "present", dir, priorFile, meta: null };
  const meta = readPriorMeta(yamlPath);
  if (meta.status === "none") {
    if (hasTxt) {
      throw new PriorDisavowError("prior-meta-malformed", `${yamlPath}: status none but prior.txt present`);
    }
    return { state: "none", dir, priorFile, meta };
  }
  if (!hasTxt) {
    throw new PriorDisavowError("prior-meta-malformed", `${yamlPath}: status ${meta.status} but prior.txt absent`);
  }
  return { state: "present", dir, priorFile, meta };
};

export const writePriorList = (
  dir: string,
  meta: { status: string; source: string; date: string; file?: string },
): PriorMeta => {
  if (!PRIOR_STATUSES.includes(meta.status as PriorStatus)) {
    throw new PriorDisavowError("prior-meta-malformed", `unknown status ${meta.status}`);
  }
  const status = meta.status as PriorStatus;
  const priorFile = join(dir, "prior.txt");
  let priorText: string | null = null;
  if (status !== "none") {
    if (meta.file === undefined || !existsSync(meta.file)) {
      throw new PriorDisavowError("missing-prior-file", String(meta.file ?? "--file required"));
    }
    priorText = readFileSync(meta.file, "utf8");
  }
  writeTextAtomic(join(dir, "prior.yaml"), yaml.dump({ status, source: meta.source, date: meta.date }));
  if (status === "none") {
    if (existsSync(priorFile)) rmSync(priorFile);
  } else {
    writeTextAtomic(priorFile, priorText as string);
  }
  return { status, source: meta.source, date: meta.date };
};

export const recordPriorUpload = (manifestPath: string): PriorMeta => {
  const resolved = resolve(manifestPath);
  const dir = priorDisavowDir(resolved);
  const runRoot = dirname(resolved);
  const cumulative = join(runRoot, "disavow-cumulative.txt");
  if (!existsSync(cumulative)) throw new PriorDisavowError("missing-cumulative", cumulative);
  writeTextAtomic(join(dir, "prior.txt"), readFileSync(cumulative, "utf8"));
  const meta: PriorMeta = {
    status: "uploaded",
    source: `backlink-pulls/${runRoot.split(/[\\/]/).pop()}`,
    date: new Date().toISOString().slice(0, 10),
  };
  writeTextAtomic(join(dir, "prior.yaml"), yaml.dump(meta));
  return meta;
};

// Shared CLI flag parse for the thin scripts and build-disavow.ts: every arg
// must be a known flag with a value; unknown args halt naming the flag.
export const parseFlags = (argv: string[], allowed: readonly string[]): Map<string, string> => {
  const flags = new Map<string, string>();
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (!allowed.includes(arg)) throw new PriorDisavowError("usage", `unexpected argument: ${arg}`);
    const value = argv[index + 1];
    if (value === undefined) throw new PriorDisavowError("usage", `${arg} requires a value`);
    if (flags.has(arg)) throw new PriorDisavowError("usage", `duplicate argument: ${arg}`);
    flags.set(arg, value);
    index += 1;
  }
  return flags;
};
