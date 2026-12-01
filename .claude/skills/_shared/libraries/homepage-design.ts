// design-render-path: the shared homepage-design module owns the manifest
// boundary parse and the build-freshness hash (plan D1-D3). The hash covers
// every render-affecting input in a fixed order and ignores the control
// fields (revision, repairs_used, acceptance) and binding-repair.json.

import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import { listFiles, listFilesSync } from "./tree-hash";

export const HOMEPAGE_DESIGN_DIR = join("05-design-system", "homepage-design");

// network-variety-review (plan D7/D10): how many homepage-design repairs a
// site may spend before it blocks instead of taking another request.
export const DESIGN_REPAIR_ALLOWANCE = 1;

// repair-allowance-per-walk: the shared rule both allowance readers call.
// Below the count every shape holds; at the count a walk repair spends
// once per open walk, so a stamp older than the open cycle (or absent)
// holds again while the open cycle's own stamp blocks.
export function holdsDesignRepairAllowance(
  repairsUsed: number,
  repairCycleId: string | null,
  openCycleId: string | null,
): boolean {
  return repairsUsed < DESIGN_REPAIR_ALLOWANCE || (openCycleId !== null && repairCycleId !== openCycleId);
}

export type HomepageDesignHaltCode = "DESIGN_MANIFEST_VERSION" | "DESIGN_MANIFEST_INVALID";

export class HomepageDesignHalt extends Error {
  readonly code: HomepageDesignHaltCode;
  readonly field: string;

  constructor(code: HomepageDesignHaltCode, field: string, detail: string) {
    super(`${code}: ${field}: ${detail}`);
    this.name = "HomepageDesignHalt";
    this.code = code;
    this.field = field;
  }
}

export type HomepageDesignFontRole = "heading" | "body";

export interface HomepageDesignFontFile {
  path: string;
  sha256: string;
}

export interface HomepageDesignFont {
  family: string;
  role: HomepageDesignFontRole;
  fallback: string;
  source: string;
  version: string;
  licence: string;
  licence_path: string;
  files: HomepageDesignFontFile[];
}

// network-variety-review (plan D9): the verify-written acceptance record.
// design_hash is the homepageDesignHash at accept time; any later render-input
// change moves the live hash away from it, so staleness is the comparison.
export interface HomepageDesignAcceptance {
  design_hash: string;
  build_record_hash: string;
  review_record: string;
  at?: string;
}

