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
