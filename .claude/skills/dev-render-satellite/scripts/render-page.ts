/**
 * Single-page rendering: markdown body -> semantic-carrier HTML, variant module
 * application, and document assembly. Authored footer markup is stripped from the
 * markdown and re-emitted through the renderer's own footer module so dist shape
 * stays uniform across content sources.
 */

import MarkdownIt from 'markdown-it';
import type { PageContext, RenderedPage } from '../templates/context';
import { esc, escAttr } from '../templates/context';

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
  bodyMarkdown: string; // post-frontmatter body, trailing authored <footer> may be present
  schemaGraph: unknown[]; // 02-schema payload for this slug
}

export interface ExtractedFooter {
  body: string;
  authoredLink: { url: string; text: string } | null;
}

const AUTHORED_FOOTER_RE = /<footer[^>]*>([\s\S]*?)<\/footer>\s*$/;
const AUTHORED_ANCHOR_RE = /<a\s+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/;
const FENCE_RE = /(`{3,}|~{3,})[^\n]*\n[\s\S]*?\n\1/g;
const CODE_SPAN_RE = /`+[^`]*`+/g;
const RAW_TAG_RE = /<(\/?)([a-zA-Z][a-zA-Z0-9]*)[^>]*>/g;

/** Strip fenced code and inline code spans before raw-HTML scanning so examples never false-positive. */
function bodyWithoutCode(body: string): string {
  return body.replace(FENCE_RE, '').replace(CODE_SPAN_RE, '');
}

/** Remove the authored footer block; extract its client anchor for re-emission. */
export function extractAuthoredFooter(body: string, urlPath: string): ExtractedFooter {
  const match = body.match(AUTHORED_FOOTER_RE);
  if (!match) return { body, authoredLink: null };
  const inner = match[1] ?? '';
  const anchorMatch = inner.match(AUTHORED_ANCHOR_RE);
  const authoredLink = anchorMatch
    ? { url: anchorMatch[1] as string, text: (anchorMatch[2] as string).replace(/<[^>]+>/g, '').trim() }
    : null;
  const stripped = inner.replace(AUTHORED_ANCHOR_RE, '');
  if (/<[a-zA-Z]/.test(stripped)) {
    halt('RAW_HTML_IN_PAGE', 'page ' + urlPath + ': authored footer contains markup beyond a single <a>');
  }
  return { body: body.slice(0, match.index).trimEnd(), authoredLink };
}

/** Halts RAW_HTML_IN_PAGE naming the page url_path on any raw tag outside code and the authored footer. */
export function assertNoRawHtml(body: string, urlPath: string): void {
  const scan = bodyWithoutCode(body);
  for (const match of scan.matchAll(RAW_TAG_RE)) {
    const tag = (match[2] as string).toLowerCase();
    halt('RAW_HTML_IN_PAGE', 'page ' + urlPath + ': raw <' + tag + '> markup is not allowed in satellite pages');
  }
}

/** markdown-it renderer with carrier classes applied at emission time. */
export function markdownBodyToHtml(body: string): string {
  const md = new MarkdownIt({ html: false, linkify: false });
  md.renderer.rules.paragraph_open = (tokens, idx) => (tokens[idx].hidden ? '' : '<p class="text-role-body">');
  const tagAt = (tokens: Parameters<typeof md.renderer.renderToken>[0], idx: number): string => (tokens[idx] as { tag: string }).tag;
  md.renderer.rules.heading_open = (tokens, idx) => '<' + tagAt(tokens, idx) + ' class="text-role-heading">';
  md.renderer.rules.list_item_open = () => '<li class="text-role-body">';
  md.renderer.rules.blockquote_open = () => '<blockquote class="accent-block text-role-body">';
  md.renderer.rules.table_open = () => '<table class="text-role-body">';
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
  return md.render(body);
}

function navList(ctx: PageContext): string {
  const items = ctx.nav
    .map((entry) => '<li><a class="text-role-link" href="' + escAttr(entry.urlPath) + '">' + esc(entry.title) + '</a></li>')
    .join('');
  return '<nav aria-label="Site"><ul>' + items + '</ul></nav>';
}

function headerModule(ctx: PageContext): string {
  const brand =
    '<a class="text-role-heading" href="/"><img class="site-logo" src="' +
    escAttr(ctx.assets.logo) + '" alt="">' + esc(ctx.businessName) + '</a>';
  const variant = ctx.assignment.header_nav;
  if (variant === 'brand-center') {
    return '<header class="site-header brand-center bg-surface-card"><div class="container">' + brand + navList(ctx) + '</div></header>';
  }
  if (variant === 'nav-minimal') {
    return '<header class="site-header bg-surface-card"><div class="container">' + brand + '</div></header>';
  }
  return '<header class="site-header bg-surface-card"><div class="container">' + brand + navList(ctx) + '</div></header>';
}

function heroModule(ctx: PageContext, source: PageSource): string {
  const title = '<h1 class="text-role-heading">' + esc(source.title) + '</h1>';
  const lede = '<p class="text-role-muted">' + esc(source.metaDescription) + '</p>';
  const variant = ctx.assignment.hero;
  if (variant === 'hero-split') {
    return '<section class="hero hero-split bg-surface-elevated"><div class="container">' + title + lede + '</div></section>';
  }
  if (variant === 'hero-plain') {
    return '<section class="hero"><div class="container">' + title + '</div></section>';
  }
  return '<section class="hero"><div class="container">' + title + lede + '</div></section>';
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

function contentModule(ctx: PageContext, _source: PageSource, bodyHtml: string): string {
  if (ctx.assignment.columns === 'two-col') {
    const aside =
      '<aside class="bg-surface-card"><nav aria-label="Section"><ul>' +
      ctx.nav.map((entry) => '<li><a class="text-role-link" href="' + escAttr(entry.urlPath) + '">' + esc(entry.title) + '</a></li>').join('') +
      '</ul></nav></aside>';
    return '<div class="layout-two-col"><div>' + bodyHtml + '</div>' + aside + '</div>';
  }
  return '<div class="layout-single">' + bodyHtml + '</div>';
}

function footerModule(ctx: PageContext, authoredLink: { url: string; text: string } | null): string {
  const clientLink = ctx.clientLink;
  const link = clientLink ?? authoredLink;
  const linkHtml = link
    ? '<p><a class="text-role-link" href="' + escAttr(link.url) + '">' + esc(link.text.length > 0 ? link.text : link.url) + '</a></p>'
    : '';
  const copyright = '<p class="text-role-muted">&copy; ' + esc(ctx.businessName) + '</p>';
  if (ctx.assignment.footer === 'grid') {
    return (
      '<footer class="site-footer grid bg-surface-card"><div class="container"><div class="footer-cols"><div>' +
      copyright +
      '</div><div>' +
      linkHtml +
      '</div></div></div></footer>'
    );
  }
  return '<footer class="site-footer bg-surface-card"><div class="container">' + copyright + linkHtml + '</div></footer>';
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
): { page: RenderedPage; authoredLink: { url: string; text: string } | null } {
  const extracted = extractAuthoredFooter(source.bodyMarkdown, source.urlPath);
  assertNoRawHtml(extracted.body, source.urlPath);
  const bodyHtml = markdownBodyToHtml(extracted.body);
  const head =
    '<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
    '<title>' + esc(source.title) + ' | ' + esc(ctx.businessName) + '</title>' +
    '<meta name="description" content="' + escAttr(source.metaDescription) + '">' +
    '<link rel="stylesheet" href="' + escAttr(ctx.assets.stylesheet) + '">' +
    '<link rel="icon" type="image/svg+xml" href="' + escAttr(ctx.assets.logo) + '">' +
    '<link rel="canonical" href="' + escAttr(canonicalUrl(ctx.siteUrl, source.urlPath)) + '">' +
    '<meta property="og:title" content="' + escAttr(source.title) + '">' +
    '<meta property="og:description" content="' + escAttr(source.metaDescription) + '">' +
    '<meta property="og:url" content="' + escAttr(canonicalUrl(ctx.siteUrl, source.urlPath)) + '">' +
    '<meta property="og:image" content="' + escAttr(ctx.siteUrl + ctx.assets.ogCard) + '">' +
    // JSON-LD is embedded exactly as read from 02-schema (plan D4: renderer readers never rewrite payloads).
    jsonLdBlock(source.schemaGraph);
  const html =
    '<!doctype html><html lang="en"><head>' + head + '</head>' +
    '<body class="bg-surface-base">' +
    '<a class="skip-link text-role-link" href="#main">Skip to content</a>' +
    headerModule(ctx) +
    heroModule(ctx, source) +
    '<main id="main" class="container">' + breadcrumbs(ctx, source, titleByPath) + contentModule(ctx, source, bodyHtml) + '</main>' +
    footerModule(ctx, extracted.authoredLink) +
    '</body></html>';
  return {
    page: {
      urlPath: source.urlPath,
      title: source.title,
      metaDescription: source.metaDescription,
      pageKind: source.pageKind,
      html
    },
    authoredLink: extracted.authoredLink
  };
}

/** 404 reuses the site chrome so personas differ, but carries no page payload. */
export function render404(ctx: PageContext): RenderedPage {
  const source: PageSource = {
    urlPath: '/404',
    title: 'Page not found',
    metaDescription: 'The requested page does not exist on ' + ctx.businessName + '.',
    pageKind: 'not_found',
    depth: 0,
    parentUrlPath: null,
    bodyMarkdown: 'This address does not match any published page. Use the navigation to reach a real section.',
    schemaGraph: []
  };
  return renderPage(ctx, source, new Map()).page;
}
