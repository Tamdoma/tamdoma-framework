/**
 * Single reader for {shape, content} section blocks (contracts.md Section A/D).
 * Copied into consumer projects at src/utils/section-content.ts.
 * Page files never parse blocks locally; all block access goes through these helpers.
 */

export interface SectionBlock {
  heading?: string;
  content: string;
  shape?: string;
}

export interface SectionLink {
  text: string;
  href: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function toBlock(value: unknown): SectionBlock | null {
  if (!isRecord(value) || typeof value.content !== 'string') return null;
  const block: SectionBlock = { content: value.content };
  if (typeof value.heading === 'string') block.heading = value.heading;
  if (typeof value.shape === 'string') block.shape = value.shape;
  return block;
}

/** All blocks[] of a section entry, never truncated. Non-block input -> []. */
export function sectionParts(entry: unknown): SectionBlock[] {
  if (!isRecord(entry) || !Array.isArray(entry.blocks)) return [];
  return entry.blocks
    .map(toBlock)
    .filter((block): block is SectionBlock => block !== null);
}

/** Joined content strings of all blocks. */
export function sectionBody(entry: unknown): string {
  return sectionParts(entry)
    .map((block) => block.content)
    .join('\n\n');
}

/** Block content split into paragraph strings on blank lines. */
export function sectionProse(entry: unknown): string[] {
  return sectionParts(entry).flatMap((block) =>
    block.content
      .split(/\n\s*\n/)
      .map((paragraph) => paragraph.trim())
      .filter((paragraph) => paragraph.length > 0),
  );
}

/** Text of one item: string -> itself; first present string of text|title|label|content; else ''. */
export function itemText(item: unknown): string {
  if (typeof item === 'string') return item;
  if (!isRecord(item)) return '';
  for (const key of ['text', 'title', 'label', 'content'] as const) {
    const value = item[key];
    if (typeof value === 'string') return value;
  }
  return '';
}

function toLink(value: unknown): SectionLink | null {
  if (!isRecord(value)) return null;
  const href = typeof value.href === 'string' ? value.href : value.url;
  if (typeof href !== 'string' || href.length === 0) return null;
  const text =
    typeof value.text === 'string'
      ? value.text
      : typeof value.label === 'string'
        ? value.label
        : href;
  return { text, href };
}

/** First link-shaped value in the entry's own link fields (cta, link, button, links[]). */
export function firstLink(entry: unknown): SectionLink | null {
  if (!isRecord(entry)) return null;
  for (const key of ['cta', 'link', 'button'] as const) {
    const link = toLink(entry[key]);
    if (link !== null) return link;
  }
  if (Array.isArray(entry.links)) {
    for (const value of entry.links) {
      const link = toLink(value);
      if (link !== null) return link;
    }
  }
  return null;
}

/* Typed block model for the structured data entries content extraction wrote. */

export type Surface = 'canvas' | 'mist' | 'brand' | 'deep';

export interface ItemRecord {
  title?: string;
  heading?: string;
  label?: string;
  name?: string;
  question?: string;
  lead?: string;
  content?: string;
  body?: string;
  description?: string;
  text?: string;
  value?: string;
  answer?: string;
  quote?: string;
  href?: string;
  position?: number;
  blocks?: Block[];
}

export type Item = string | ItemRecord;

export interface Block {
  shape: string;
  heading?: string;
  content?: string;
  items?: Item[];
  ordered?: boolean;
  outro?: string;
  columns?: string[];
  headers?: string[];
  rows?: string[][];
  attribution?: string;
  author?: string;
  source?: string;
  quote?: string;
  blocks?: Block[];
}

/** The wired image's treatment as content extraction writes it ({} when the slot sets none). */
export interface ImageTreatment {
  aspectRatio?: string;
  cropGravity?: string;
  filter?: string;
  objectFit?: string;
  overlay?: string;
}

export interface SectionImage {
  slot: string;
  src: string;
  alt: string;
  width?: number;
  height?: number;
  candidates?: { url: string; width: number }[];
  treatment?: ImageTreatment;
}

/** Props every section container receives from a structured data entry. */
export interface SectionEntryProps {
  sectionId: string;
  blocks?: Block[];
  background?: Surface | '';
  parseStatus?: string;
  component?: string;
}

export const itemTitle = (item: Item): string =>
  typeof item === 'string'
    ? ''
    : (item.title ?? item.heading ?? item.label ?? item.name ?? item.question ?? item.lead ?? '');

export const itemBody = (item: Item): string =>
  typeof item === 'string'
    ? item
    : (item.content ?? item.body ?? item.description ?? item.text ?? item.value ?? item.answer ?? '');

export const itemHref = (item: Item): string | undefined => (typeof item === 'string' ? undefined : item.href);

/** Lower-case words only, link targets dropped: the form used to compare rendered text. */
export const normalizeText = (value: string): string =>
  value
    .replace(/\]\([^)]*\)/g, ']')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

