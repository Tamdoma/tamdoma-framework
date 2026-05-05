import { existsSync } from "node:fs";
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import yaml from "js-yaml";
import { halt } from "./errors.mjs";
import { assertSchema, loadSkillSchema } from "./schema-validator.mjs";
import { compareStringsByCodeUnit } from "./stable-sort.mjs";

const POOL_SCHEMA_VERSION = "1.0.0";

/**
 * @typedef {{slug: string, path: string, archetype_hint: string, dominant_color: string, theme_pack_version: string | null}} DesignSystemEntry
 * @typedef {{_schema_version: string, industry: string, design_systems: DesignSystemEntry[]}} PoolManifest
 * @typedef {{manifest: PoolManifest, mode: "manifest" | "hand_curated", poolPath: string, warnings: string[]}} PoolReadResult
 */

/**
 * @param {{repoRoot: string, industry: string}} input
 * @returns {Promise<PoolReadResult>}
 */
export async function readPool(input) {
  const poolPath = path.join(input.repoRoot, ".claude", "shared", "design-systems", input.industry);
  if (!existsSync(poolPath)) {
    halt("POOL_NOT_FOUND", { industry: input.industry, pool_path: poolPath });
  }

  const poolMdPath = path.join(poolPath, "POOL.md");
  if (existsSync(poolMdPath)) {
    return readManifestPool(input.repoRoot, poolMdPath, poolPath, input.industry);
  }

  return readHandCuratedPool(poolPath, input.industry);
}

/**
 * @param {string} repoRoot
 * @param {string} poolMdPath
 * @param {string} poolPath
 * @param {string} industry
 * @returns {Promise<PoolReadResult>}
 */
async function readManifestPool(repoRoot, poolMdPath, poolPath, industry) {
  const source = await readFile(poolMdPath, "utf8");
  const yamlBlock = source.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const jsonBlock = source.match(/```json\s*\r?\n([\s\S]*?)\r?\n```/);

  if (yamlBlock && jsonBlock) {
    halt("POOL_MANIFEST_AMBIGUOUS_FORMAT", { pool_md_path: poolMdPath });
  }

  if (!yamlBlock && !jsonBlock) {
    return readHandCuratedPool(poolPath, industry);
  }

  const parsed = parseManifestBlock(poolMdPath, yamlBlock?.[1], jsonBlock?.[1]);
  const schema = await loadSkillSchema(repoRoot, "pool-manifest-read.schema.json");
  const manifest = validatePoolManifest(parsed, schema, industry, poolMdPath, poolPath);
  const filesystemSlugs = await discoverTokenSlugs(poolPath);
  const manifestSlugs = new Set(manifest.design_systems.map((entry) => entry.slug));
  const warnings = filesystemSlugs.some((slug) => !manifestSlugs.has(slug)) ? ["POOL_LOCKED_FILESYSTEM_DRIFT"] : [];
  return { manifest, mode: "manifest", poolPath, warnings };
}

/**
 * @param {string} poolPath
 * @param {string} industry
 * @returns {Promise<PoolReadResult>}
 */
async function readHandCuratedPool(poolPath, industry) {
  const slugs = await discoverTokenSlugs(poolPath);
  if (slugs.length === 0) {
    halt("POOL_EMPTY", { industry, pool_path: poolPath });
  }

  const designSystems = slugs.map((slug) => {
    const parts = slug.split("-");
    return {
      slug,
      path: slug,
      archetype_hint: parts[0],
      dominant_color: parts.at(-1) ?? slug,
      theme_pack_version: null
    };
  });

  return {
    manifest: { _schema_version: POOL_SCHEMA_VERSION, industry, design_systems: designSystems },
    mode: "hand_curated",
    poolPath,
    warnings: ["POOL_MANIFEST_FALLBACK"]
  };
}

/**
 * @param {string} poolPath
 * @returns {Promise<string[]>}
 */
async function discoverTokenSlugs(poolPath) {
  const names = await readdir(poolPath);
  const slugs = [];
  for (const name of names) {
    const designSystemPath = path.join(poolPath, name);
    if ((await stat(designSystemPath)).isDirectory() && existsSync(path.join(designSystemPath, "tokens.yaml"))) {
      slugs.push(name);
    }
  }
  return slugs.sort(compareStringsByCodeUnit);
}

/**
 * @param {string} poolMdPath
 * @param {string | undefined} yamlSource
 * @param {string | undefined} jsonSource
 * @returns {unknown}
 */
function parseManifestBlock(poolMdPath, yamlSource, jsonSource) {
  try {
    return yamlSource ? yaml.load(yamlSource) : JSON.parse(/** @type {string} */ (jsonSource));
  } catch (error) {
    halt("POOL_MANIFEST_PARSE_FAILED", { pool_md_path: poolMdPath, reason: String(error) });
  }
}

/**
 * @param {unknown} value
 * @param {Record<string, unknown>} schema
 * @param {string} industry
 * @param {string} poolMdPath
 * @param {string} poolPath
 * @returns {PoolManifest}
 */
function validatePoolManifest(value, schema, industry, poolMdPath, poolPath) {
  const manifest = /** @type {PoolManifest} */ (value);
  if (hasSchemaVersion(value) && manifest._schema_version !== POOL_SCHEMA_VERSION) {
    halt("POOL_MANIFEST_VERSION_MISMATCH", { expected: POOL_SCHEMA_VERSION, actual: manifest._schema_version });
  }
  if (hasDesignSystems(value) && manifest.design_systems.length === 0) {
    halt("POOL_EMPTY", { industry, pool_path: poolPath });
  }
  assertSchema(value, schema, "POOL_MANIFEST_PARSE_FAILED", { pool_md_path: poolMdPath });
  if (manifest.industry !== industry) {
    halt("POOL_MANIFEST_PARSE_FAILED", { pool_path: poolPath, reason: "invalid_manifest_shape" });
  }
  return {
    _schema_version: manifest._schema_version,
    industry: manifest.industry,
    design_systems: manifest.design_systems
      .map((entry) => ({
        slug: entry.slug,
        path: entry.path ?? entry.slug,
        archetype_hint: entry.archetype_hint,
        dominant_color: entry.dominant_color,
        theme_pack_version: entry.theme_pack_version ?? null
      }))
      .sort((left, right) => compareStringsByCodeUnit(left.slug, right.slug))
  };
}

/**
 * @param {unknown} value
 * @returns {boolean}
 */
function hasSchemaVersion(value) {
  return typeof value === "object" && value !== null && Object.hasOwn(value, "_schema_version");
}

/**
 * @param {unknown} value
 * @returns {value is {design_systems: unknown[]}}
 */
function hasDesignSystems(value) {
  return typeof value === "object" && value !== null && Array.isArray(/** @type {{design_systems?: unknown}} */ (value).design_systems);
}
