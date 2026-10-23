/**
 * Single-page rendering: markdown body -> semantic-carrier HTML, variant module
 * application, and document assembly. No raw HTML is allowed in page markdown:
 * the client footer link arrives via ctx.clientLink from the link plan, never
 * authored markup.
 */

import MarkdownIt, { type MarkdownIt as MarkdownItInstance, type Token } from 'markdown-it';
import type { PageContext, PlacedPhoto, RenderedPage } from '../templates/context';
import { esc, escAttr } from '../templates/context';
import type { VariantSlot } from './variant-assignment';
import { FAVICON_SIZE } from '../../../shared/favicon-marks/catalog';
import { SATELLITE_MARKDOWN_OPTIONS } from '../../../shared/satellite-markdown/body-h1';

/**
 * The slot module ids this renderer implements. Variants like brand-center or
 * two-col emit their own markup; the base look for each slot is a deliberate
 * default branch (brand-left header, hero-lede's section, standard hierarchy,
 * single columns, single-line footer). The drawable pool in modules.json must
 * be a subset of this table; assignment tests enforce it.
 */
export const RENDERED_MODULES: Record<VariantSlot, readonly string[]> = {
  header_nav: ['brand-left', 'brand-center', 'nav-minimal', 'brand-right'],
  hero: ['hero-lede', 'hero-split', 'hero-plain', 'hero-band'],
  hierarchy: ['standard', 'deep-nav'],
  columns: ['single', 'two-col', 'two-col-left', 'cards'],
  footer: ['single-line', 'grid', 'centered', 'cta'],
};

export class RenderPageHalt extends Error {
  constructor(
    public readonly code: string,
    message: string
  ) {
    super(message);
    this.name = 'RenderPageHalt';
  }
}

function halt(code: string, message: string): never {
  throw new RenderPageHalt(code, message);
}

export interface PageSource {
  urlPath: string;
  title: string;
  metaDescription: string;
  pageKind: string;
  depth: number;
  parentUrlPath: string | null;
  noindex: boolean; // sitemap noindex flag; robots meta, excluded from sitemap.xml and nav
  bodyMarkdown: string; // post-frontmatter body; raw HTML (incl. authored <footer>) halts
  schemaGraph: unknown[]; // 02-schema payload for this slug
}