const quoteAttribution = (block: Block): string =>
  block.attribution ?? [block.author, block.source].filter((part): part is string => Boolean(part)).join(', ');

/** A content line without its list marker, so a markdown list line compares equal to the item text a typed prop shows. */
const lineText = (line: string): string => line.replace(/^\s*(?:\d+[.)]|[-*+])\s+/, '');

/** Every text piece a block carries, heading excluded. */
const blockPieces = (block: Block): string[] => [
  ...(block.content ?? '').split('\n').map(lineText),
  ...(block.items ?? []).map((item) => `${itemTitle(item)} ${itemBody(item)}`),
  ...(block.rows ?? []).map((row) => row.join(' ')),
  block.outro ?? '',
  quoteAttribution(block),
];

/** True when the text's words appear, whole, in the normalized shown text. */
const isShown = (shown: string, text: string): boolean => {
  const piece = normalizeText(text);
  return piece.length > 0 && ` ${shown} `.includes(` ${piece} `);
};

const inlineLink = /\[([^\]]+)\]\(([^)\s]+)\)/g;
const hrefKey = (href: string): string => href.replace(/(.)\/$/, '$1');

/** True when the markdown already shows an inline link to the href whose text carries the label's words. */
export const isLinkShown = (markdown: string, label: string, href: string): boolean =>
  isShown(
    normalizeText(Array.from(markdown.matchAll(inlineLink)).filter((match) => hrefKey(match[2]) === hrefKey(href)).map((match) => match[1]).join(' \n ')),
    label,
  );

/** The markdown with every inline link to the href reduced to its text. */
export const withoutLinkTo = (markdown: string, href: string): string =>
  markdown.replace(inlineLink, (whole, text: string, target: string) => (hrefKey(target) === hrefKey(href) ? text : whole));

const nonEmpty = <T>(list: T[] | undefined): T[] | undefined => (list === undefined || list.length === 0 ? undefined : list);

const tableSeparator = /^\s*\|[\s:|-]*\|\s*$/;

/** Content with every markdown table that has no body rows left (header and separator only) removed. */
const withoutEmptyTables = (content: string): string =>
  content
    .split('\n')
    .reduce<string[][]>(
      (runs, line) =>
        runs.length > 0 && line.trimStart().startsWith('|') && runs[runs.length - 1][0].trimStart().startsWith('|')
          ? [...runs.slice(0, -1), [...runs[runs.length - 1], line]]
          : [...runs, [line]],
      [],
    )
    .filter((run) => !run[0].trimStart().startsWith('|') || run.slice(1).some((line) => !tableSeparator.test(line)))
    .flat()
    .join('\n');

/** The block without the heading, content lines, items, rows and outro the rendered text already shows. */
const unshownPart = (block: Block, shown: string): Block => ({
  ...block,
  heading: block.heading !== undefined && isShown(shown, block.heading) ? undefined : block.heading,
  content: block.content === undefined ? undefined : withoutEmptyTables(block.content.split('\n').filter((line) => !isShown(shown, lineText(line))).join('\n')),
  items: block.items?.filter((item) => !isShown(shown, `${itemTitle(item)} ${itemBody(item)}`)),
  rows: nonEmpty(block.rows?.filter((row) => !isShown(shown, row.join(' ')))),
  outro: block.outro !== undefined && isShown(shown, block.outro) ? undefined : block.outro,
});

/** A block a typed prop already shows: every text piece appears in the shown text, or, with no pieces, its heading does. */
const isClaimed = (block: Block, shown: string): boolean => {
  const pieces = blockPieces(block).filter((piece) => normalizeText(piece).length > 0);
  return pieces.length > 0 ? pieces.every((piece) => isShown(shown, piece)) : block.heading === undefined || isShown(shown, block.heading);
};

/** Blocks no typed prop shows (the rendered text), whole: never rendered a second time. */
export const unclaimedBlocks = (blocks: Block[], rendered: string[]): Block[] => {
  const shown = normalizeText(rendered.join(' \n '));
  return blocks.filter((block) => !isClaimed(block, shown));
};

