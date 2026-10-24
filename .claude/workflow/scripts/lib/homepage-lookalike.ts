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
