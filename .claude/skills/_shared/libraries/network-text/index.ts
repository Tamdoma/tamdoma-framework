// One collection rule for all text a satellite network's sites show
// (network-text-inventory, design B1-B9/C5/C8/C9/C10/C12, R1-R12).
//
// collectNetworkText reads every compared site's declared surface once —
// nothing is stored, every caller collects again (C2). repeatGroups names
// the carriers: writer-owned text on a writable site, or on a cycle page of
// a live site mid-update. Plan-owned and renderer-fixed text joins the same
// comparison but never carries (R4). A required source that is missing or
// unparseable is an InputFailure naming site and file (R10).
//
// Site modes come from the ledger row (R9): archived/aborted are never
// compared, live/handed_off/tearing_down compare read-only except their
// cycle-written pages, every other state is writable while affected by the
// last open update cycle and read-only otherwise.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import MarkdownIt, { type Token } from 'markdown-it';
import { parse, HTMLElement, NodeType, type Node } from 'node-html-parser';
import { SentenceSplitterSyntax, split } from 'sentence-splitter';
import { normalizeSentence } from '../sentence-normalize';
export { normalizeSentence };
import {
  chromeStrings,
  normalizeChromeString,
  parseChromeJson,
  sectionRoots,
  type ChromeJson,
} from '../chrome-copy';
import { isRepeatable } from '../../../test-audit-satellite-network/scripts/chrome-repeat';
import { findChromeCollisions } from '../../../write-satellite-content/scripts/dedupe-chrome';
import {
  assertFieldClaimCoverage,
  bodyLinks,
  normalizeSuppliedFacts,
  parseMarkdownDocument,
  type ClaimBinding,
  type DossierGeography,
  type ProvidersDossier,
  type SuppliedFacts,
} from '../../../write-satellite-content/scripts/content-weaver-contract';
import { parseHomeDisplay, type HomeDisplayField } from '../../../write-satellite-content/scripts/home-display';
import { EMPTY_GEOGRAPHY } from '../../../write-satellite-content/scripts/assemble-page';
import { rankedListItems } from '../ranked-list';
import { ideaSlug } from '../../../write-satellite-content/scripts/update-units';
import { affectedSites, openCycleSite } from '../../../../workspaces/seo/satellite-network/lib/update-cycle';
import type { CycleIdea } from '../../../../workspaces/seo/satellite-network/lib/update-cycle';
import type { SiteState } from '../../../../workspaces/seo/satellite-network/lib/site-state';
import { CONTACT_FIELD_PROFILES } from '../../../../workspaces/seo/satellite-network/lib/satellite-vocabulary';
import { loadSitemap } from '../../../arch-differentiate-satellite-anatomy/scripts/sitemap-contract';
import type { Sitemap } from '../../../arch-differentiate-satellite-anatomy/scripts/generate-sitemap';
import {
  hasSitePackage,
  parseSitePackage,
  SITE_PACKAGE_DIR,
  type SitePackage,
  type SitePackageFont,
} from '../site-design';
import type { SitemapPage, SiteInputs } from '../../../dev-render-satellite/scripts/site-dist';
import { loadPhotosFile, SiteRenderHalt } from '../../../dev-render-satellite/scripts/site-dist';
import type { PageSource } from '../../../dev-render-satellite/scripts/render-page';
import type { LinkPlan } from '../../../test-audit-satellite-network/scripts/link-payload-core';
import type { PhotoEntry } from '../../../dev-render-satellite/scripts/photo-image';
import type { NetworkLedger, SatelliteNetworkConfig } from '../../../../workspaces/seo/satellite-network/scripts/satellite-ledger';

// ---------- public types (design interface, literal) ----------

export type OwnerKind = 'writer' | 'plan' | 'renderer';
export type Role = 'body-sentence' | 'heading' | 'label' | 'prose' | 'chrome';
export type Lane = 'content' | 'design' | 'photo';
export type SiteMode = 'writable' | 'cycle-pages' | 'read-only';

export interface TextEntry {
  siteId: string;
  file: string;
  field: string;
  page: string | null;
  text: string;
  norm: string;
  chromeNorm: string | null;
  role: Role;
  owner: OwnerKind;
  lane: Lane | null;
  exempt: boolean;
}

export interface RepeatGroup {
  norm: string;
  entries: TextEntry[];
  carriers: TextEntry[];
}

export interface InputFailure {
  siteId: string;
  file: string;
  reason: string;
}

export interface CollectedNetworkText {
  modes: Map<string, SiteMode>;
  writablePages: Map<string, Set<string>>;
  entries: TextEntry[];
  failures: InputFailure[];
  chromes: { siteId: string; chrome: ChromeJson }[];
}

export interface CollectArgs {
  artifactRoot: string;
  ledger: NetworkLedger;
  config: SatelliteNetworkConfig;
  dossier: ProvidersDossier;
  requiredSiteIds?: ReadonlySet<string>;
}

// ---------- R12: recursive declaration of text inputs ----------

// Every declared string the renderer may consume names 'text' (the
// collector reads it) or 'not text' (a path, hash, flag or id); every
// object maps its declared keys the same way; 'opaque' marks a shape the
// collector does not see through (free records, schema payloads, persona).
// An input type gaining a string field without a declaration breaks the
// satisfies constraint: the added key is not covered by Decl's record and
// typecheck fails (criterion 8; readiness proofs O3/O7).
export type Decl<T> =
  T extends string | number | boolean | null | undefined ? 'text' | 'not text'
    : T extends readonly (infer I)[]
      ? I extends string | number | boolean ? 'text' | 'not text' | 'opaque' : Decl<I>
    : T extends object
      ? string extends keyof T
        ? T extends Record<string, string> ? 'text' | 'opaque' : 'opaque'
        : { [K in keyof T]-?: Decl<T[K]> }
    : 'opaque';

const CLAIM_DECL: Decl<ClaimBinding> = {
  // Claim bindings assert provenance; they are marks (exemption input), not
  // shown text — 'not text' keeps them out of the compared surface.
  claim: 'not text',
  provider: 'not text',
  dossier_ref: { kind: 'not text', key: 'not text' },
  source_url: 'not text',
  observed_at: 'not text',
};

const HOME_DISPLAY_FIELD_DECL: Decl<HomeDisplayField> = {
  text: 'text',
  claims: CLAIM_DECL,
};

