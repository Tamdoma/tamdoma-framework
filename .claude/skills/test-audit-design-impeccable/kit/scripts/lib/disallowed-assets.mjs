/**
 * disallowed-assets.mjs — unsupported mockup extensions under a variants dir.
 *
 * review-variants.mjs reports these in disallowed_files; the check lives here
 * so filesystem tests can import it without running the script's CLI.
 */
import { existsSync, readdirSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';

import { LENS_MOCKUP_CONTENT_TYPES } from '../../../../../../integrations/lens/mockup-types.ts';

export function disallowedFiles(variantsDir) {
  const assetsDir = join(variantsDir, 'assets');
  const out = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, entry.name);
      if (entry.isDirectory()) walk(p);
      else if (!(extname(entry.name).toLowerCase() in LENS_MOCKUP_CONTENT_TYPES)) {
        out.push(p.slice(resolve(variantsDir).length + 1));
      }
    }
  };
  if (existsSync(assetsDir)) walk(assetsDir);
  return out.sort();
}