const FENCE_RE = /(`{3,}|~{3,})[^\n]*\n[\s\S]*?\n\1/g;
const CODE_SPAN_RE = /`+[^`]*`+/g;
const RAW_TAG_RE = /<(\/?)([a-zA-Z][a-zA-Z0-9]*)[^>]*>/g;

/** Strip fenced code and inline code spans before raw-HTML scanning so examples never false-positive. */
function bodyWithoutCode(body: string): string {
  return body.replace(FENCE_RE, '').replace(CODE_SPAN_RE, '');
}

/** Halts RAW_HTML_IN_PAGE naming the page url_path on any raw tag outside code. */
export function assertNoRawHtml(body: string, urlPath: string): void {
  const scan = bodyWithoutCode(body);
  for (const match of scan.matchAll(RAW_TAG_RE)) {
    const tag = (match[2] as string).toLowerCase();
    halt('RAW_HTML_IN_PAGE', 'page ' + urlPath + ': raw <' + tag + '> markup is not allowed in satellite pages');
  }
}

/** markdown-it renderer with carrier classes applied at emission time. */
function createMarkdown(): MarkdownItInstance {
  const md = new MarkdownIt(SATELLITE_MARKDOWN_OPTIONS);
  md.renderer.rules.paragraph_open = (tokens, idx) => (tokens[idx].hidden ? '' : '<p class="text-role-body">');
  const tagAt = (tokens: Parameters<typeof md.renderer.renderToken>[0], idx: number): string => (tokens[idx] as { tag: string }).tag;
  md.renderer.rules.heading_open = (tokens, idx, _options, env) => {
    const tag = tagAt(tokens, idx);
    let idAttr = '';
    if (tag === 'h2' || tag === 'h3') {
      const headingEnv = env as { headingIds?: Map<string, number> };
      const ids = headingEnv.headingIds ?? new Map<string, number>();
      headingEnv.headingIds = ids;
      const base = headingSlug((tokens[idx + 1] as Token | undefined)?.content ?? '');
      const seen = ids.get(base) ?? 0;
      ids.set(base, seen + 1);
      idAttr = ' id="' + (seen === 0 ? base : base + '-' + String(seen + 1)) + '"';
    }
    return '<' + tag + ' class="text-role-heading"' + idAttr + '>';
  };
  md.renderer.rules.list_item_open = () => '<li class="text-role-body">';
  md.renderer.rules.blockquote_open = () => '<blockquote class="accent-block text-role-body">';
  // Tables emit inside a .table-scroll wrapper so the stylesheet can scroll a
  // wide table horizontally instead of letting it widen the page (D4).
  md.renderer.rules.table_open = () => '<div class="table-scroll"><table class="text-role-body">';
  md.renderer.rules.table_close = () => '</table></div>';
  md.renderer.rules.th_open = (tokens, idx) => '<' + tagAt(tokens, idx) + ' class="text-role-heading">';
  md.renderer.rules.td_open = (tokens, idx) => '<' + tagAt(tokens, idx) + ' class="text-role-body">';
  const defaultFence = md.renderer.rules.fence;
  md.renderer.rules.fence = (tokens, idx, options, env, self) => {
    const html = defaultFence ? defaultFence(tokens, idx, options, env, self) : self.renderToken(tokens, idx, options);
    return html.replace('<pre', '<pre class="text-role-muted"');
  };
  const defaultCodeBlock = md.renderer.rules.code_block;
  md.renderer.rules.code_block = (tokens, idx, options, env, self) => {
    const html = defaultCodeBlock ? defaultCodeBlock(tokens, idx, options, env, self) : self.renderToken(tokens, idx, options);
    return html.replace('<pre', '<pre class="text-role-muted"');
  };
  const defaultLinkOpen = md.renderer.rules.link_open;
  md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
    (tokens[idx] as { attrJoin: (name: string, value: string) => void }).attrJoin('class', 'text-role-link');
    return defaultLinkOpen ? defaultLinkOpen(tokens, idx, options, env, self) : self.renderToken(tokens, idx, options);
  };
  return md;
}

export function markdownBodyToHtml(body: string): string {
  return createMarkdown().render(body);
}

/** Heading slug scheme shared with parseBodyBlocks section ids: lowercase alnum runs joined by '-'. */
function headingSlug(text: string): string {
  return text.toLowerCase().match(/[a-z0-9]+/g)?.join('-') || 'section';
}

export interface BodyBlock {
  index: number; // position among the page's top-level markdown blocks
  sectionId: string | null; // data-section id this block belongs to (h2-led sections)
  headingText: string | null; // h2 text when this block opens a new section
  html: string;
  raw: string; // source lines for excerpt hashing
}

/**
 * Split a post-frontmatter body into top-level blocks on the same tokenize the
 * renderer emits, so photo targets and the emission index agree. H2 headings
 * open named sections; blocks before the first h2 sit outside every section.
 * Concatenating block.html reproduces markdownBodyToHtml byte-for-byte.
 */
export function parseBodyBlocks(body: string): BodyBlock[] {
  const md = createMarkdown();
  const tokens = md.parse(body, {});
  const lines = body.split('\n');
  const groups: Token[][] = [];
  let index = 0;
  while (index < tokens.length) {
    const group = [tokens[index] as Token];
    let depth = (tokens[index] as Token).nesting;
    index += 1;
    while (index < tokens.length && (depth > 0 || (tokens[index] as Token).level > 0)) {
      const token = tokens[index] as Token;
      group.push(token);
      depth += token.nesting;
      index += 1;
    }
    groups.push(group);
  }
  const env: { headingIds?: Map<string, number> } = { headingIds: new Map<string, number>() };
  const sectionIds = env.headingIds as Map<string, number>;
  let currentSection: string | null = null;
  return groups.map((group, blockIndex) => {
    const first = group[0] as Token;
    const headingText =
      first.type === 'heading_open' && first.tag === 'h2' ? ((group[1] as Token).content ?? '') : null;
    if (headingText !== null) {
      // The render below consumes this slot via env.headingIds, so an h2's id
      // always equals its data-section id; h3s share the same dedup space.
      const base = headingSlug(headingText);
      const seen = sectionIds.get(base) ?? 0;
      currentSection = seen === 0 ? base : base + '-' + String(seen + 1);
    }
    const mapped = group.filter((token) => token.map !== null);
    const start = mapped.length > 0 ? (mapped[0] as Token).map?.[0] ?? 0 : 0;
    const end = mapped.length > 0 ? (mapped[mapped.length - 1] as Token).map?.[1] ?? start : start;
    return {
      index: blockIndex,
      sectionId: currentSection,
      headingText,
      html: md.renderer.render(group, md.options, env),
      raw: lines.slice(start, end).join('\n')
    };
  });
}

function navList(ctx: PageContext): string {
  const items = ctx.nav
    .map((entry) => '<li><a class="text-role-link" href="' + escAttr(entry.urlPath) + '">' + esc(entry.title) + '</a></li>')
    .join('');
  return '<nav class="bg-surface-card" aria-label="Site"><ul>' + items + '</ul></nav>';
}

/**
 * The one labelled site menu: a native <details> so opening needs no JS, with
 * the single sanctioned inline script: Escape closes the open menu and
 * refocuses its summary, and focus leaving the open menu closes it without
 * moving focus. The glyph span swaps to a close affordance through CSS while
 * open so a JS-off page shows it too. No scroll listener and no menu role.
 */
function siteMenu(ctx: PageContext): string {
  return (
    '<details class="site-menu menu-' +
    escAttr(ctx.chromePlan.mobileMenu) +
    '"><summary class="text-role-link"><span class="menu-icon" aria-hidden="true"></span><span class="menu-label">' +
    esc(ctx.chrome.menuLabel) +
    '</span></summary>' +
    navList(ctx) +
    '</details><script>(function () {' +
    'var menu = document.querySelector("details.site-menu");' +
    'if (!menu) return;' +
    'document.addEventListener("keydown", function (event) {' +
    'if (event.key !== "Escape" || !menu.open) return;' +
    'menu.open = false;' +
    'var button = menu.querySelector("summary");' +
    'if (button) button.focus();' +
    '});' +
    'menu.addEventListener("focusout", function (event) {' +
    'if (!menu.open) return;' +
    'var next = event.relatedTarget;' +
    'if (next === null || !menu.contains(next)) menu.open = false;' +
    '});' +
    '})();</script>'
  );
}

function headerModule(ctx: PageContext): string {
  const brand =
    '<a class="text-role-heading" href="/"><img class="site-mark" src="' +
    escAttr(ctx.assets.favicon) + '" alt=""><span class="brand-text">' +
    esc(ctx.businessName) + '</span></a>';
  const strapline = ctx.chrome.strapline === null
    ? ''
    : '<p class="brand-strapline text-role-muted">' + esc(ctx.chrome.strapline) + '</p>';
  const variant = ctx.assignment.header_nav;
  const headerClass =
    'site-header' +
    (variant === 'brand-left' ? '' : ' ' + variant) +
    ' bg-surface-card';
  // pinned-bar: the sticky element must sit under <body> (a sticky child in a
  // short static header cannot stay pinned), so brand, strapline and the menu
  // details live in the topbar while the static header repeats the nav list
  // for the desktop row. CSS shows exactly one nav per viewport mode.
  if (ctx.chromePlan.headerBehaviour === 'pinned-bar') {
    return (
      '<div class="site-topbar' +
      (variant === 'brand-left' ? '' : ' ' + variant) +
      ' bg-surface-card"><div class="container">' + brand + strapline + siteMenu(ctx) + '</div></div>' +
      '<header class="' + headerClass + '"><div class="container">' + navList(ctx) + '</div></header>'
    );
  }
  const behaviour =
    ctx.chromePlan.headerBehaviour === 'pinned' ? ' data-behaviour="pinned"' : '';
  return (
    '<header class="' + headerClass + '"' + behaviour + '><div class="container">' +
    brand + strapline + siteMenu(ctx) + '</div></header>'
  );
}

function photoImg(photo: PlacedPhoto, extraClass: string): string {
  const cls = extraClass === '' ? '' : ' class="' + extraClass + '"';
  return (
    '<img' +
    cls +
    ' src="' +
    escAttr(photo.href) +
    '" width="' +
    String(photo.width) +
    '" height="' +
    String(photo.height) +
    '" loading="' +
    photo.loading +
    '"' +
    ' alt="' +
    escAttr(photo.decorative ? '' : photo.alt) +
    '">'
  );
}

function heroBgImg(photo: PlacedPhoto): string {
  const srcset = (photo.srcset ?? [])
    .map((candidate) => escAttr(candidate.href) + ' ' + String(candidate.width) + 'w')
    .join(', ');
  return (
    '<img class="hero-bg" src="' +
    escAttr(photo.href) +
    '" width="' +
    String(photo.width) +
    '" height="' +
    String(photo.height) +
    '"' +
    (srcset === '' ? '' : ' srcset="' + srcset + '"') +
    ' loading="eager" fetchpriority="high" alt="' +
    escAttr(photo.decorative ? '' : photo.alt) +
    '">'
  );
}

function heroModule(ctx: PageContext, source: PageSource, photos: PlacedPhoto[]): string {
  const title = '<h1 class="text-role-heading">' + esc(source.title) + '</h1>';
  const lede =
    source.pageKind === 'not_found'
      ? ''
      : '<p class="lede text-role-muted">' + esc(source.metaDescription) + '</p>';
  const variant = ctx.assignment.hero;
  const background = photos.find((photo) => photo.placement === 'hero-background');
  const images = photos.filter((photo) => photo.placement === 'hero-image');
  const imageHtml = images.map((photo) => photoImg(photo, 'hero-photo')).join('');
  const backgroundImg = background ? heroBgImg(background) : '';
  const photoClass = background ? ' hero-has-photo' : '';
  const text = (inner: string): string =>
    background ? '<div class="hero-scrim">' + inner + '</div>' : inner;
  if (variant === 'hero-split') {
    const sideLinks = ctx.nav
      .slice(0, 3)
      .map((entry) => '<li><a class="text-role-link" href="' + escAttr(entry.urlPath) + '">' + esc(entry.title) + '</a></li>')
      .join('');
    const side = '<aside class="hero-side bg-surface-card"><h2 class="text-role-heading">Explore</h2><ul>' + sideLinks + '</ul></aside>';
    return (
      '<section class="hero hero-split bg-surface-elevated' +
      photoClass +
      ' site-hero">' +
      backgroundImg +
      '<div class="container hero-split-grid">' +
      '<div class="hero-text">' + text(title + lede) + imageHtml + '</div>' +
      side +
      '</div></section>'
    );
  }
  if (variant === 'hero-plain') {
    return '<section class="hero hero-plain' + photoClass + ' site-hero">' + backgroundImg + '<div class="container">' + text(title) + imageHtml + '</div></section>';
  }
  if (variant === 'hero-band') {
    // Full-bleed elevated band: the h1 starts at the card's left padding (not
    // the container's centred column), which separates it from every sibling
    // even when the lede is empty.
    return (
      '<section class="hero hero-band bg-surface-elevated' + photoClass + ' site-hero">' + backgroundImg + '<div class="container">' +
      '<div class="' + (background ? 'hero-band-card hero-scrim' : 'hero-band-card bg-surface-card') + '">' + title + lede + '</div>' + imageHtml +
      '</div></section>'
    );
  }
  if (variant === 'hero-lede') {
    return '<section class="hero' + photoClass + ' site-hero">' + backgroundImg + '<div class="container">' + text(title + lede) + imageHtml + '</div></section>';
  }
  halt('VARIANT_MODULE_UNRENDERED', 'hero module ' + variant + ' has no render case');
}

function breadcrumbs(ctx: PageContext, source: PageSource, titleByPath: Map<string, string>): string {
  if (ctx.assignment.hierarchy !== 'deep-nav' || source.depth === 0) return '';
  const crumbs: { href: string; label: string }[] = [{ href: '/', label: 'Home' }];
  const segments = source.urlPath.split('/').filter((segment) => segment.length > 0);
  for (let index = 1; index <= segments.length; index++) {
    const path = '/' + segments.slice(0, index).join('/');
    const isLast = index === segments.length;
    const label = titleByPath.get(path) ?? (segments[index - 1] as string);
    crumbs.push({ href: isLast ? '' : path, label });
  }
  const items = crumbs
    .map((crumb) => (crumb.href === '' ? '<li class="text-role-muted">' + esc(crumb.label) + '</li>' : '<li><a class="text-role-link" href="' + escAttr(crumb.href) + '">' + esc(crumb.label) + '</a></li>'))
    .join('');
  return '<nav class="breadcrumbs" aria-label="Breadcrumb"><ol>' + items + '</ol></nav>';
}

const INLINE_TARGET_RE = /^(\d+):(before|after)$/;

interface InlinePhoto {
  index: number;
  position: 'before' | 'after';
  photo: PlacedPhoto;
}

/**
 * Emit body blocks with section wrappers and inline figures for this page's
 * photos. Only blocks hit by a photo change shape; a page with no entries goes
 * through markdownBodyToHtml instead and stays byte-identical.
 */
function bodyWithPhotos(
  bodyMarkdown: string,
  photos: PlacedPhoto[],
  urlPath: string,
  // Called once per contiguous run of blocks sharing one sectionId; cards
  // groups each run so a section's heading and list stay in one card.
  wrapBlock: (html: string, sectionId: string | null) => string = (html) => html
): string {
  const blocks = parseBodyBlocks(bodyMarkdown);
  const sectionPhotos = new Map<string, PlacedPhoto>();
  const inlinePhotos: InlinePhoto[] = [];
  for (const photo of photos) {
    if (photo.placement === 'section-background') {
      if (!sectionPhotos.has(photo.target)) sectionPhotos.set(photo.target, photo);
      continue;
    }
    const match = photo.target.match(INLINE_TARGET_RE);
    if (photo.placement === 'inline' && match !== null) {
      inlinePhotos.push({ index: Number.parseInt(match[1] as string, 10), position: match[2] as 'before' | 'after', photo });
    } else if (photo.placement === 'inline') {
      halt('PHOTO_TARGET_UNRESOLVED', 'page ' + urlPath + ': photo target "' + photo.target + '" does not resolve');
    }
  }
  const figure = (photo: PlacedPhoto): string =>
    '<figure class="photo-inline">' + photoImg(photo, '') + '</figure>';
  const out: string[] = [];
  let run: string[] = [];
  let runSectionId: string | null = null;
  let openSectionId: string | null = null;
  const closeSection = (): void => {
    if (openSectionId !== null) {
      out.push('</div></section>');
      openSectionId = null;
    }
  };
  for (const block of blocks) {
    const sectionId = block.sectionId;
    const sectionPhoto = sectionId === null ? undefined : sectionPhotos.get(sectionId);
    if (run.length > 0 && sectionId !== runSectionId) {
      out.push(wrapBlock(run.join(''), runSectionId));
      run = [];
    }
    runSectionId = sectionId;
    if (sectionId === null || sectionPhoto === undefined) {
      closeSection();
    } else {
      if (openSectionId !== sectionId) {
        closeSection();
        out.push(
          '<section data-section="' +
            escAttr(sectionId) +
            '" style="background-image: url(\x27' +
            escAttr(sectionPhoto.href) +
            '\x27)"><div class="bg-surface-card">'
        );
        openSectionId = sectionId;
      }
    }
    for (const inline of inlinePhotos) {
      if (inline.index === block.index && inline.position === 'before') run.push(figure(inline.photo));
    }
    run.push(block.html);
    for (const inline of inlinePhotos) {
      if (inline.index === block.index && inline.position === 'after') run.push(figure(inline.photo));
    }
  }
  if (run.length > 0) out.push(wrapBlock(run.join(''), runSectionId));
  closeSection();
  return out.join('');
}

/**
 * The 'cards' columns module: every contiguous run of blocks under one h2-led
 * section becomes one card so the body reads as a stack of bounded panels
 * instead of one column. Reuses the same block split as bodyWithPhotos, then
 * adds inline figures inside their block's card.
 */
function bodyAsCards(bodyMarkdown: string, photos: PlacedPhoto[], urlPath: string): string {
  return bodyWithPhotos(bodyMarkdown, photos, urlPath, (html, sectionId) => {
    const sectionAttr = sectionId === null ? '' : ' data-section="' + escAttr(sectionId) + '"';
    return '<section class="body-card bg-surface-card"' + sectionAttr + '>' + html + '</section>';
  });
}

function contentModule(ctx: PageContext, _source: PageSource, bodyHtml: string): string {
  if (ctx.assignment.columns === 'two-col' || ctx.assignment.columns === 'two-col-left') {
    const aside =
      '<aside class="bg-surface-card"><nav aria-label="Section"><ul>' +
      ctx.nav.map((entry) => '<li><a class="text-role-link" href="' + escAttr(entry.urlPath) + '">' + esc(entry.title) + '</a></li>').join('') +
      '</ul></nav></aside>';
    if (ctx.assignment.columns === 'two-col-left') {
      return '<div class="layout-two-col-left">' + aside + '<div>' + bodyHtml + '</div></div>';
    }
    return '<div class="layout-two-col"><div>' + bodyHtml + '</div>' + aside + '</div>';
  }
  if (ctx.assignment.columns === 'cards') {
    return '<div class="layout-cards">' + bodyHtml + '</div>';
  }
  return '<div class="layout-single">' + bodyHtml + '</div>';
}

function footerModule(ctx: PageContext): string {
  const link = ctx.clientLink;
  const linkHtml = link
    ? '<p><a class="text-role-link" href="' + escAttr(link.url) + '">' + esc(link.text.length > 0 ? link.text : link.url) + '</a></p>'
    : '';
  const contactLink = '<p><a class="text-role-link" href="' + escAttr(ctx.contactUrlPath) + '">Contact</a></p>';
  const copyright = '<p class="text-role-muted">&copy; ' + esc(ctx.businessName) + '</p>';
  const footerLine = '<p class="text-role-muted">' + esc(ctx.chrome.footerLine) + '</p>';
  if (ctx.assignment.footer === 'grid') {
    return (
      '<footer class="site-footer grid bg-surface-card"><div class="container"><div class="footer-cols"><div>' +
      copyright +
      footerLine +
      contactLink +
      '</div><div>' +
      linkHtml +
      '</div></div></div></footer>'
    );
  }
  if (ctx.assignment.footer === 'centered') {
    return (
      '<footer class="site-footer centered bg-surface-card"><div class="container">' +
      copyright + footerLine + contactLink + linkHtml +
      '</div></footer>'
    );
  }
  if (ctx.assignment.footer === 'cta') {
    return (
      '<footer class="site-footer cta bg-surface-card"><div class="container">' +
      '<div class="footer-cta">' + contactLink + linkHtml + '</div>' +
      copyright + footerLine +
      '</div></footer>'
    );
  }
  return '<footer class="site-footer bg-surface-card"><div class="container">' + copyright + footerLine + contactLink + linkHtml + '</div></footer>';
}

function jsonLdBlock(graph: unknown[]): string {
  if (graph.length === 0) return '';
  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
  return '<script type="application/ld+json">' + json + '</scr' + 'ipt>';
}

export function canonicalUrl(siteUrl: string, urlPath: string): string {
  return siteUrl + urlPath;
}

export function renderPage(
  ctx: PageContext,
  source: PageSource,
  titleByPath: Map<string, string>
): { page: RenderedPage } {
  assertNoRawHtml(source.bodyMarkdown, source.urlPath);
  const photos = (ctx.photos ?? []).filter((photo) => photo.page === source.urlPath);
  // A designed homepage renders its bound fragment inside <main>; the
  // renderer still owns head, chrome and the skip link (plan D12).
  const designed = source.urlPath === '/' && ctx.design !== undefined;
  const bodyHtml = designed
    ? ''
    : ctx.assignment.columns === 'cards'
      ? bodyAsCards(source.bodyMarkdown, photos, source.urlPath)
      : photos.length === 0
        ? markdownBodyToHtml(source.bodyMarkdown)
        : bodyWithPhotos(source.bodyMarkdown, photos, source.urlPath);
  const isNotFound = source.pageKind === 'not_found';
  const head =
    '<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
    (source.title === ctx.businessName ? '<title>' + esc(source.title) + '</title>' : '<title>' + esc(source.title) + ' | ' + esc(ctx.businessName) + '</title>') +
    '<meta name="description" content="' + escAttr(source.metaDescription) + '">' +
    (source.noindex || isNotFound ? '<meta name="robots" content="noindex">' : '') +
    '<link rel="stylesheet" href="' + escAttr(ctx.assets.stylesheet) + '">' +
    (designed ? '<link rel="stylesheet" href="' + escAttr((ctx.design as { stylesheet: string }).stylesheet) + '">' : '') +
    (designed ? (ctx.design as { fontPreloads: string[] }).fontPreloads : []).map(
      (href) => '<link rel="preload" as="font" type="font/woff2" crossorigin href="' + escAttr(href) + '">'
    ).join('') +
    (ctx.assets.fontPreload ?? []).map(
      (href) => '<link rel="preload" as="font" type="font/woff2" crossorigin href="' + escAttr(href) + '">'
    ).join('') +
    '<link rel="icon" type="image/png" sizes="' + FAVICON_SIZE + 'x' + FAVICON_SIZE + '" href="' + escAttr(ctx.assets.favicon) + '">' +
    (isNotFound ? '' : '<link rel="canonical" href="' + escAttr(canonicalUrl(ctx.siteUrl, source.urlPath)) + '">') +
    '<meta property="og:title" content="' + escAttr(source.title) + '">' +
    '<meta property="og:description" content="' + escAttr(source.metaDescription) + '">' +
    '<meta property="og:url" content="' + escAttr(canonicalUrl(ctx.siteUrl, source.urlPath)) + '">' +
    '<meta property="og:image" content="' + escAttr(ctx.siteUrl + ctx.assets.ogCard) + '">' +
    // JSON-LD is embedded exactly as read from 02-schema (plan D4: renderer readers never rewrite payloads).
    jsonLdBlock(source.schemaGraph);
  const html =
    '<!doctype html><html lang="en"><head>' + head + '</head>' +
    '<body class="bg-surface-base" data-behaviour="' + escAttr(ctx.chromePlan.headerBehaviour) + '" data-header-variant="' + escAttr(ctx.assignment.header_nav) + '">' +
    '<a class="skip-link text-role-link" href="#main">Skip to content</a>' +
    headerModule(ctx) +
    (designed ? '' : heroModule(ctx, source, photos)) +
    (designed
      ? '<main id="main">' + (ctx.design as { bodyHtml: string }).bodyHtml + '</main>'
      : '<main id="main" class="container">' + breadcrumbs(ctx, source, titleByPath) + contentModule(ctx, source, bodyHtml) + '</main>') +
    footerModule(ctx) +
    '</body></html>';
  return {
    page: {
      urlPath: source.urlPath,
      title: source.title,
      metaDescription: source.metaDescription,
      pageKind: source.pageKind,
      html
    }
  };
}

/** 404 reuses the site chrome so personas differ; copy comes from chrome.json not_found. */
export function render404(ctx: PageContext): RenderedPage {
  const notFound = ctx.chrome.notFound;
  const source: PageSource = {
    urlPath: '/404',
    title: notFound.heading,
    metaDescription: notFound.body,
    pageKind: 'not_found',
    depth: 0,
    parentUrlPath: null,
    noindex: true,
    bodyMarkdown: notFound.body + '\n\n[' + notFound.returnLink + '](/)',
    schemaGraph: []
  };
  return renderPage(ctx, source, new Map()).page;
}