const CHROME_DECL: Decl<ChromeJson> = {
  _schema_version: 'not text',
  site_id: 'not text',
  nav_routes: 'not text',
  nav_labels: 'text',
  menu_label: 'text',
  not_found: { heading: 'text', body: 'text', return_link: 'text' },
  footer_line: 'text',
  strapline: 'text',
};

const SITEMAP_PAGE_DECL: Decl<SitemapPage> = {
  url_path: 'not text',
  slug: 'not text',
  page_kind: 'not text',
  parent_url_path: 'not text',
  display_title: 'text',
  depth: 'not text',
  noindex: 'not text',
  contact_pair: { field_profile: 'not text', layout: 'not text' },
  providers: 'text',
  provider_name: 'text',
};

const LINK_PLAN_DECL: Decl<LinkPlan> = {
  site_placement: 'not text',
  rank_topn_slug: 'not text',
  client_url: 'not text',
  pages: {
    slug: 'not text',
    page_kind: 'not text',
    client_link: {
      url: 'not text',
      anchor_type: 'not text',
      anchor_text: 'text',
      position: 'not text',
    },
  },
};

const FONT_DECL: Decl<SitePackageFont> = {
  family: 'not text',
  role: 'not text',
  licence: 'not text',
  licence_path: 'not text',
  files: {
    path: 'not text',
    sha256: 'not text',
    first_screen: 'not text',
    weight: 'not text',
    style: 'not text',
  },
};

const SITE_PACKAGE_DECL: Decl<SitePackage> = {
  manifest_version: 'not text',
  cycle: 'not text',
  revision: 'not text',
  repairs_used: 'not text',
  repair_cycle_id: 'not text',
  theme_mode: 'not text',
  direction: 'not text',
  palette: 'opaque',
  fonts: FONT_DECL,
  // Declared file paths are not text; the collector reads the files' own
  // text (heading elements, links, attributes, literal runs).
  templates: 'opaque',
  chrome: 'not text',
  stylesheet: 'not text',
  logo: 'not text',
  mark: 'not text',
  acceptance: 'opaque',
};

const SITE_INPUTS_DECL: Decl<SiteInputs> = {
  siteRoot: 'not text',
  distDir: 'not text',
  buildDir: 'not text',
  // The persona file's business_name is collected as plan-owned site text;
  // the rest of the persona's prose is writer instruction, never rendered.
  persona: 'opaque',
  siteUrl: 'not text',
  seed: 'not text',
  sitemapPages: SITEMAP_PAGE_DECL,
  pagesDir: 'not text',
  schemaPages: 'opaque',
  linkPlan: LINK_PLAN_DECL,
  linkPlanClientLink: { url: 'not text', text: 'text' },
  siteType: 'not text',
  contactUrlPath: 'not text',
  chrome: CHROME_DECL,
  homeDisplay: {
    schema_version: 'not text',
    headline: HOME_DISPLAY_FIELD_DECL,
    lines: HOME_DISPLAY_FIELD_DECL,
  },
};

const PAGE_SOURCE_DECL: Decl<PageSource> = {
  urlPath: 'not text',
  title: 'text',
  metaDescription: 'text',
  pageKind: 'not text',
  depth: 'not text',
  parentUrlPath: 'not text',
  noindex: 'not text',
  bodyMarkdown: 'text',
  schemaGraph: 'opaque',
};

const PHOTO_ENTRY_DECL: Decl<PhotoEntry> = {
  file: 'not text',
  page: 'not text',
  placement: 'not text',
  target: 'not text',
  decorative: 'not text',
  alt: 'text',
};

// Referenced so the declarations stay live in the module graph; adding a
// field to any declared input type without declaring it fails typecheck.
export const TEXT_INPUT_DECLS = {
  SiteInputs: SITE_INPUTS_DECL,
  SitemapPage: SITEMAP_PAGE_DECL,
  PageSource: PAGE_SOURCE_DECL,
  ChromeJson: CHROME_DECL,
  HomeDisplayField: HOME_DISPLAY_FIELD_DECL,
  PhotoEntry: PHOTO_ENTRY_DECL,
  SitePackage: SITE_PACKAGE_DECL,
  LinkPlan: LINK_PLAN_DECL,
};

// ---------- one reader, two projections ----------

// The same token walk produces today's evidence surface (text + image
// children only; autolink/linkify labels, inline code and inline html
// dropped) and the compared surface (code_inline and html_inline text
// kept). html_blocks and table cells emit only on the compared side, so
// criterion 10's evidence doc is byte-stable by construction.
export interface TextUnit {
  text: string;
  olOrd: number;
  liOrd: number;
  kind: 'sentence' | 'cell' | 'html';
}

// Prose is collected from markdown-it tokens: inline text inside paragraphs,
// including list-item paragraphs whose markers never reach the inline token,
// and splits each block with sentence-splitter so decimals and bare domains
// compare whole. html: true so HTML markup never reads as prose; linkify:
// false so bare URLs and domains stay text like assemble-page's instance.
// The injected <footer> block still strips first: a footer adjacent to a
// paragraph parses as html_inline plus text children, which would leak its
// inner text. Link and image labels keep their text while targets drop;
// autolinks (<https://…>) drop their label since it is the target itself.
// Headings, code, frontmatter and reference definitions never reach an inline
// token inside a paragraph.
const PROSE_MARKDOWN = new MarkdownIt({ html: true, linkify: false });

function inlineProse(token: Token): string {
  const parts: string[] = [];
  let dropLink = 0;
  for (const child of token.children ?? []) {
    if (child.type === 'link_open' && (child.markup === 'autolink' || child.markup === 'linkify')) {
      dropLink++;
      continue;
    }
    if (child.type === 'link_close' && (child.markup === 'autolink' || child.markup === 'linkify')) {
      dropLink--;
      continue;
    }
    if (dropLink > 0) continue;
    if (child.type === 'text' || child.type === 'image') {
      parts.push(child.content);
    } else if (child.type === 'softbreak' || child.type === 'hardbreak') {
      parts.push(' ');
    }
  }
  return parts.join('');
}

