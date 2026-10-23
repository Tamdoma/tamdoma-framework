// PLANTED LOOK-ALIKE - shared instantiation rule for the homepage-chain
// recording (plan D6/U1). The command (brief-3) and the spine (brief-5) both
// call instantiatePlantedLookalike to give site-2 a homepage design that is
// site-1's design verbatim except for the palette: composition, CSS, font
// bytes and licence files are copied byte-identical so every font sha256 in
// the manifest still verifies, and the manifest is rewritten with the
// committed palette override, the caller's revision, repairs_used 0 and
// acceptance null.
//
// Guards: the override must not equal the source palette (a copy that keeps
// the palette is a duplicate, not a look-alike), the source must carry
// home.html, home.css and manifest.json, and the destination must not
// already hold a manifest.json (a planted design is new).

import { existsSync, mkdirSync, readdirSync, readFileSync, copyFileSync, writeFileSync } from 'node:fs';
import { dirname, join, sep } from 'node:path';
import { parseHomepageDesignManifest, type HomepageDesignManifest } from '../../../skills/_shared/libraries/homepage-design';

const fail = (message: string): never => {
  throw new Error('[homepage-lookalike] ' + message);
};

const samePalette = (a: Record<string, unknown>, b: Record<string, unknown>): boolean => {
  const aKeys = Object.keys(a);
  const bKeys = Object.keys(b);
  return aKeys.length === bKeys.length && aKeys.every((key) => key in b && a[key] === b[key]);
};

const filesUnder = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isFile() ? [entry.name] : filesUnder(join(dir, entry.name)).map((name) => entry.name + sep + name),
  );

export function instantiatePlantedLookalike(input: {
  srcDesignDir: string;
  dstDesignDir: string;
  paletteOverride: Record<string, unknown>;
  revision: number;
}): { written: string[] } {
  const { srcDesignDir, dstDesignDir, paletteOverride, revision } = input;
  for (const required of ['home.html', 'home.css', 'manifest.json']) {
    if (!existsSync(join(srcDesignDir, required))) fail('source design dir lacks ' + required + ': ' + srcDesignDir);
  }
  const manifest: HomepageDesignManifest = parseHomepageDesignManifest(readFileSync(join(srcDesignDir, 'manifest.json'), 'utf8'));
  if (samePalette(manifest.palette, paletteOverride)) fail('palette override equals the source palette');
  if (existsSync(join(dstDesignDir, 'manifest.json'))) fail('destination already holds manifest.json: ' + dstDesignDir);

  const srcFontsDir = join(srcDesignDir, 'fonts');
  const files = [
    'home.html',
    'home.css',
    ...(existsSync(srcFontsDir) ? filesUnder(srcFontsDir).map((name) => 'fonts/' + name.split(sep).join('/')) : []),
    ...readdirSync(srcDesignDir).filter((name) => name.startsWith('licence')),
  ];
  for (const rel of files) {
    const dst = join(dstDesignDir, rel);
    mkdirSync(dirname(dst), { recursive: true });
    copyFileSync(join(srcDesignDir, rel), dst);
  }
  const rewritten: HomepageDesignManifest = {
    ...manifest,
    palette: paletteOverride,
    revision,
    repairs_used: 0,
    acceptance: null,
  };
  writeFileSync(join(dstDesignDir, 'manifest.json'), JSON.stringify(rewritten, null, 2) + '\n');
  return { written: [...files, 'manifest.json'] };
}
