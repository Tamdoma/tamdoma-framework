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
//
// Bindings (the D6 repair-allowance rule): the planted copy must resolve
// against site-2's own facts without any repair wave, because a repair wave
// writes repairs_used 1 and spends the one variety-review allowance verify
// picks on. The caller passes the committed bindingRemap (site-1 token ids
// that exist only on site-1 rewritten to their site-2 counterparts inside
// the planted home.html copy) and the destination site's precondition
// facts; the rule fails before writing anything when a binding token still
// cannot resolve or a copy group is unbound.

import { existsSync, mkdirSync, readdirSync, readFileSync, copyFileSync, writeFileSync } from 'node:fs';
import { dirname, join, sep } from 'node:path';
import sharp from 'sharp';
import { parseHomepageDesignManifest, type HomepageDesignManifest } from '../../../skills/_shared/libraries/homepage-design';
import { sha256 } from '../../../hooks/infrastructure/hash-canonical';
import { listPhotoTargets } from '../../../skills/dev-render-satellite/scripts/photo-targets';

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

// The destination site's binding facts (loadDesignFacts fields the resolver
// checks against). 'opening' names the pre-h2 copy group.
export interface LookalikePrecondition {
  copyGroupIds: (string | null)[];
  displayLineCount: number;
  hasDisplay: boolean;
  navIds: ReadonlySet<string>;
  routeSlugs: ReadonlySet<string>;
  photoSlots: ReadonlySet<string>;
}

const TOKEN_RE = /\{\{\s*([^{}]+?)\s*\}\}/g;
const OPENING = 'opening';

// Every 1-based {{display.line.<n>}} index the html binds that exceeds the
// given lines[] count. Shared by the planted precondition and the run-local
// line-bindings self-check (check-homepage-line-bindings.ts).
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

interface BindingToken { raw: string; normalized: string; kind: string; id: string | null }

const parseToken = (normalized: string): { kind: string; id: string | null } => {
  if (normalized === 'contact') return { kind: 'contact', id: null };
  const dot = normalized.indexOf('.');
  if (dot < 0) return { kind: normalized, id: null };
  return { kind: normalized.slice(0, dot), id: normalized.slice(dot + 1) };
};

// Extract, remap and validate every {{ kind.id }} token. Returns the tokens
// post-remap plus the rewritten home.html text.
const remapAndCheck = (
  homeHtml: string,
  remap: Record<string, string>,
  pre: LookalikePrecondition,
): { html: string; tokens: BindingToken[] } => {
  const tokens: BindingToken[] = [];
  const html = homeHtml.replace(TOKEN_RE, (raw, inner: string) => {
    const trimmed = inner.trim();
    const remapped = remap[trimmed] ?? trimmed;
    const { kind, id } = parseToken(remapped);
    tokens.push({ raw, normalized: remapped, kind, id });
    return '{{' + remapped + '}}';
  });

  const copyKey = (id: string | null): string => (id === null || id === OPENING ? OPENING : id);
  const required = new Set(pre.copyGroupIds.map(copyKey));
  const bound = new Set<string>();
  for (const token of tokens) {
    const label = '{{' + token.normalized + '}}';
    if (token.kind === 'copy') {
      const id = copyKey(token.id);
      if (!required.has(id)) fail('planted precondition: copy group ' + JSON.stringify(id) + ' missing on the destination site');
      if (bound.has(id)) fail('planted precondition: copy.' + id + ' bound more than once');
      bound.add(id);
    } else if (token.kind === 'display') {
      if (!pre.hasDisplay) fail('planted precondition: ' + label + ' bound but the destination has no home-display.json');
      const lineMatch = /^line\.(\d+)$/.exec(token.id ?? '');
      if (token.id === 'headline') { /* the h1 shape is the resolver's own check */ }
      else if (lineMatch === null) fail('planted precondition: unknown display binding ' + label);
      else if (Number.parseInt(lineMatch[1] as string, 10) > pre.displayLineCount) {
        fail('planted precondition: ' + label + ' exceeds the destination display lines (' + pre.displayLineCount + ')');
      }
    } else if (token.kind === 'nav') {
      if (token.id === null || !pre.navIds.has(token.id)) fail('planted precondition: no nav entry for ' + label);
    } else if (token.kind === 'route') {
      if (token.id === null || !pre.routeSlugs.has(token.id)) fail('planted precondition: no sitemap slug for ' + label);
    } else if (token.kind === 'contact') {
      // contact resolves unconditionally
    } else if (token.kind === 'photo') {
      const id = token.id === null ? null : token.id.endsWith('.alt') ? token.id.slice(0, -4) : token.id;
      if (id === null || !pre.photoSlots.has(id)) fail('planted precondition: no placed photo slot for ' + label + ' (destination photos.json entries stay empty)');
    } else {
      fail('planted precondition: unknown binding kind ' + label);
    }
  }
  for (const id of required) {
    if (!bound.has(id)) fail('planted precondition: copy group ' + JSON.stringify(id) + ' is unbound in the planted home.html');
  }
  return { html, tokens };
};

