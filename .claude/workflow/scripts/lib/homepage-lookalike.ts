// PLANTED LOOK-ALIKE - shared instantiation rule for the homepage-chain
// recording (plan D6/U1, package form under D8). The recorder calls
// instantiatePlantedLookalike to give site-2 the site design package site-1
// produced: the whole 05-design-system/site-design/ tree copies byte-for-byte
// (templates, chrome, stylesheet, SVGs, fonts, licence files), so every
// declared-file sha256 and the package hash still verify, and the copied
// manifest.json is rewritten to revision <caller arg or 1>, repairs_used 0
// and acceptance null with every other field kept. When the destination
// site's design spec exists and carries cycle or repair_cycle_id, the copied
// manifest's values are replaced by the spec's — the save check's spec
// agreement rule would otherwise refuse the planted package.
//
// Guard: the destination site's sitemap page kinds must all be covered by
// the source manifest's templates — a planted package missing a kind is a
// package check-site-design refuses on the site, so the rule fails before
// writing anything and names the missing kinds.

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { load as loadYaml } from 'js-yaml';
import { parseSitePackage, SITE_PACKAGE_DIR } from '../../../skills/_shared/libraries/site-design';

// Function declaration (not an arrow): the project tsc only treats
// never-returning calls as terminators inside nested closures when the
// callee is a function declaration.
function fail(message: string): never {
  throw new Error('[homepage-lookalike] ' + message);
}

const filesUnder = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isFile() ? [entry.name] : filesUnder(join(dir, entry.name)).map((name) => entry.name + '/' + name),
  );

const TOKEN_RE = /\{\{\s*([^{}]+?)\s*\}\}/g;

// Every 1-based {{display.line.<n>}} index the html binds that exceeds the
// given lines[] count. Shared by the run-local line-bindings self-check
// (check-homepage-line-bindings.ts).
export const displayLineOverruns = (homeHtml: string, lineCount: number): number[] => {
  const indexes = new Set<number>();
  for (const match of homeHtml.matchAll(TOKEN_RE)) {
    const normalized = match[1]!.trim();
    const lineMatch = /^display\.line\.(\d+)$/.exec(normalized);
    if (lineMatch !== null && Number.parseInt(lineMatch[1] as string, 10) > lineCount) {
      indexes.add(Number.parseInt(lineMatch[1] as string, 10));
    }
  }
  return [...indexes].sort((a, b) => a - b);
};

// The page kinds the site's sitemap uses, the same set check-site-design
// validates the package's templates against.
const sitemapKinds = (siteRoot: string): string[] => {
  const sitemapPath = join(siteRoot, '03-ia', 'sitemap.json');
  if (!existsSync(sitemapPath)) fail('destination sitemap missing: ' + sitemapPath);
  const sitemap = JSON.parse(readFileSync(sitemapPath, 'utf8')) as { pages?: unknown };
  if (!Array.isArray(sitemap.pages)) fail('destination sitemap pages is not an array: ' + sitemapPath);
  return sitemap.pages.map((page: unknown, index: number) => {
    const kind = page === null || typeof page !== 'object' ? undefined : (page as { page_kind?: unknown }).page_kind;
    if (typeof kind !== 'string' || kind === '') {
      fail('destination sitemap page ' + String(index) + ' carries no page_kind: ' + sitemapPath);
    }
    return kind;
  });
};

// Byte-copy srcRoot's site design package onto destRoot and reset the copied
// manifest's revision/repairs_used/acceptance (direction stays: it is the
// authored intent the package carries). The precondition runs before any
// write: every kind in the destination sitemap must have a source template,
// so the planted tree can never be one check-site-design would refuse.
export function instantiatePlantedLookalike(srcRoot: string, destRoot: string, revision = 1): { written: string[] } {
  const srcPackageDir = join(srcRoot, SITE_PACKAGE_DIR);
  const manifestPath = join(srcPackageDir, 'manifest.json');
  if (!existsSync(manifestPath)) fail('source site carries no ' + SITE_PACKAGE_DIR + '/manifest.json: ' + srcRoot);
  const manifestText = readFileSync(manifestPath, 'utf8');
  const declared = new Set(Object.keys(parseSitePackage(manifestText).templates));
  const missing = [...new Set(sitemapKinds(destRoot))].filter((kind) => !declared.has(kind));
  if (missing.length > 0) {
    fail('planted precondition: no template in the source package for destination sitemap kind(s) ' + missing.join(', '));
  }

  const destPackageDir = join(destRoot, SITE_PACKAGE_DIR);
  rmSync(destPackageDir, { recursive: true, force: true });
  mkdirSync(dirname(destPackageDir), { recursive: true });
  cpSync(srcPackageDir, destPackageDir, { recursive: true });
  // The rewrite patches the raw manifest keys so every other field keeps its
  // authored shape — the parse normalizes font files (decoding weight and
  // style from the filename), and writing it back would mutate the copy.
  const raw = JSON.parse(manifestText) as Record<string, unknown>;
  // The destination spec sits at <artifact_root>/00-network/homepage-design-specs/<site>.yaml
  // (the path design-prep emits). A spec carrying cycle or repair_cycle_id —
  // by key presence, so an explicit null stamp counts — overrides the copied
  // manifest's bookkeeping, mirroring the worker contract the save check's
  // spec agreement rule enforces. An unreadable spec is a hard fail: this is
  // a recording helper, never silent.
  const specPath = join(dirname(destRoot), '00-network', 'homepage-design-specs', basename(destRoot) + '.yaml');
  let aligned: Record<string, unknown> = {};
  if (existsSync(specPath)) {
    let spec: unknown;
    try {
      spec = loadYaml(readFileSync(specPath, 'utf8'));
    } catch (error) {
      fail('destination design spec fails to parse: ' + specPath + ': ' + (error instanceof Error ? error.message : String(error)));
    }
    if (spec !== null && typeof spec === 'object') {
      const entries = spec as Record<string, unknown>;
      aligned = {
        ...('cycle' in entries ? { cycle: entries.cycle } : {}),
        ...('repair_cycle_id' in entries ? { repair_cycle_id: entries.repair_cycle_id } : {}),
      };
    }
  }
  const rewritten = { ...raw, revision, repairs_used: 0, acceptance: null, ...aligned };
  writeFileSync(join(destPackageDir, 'manifest.json'), JSON.stringify(rewritten, null, 2) + '\n');
  return { written: filesUnder(destPackageDir) };
}