/**
 * Blocks whose text is not already shown by the typed props a component rendered, each without its shown parts.
 * A block a typed prop already shows is never rendered again.
 */
export const remainingBlocks = (blocks: Block[], rendered: string[]): Block[] => {
  const shown = normalizeText(rendered.join(' \n '));
  return unclaimedBlocks(blocks, rendered)
    .map((block) => unshownPart(block, shown))
    .filter((block) => block.heading !== undefined || blockPieces(block).some((piece) => normalizeText(piece).length > 0));
};

const joinLead = (title: string, lead: string, body: string): string =>
  title === ''
    ? body
    : body === ''
      ? lead
      : /^[,.;:)]/.test(body)
        ? `${lead}${body}`
        : /[.:?!]$/.test(title) || /^[a-z]/.test(body)
          ? `${lead} ${body}`
          : `${lead}: ${body}`;

const itemMarkdown = (item: Item): string => {
  const title = itemTitle(item);
  const href = itemHref(item);
  const body = itemBody(item);
  if (href && isLinkShown(body, title, href)) return body;
  const lead = href ? `[${title}](${href})` : `**${title}**`;
  return joinLead(title, lead, body);
};

const cell = (value: string): string => value.replace(/\|/g, '\\|').replace(/\n+/g, ' ');

const tableMarkdown = (headers: string[], rows: string[][]): string =>
  [
    `| ${headers.map(cell).join(' | ')} |`,
    `| ${headers.map(() => '---').join(' | ')} |`,
    ...rows.map((row) => `| ${row.map(cell).join(' | ')} |`),
  ].join('\n');

const listMarkdown = (items: Item[], ordered: boolean): string =>
  items.map((item, index) => `${ordered ? `${index + 1}.` : '-'} ${itemMarkdown(item)}`).join('\n');

const itemsMarkdown = (block: Block, items: Item[]): string => {
  const headers = block.headers ?? block.columns;
  return headers
    ? tableMarkdown(
        headers,
        items.map((item) => [
          itemHref(item) ? `[${itemTitle(item)}](${itemHref(item)})` : itemTitle(item),
          itemBody(item),
        ]),
      )
    : listMarkdown(items, block.ordered === true || block.shape.includes('step') || block.shape === 'numbered-list');
};

const isQuote = (block: Block): boolean => block.shape === 'quote' || block.shape === 'blockquote';

/** One block as markdown: heading, content, items or table rows, quote attribution, outro. */
export const blockMarkdown = (block: Block): string => {
  const content = block.content ?? '';
  const shownContent = normalizeText(content);
  const items = (block.items ?? []).filter(
    (item) => !shownContent.includes(normalizeText(`${itemTitle(item)} ${itemBody(item)}`)),
  );
  const headers = block.headers ?? block.columns;
  const attribution = quoteAttribution(block);
  return [
    block.heading ? `### ${block.heading}` : '',
    isQuote(block) ? content.split('\n').map((line) => `> ${line}`).join('\n') : content,
    isQuote(block) && attribution !== '' ? `— ${attribution}` : '',
    block.rows ? (headers ? tableMarkdown(headers, block.rows) : block.rows.map((row) => `- ${row.join(' – ')}`).join('\n')) : '',
    items.length > 0 ? itemsMarkdown(block, items) : '',
    block.outro ?? '',
  ]
    .filter((part) => part.trim() !== '')
    .join('\n\n');
};

export const blocksMarkdown = (blocks: Block[]): string => blocks.map(blockMarkdown).join('\n\n');

const surfaceRoles = ['body', 'heading', 'muted', 'link', 'inverse'] as const;

/** Inline surface for a composition background that differs from the library default bg class. */
export const surfaceStyle = (background: Surface | '' | undefined): string | undefined =>
  background
    ? [
        `background-color: var(--surface-${background})`,
        ...surfaceRoles.map((role) => `--role-${role}: var(--surface-${background}-${role})`),
      ].join('; ')
    : undefined;

/** Items of every block the predicate accepts, for designed slots whose typed prop the data left in blocks. */
export const blockItems = (blocks: Block[], accept: (block: Block) => boolean): Item[] =>
  blocks.filter(accept).flatMap((block) => block.items ?? []);