// Photo placements for the planted site: a source design may bind any
// {{photo.<target>}} its model picked (G15 died on {{photo.hero}}), so every
// bound target the destination lacks is planted — a generated jpg under
// 06-images/pages/<home>/ plus the photos.json entry and the home body's
// content hash. Bound targets the destination's home catalog cannot serve
// remap onto 'hero' (always legal); the returned map merges those entries
// into the command's committed bindingRemap.
export async function ensurePlantedPhotoSlots(input: {
  siteRoot: string;
  srcDesignDir: string;
  bindingRemap: Record<string, string>;
}): Promise<{ remap: Record<string, string>; planted: string[] }> {
  const homeHtml = readFileSync(join(input.srcDesignDir, 'home.html'), 'utf8');
  const remap = { ...input.bindingRemap };

  // Bound photo tokens post-remap; .alt tokens bind the same slot as their
  // base id and must keep their .alt suffix when remapped.
  const photoTokens: { trimmed: string; slotId: string; alt: boolean }[] = [];
  const bound = new Set<string>();
  for (const match of homeHtml.matchAll(TOKEN_RE)) {
    const trimmed = (match[1] as string).trim();
    const remapped = remap[trimmed] ?? trimmed;
    const { kind, id } = parseToken(remapped);
    if (kind !== 'photo') continue;
    const slotId = id === null ? null : id.endsWith('.alt') ? id.slice(0, -4) : id;
    if (slotId === null) { fail('planted precondition: photo binding ' + trimmed + ' carries no target'); continue; }
    photoTokens.push({ trimmed, slotId, alt: id!.endsWith('.alt') });
    bound.add(slotId);
  }
  if (bound.size === 0) return { remap, planted: [] };

  // Destination's home slug from the sitemap (url_path "/").
  const sitemap = JSON.parse(readFileSync(join(input.siteRoot, '03-ia', 'sitemap.json'), 'utf8')) as {
    pages: { slug: string; url_path: string }[];
  };
  const homeSlug = (sitemap.pages.find((page) => page.url_path === '/') ?? sitemap.pages[0])?.slug;
  if (typeof homeSlug !== 'string') fail('destination sitemap carries no home slug');
  const catalog = listPhotoTargets(input.siteRoot, homeSlug);
  const legalTargets = new Set<string>([
    'hero',
    ...catalog.sections.map((section) => section.id),
    ...catalog.blocks.map((block) => block.index + ':before'),
    ...catalog.blocks.map((block) => block.index + ':after'),
  ]);
  // Existing photos.json entries for the home page occupy their targets.
  const photosPath = join(input.siteRoot, '06-images', 'photos.json');
  const photosDoc = existsSync(photosPath)
    ? (JSON.parse(readFileSync(photosPath, 'utf8')) as { entries: unknown[]; _content_hashes: Record<string, string> })
    : { entries: [] as unknown[], _content_hashes: {} as Record<string, string> };
  const occupied = new Set(
    (photosDoc.entries as { page?: unknown; target?: unknown }[])
      .filter((entry) => entry.page === homeSlug && typeof entry.target === 'string')
      .map((entry) => entry.target as string),
  );

  const pageDir = join(input.siteRoot, '06-images', 'pages', homeSlug);
  const planted: string[] = [];
  const ensureTarget = async (target: string): Promise<void> => {
    if (occupied.has(target)) return;
    const file = 'planted-' + target.replace(/[^a-z0-9]+/g, '-') + '.jpg';
    mkdirSync(pageDir, { recursive: true });
    await sharp({
      create: { width: 1280, height: 720, channels: 3, background: { r: 94, g: 96, b: 102 } },
    }).jpeg({ quality: 80 }).toFile(join(pageDir, file));
    const placement = target === 'hero' ? 'hero-image' : /^\d+:(before|after)$/.test(target) ? 'inline' : 'section-background';
    (photosDoc.entries as Record<string, unknown>[]).push({
      file,
      page: homeSlug,
      placement,
      target,
      decorative: true,
    });
    occupied.add(target);
    planted.push('06-images/pages/' + homeSlug + '/' + file);
  };

  for (const slotId of bound) {
    const target = legalTargets.has(slotId) ? slotId : 'hero';
    await ensureTarget(target);
  }
  // Redirect tokens whose resolved target the destination cannot serve
  // (unknown sections, foreign block indexes) onto 'hero', preserving .alt.
  for (const token of photoTokens) {
    if (legalTargets.has(token.slotId)) continue;
    remap[token.trimmed] = 'photo.hero' + (token.alt ? '.alt' : '');
  }
  if (planted.length === 0) return { remap, planted };

  // _content_hashes pins photos.json to the destination's current home body.
  const pagesDir = join(input.siteRoot, '04-content', 'pages');
  let homeBody: string | null = null;
  for (const file of readdirSync(pagesDir)) {
    if (!file.endsWith('.md')) continue;
    const match = readFileSync(join(pagesDir, file), 'utf8').match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
    if (match === null) continue;
    if (!new RegExp('^slug:\\s*"?' + homeSlug + '"?\\s*$', 'm').test(match[1] as string)) continue;
    homeBody = match[2] as string;
    break;
  }
  if (homeBody === null) { fail('planted photo placement: no home page body under ' + pagesDir); return { remap, planted }; }
  photosDoc._content_hashes[homeSlug] = sha256(homeBody);
  writeFileSync(photosPath, JSON.stringify(photosDoc, null, 2) + '\n');
  return { remap, planted };
}