// The complete projection keeps what the surface drops: code_inline's
// content and html_inline's inner text join the same inline stream, so a
// code span inside a sentence merges into that sentence's compared text
// while a standalone span reads as its own unit.
function completeProse(token: Token): string {
  const parts: string[] = [];
  let dropLink = 0;
  for (const child of token.children ?? []) {
    if (child.type === 'link_open' && (child.markup === 'autolink' || child.markup === 'linkify')) {
      dropLink++;
      continue;
    }
    if (child.type === 'link_close' && (child.markup === 'autolink' || child.markup === 'linkify')) {
      dropLink--;
      continue;
    }
    if (dropLink > 0) continue;
    if (child.type === 'text' || child.type === 'image') {
      parts.push(child.content);
    } else if (child.type === 'code_inline') {
      parts.push(child.content);
    } else if (child.type === 'html_inline') {
      parts.push(parse(child.content).text);
    } else if (child.type === 'softbreak' || child.type === 'hardbreak') {
      parts.push(' ');
    }
  }
  return parts.join('');
}

const sentenceTexts = (source: string): string[] =>
  split(source)
    .filter((node) => node.type === SentenceSplitterSyntax.Sentence)
    .map((node) => node.raw.trim())
    .filter((text) => text.length > 0);

export function bodyTextUnits(body: string): { surface: TextUnit[]; complete: TextUnit[] } {
  const noFooter = body.replace(/<footer>[\s\S]*?<\/footer>/g, ' ');
  const tokens = PROSE_MARKDOWN.parse(noFooter, {});
  const surface: TextUnit[] = [];
  const complete: TextUnit[] = [];
  const stack: string[] = [];
  let inParagraph = false;
  let topCount = 0;
  let curOl = -1;
  let olDepth = -1;
  let liCount = -1;
  let liOrd = -1;
  let liDepth = -1;
  let inCell = false;
  let cell = '';
  for (const token of tokens) {
    if (token.type === 'ordered_list_open' || token.type === 'bullet_list_open') {
      const tag = token.type === 'ordered_list_open' ? 'ol' : 'ul';
      if (tag === 'ol' && stack.length === 0) {
        curOl = topCount++;
        olDepth = 0;
        liCount = -1;
      }
      stack.push(tag);
    } else if (token.type === 'ordered_list_close' || token.type === 'bullet_list_close') {
      if (stack.length - 1 <= olDepth) {
        curOl = -1;
        olDepth = -1;
      }
      stack.pop();
    } else if (token.type === 'list_item_open') {
      if (curOl !== -1 && stack[stack.length - 1] === 'ol' && olDepth === stack.length - 1 && liOrd === -1) {
        liCount++;
        liOrd = liCount;
        liDepth = stack.length;
      }
      stack.push('li');
    } else if (token.type === 'list_item_close') {
      stack.pop();
      if (stack.length <= liDepth) {
        liOrd = -1;
        liDepth = -1;
      }
    } else if (token.type === 'td_open' || token.type === 'th_open') {
      inCell = true;
      cell = '';
    } else if (token.type === 'td_close' || token.type === 'th_close') {
      inCell = false;
      if (cell.trim() !== '') {
        complete.push({ text: cell.trim(), olOrd: -1, liOrd: -1, kind: 'cell' });
      }
      cell = '';
    } else if (token.type === 'html_block' && stack.length === 0) {
      if (/<ol\b/i.test(token.content)) {
        topCount += (token.content.match(/<ol\b/gi) ?? []).length; // keeps token ord aligned to DOM's 0-based index
      }
      for (const text of parse(token.content).structuredText.split('\n').flatMap(sentenceTexts)) {
        complete.push({ text, olOrd: -1, liOrd: -1, kind: 'html' });
      }
    } else if (token.type === 'paragraph_open') {
      inParagraph = true;
    } else if (token.type === 'paragraph_close') {
      inParagraph = false;
    } else if (inCell && token.type === 'inline') {
      cell += completeProse(token);
    } else if (inParagraph && token.type === 'inline') {
      for (const text of sentenceTexts(inlineProse(token))) {
        surface.push({ text, olOrd: curOl, liOrd, kind: 'sentence' });
      }
      for (const text of sentenceTexts(completeProse(token))) {
        complete.push({ text, olOrd: curOl, liOrd, kind: 'sentence' });
      }
    }
  }
  return { surface, complete };
}

export function pageSentences(body: string): string[] {
  return bodyTextUnits(body).surface
    .map((part) => part.text.replace(/[.!?…]+$/, '').trim())
    .filter((part) => part.length > 0);
}

// Kept for the test surface; the floor collects every page kind now.
export const aboutSentences = pageSentences;

// The same token stream as the surface projection, but each sentence is
// tagged with its structural position: the ordinal of the enclosing
// top-level <ol> (as the DOM root.querySelectorAll counts them —
// ordered_list_open tokens plus html_blocks containing a root <ol>) and the
// direct li index inside it. -1/-1 means outside any top-level ordered
// list. Nested-list sentences attach to the enclosing outermost li,
// matching how a reader sees the row.
export interface PositionedSentence {
  text: string;
  olOrd: number;
  liOrd: number;
}

export function positionedPageSentences(body: string): PositionedSentence[] {
  return bodyTextUnits(body).surface.map((unit) => ({ text: unit.text, olOrd: unit.olOrd, liOrd: unit.liOrd }));
}

// ---------- dossier rows ----------

// ranked-row-data: the normalized forms a dossier row may take — the
// provider's name, name + own dossier city, or name + "based in" + that city.
// The city is the provider record's, never the geography's target city.
function dossierRowForms(providerName: string, city: string): string[] {
  const cityTrim = city.trim();
  const forms = [providerName];
  if (cityTrim !== '') {
    forms.push(providerName + ' ' + cityTrim, providerName + ' based in ' + cityTrim);
  }
  return forms.map((form) => normalizeSentence(form)).filter((norm) => norm !== '');
}

