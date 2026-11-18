/**
 * Shared page-rendering helpers: markdown body -> semantic-carrier HTML plus
 * the photo/safety helpers the package renderer and the photo target catalog
 * consume. The pooled module renderers (header, hero, hierarchy, columns,
 * footer) and the document assemblers are retired — every live render path
 * expands site-design package templates instead (renderer-package-cutover).
 * No raw HTML is allowed in page markdown.
 */

import MarkdownIt, { type MarkdownIt as MarkdownItInstance, type Token } from 'markdown-it';
import type { PlacedPhoto } from '../templates/context';
import { esc, escAttr } from '../templates/context';
import { SATELLITE_MARKDOWN_OPTIONS } from '../../../shared/satellite-markdown/body-h1';
import { decodeHtml } from '../../../../shared/html-entities';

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

/**
 * Body markdown as plain text for JSON-LD fills (articleBody, QA answer text):
 * same createMarkdown() tokenize as parseBodyBlocks, block text joined by ' '.
 * Images contribute nothing; inline formatting, list and quote markers drop.
 */
export function bodyPlainText(body: string): string {
  const tokens = createMarkdown().parse(body, {});
  const blocks: string[] = [];
  let parts: string[] = [];
  const flush = (): void => {
    const text = decodeHtml(parts.join(' ').replace(/\s+/g, ' ')).trim();
    if (text.length > 0) blocks.push(text);
    parts = [];
  };
  let index = 0;
  while (index < tokens.length) {
    // Same top-level grouping as parseBodyBlocks: the first token opens the
    // block, members continue while nesting or level keeps them inside it.
    const group = [tokens[index] as Token];
    let depth = (tokens[index] as Token).nesting;
    index += 1;
    while (index < tokens.length && (depth > 0 || (tokens[index] as Token).level > 0)) {
      const token = tokens[index] as Token;
      group.push(token);
      depth += token.nesting;
      index += 1;
    }
    for (const token of group) {
      if (token.type === 'fence' || token.type === 'code_block') {
        parts.push(token.content);
        continue;
      }
      if (token.type !== 'inline' || !Array.isArray(token.children)) continue;
      // Each inline token is one line-ish unit (paragraph, heading, list item,
      // table cell); list items and cells must not fuse, so each is a part.
      parts.push(
        token.children
          .map((child) =>
            child.type === 'image'
              ? ''
              : child.type === 'softbreak' || child.type === 'hardbreak'
                ? ' '
                : child.content
          )
          .join('')
      );
    }
    flush();
  }
  return blocks.join(' ');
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

export function photoImg(photo: PlacedPhoto, extraClass: string): string {
  const cls = extraClass === '' ? '' : ' class="' + extraClass + '"';
  const candidates = photo.srcset ?? [];
  const bound =
    '(min-width: ' + String(photo.width) + 'px) ' + String(photo.width) + 'px, 100vw';
  const srcset =
    candidates.length === 0
      ? ''
      : ' srcset="' +
        candidates.map((candidate) => escAttr(candidate.href) + ' ' + String(candidate.width) + 'w').join(', ') +
        '" sizes="' +
        (photo.loading === 'eager' ? bound : 'auto, ' + bound) +
        '"';
  return (
    '<img' +
    cls +
    ' src="' +
    escAttr(photo.href) +
    '" width="' +
    String(photo.width) +
    '" height="' +
    String(photo.height) +
    '"' +
    ' style="max-width: min(100%, ' +
    String(photo.width) +
    'px); max-height: ' +
    String(photo.height) +
    'px"' +
    srcset +
    ' loading="' +
    photo.loading +
    '"' +
    (photo.loading === 'eager' ? ' fetchpriority="high"' : '') +
    ' alt="' +
    escAttr(photo.decorative ? '' : photo.alt) +
    '">'
  );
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
export function bodyWithPhotos(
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

export function jsonLdBlock(graph: unknown[]): string {
  if (graph.length === 0) return '';
  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
  return '<script type="application/ld+json">' + json + '</scr' + 'ipt>';
}

export function canonicalUrl(siteUrl: string, urlPath: string): string {
  return siteUrl + urlPath;
}
