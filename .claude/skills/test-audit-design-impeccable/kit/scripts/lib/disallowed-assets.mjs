/**
 * disallowed-assets.mjs — disallowed font extensions under a variants dir.
 *
 * review-variants.mjs reports these in disallowed_files; the check lives here
 * so filesystem tests can import it without running the script's CLI.
 */
import { existsSync, readdirSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';

export const DISALLOWED_ASSET_EXT = new Set(['.otf', '.ttf', '.eot']);

export function disallowedFiles(variantsDir) {
  const assetsDir = join(variantsDir, 'assets');
  const out = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, entry.name);
      if (entry.isDirectory()) walk(p);
      else if (DISALLOWED_ASSET_EXT.has(extname(entry.name).toLowerCase())) {
        out.push(p.slice(resolve(variantsDir).length + 1));
      }
    }
  };
  if (existsSync(assetsDir)) walk(assetsDir);
  return out.sort();
}