// The page's one ranked list, found by the finder checkRankedList trusts
// (D2 of the leaf design): its top-level <ol> ordinal plus, per direct item,
// the provider's normalized dossier-row forms. Zero or several candidate
// lists give the itemProvider null and nothing maps.
export function rankedDataRows(body: string, geography: DossierGeography | null): { olOrd: number; byItem: Map<number, string[]>; itemNorms: Map<number, string> } | null {
  if (geography === null || body.trim() === '') return null;
  const order = geography.ranking.order;
  if (order.length === 0) return null;
  const root = parse(new MarkdownIt({ html: true }).render(body));
  const found = rankedListItems(root, order);
  if (found === null || found.items.length === 0) return null;
  const rankedOl = found.items[0].el.closest('ol');
  if (rankedOl === null) return null;
  const tops = root.querySelectorAll('ol').filter((ol) => ol.closest('li') === null);
  const olOrd = tops.indexOf(rankedOl);
  if (olOrd === -1) return null;
  const cityByName = new Map(geography.providers.map((provider) => [provider.name, provider.city?.value ?? '']));
  const byItem = new Map<number, string[]>();
  const itemNorms = new Map<number, string>();
  found.items.forEach((item, index) => {
    if (item.provider === null) return;
    byItem.set(index, dossierRowForms(item.provider, cityByName.get(item.provider) ?? ''));
    itemNorms.set(index, normalizeSentence(item.el.text));
  });
  return { olOrd, byItem, itemNorms };
}

// A collected sentence is a dossier row when it sits inside the ranked list
// and either its own normalized text or the whole item's normalized text is
// one of the row's provider forms. Same words outside that item stay copy.
export function isDossierRow(sentence: { norm: string; olOrd: number; liOrd: number }, rows: { olOrd: number; byItem: Map<number, string[]>; itemNorms: Map<number, string> } | null): boolean {
  if (rows === null || sentence.olOrd !== rows.olOrd || sentence.liOrd === -1) return false;
  const forms = rows.byItem.get(sentence.liOrd);
  if (forms === undefined) return false;
  if (rows.itemNorms.get(sentence.liOrd) !== undefined && forms.includes(rows.itemNorms.get(sentence.liOrd) as string)) return true;
  return forms.includes(sentence.norm);
}

// Source pages of a dilutor idea resolved from current content: manifest slugs
// whose parsed body links replace_url.
export function swapSlugs(slugs: string[], bodyOf: (slug: string) => string | null, replaceUrl: string): string[] {
  return slugs
    .slice()
    .sort()
    .filter((slug) => {
      const body = bodyOf(slug);
      return body !== null && bodyLinks(body).some((link) => link.target_url === replaceUrl);
    });
}

// ---------- marks ----------

// A sentence is compared as authored unless it matches a mark the page's own
// evidence or the site's own config/structure supplies: supplied facts,
// verified quotations, bound factual passages and claims, markdown headings
// and section-root display titles. Disclaimer sentences are marked repeats,
// not exemptions — a shared marked disclaimer still flags.
export interface PageEvidence {
  quotations?: unknown;
  topic_bindings?: unknown;
  claim_bindings?: { claim?: unknown }[];
}

export function pageMarks(
  sectionRootTitles: string[],
  pageTitle: string | undefined,
  suppliedFacts: SuppliedFacts | undefined,
  evidence: PageEvidence | null,
  headings: string[]
): Set<string> {
  const marks: string[] = [...sectionRootTitles, ...(pageTitle === undefined ? [] : [pageTitle])];
  if (suppliedFacts !== undefined) {
    marks.push(...[suppliedFacts.author_name, suppliedFacts.narrator_headcount, suppliedFacts.background]
      .filter((value): value is string => typeof value === 'string'));
  }
  if (evidence !== null) {
    if (Array.isArray(evidence.quotations)) marks.push(...(evidence.quotations as unknown[]).map((v) => String(v)));
    if (Array.isArray(evidence.topic_bindings)) {
      marks.push(...(evidence.topic_bindings as { passage?: unknown }[]).map((b) => String(b.passage ?? '')));
    }
    if (Array.isArray(evidence.claim_bindings)) {
      marks.push(...evidence.claim_bindings.map((b) => String(b.claim ?? '')));
    }
  }
  return new Set(
    [...marks, ...headings].flatMap(pageSentences).map(normalizeSentence).filter((norm) => norm !== '')
  );
}