export interface HomepageDesignManifest {
  manifest_version: 1;
  direction: string;
  palette: Record<string, unknown>;
  fonts: HomepageDesignFont[];
  revision: number;
  repairs_used: number;
  acceptance: HomepageDesignAcceptance | null;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

// Bad JSON is reported on the version gate: the manifest version is the one
// field that decides whether the rest is readable at all.
const manifestJson = (jsonText: string): unknown => {
  try {
    return JSON.parse(jsonText);
  } catch (error) {
    throw new HomepageDesignHalt("DESIGN_MANIFEST_VERSION", "file", error instanceof Error ? error.message : String(error));
  }
};

const requireString = (value: Record<string, unknown>, field: string): string => {
  const entry = value[field];
  if (typeof entry !== "string") {
    throw new HomepageDesignHalt("DESIGN_MANIFEST_INVALID", field, entry === undefined ? "missing" : `expected string, got ${typeof entry}`);
  }
  return entry;
};

const requireNumber = (value: Record<string, unknown>, field: string): number => {
  const entry = value[field];
  if (typeof entry !== "number") {
    throw new HomepageDesignHalt("DESIGN_MANIFEST_INVALID", field, entry === undefined ? "missing" : `expected number, got ${typeof entry}`);
  }
  return entry;
};

const FONT_ROLES: readonly HomepageDesignFontRole[] = ["heading", "body"];

const parseFont = (value: unknown, field: string): HomepageDesignFont => {
  if (!isRecord(value)) throw new HomepageDesignHalt("DESIGN_MANIFEST_INVALID", field, "expected object");
  const role = value.role;
  if (!FONT_ROLES.includes(role as HomepageDesignFontRole)) {
    throw new HomepageDesignHalt("DESIGN_MANIFEST_INVALID", `${field}.role`, `expected one of ${FONT_ROLES.join(", ")}`);
  }
  if (!Array.isArray(value.files)) {
    throw new HomepageDesignHalt("DESIGN_MANIFEST_INVALID", `${field}.files`, "expected array");
  }
  const files = value.files.map((file, index): HomepageDesignFontFile => {
    if (!isRecord(file)) throw new HomepageDesignHalt("DESIGN_MANIFEST_INVALID", `${field}.files[${index}]`, "expected object");
    return { path: requireString(file, "path"), sha256: requireString(file, "sha256") };
  });
  return {
    family: requireString(value, "family"),
    role: role as HomepageDesignFontRole,
    fallback: requireString(value, "fallback"),
    source: requireString(value, "source"),
    version: requireString(value, "version"),
    licence: requireString(value, "licence"),
    licence_path: requireString(value, "licence_path"),
    files,
  };
};

const parseAcceptance = (value: unknown): HomepageDesignAcceptance | null => {
  if (value === null) return null;
  if (!isRecord(value)) {
    throw new HomepageDesignHalt("DESIGN_MANIFEST_INVALID", "acceptance", `expected object|null, got ${typeof value}`);
  }
  const requireField = (field: string): string => {
    const entry = value[field];
    if (typeof entry !== "string") {
      throw new HomepageDesignHalt("DESIGN_MANIFEST_INVALID", `acceptance.${field}`, entry === undefined ? "missing" : `expected string, got ${typeof entry}`);
    }
    return entry;
  };
  const at = value.at;
  if (at !== undefined && typeof at !== "string") {
    throw new HomepageDesignHalt("DESIGN_MANIFEST_INVALID", "acceptance.at", `expected string, got ${typeof at}`);
  }
  return {
    design_hash: requireField("design_hash"),
    build_record_hash: requireField("build_record_hash"),
    review_record: requireField("review_record"),
    ...(at === undefined ? {} : { at }),
  };
};

export function parseHomepageDesignManifest(jsonText: string): HomepageDesignManifest {
  const value = manifestJson(jsonText);
  if (!isRecord(value)) {
    throw new HomepageDesignHalt("DESIGN_MANIFEST_VERSION", "root", "expected object");
  }
  if (value.manifest_version !== 1) {
    throw new HomepageDesignHalt("DESIGN_MANIFEST_VERSION", "manifest_version", `expected 1, got ${JSON.stringify(value.manifest_version)}`);
  }
  if (!isRecord(value.palette)) {
    throw new HomepageDesignHalt("DESIGN_MANIFEST_INVALID", "palette", "expected object");
  }
  if (!Array.isArray(value.fonts)) {
    throw new HomepageDesignHalt("DESIGN_MANIFEST_INVALID", "fonts", "expected array");
  }
  if (!("acceptance" in value)) {
    throw new HomepageDesignHalt("DESIGN_MANIFEST_INVALID", "acceptance", "missing");
  }
  return {
    manifest_version: 1,
    direction: requireString(value, "direction"),
    palette: value.palette,
    fonts: value.fonts.map((font, index) => parseFont(font, `fonts[${index}]`)),
    revision: requireNumber(value, "revision"),
    repairs_used: requireNumber(value, "repairs_used"),
    acceptance: parseAcceptance(value.acceptance),
  };
}

export function hasHomepageDesign(siteRoot: string): boolean {
  return existsSync(join(siteRoot, HOMEPAGE_DESIGN_DIR, "manifest.json"));
}

// The font stack designStylesheet emits into --design-font-<role>: the
// manifest family plus its declared fallback. verify-rendered-review derives
// the measured-profile expectation for a designed homepage from the same
// shape so expectation and emission can never diverge on fallback.
export function designFontStack(font: Pick<HomepageDesignFont, "family" | "fallback">): string {
  return `'${font.family}', ${font.fallback}`;
}

// design-render-path D14: on a designed homepage (urlPath "/" with a saved
// manifest) the heading/body family expectation is the stack the design
// stylesheet emits into --design-font-<role> (manifest fallback); any other
// page keeps the caller's profile-derived families. verify-rendered-review
// builds its gate expectation and satellite-site-capture's stub emits its
// design_profile through this one rule so the two can never diverge
// (homepage-chain-recording).
export function homepageDesignFamilies(
  siteRoot: string,
  urlPath: string,
  base: { heading_family: string; body_family: string },
): { heading_family: string; body_family: string } {
  if (urlPath !== "/" || !hasHomepageDesign(siteRoot)) return base;
  const manifest = parseHomepageDesignManifest(
    readFileSync(join(siteRoot, HOMEPAGE_DESIGN_DIR, "manifest.json"), "utf8"),
  );
  const heading = manifest.fonts.find((font) => font.role === "heading");
  const body = manifest.fonts.find((font) => font.role === "body");
  return {
    heading_family:
      heading === undefined ? base.heading_family : designFontStack(heading),
    body_family:
      body === undefined ? base.body_family : designFontStack(body),
  };
}

const canonicalJson = (value: unknown): string => {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  if (isRecord(value)) {
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${canonicalJson(value[key])}`).join(",")}}`;
  }
  return JSON.stringify(value) ?? "null";
};

// Projection of a manifest fonts[] entry down to the pinned render fields, so
// extra manifest keys cannot move the hash.
const fontInputs = (value: unknown): unknown =>
  Array.isArray(value)
    ? value.map((entry) =>
        isRecord(entry)
          ? {
              family: entry.family,
              role: entry.role,
              fallback: entry.fallback,
              source: entry.source,
              version: entry.version,
              licence: entry.licence,
              licence_path: entry.licence_path,
              files: Array.isArray(entry.files)
                ? entry.files.map((file) => (isRecord(file) ? { path: file.path, sha256: file.sha256 } : file))
                : entry.files,
            }
          : entry,
      )
    : value;

// One sha256 over every render input, each pushed as a length-prefixed
// name:bytes pair in a fixed order. A site with no manifest hashes to the
// sha256 of the empty input, matching EMPTY_SHA256 in build-record.
export async function homepageDesignHash(siteRoot: string): Promise<string> {
  const hash = createHash("sha256");
  const designDir = join(siteRoot, HOMEPAGE_DESIGN_DIR);
  const manifestPath = join(designDir, "manifest.json");
  if (!existsSync(manifestPath)) return hash.digest("hex");
  const push = (name: string, body: Buffer): void => {
    hash.update(Buffer.concat([Buffer.from(`${name}:${body.length}:`, "utf8"), body]));
  };
  const manifest = manifestJson(await readFile(manifestPath, "utf8"));
  if (!isRecord(manifest)) {
    throw new HomepageDesignHalt("DESIGN_MANIFEST_VERSION", "root", "expected object");
  }
  push("manifest_version", Buffer.from(canonicalJson(manifest.manifest_version), "utf8"));
  push("direction", Buffer.from(canonicalJson(manifest.direction), "utf8"));
  push("palette", Buffer.from(canonicalJson(manifest.palette), "utf8"));
  push("fonts", Buffer.from(canonicalJson(fontInputs(manifest.fonts)), "utf8"));
  push("home.html", await readFile(join(designDir, "home.html")));
  push("home.css", await readFile(join(designDir, "home.css")));
  const fontsDir = join(designDir, "fonts");
  if (existsSync(fontsDir)) {
    for (const filePath of await listFiles(fontsDir, [])) {
      const name = relative(designDir, filePath).split(sep).join("/");
      push(name, await readFile(filePath));
    }
  }
  const displayPath = join(siteRoot, "04-content", "home-display.json");
  if (existsSync(displayPath)) push("04-content/home-display.json", await readFile(displayPath));
  return hash.digest("hex");
}

// Synchronous twin for sync seed helpers (the byte format must stay identical
// to homepageDesignHash): same fixed-order push sequence over readFileSync.
export function homepageDesignHashSync(siteRoot: string): string {
  const hash = createHash("sha256");
  const designDir = join(siteRoot, HOMEPAGE_DESIGN_DIR);
  const manifestPath = join(designDir, "manifest.json");
  if (!existsSync(manifestPath)) return hash.digest("hex");
  const push = (name: string, body: Buffer): void => {
    hash.update(Buffer.concat([Buffer.from(`${name}:${body.length}:`, "utf8"), body]));
  };
  const manifest = manifestJson(readFileSync(manifestPath, "utf8"));
  if (!isRecord(manifest)) {
    throw new HomepageDesignHalt("DESIGN_MANIFEST_VERSION", "root", "expected object");
  }
  push("manifest_version", Buffer.from(canonicalJson(manifest.manifest_version), "utf8"));
  push("direction", Buffer.from(canonicalJson(manifest.direction), "utf8"));
  push("palette", Buffer.from(canonicalJson(manifest.palette), "utf8"));
  push("fonts", Buffer.from(canonicalJson(fontInputs(manifest.fonts)), "utf8"));
  push("home.html", readFileSync(join(designDir, "home.html")));
  push("home.css", readFileSync(join(designDir, "home.css")));
  const fontsDir = join(designDir, "fonts");
  if (existsSync(fontsDir)) {
    for (const filePath of listFilesSync(fontsDir, [])) {
      const name = relative(designDir, filePath).split(sep).join("/");
      push(name, readFileSync(filePath));
    }
  }
  const displayPath = join(siteRoot, "04-content", "home-display.json");
  if (existsSync(displayPath)) push("04-content/home-display.json", readFileSync(displayPath));
  return hash.digest("hex");
}
