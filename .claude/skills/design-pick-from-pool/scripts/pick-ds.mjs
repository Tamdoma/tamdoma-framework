import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import yaml from "js-yaml";
import { halt } from "./errors.mjs";
import { dsSnapshotHash, hashIndex, poolManifestHash } from "./hash-helpers.mjs";
import { readPool } from "./read-pool.mjs";
import { assertSchema, loadSkillSchema } from "./schema-validator.mjs";

/**
 * @typedef {{id: string}} Persona
 * @typedef {{pool_exhaustion_strategy: "block_at_network_planning" | "halt" | "reuse_with_variance", picker_seed: string, layout_variance_seed_offset: number, layout_variance_floor_pct: number, layout_variance_retry_budget: number}} NormalizedPickerConfig
 */

/**
 * @param {{repoRoot: string, industry: string, persona: Persona, ledger: {sites: Record<string, unknown>[]}, config: Record<string, unknown>, outputDir: string, handoff?: {inputs?: {picked_at?: string}}, existingChosenPath?: string}} input
 * @returns {Promise<{chosen: Record<string, unknown>, warnings: string[]}>}
 */
export async function pickDesignSystem(input) {
  const config = normalizePickerConfig(input.config);
  const pool = await readPool({ repoRoot: input.repoRoot, industry: input.industry });
  const existingChosenPath = input.existingChosenPath ?? path.join(input.outputDir, "chosen-ds.json");
  const existingChosen = await readExistingChosen(existingChosenPath);
  const priorPicks = input.ledger.sites.map((site) => site.chosen_ds_slug).filter((slug) => typeof slug === "string");
  const priorPickSet = new Set(priorPicks);
  const available = pool.manifest.design_systems.filter((entry) => !priorPickSet.has(entry.slug));
  const reuseGeneration = available.length === 0 && config.pool_exhaustion_strategy === "reuse_with_variance"
    ? Math.floor(priorPicks.length / pool.manifest.design_systems.length)
    : 0;
  const candidatePool = reuseGeneration > 0 ? pool.manifest.design_systems : available;

  if (!existingChosen && candidatePool.length === 0) {
    halt("POOL_EXHAUSTED", { industry: input.industry, strategy: config.pool_exhaustion_strategy });
  }

  const selected = existingChosen
    ? pool.manifest.design_systems.find((entry) => entry.slug === existingChosen.chosen_ds_slug)
    : candidatePool[hashIndex([input.persona.id, input.industry, config.picker_seed, reuseGeneration], candidatePool.length)];
  if (!selected) {
    halt("CHOSEN_DS_NOT_IN_POOL", { chosen_ds_slug: existingChosen?.chosen_ds_slug });
  }
  const dsPath = path.join(pool.poolPath, selected.path);
  const tokensPath = path.join(dsPath, "tokens.yaml");
  const tokensYamlString = await readFile(tokensPath, "utf8");
  const snapshotHash = dsSnapshotHash(tokensYamlString);
  const existingPickedAt = existingChosen?._picked_at ?? null;
  const pickedAt = input.handoff?.inputs?.picked_at ?? existingPickedAt;

  if (!pickedAt) {
    halt("PICKED_AT_REQUIRED", { output_dir: input.outputDir });
  }

  assertNoSnapshotDrift(existingChosen, snapshotHash, dsPath);

  const tokens = yaml.load(tokensYamlString);
  const chosen = {
    _schema_version: "1.0.0",
    chosen_ds_slug: selected.slug,
    industry: input.industry,
    pool_path: path.relative(input.repoRoot, pool.poolPath).replaceAll("\\", "/"),
    pool_mode: pool.mode,
    pool_manifest_hash: poolManifestHash(pool.manifest),
    ds_snapshot_hash: snapshotHash,
    theme_pack_path: existsSync(path.join(dsPath, "astro-theme")) ? path.relative(input.repoRoot, path.join(dsPath, "astro-theme")).replaceAll("\\", "/") : null,
    theme_pack_version: selected.theme_pack_version,
    tokens,
    archetype_hint: selected.archetype_hint,
    dominant_color: selected.dominant_color,
    reuse_generation: Number(existingChosen?.reuse_generation ?? reuseGeneration),
    _picked_at: pickedAt
  };

  assertSchema(chosen, await loadSkillSchema(input.repoRoot, "chosen-ds.schema.json"), "CHOSEN_DS_SCHEMA_INVALID", { output_dir: input.outputDir });
  await mkdir(input.outputDir, { recursive: true });
  await writeFile(path.join(input.outputDir, "chosen-ds.json"), `${JSON.stringify(chosen, null, 2)}\n`, "utf8");
  return { chosen, warnings: pool.warnings };
}

/**
 * @param {Record<string, unknown>} config
 * @returns {NormalizedPickerConfig}
 */
export function normalizePickerConfig(config) {
  return {
    pool_exhaustion_strategy: /** @type {NormalizedPickerConfig["pool_exhaustion_strategy"]} */ (config.pool_exhaustion_strategy ?? "block_at_network_planning"),
    picker_seed: String(config.picker_seed ?? config.network_id ?? "default-picker-seed"),
    layout_variance_seed_offset: Number(config.layout_variance_seed_offset ?? 0),
    layout_variance_floor_pct: Number(config.layout_variance_floor_pct ?? 40),
    layout_variance_retry_budget: Number(config.layout_variance_retry_budget ?? 3)
  };
}

/**
 * @param {string} chosenPath
 * @returns {Promise<string | null>}
 */
async function readExistingChosen(chosenPath) {
  if (!existsSync(chosenPath)) {
    return null;
  }
  return JSON.parse(await readFile(chosenPath, "utf8"));
}

/**
 * @param {Record<string, unknown> | null} existing
 * @param {string} snapshotHash
 * @param {string} dsPath
 * @returns {void}
 */
function assertNoSnapshotDrift(existing, snapshotHash, dsPath) {
  if (!existing) {
    return;
  }
  if (existing.ds_snapshot_hash !== snapshotHash) {
    halt("DS_SNAPSHOT_DRIFT", { old_hash: existing.ds_snapshot_hash, new_hash: snapshotHash, ds_path: dsPath });
  }
}
