import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { halt } from "./errors.mjs";
import { generateLayoutPlan } from "./generate-layout-plan.mjs";
import { dsSnapshotHash } from "./hash-helpers.mjs";

/**
 * @param {{repoRoot: string, industry: string, persona: {id: string}, anatomy: {site_id: string, pages: {slug: string, kind: string}[]}, ledger: {sites: Record<string, unknown>[]}, config: Record<string, unknown>, outputDir: string}} input
 * @returns {Promise<Record<string, unknown>>}
 */
export async function regenerateLayoutOnly(input) {
  const chosenPath = path.join(input.outputDir, "chosen-ds.json");
  if (!existsSync(chosenPath)) {
    halt("CHOSEN_DS_MISSING", { chosen_path: chosenPath });
  }
  const chosen = parseChosen(await readFile(chosenPath, "utf8"), chosenPath);
  const tokensPath = path.join(input.repoRoot, ".claude", "shared", "design-systems", input.industry, String(chosen.chosen_ds_slug), "tokens.yaml");
  const newHash = dsSnapshotHash(await readFile(tokensPath, "utf8"));
  if (chosen.ds_snapshot_hash !== newHash) {
    halt("DS_SNAPSHOT_DRIFT", { old_hash: chosen.ds_snapshot_hash, new_hash: newHash, ds_path: path.dirname(tokensPath) });
  }
  return generateLayoutPlan({ ...input, chosen });
}

/**
 * @param {string} source
 * @param {string} chosenPath
 * @returns {Record<string, unknown>}
 */
function parseChosen(source, chosenPath) {
  try {
    return JSON.parse(source);
  } catch (error) {
    halt("CHOSEN_DS_CORRUPT", { chosen_path: chosenPath, reason: String(error) });
  }
}
