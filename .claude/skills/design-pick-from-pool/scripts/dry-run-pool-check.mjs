import { readPool } from "./read-pool.mjs";
import { normalizePickerConfig } from "./pick-ds.mjs";

/**
 * @param {{repoRoot: string, industry: string, ledger: {sites: Record<string, unknown>[]}, target_site_count: number, config: Record<string, unknown>}} input
 * @returns {Promise<{pool_size: number, available_size: number, would_exhaust: boolean}>}
 */
export async function dryRunPoolCheck(input) {
  const config = normalizePickerConfig(input.config);
  const pool = await readPool({ repoRoot: input.repoRoot, industry: input.industry });
  const priorPicks = new Set(input.ledger.sites.map((site) => site.chosen_ds_slug).filter((slug) => typeof slug === "string"));
  const availableSize = pool.manifest.design_systems.filter((entry) => !priorPicks.has(entry.slug)).length;
  return {
    pool_size: pool.manifest.design_systems.length,
    available_size: availableSize,
    would_exhaust: config.pool_exhaustion_strategy === "block_at_network_planning" && availableSize < input.target_site_count
  };
}