const bodyHeadingTexts = (body: string): string[] => {
  const prose = body.replace(/<footer>[\s\S]*?<\/footer>/g, ' ').replace(/```[\s\S]*?```/g, ' ');
  const headings: string[] = [];
  for (const line of prose.split('\n')) {
    const heading = /^\s{0,3}(#{2,6})\s+(.+?)\s*#*\s*$/.exec(line);
    if (heading !== null) headings.push(heading[2]);
  }
  return headings;
};

// ---------- site modes (R9) ----------

const LIVE_STATES: ReadonlySet<SiteState> = new Set(['live', 'handed_off', 'tearing_down']);
const NEVER_COMPARED: ReadonlySet<SiteState> = new Set(['archived', 'aborted']);

export function siteModes(ledger: NetworkLedger, config: SatelliteNetworkConfig): Map<string, SiteMode> {
  const affected = new Set(affectedSites(ledger, config));
  const modes = new Map<string, SiteMode>();
  for (const row of ledger.sites) {
    if (NEVER_COMPARED.has(row.current_state as SiteState)) continue;
    if (LIVE_STATES.has(row.current_state as SiteState)) {
      modes.set(row.site_id, openCycleSite(ledger, row.site_id) !== null ? 'cycle-pages' : 'read-only');
    } else {
      modes.set(row.site_id, affected.has(row.site_id) ? 'writable' : 'read-only');
    }
  }
  return modes;
}

// Pages a cycle-pages site may rewrite this run: every non-rejected open
// idea's written slug set — ideaSlug for the slug-bearing kinds, slugs or
// swapSources for dilutor_refresh. internal_link.target_slug is linked to,
// not written.
export function writableCyclePages(
  ledger: NetworkLedger,
  siteId: string,
  manifestSlugs: string[],
  bodyOf: (slug: string) => string | null
): Set<string> {
  const cycle = openCycleSite(ledger, siteId);
  if (cycle === null) return new Set();
  const pages = new Set<string>();
  for (const entry of cycle.site.ideas as CycleIdea[]) {
    if (entry.outcome.status === 'rejected') continue;
    if (entry.idea.kind === 'dilutor_refresh') {
      for (const slug of entry.idea.slugs ?? swapSlugs(manifestSlugs, bodyOf, entry.idea.replace_url)) pages.add(slug);
    } else {
      const slug = ideaSlug(entry);
      if (slug !== null) pages.add(slug);
    }
  }
  return pages;
}

// ---------- collection ----------

const WORD_FLOOR = 4;

interface ManifestRow {
  slug: string;
  kind: string;
}

const readJson = (file: string): unknown | null => {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
};

const readManifest = (contentDir: string): ManifestRow[] | null => {
  const doc = readJson(join(contentDir, 'weave-manifest.json')) as { pages?: ManifestRow[] } | null;
  return doc === null || !Array.isArray(doc.pages) ? null : doc.pages;
};

// The authored page file is the required record: body markdown plus the
// frontmatter fields the renderer consumes (title, meta_description).
function readPage(
  contentDir: string,
  slug: string
): { file: string; body: string; title: string | undefined; meta: string | undefined } | null {
  const pageFile = join(contentDir, 'pages', slug + '.md');
  if (!existsSync(pageFile)) return null;
  let body: string;
  let fm: Record<string, unknown>;
  try {
    const doc = parseMarkdownDocument(readFileSync(pageFile, 'utf8'));
    body = doc.body;
    fm = doc.frontmatter as Record<string, unknown>;
  } catch {
    return null;
  }
  return {
    file: join('04-content', 'pages', slug + '.md'),
    body,
    title: typeof fm.title === 'string' ? fm.title : undefined,
    meta: typeof fm.meta_description === 'string' ? fm.meta_description : undefined,
  };
}

const siteCityOf = (config: SatelliteNetworkConfig, siteId: string): string => {
  const site = config.sites.find((s) => s.site_id === siteId);
  if (site === undefined) return '';
  const override = config.per_site_overrides.find((o) => o.site_id === siteId)?.overrides;
  return (override?.target_city as string | undefined) ?? site.target_city;
};

const pushEntry = (
  entries: TextEntry[],
  siteId: string,
  file: string,
  field: string,
  page: string | null,
  text: string,
  role: Role,
  owner: OwnerKind,
  lane: Lane | null,
  exempt: boolean
): void => {
  const norm = normalizeSentence(text);
  if (norm === '') return;
  entries.push({
    siteId, file, field, page, text, norm,
    chromeNorm: null,
    role, owner, lane,
    exempt,
  });
};

// One site, one entry per authored field plus one per compared text unit.
// live names the renderer-required surface (R10); absent-and-optional
// files are collected when present and never required. When live is false
// only the manifest and its page files are required.
function collectSite(
  artifactRoot: string,
  siteId: string,
  live: boolean,
  config: SatelliteNetworkConfig,
  dossier: ProvidersDossier,
  failures: InputFailure[],
  chromes: { siteId: string; chrome: ChromeJson }[]
): { entries: TextEntry[]; manifestSlugs: string[]; bodyOf: (slug: string) => string | null } {
  const siteRoot = join(artifactRoot, siteId);
  const contentDir = join(siteRoot, '04-content');
  const entries: TextEntry[] = [];
  const fail = (rel: string, reason: string): void => { failures.push({ siteId, file: rel, reason }); };
  const pageCache = new Map<string, ReturnType<typeof readPage>>();
  const pageOf = (slug: string): ReturnType<typeof readPage> => {
    if (!pageCache.has(slug)) pageCache.set(slug, readPage(contentDir, slug));
    return pageCache.get(slug) ?? null;
  };
  const bodyOf = (slug: string): string | null => pageOf(slug)?.body ?? null;

  // weave-manifest.json is the accepted page set record on every compared
  // site; a live site owes the full renderer surface beside it (R10).
  const manifest = readManifest(contentDir);
  if (manifest === null) {
    fail(join(siteId, '04-content', 'weave-manifest.json'),
      existsSync(join(contentDir, 'weave-manifest.json')) ? 'unparseable' : 'missing');
    return { entries, manifestSlugs: [], bodyOf };
  }
  const slugs = manifest.map((page) => page.slug);

  // --- sitemap (display titles, section roots, provider names)
  const sitemapRel = '03-ia/sitemap.json';
  let sitemap: Sitemap | null = null;
  if (existsSync(join(siteRoot, sitemapRel))) {
    try {
      sitemap = loadSitemap(join(siteRoot, sitemapRel));
    } catch {
      if (live) fail(join(siteId, sitemapRel), 'unparseable');
    }
  } else if (live) {
    fail(join(siteId, sitemapRel), 'missing');
  }
  const titlesByPath = new Map((sitemap?.pages ?? []).map((page) => [page.url_path, page.display_title]));
  const titlesBySlug = new Map((sitemap?.pages ?? []).map((page) => [page.slug, page.display_title]));
  const sectionRootTitles = sitemap === null
    ? []
    : sectionRoots(sitemap.pages, sitemap.site_type).map((root) => titlesByPath.get(root.route) ?? root.route);
  const sectionRootNorms = new Set(sectionRootTitles.map(normalizeSentence).filter((norm) => norm !== ''));
  if (sitemap !== null) {
    for (const page of sitemap.pages) {
      pushEntry(entries, siteId, sitemapRel, 'display_title', page.slug, page.display_title, 'label', 'plan', null, false);
      for (const provider of page.providers ?? []) {
        pushEntry(entries, siteId, sitemapRel, 'providers', page.slug, provider, 'label', 'plan', null, false);
      }
      if (page.provider_name !== undefined) {
        pushEntry(entries, siteId, sitemapRel, 'provider_name', page.slug, page.provider_name, 'label', 'plan', null, false);
      }
    }
  }

  // --- schema + persona (live required surface)
  const schemaRel = '02-schema/schema.json';
  if (existsSync(join(siteRoot, schemaRel))) {
    if (readJson(join(siteRoot, schemaRel)) === null && live) fail(join(siteId, schemaRel), 'unparseable');
  } else if (live) {
    fail(join(siteId, schemaRel), 'missing');
  }
  const personaRel = '01-persona/persona.json';
  const personaFile = join(siteRoot, personaRel);
  if (existsSync(personaFile)) {
    const persona = readJson(personaFile) as { business_name?: unknown } | null;
    if (persona === null) {
      if (live) fail(join(siteId, personaRel), 'unparseable');
    } else if (typeof persona.business_name === 'string' && persona.business_name !== '') {
      pushEntry(entries, siteId, personaRel, 'business_name', null, persona.business_name, 'label', 'plan', null, false);
    }
  } else if (live) {
    fail(join(siteId, personaRel), 'missing');
  }

  // --- chrome
  const chromeRel = '04-content/chrome.json';
  const chromeFile = join(siteRoot, chromeRel);
  if (existsSync(chromeFile)) {
    try {
      const chrome = parseChromeJson(JSON.parse(readFileSync(chromeFile, 'utf8')), siteId);
      chromes.push({ siteId, chrome });
      for (const { field, value } of chromeStrings(chrome)) {
        const norm = normalizeSentence(value);
        if (norm === '') continue;
        entries.push({
          siteId, file: chromeRel, field, page: null, text: value, norm,
          chromeNorm: normalizeChromeString(value), role: 'chrome', owner: 'writer', lane: 'content', exempt: false,
        });
      }
    } catch {
      if (live) fail(join(siteId, chromeRel), 'unparseable');
    }
  } else if (live) {
    fail(join(siteId, chromeRel), 'missing');
  }

  // --- page bodies, headings, titles, meta descriptions (manifest-owned)
  const suppliedFacts = normalizeSuppliedFacts(
    (config.sites.find((s) => s.site_id === siteId) as { supplied_facts?: SuppliedFacts } | undefined)?.supplied_facts
  );
  const geography = dossier.geographies.find((g) => g.target_city === siteCityOf(config, siteId)) ?? null;
  // exempt-bare-names: a unit whose whole text is a dossier business name is a label, not copy, in every unit kind.
  const bareNameNorms = new Set(
    [dossier.client.name, ...dossier.geographies.flatMap((g) => g.providers.map((p) => p.name))]
      .map(normalizeSentence)
      .filter((norm) => norm !== '')
  );
  for (const row of manifest) {
    const page = pageOf(row.slug);
    if (page === null) {
      fail(join(siteId, '04-content', 'pages', row.slug + '.md'), 'missing or unparseable');
      continue;
    }
    const headings = bodyHeadingTexts(page.body);
    const evidenceRel = join(siteId, '04-content', 'evidence', row.slug + '.json');
    let evidence: PageEvidence | null = null;
    const evidenceFile = join(contentDir, 'evidence', row.slug + '.json');
    if (existsSync(evidenceFile)) {
      const doc = readJson(evidenceFile) as PageEvidence | null;
      if (doc === null) {
        fail(evidenceRel, 'unparseable');
      } else {
        evidence = doc;
      }
    }
    const exemptNorms = pageMarks(sectionRootTitles, titlesBySlug.get(row.slug), suppliedFacts, evidence, headings);
    const dataRows = row.kind === 'topn_list' ? rankedDataRows(page.body, geography) : null;
    for (const unit of bodyTextUnits(page.body).complete) {
      const norm = normalizeSentence(unit.text);
      if (norm === '') continue;
      entries.push({
        siteId, file: page.file, field: 'body', page: row.slug, text: unit.text, norm,
        chromeNorm: null, role: unit.kind === 'cell' ? 'prose' : 'body-sentence', owner: 'writer', lane: 'content',
        exempt: bareNameNorms.has(norm) || (unit.kind !== 'cell' && (exemptNorms.has(norm)
          || isDossierRow({ norm, olOrd: unit.olOrd, liOrd: unit.liOrd }, dataRows))),
      });
    }
    for (const heading of headings) {
      const norm = normalizeSentence(heading);
      if (norm === '') continue;
      entries.push({
        siteId, file: page.file, field: 'heading', page: row.slug, text: heading, norm,
        chromeNorm: null, role: 'heading', owner: 'writer', lane: 'content',
        exempt: sectionRootNorms.has(norm) || bareNameNorms.has(norm),
      });
    }
    if (page.title !== undefined) {
      pushEntry(entries, siteId, page.file, 'title', row.slug, page.title, 'label', 'plan', null, false);
    }
    if (page.meta !== undefined) {
      pushEntry(entries, siteId, page.file, 'meta_description', row.slug, page.meta, 'prose', 'writer', 'content', false);
    }
  }

  // --- home-display sidecar (collected when present; claim-bound text exempt)
  const displayRel = '04-content/home-display.json';
  const displayFile = join(siteRoot, displayRel);
  const consumesDisplay: boolean = hasSitePackage(siteRoot) && (sitemap?.pages ?? []).some((page) => page.url_path === '/');
  if (consumesDisplay && existsSync(displayFile)) {
    try {
      const display = parseHomeDisplay(JSON.parse(readFileSync(displayFile, 'utf8')), siteId);
      const geo = geography ?? EMPTY_GEOGRAPHY;
      const fieldEntries: [string, HomeDisplayField][] = [
        ['headline', display.headline],
        ...display.lines.map((line, index): [string, HomeDisplayField] => ['lines[' + index + ']', line]),
      ];
      for (const [field, spec] of fieldEntries) {
        let exempt = false;
        if (spec.claims.length > 0) {
          try {
            assertFieldClaimCoverage(spec.text, spec.claims, geo);
            exempt = spec.claims.some((binding) => normalizeSentence(binding.claim) === normalizeSentence(spec.text));
          } catch {
            exempt = false;
          }
        }
        pushEntry(entries, siteId, displayRel, field, null, spec.text,
          field === 'headline' ? 'heading' : 'prose', 'writer', 'content', exempt);
      }
    } catch {
      if (live) fail(join(siteId, displayRel), 'unparseable');
    }
  } else if (live && consumesDisplay) {
    fail(join(siteId, displayRel), 'missing');
  }

  // --- site package files (heading elements, links, attributes, literal text)
  if (hasSitePackage(siteRoot)) {
    const pkgFile = join(siteRoot, SITE_PACKAGE_DIR, 'manifest.json');
    let pkg: SitePackage | null = null;
    try {
      pkg = parseSitePackage(readFileSync(pkgFile, 'utf8'));
    } catch {
      if (live) fail(join(siteId, SITE_PACKAGE_DIR, 'manifest.json'), 'unparseable');
    }
    if (pkg !== null) {
      const textFiles = [...new Set([...Object.values(pkg.templates), pkg.chrome, pkg.logo, pkg.mark])]
        .filter((file) => /\.(html|md|svg)$/i.test(file));
      for (const rel of textFiles) {
        const file = join(siteRoot, SITE_PACKAGE_DIR, rel);
        if (!existsSync(file)) {
          if (live) fail(join(siteId, SITE_PACKAGE_DIR, rel), 'missing');
          continue;
        }
        for (const unit of packageText(readFileSync(file, 'utf8'))) {
          pushEntry(entries, siteId, join(SITE_PACKAGE_DIR, rel), unit.field, null, unit.text,
            unit.role, unit.plan ? 'plan' : 'writer', unit.plan ? null : 'design', false);
        }
      }
    }
  }

  // --- photo alt text (non-decorative)
  const photosRel = '06-images/photos.json';
  const photosFile = join(siteRoot, photosRel);
  if (existsSync(photosFile)) {
    try {
      for (const photo of loadPhotosFile(siteRoot, siteId).entries) {
        if (photo.decorative || photo.alt === undefined || photo.alt === '') continue;
        pushEntry(entries, siteId, photosRel,
          'alt:' + photo.file + ' p=' + photo.page + ' placement=' + photo.placement + ' target=' + photo.target,
          photo.page, photo.alt, 'prose', 'writer', 'photo', false);
      }
    } catch (error) {
      if (!(error instanceof SiteRenderHalt)) throw error;
      if (live) fail(join(siteId, photosRel), error.message);
    }
  }

  // --- link plan client anchors (plan-made, never a carrier)
  const linkPlanRel = '04-content/link-plan.json';
  const linkPlan: LinkPlan | null = readJson(join(siteRoot, linkPlanRel)) as LinkPlan | null;
  for (const page of linkPlan?.pages ?? []) {
    if (page.client_link !== undefined) {
      pushEntry(entries, siteId, linkPlanRel, 'client_link.anchor_text', page.slug, page.client_link.anchor_text, 'label', 'plan', null, false);
    }
  }

  return { entries, manifestSlugs: slugs, bodyOf };
}

// Text inside one declared package file: h1-h6 elements are headings,
// button/link text and alt|title|aria-label|placeholder attributes are
// prose, contact-form labels bound to a profile field slot are plan-made,
// <text> elements and other literal runs split per sentence; {{…}}
// bindings strip first.
interface PackageTextUnit {
  field: string;
  text: string;
  role: Role;
  plan: boolean;
}

function packageText(content: string): PackageTextUnit[] {
  const stripped = content
    .replace(/\{\{\{[^{}]*\}\}\}/g, ' ')
    .replace(/\{\{[^{}]*\}\}/g, ' ');
  const root = parse(stripped);
  const profileNames = new Set(
    CONTACT_FIELD_PROFILES.flatMap((profile) => profile.fields.map((field) => field.id))
  );
  const labelSlots = new Set<string>();
  for (const el of root.querySelectorAll('input,textarea,select')) {
    const name = el.getAttribute('name');
    if (name !== undefined && profileNames.has(name)) {
      labelSlots.add(name);
      const id = el.getAttribute('id');
      if (id !== undefined) labelSlots.add(id);
    }
  }
  const out: PackageTextUnit[] = [];
  const elements: HTMLElement[] = root.querySelectorAll('*');
  const fields: Map<HTMLElement, string> = new Map(elements.map((element, index) =>
    [element, element.tagName.toLowerCase() + '[' + index + ']']));
  const push = (field: string, text: string, role: Role, plan: boolean): void => {
    const parts: string[] = role === 'prose'
      ? text.split('\n').flatMap(sentenceTexts)
      : [text.trim()].filter((part) => part !== '');
    parts.forEach((part, index) => {
      out.push({ field: field + '.text[' + index + ']', text: part, role, plan });
    });
  };
  for (const element of elements) {
    for (const attr of ['alt', 'title', 'aria-label', 'placeholder'] as const) {
      const value: string | undefined = element.getAttribute(attr);
      if (value !== undefined) push(fields.get(element)! + '@' + attr, value, 'prose', false);
    }
  }
  const blockTags: ReadonlySet<string> = new Set('address article aside blockquote body br caption dd details dialog div dl dt fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 header hgroup hr html legend li main menu nav ol p pre section summary table tbody td tfoot th thead tr ul'.split(' '));
  const separateText: string = 'h1,h2,h3,h4,h5,h6,label,text';
  const collectText = (element: HTMLElement, field: string): void => {
    const tag: string = element === root ? '' : element.tagName.toLowerCase();
    const heading: boolean = /^h[1-6]$/.test(tag);
    const label: boolean = tag === 'label';
    if (heading || label || tag === 'text') {
      const forId: string | undefined = element.getAttribute('for');
      const nested: HTMLElement | null = element.querySelector('[name]');
      const plan: boolean = label && ((forId !== undefined && labelSlots.has(forId))
        || (nested !== null && profileNames.has(nested.getAttribute('name') ?? '')));
      push(field, heading || label ? element.text : element.structuredText,
        heading ? 'heading' : plan ? 'label' : 'prose', plan);
      return;
    }
    let run: Node[] = [];
    let runIndex: number = 0;
    const flush = (): void => {
      if (run.length === 0) return;
      const projection: HTMLElement = parse(run.map((child) => child.toString()).join(''));
      const text: string = projection.structuredText;
      const controls: HTMLElement[] = run.flatMap((child) => child instanceof HTMLElement
        ? /^(a|button)$/i.test(child.tagName) ? [child] : child.querySelectorAll('a,button')
        : []);
      for (const control of projection.querySelectorAll('a,button')) control.remove();
      if (controls.length > 0 && projection.text.trim() === '') {
        for (const control of controls) push(fields.get(control)!, control.structuredText, 'prose', false);
      } else {
        push(field + '.run[' + runIndex + ']', text, 'prose', false);
      }
      run = [];
      runIndex++;
    };
    for (const child of element.childNodes) {
      if (child instanceof HTMLElement && (blockTags.has(child.tagName.toLowerCase())
        || /^(label|text)$/i.test(child.tagName) || child.querySelector(separateText) !== null)) {
        flush();
        collectText(child, fields.get(child)!);
      } else if (child instanceof HTMLElement || child.nodeType === NodeType.TEXT_NODE) {
        run.push(child);
      }
    }
    flush();
  };
  collectText(root, 'root');
  return out;
}

// ---------- collectNetworkText ----------

export function collectNetworkText(args: CollectArgs): CollectedNetworkText {
  const modes = siteModes(args.ledger, args.config);
  const affected = new Set(affectedSites(args.ledger, args.config));
  const failures: InputFailure[] = [];
  const entries: TextEntry[] = [];
  const chromes: { siteId: string; chrome: ChromeJson }[] = [];
  const writablePages = new Map<string, Set<string>>();
  const stateById = new Map(args.ledger.sites.map((row) => [row.site_id, row.current_state as SiteState]));
  // A compared affected site absent from the ledger listing is collected
  // too (its mode derives from the ledger row the same way); affected
  // sites never produce InputFailure — their per-site gates name missing
  // inputs already (page_unreadable, VERIFY_CHROME_MISSING).
  const collectOne = (siteId: string, mode: SiteMode, emitsFailure: boolean): void => {
    const required = args.requiredSiteIds?.has(siteId) === true;
    const live = required || LIVE_STATES.has(stateById.get(siteId) ?? ('' as SiteState)) || mode === 'cycle-pages';
    const siteFailures: InputFailure[] = [];
    const collected = collectSite(args.artifactRoot, siteId, live, args.config, args.dossier, siteFailures, chromes);
    entries.push(...collected.entries);
    if (emitsFailure || required) failures.push(...siteFailures);
    if (mode === 'cycle-pages') {
      writablePages.set(siteId, writableCyclePages(args.ledger, siteId, collected.manifestSlugs, collected.bodyOf));
    }
  };
  for (const [siteId, mode] of modes) {
    collectOne(siteId, mode, !affected.has(siteId));
  }
  for (const siteId of affected) {
    if (modes.has(siteId)) continue;
    const state = stateById.get(siteId);
    if (state !== undefined && NEVER_COMPARED.has(state)) continue;
    const mode: SiteMode = state !== undefined && LIVE_STATES.has(state)
      ? (openCycleSite(args.ledger, siteId) !== null ? 'cycle-pages' : 'read-only')
      : 'writable';
    modes.set(siteId, mode);
    collectOne(siteId, mode, false);
  }
  return { modes, writablePages, entries, failures, chromes };
}

// ---------- grouping ----------

// Pass A (universal): joined (non-exempt, in-floor) entries group by norm;
// inside a group an ordered site pair repeats when an entry pair
// qualifies — chrome-vs-chrome pairs are owned by pass B, one-chrome pairs
// use the same isRepeatable gate, all other pairs qualify outright.
// Pass B (the chrome pair rule): findChromeCollisions over each compared
// site's parsed chrome — the identical driver verify-network used.
export interface ChromePairHit {
  siteId: string;
  field: string;
  peerSiteId: string;
  peerField: string;
  value: string;
}

export function repeatGroups(collected: CollectedNetworkText): { groups: RepeatGroup[]; chromePairs: ChromePairHit[] } {
  const joined = collected.entries.filter((entry) => !entry.exempt
    && (entry.role !== 'prose' || entry.norm.split(' ').length >= WORD_FLOOR));
  const byNorm = new Map<string, TextEntry[]>();
  for (const entry of joined) {
    const list = byNorm.get(entry.norm);
    if (list === undefined) byNorm.set(entry.norm, [entry]);
    else list.push(entry);
  }
  const groups: RepeatGroup[] = [];
  for (const [norm, list] of byNorm) {
    const sites = new Set(list.map((entry) => entry.siteId));
    if (sites.size < 2) continue;
    const carriers = list.filter((entry) => isCarrier(entry, collected) && hasPair(entry, list));
    if (carriers.length === 0) continue;
    groups.push({ norm, entries: list, carriers });
  }
  const chromePairs: ChromePairHit[] = findChromeCollisions(collected.chromes);
  return { groups, chromePairs };
}

export const isCarrier = (entry: TextEntry, collected: CollectedNetworkText): boolean => {
  if (entry.owner !== 'writer') return false;
  const mode = collected.modes.get(entry.siteId);
  if (mode === 'writable') return true;
  if (mode === 'cycle-pages') {
    return entry.page !== null && (collected.writablePages.get(entry.siteId)?.has(entry.page) ?? false);
  }
  return false;
};

const hasPair = (entry: TextEntry, group: TextEntry[]): boolean =>
  group.some((other) => other.siteId !== entry.siteId && pairQualifies(entry, other));

export const pairQualifies = (a: TextEntry, b: TextEntry): boolean => {
  if (a.role === 'chrome' && b.role === 'chrome') return false; // pass B owns chrome-vs-chrome
  if (a.role === 'chrome') return isRepeatable({ field: a.field, value: a.text });
  if (b.role === 'chrome') return isRepeatable({ field: b.field, value: b.text });
  return true;
};

// within-site-heading-floor: the same collected surface read per site. A
// (siteId, norm) group needs content-lane, non-exempt heading entries on
// two or more distinct pages — a heading repeated inside one page alone
// never groups. The keeper is the first carrying page that is not a
// carrier (a read-only page) when one exists, else the first page in
// collection order; every other writable carrier page is flagged, so a
// read-only site flags nothing and a cycle-pages site flags only its
// cycle-written pages.
export interface WithinSiteHeadingGroup {
  siteId: string;
  norm: string;
  text: string;
  pages: string[];    // distinct carrying pages in collection order
  keeper: string;
  flagged: string[];  // writable carrier pages except keeper
}

export function withinSiteHeadingRepeats(collected: CollectedNetworkText): WithinSiteHeadingGroup[] {
  const joined = collected.entries.filter((entry) => entry.field === 'heading'
    && entry.lane === 'content' && entry.page !== null && !entry.exempt);
  const bySiteNorm = new Map<string, TextEntry[]>();
  for (const entry of joined) {
    const key = entry.siteId + '\n' + entry.norm;
    const list = bySiteNorm.get(key);
    if (list === undefined) bySiteNorm.set(key, [entry]);
    else list.push(entry);
  }
  const groups: WithinSiteHeadingGroup[] = [];
  for (const list of bySiteNorm.values()) {
    const pages: string[] = [];
    for (const entry of list) {
      if (!pages.includes(entry.page as string)) pages.push(entry.page as string);
    }
    if (pages.length < 2) continue;
    const nonCarrier = pages.find((page) => list.some((entry) => entry.page === page && !isCarrier(entry, collected)));
    const keeper = nonCarrier ?? pages[0];
    const flagged: string[] = [];
    for (const entry of list) {
      const page = entry.page as string;
      if (page !== keeper && isCarrier(entry, collected) && !flagged.includes(page)) flagged.push(page);
    }
    groups.push({ siteId: list[0].siteId, norm: list[0].norm, text: list[0].text, pages, keeper, flagged });
  }
  return groups;
}
