import { rename } from "fs/promises";
import path from "path";
import { AssetDirectoryResult, NetworkConfig } from "../libraries/contracts";
import { derivePRNG } from "../libraries/site-prng";

export const hashAssetFilenames = async (distPath: string, siteSeed: string, config: NetworkConfig): Promise<AssetDirectoryResult> => {
  const oldDir = path.join(distPath, "_astro");
  const { siteHash } = derivePRNG("persona", "niche", "geography", siteSeed);
  const assetDirPrefix = config.asset_dir_prefix_format.replace("<site-hash>", siteHash.slice(0, 8));
  const newDir = path.join(distPath, assetDirPrefix);
  const mapping = { "_astro": assetDirPrefix };
  await rename(oldDir, newDir);

  return {
    assetDirPrefix,
    mapping,
    counts: { asset_directories_renamed: 1 },
    warnings: [],
  };
};

if (import.meta.main) {
  const config = JSON.parse(await Bun.file(process.argv[4]).text()) as NetworkConfig;
  await hashAssetFilenames(path.resolve(process.argv[2]), process.argv[3], config);
}