export function instantiatePlantedLookalike(input: {
  srcDesignDir: string;
  dstDesignDir: string;
  paletteOverride: Record<string, unknown>;
  revision: number;
  bindingRemap?: Record<string, string>;
  precondition?: LookalikePrecondition;
}): { written: string[] } {
  const { srcDesignDir, dstDesignDir, paletteOverride, revision, bindingRemap = {}, precondition } = input;
  for (const required of ['home.html', 'home.css', 'manifest.json']) {
    if (!existsSync(join(srcDesignDir, required))) fail('source design dir lacks ' + required + ': ' + srcDesignDir);
  }
  const manifest: HomepageDesignManifest = parseHomepageDesignManifest(readFileSync(join(srcDesignDir, 'manifest.json'), 'utf8'));
  if (samePalette(manifest.palette, paletteOverride)) fail('palette override equals the source palette');
  if (existsSync(join(dstDesignDir, 'manifest.json'))) fail('destination already holds manifest.json: ' + dstDesignDir);

  // The whole check happens before any write: a failing precondition leaves
  // no partial planted design.
  const srcHomeHtml = readFileSync(join(srcDesignDir, 'home.html'), 'utf8');
  const rewrittenHtml = precondition === undefined
    ? srcHomeHtml
    : remapAndCheck(srcHomeHtml, bindingRemap, precondition).html;

  const srcFontsDir = join(srcDesignDir, 'fonts');
  const files = [
    'home.css',
    ...(existsSync(srcFontsDir) ? filesUnder(srcFontsDir).map((name) => 'fonts/' + name.split(sep).join('/')) : []),
    ...readdirSync(srcDesignDir).filter((name) => name.startsWith('licence')),
  ];
  for (const rel of files) {
    const dst = join(dstDesignDir, rel);
    mkdirSync(dirname(dst), { recursive: true });
    copyFileSync(join(srcDesignDir, rel), dst);
  }
  mkdirSync(dstDesignDir, { recursive: true });
  writeFileSync(join(dstDesignDir, 'home.html'), rewrittenHtml);
  const rewritten: HomepageDesignManifest = {
    ...manifest,
    palette: paletteOverride,
    revision,
    repairs_used: 0,
    acceptance: null,
  };
  writeFileSync(join(dstDesignDir, 'manifest.json'), JSON.stringify(rewritten, null, 2) + '\n');
  return { written: [...files, 'home.html', 'manifest.json'] };
}