/** A typed markdown field followed by the blocks no designed slot showed. */
export const bodyMarkdown = (content: string | undefined, rest: Block[]): string =>
  [content ?? '', blocksMarkdown(rest)].filter((part) => part !== '').join('\n\n');

/** List items plus table body rows in markdown: the collection members a prose field still holds. */
export const markdownItemCount = (markdown: string): number => {
  const lines = markdown.split('\n');
  const listItems = lines.filter((line) => /^\s*(?:\d+[.)]|[-*+])\s+/.test(line)).length;
  const tableLines = lines.filter((line) => /^\s*\|/.test(line));
  const separators = tableLines.filter((line) => /^\s*\|[\s:|-]+\|\s*$/.test(line)).length;
  return listItems + tableLines.length - 2 * separators;
};

/** A line that opens block markdown: list item, table row, quote or heading. */
const blockSyntaxLine = /^(\s*[-*+>|#]|\s*\d+\.)/;

/** A unit that continues the paragraph before it: list item, table row or quote. A heading never does. */
const continuationLine = /^(\s*[-*+>|]|\s*\d+\.)/;

/** A unit that opens with a heading line. */
const headingStart = /^\s*#+\s/;

/**
 * Markdown split into paragraph groups: lists, tables and quotes stay with the paragraph before them; a heading starts a group
 * and keeps the paragraphs under it, and the first heading also joins a single plain intro line before it (a one-question FAQ
 * is one group: its intro line, the question and its answer).
 */
export const paragraphGroups = (markdown: string): string[] =>
  markdown
    .split(/\n\n+/)
    .filter((unit) => unit.trim() !== '')
    .reduce<string[]>(
      (groups, unit) =>
        groups.length > 0 && (
          continuationLine.test(unit)
          || (/^\s*#+\s/m.test(groups[groups.length - 1]) && !headingStart.test(unit))
          || (groups.length === 1 && headingStart.test(unit) && isPlainProse(groups[0]))
        )
          ? [...groups.slice(0, -1), `${groups[groups.length - 1]}\n\n${unit}`]
          : [...groups, unit],
      [],
    );

export interface HeadingUnit {
  heading?: string;
  content: string;
}

/** Markdown split at its ##, ### and #### heading lines: one unit per heading; text before the first heading is a headless unit. */
export const headingUnits = (markdown: string): HeadingUnit[] =>
  markdown
    .split('\n')
    .reduce<{ heading?: string; lines: string[] }[]>((units, line) => {
      const match = /^#{2,4}\s+(.+?)\s*$/.exec(line);
      return match
        ? [...units, { heading: match[1], lines: [] }]
        : units.length === 0
          ? [{ lines: [line] }]
          : [...units.slice(0, -1), { ...units[units.length - 1], lines: [...units[units.length - 1].lines, line] }];
    }, [])
    .map((unit): HeadingUnit => ({ ...(unit.heading === undefined ? {} : { heading: unit.heading }), content: unit.lines.join('\n').trim() }))
    .filter((unit) => unit.heading !== undefined || unit.content !== '');

/** One paragraph of inline prose: no paragraph break and no line opening a list, table, quote or heading. */
export const isPlainProse = (content: string): boolean =>
  !/\n\s*\n/.test(content.trim()) && content.split('\n').every((line) => !blockSyntaxLine.test(line));

/**
 * The typed intro, else a leading plain-prose block (no heading, list, table or quote) the data left in blocks.
 * A leading block another designed slot already shows (`shown`) is never taken as the intro.
 */
export const leadingIntro = (intro: string | undefined, blocks: Block[], shown: string[]): string | undefined => {
  const first = blocks[0];
  const plain = first !== undefined && first.content !== undefined && isPlainProse(first.content) && !first.heading && !first.items?.length && !first.rows && !isQuote(first);
  const candidate = plain ? first.content : undefined;
  return intro ?? (candidate !== undefined && !isShown(normalizeText(shown.join(' \n ')), candidate) ? candidate : undefined);
};

/**
 * Prose for a section's content slot. When the blocks already carry every content paragraph, the blocks
 * render in their own order (keeping lists the flat content dropped); otherwise the typed content leads and
 * only blocks it does not show follow. `shown` is the text other designed slots render.
 */
export const proseBody = (content: string | undefined, blocks: Block[], shown: string[]): string => {
  const blockText = normalizeText(blocksMarkdown(blocks));
  const covered = content !== undefined && content.split(/\n\n+/).every((paragraph) => blockText.includes(normalizeText(paragraph)));
  return covered
    ? blocksMarkdown(remainingBlocks(blocks, shown))
    : bodyMarkdown(content, remainingBlocks(blocks, [...shown, content ?? '']));
};

/* One data form for every block reader. Content extraction stores the same copy construct in several forms
   (a quote under `quote` or `content`, a list as items, as markdown lines in `content` or as nested blocks,
   a link as `href` or as a markdown link in the text). Route files pass every page entry through
   normalizePage once, so components only ever see the forms below. */

const linkLead = /^\[([^\]]+)\]\(([^)\s]+)\)\s*(?:([:\-–—])\s*)?([\s\S]*)$/;
const boldLeadLine = /^\*\*(.+?)\*\*\s*(?:[:\-–—]\s*)?([\s\S]*)$/;
const markdownListLine = /^(\d+[.)]|[-*+])\s+(.*)$/;
const wrappingQuotes = /^\s*["“]([^"“”]*)["”]\s*$/;

/** An item whose text starts with an inline link: the link gives its href and title, the text after a separator its body. */
const linkedItem = (text: string, record: ItemRecord): ItemRecord => {
  const match = linkLead.exec(text.trim());
  if (match === null) return { ...record, content: text };
  const [, label, href, separator, after] = match;
  const title = itemTitle(record) === '' ? { label } : {};
  if (record.href !== undefined && hrefKey(record.href) !== hrefKey(href)) return { ...record, content: text };
  // The text after the link is its own body when a separator (or nothing) follows; a sentence the link opens stays whole.
  const body = separator !== undefined || after.trim() === '' ? after.trim() : text;
  const { content: _content, ...rest } = record;
  return { ...rest, ...title, href, ...(body === '' ? {} : { content: body }) };
};

/** One item in the single form: text under `content`, a leading markdown link as `href`, no empty lists. */
export const normalizeItem = (item: Item): Item => {
  if (typeof item === 'string') return linkLead.test(item.trim()) ? linkedItem(item, {}) : item;
  const { quote, blocks, ...record } = item;
  const content = record.content ?? quote;
  const withContent: ItemRecord = content === undefined ? record : { ...record, content };
  const nested = (blocks ?? []).map(normalizeBlock);
  const withBlocks: ItemRecord = nested.length > 0 ? { ...withContent, blocks: nested } : withContent;
  return withBlocks.content !== undefined && linkLead.test(withBlocks.content.trim()) ? linkedItem(withBlocks.content, withBlocks) : withBlocks;
};

/** Markdown list lines as items: bold-lead lines (all of them) as titled items, link lines with their href, plain lines as text. */
const listItems = (lines: string[]): Item[] => {
  const texts = lines.map((line) => (markdownListLine.exec(line) ?? ['', '', line])[2].trim());
  return texts.every((text) => boldLeadLine.test(text))
    ? texts.map((text) => {
        const [, title = '', body = ''] = boldLeadLine.exec(text) ?? [];
        return body.trim() === '' ? { title } : { title, content: body.trim() };
      })
    : texts.map(normalizeItem);
};

/** A list block's content split into the prose before its markdown list, the list lines and the prose after, when the list is flat. */
const contentList = (content: string): { before: string; lines: string[]; after: string } | undefined => {
  const lines = content.split('\n');
  const first = lines.findIndex((line) => markdownListLine.test(line));
  if (first === -1) return undefined;
  const tail = lines.slice(first);
  const end = tail.findIndex((line) => line.trim() !== '' && !markdownListLine.test(line));
  const listPart = (end === -1 ? tail : tail.slice(0, end)).filter((line) => line.trim() !== '');
  const after = end === -1 ? '' : tail.slice(end).join('\n').trim();
  // An indented continuation line belongs to a list item; that list is not flat and stays markdown.
  if (after !== '' && /^\s/.test(tail[end])) return undefined;
  return { before: lines.slice(0, first).join('\n').trim(), lines: listPart, after };
};

const isListShape = (block: Block): boolean => /list/.test(block.shape);

/** One block in the single form (contracts.md Section A): text under `content`, lists as `items`, no nested blocks, no empty lists. */
export const normalizeBlock = (block: Block): Block => {
  const { quote, blocks, items, ...rest } = block;
  const rawContent = rest.content ?? quote;
  // A quote keeps its own marks once: the quote markup adds them.
  const content = rawContent !== undefined && isQuote(block) ? rawContent.replace(wrappingQuotes, '$1') : rawContent;
  const nested = (blocks ?? []).map(normalizeBlock);
  const nestedLists = nested.length > 0 && nested.every((child) => (child.items ?? []).length > 0 && child.heading === undefined && (child.content ?? '').trim() === '');
  const ownItems = (items ?? []).map(normalizeItem);
  const split = ownItems.length === 0 && content !== undefined && isListShape(block) ? contentList(content) : undefined;
  const allItems = [...ownItems, ...(split === undefined ? [] : listItems(split.lines)), ...(nestedLists ? nested.flatMap((child) => child.items ?? []) : [])];
  const text = [split === undefined ? content ?? '' : split.before, nestedLists ? '' : blocksMarkdown(nested)].filter((part) => part.trim() !== '').join('\n\n');
  const ordered = rest.ordered ?? (split !== undefined && /^\d/.test(split.lines[0].trim()) ? true : nestedLists && nested.some((child) => child.ordered === true || /step|numbered/.test(child.shape)) ? true : undefined);
  const outro = rest.outro ?? (split !== undefined && split.after !== '' ? split.after : undefined);
  const { content: _content, ordered: _ordered, outro: _outro, ...fields } = rest;
  return {
    ...fields,
    ...(text === '' ? {} : { content: text }),
    ...(allItems.length === 0 ? {} : { items: allItems }),
    ...(ordered === undefined ? {} : { ordered }),
    ...(outro === undefined ? {} : { outro }),
  };
};

const htmlTag = /<\/?(?:p|blockquote|ul|ol|li|h[1-6]|br|div|span|strong|em|a)\b[^>]*>/i;

/** A raw HTML string field whose text the blocks already carry: the blocks are the structured form of the same copy. */
const isHtmlCopyOfBlocks = (value: string, blocks: Block[]): boolean => {
  if (!htmlTag.test(value)) return false;
  const blockText = ` ${normalizeText(blocksMarkdown(blocks))} `;
  return value
    .split(/<\/(?:p|blockquote|li|h[1-6]|div)>/i)
    .map((chunk) => normalizeText(chunk.replace(/<[^>]*>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ')))
    .filter((chunk) => chunk !== '')
    .every((chunk) => blockText.includes(` ${chunk} `));
};

/** The entry fields normalization reads: blocks, the typed collections a component reads as `prop ?? <blocks fallback>`, and its markdown fields. */
interface EntryFields extends SectionEntryProps {
  items?: Item[];
  steps?: Item[];
  groups?: object[];
  body?: string;
  content?: string;
}

const present = <K extends string, V>(key: K, list: V[] | undefined): Partial<Record<K, V[]>> =>
  list === undefined || list.length === 0 ? {} : ({ [key]: list } as Partial<Record<K, V[]>>);

/** One section entry in the single form: normalized blocks and typed items, an empty typed collection absent, no raw HTML copy of its blocks. */
const normalizeEntry = (entry: EntryFields): EntryFields => {
  const { items, steps, groups, body, content, ...rest } = entry;
  const blocks = (entry.blocks ?? []).map(normalizeBlock);
  const keepText = (key: 'body' | 'content', value: string | undefined): Partial<Record<'body' | 'content', string>> =>
    value === undefined || isHtmlCopyOfBlocks(value, blocks) ? {} : { [key]: value };
  return {
    ...rest,
    blocks,
    ...present('items', items?.map(normalizeItem)),
    ...present('steps', steps),
    ...present('groups', groups),
    ...keepText('body', body),
    ...keepText('content', content),
  };
};

const isEntry = (value: unknown): value is EntryFields => isRecord(value) && (Array.isArray(value.blocks) || typeof value.sectionId === 'string');

/** The data type after normalization: text stored under `quote` is read as `content`. */
export type Normalized<T> = T extends (infer U)[]
  ? Normalized<U>[]
  : T extends object
    ? { [K in keyof T as K extends 'quote' ? 'content' : K]: Normalized<T[K]> }
    : T;

/** A page data file with every section entry (top level, or under `sections`) normalized. */
export const normalizePage = <T extends object>(page: T): Normalized<T> =>
  Object.fromEntries(
    Object.entries(page).map(([key, value]) => [
      key,
      isEntry(value)
        ? normalizeEntry(value)
        : key === 'sections' && isRecord(value)
          ? Object.fromEntries(Object.entries(value).map(([id, entry]) => [id, isEntry(entry) ? normalizeEntry(entry) : entry]))
          : value,
    ]),
  ) as Normalized<T>;
