/**
 * item-grammar.ts — writer unit -> typed item record (plan D4), plus the
 * normalizeItem-stability gate (plan D5). Every item the derivation writes
 * is a stable item: JSON.stringify(normalizeItem(item)) ===
 * JSON.stringify(item). assertItemStable throws ITEM_NOT_NORMALIZED naming
 * the unit's file:line when a produced item would normalize differently.
 */
import { normalizeItem, type Item } from '../../../kit/section-content.ts';
import type { CollectionSpec } from '../../../../_shared/schemas/section-shape-contract';
import { joinWriterUnits, type WriterUnit } from './writer-units.ts';

export { normalizeItem };
export type { Item };

const LINK_LEAD = /^\[([^\]]+)\]\(([^)\s]+)\)\s*(?:([:\-–—])\s*)?([\s\S]*)$/;
const LONE_LINK = /^\[([^\]]+)\]\(([^)\s]+)\)\s*$/;
const BOLD_LEAD = /^\*\*(.+?)\*\*\s*(?:[:\-–—]\s*)?([\s\S]*)$/;
const LABEL_VALUE = /^(\*\*)?([^:*\n]{1,60}?):(\*\*)?\s+(.+)$/;
const ORDINAL = /^\d+[.)]\s+/;
const DASH_LEAD = /^[-—–]\s*/;
const STRIP_BOLD = /\*\*/g;
const ANY_LINK = /\[[^\]]+\]\([^)\s]+\)/;

export interface Misfit {
  code: string;
  line: number;
  detail?: string;
}

export interface GrammarContext {
  role: string;
  prop: string;
  spec: CollectionSpec | undefined;
  groupsBound: boolean;
  report: (misfit: Misfit) => void;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const loneLinkParts = (text: string): { label: string; href: string } | null => {
  const match = LONE_LINK.exec(text.trim());
  return match === null ? null : { label: match[1].trim(), href: match[2].trim() };
};

const linkLeadParts = (text: string): { label: string; href: string; separator: string | undefined; after: string } | null => {
  const match = LINK_LEAD.exec(text.trim());
  if (match === null) return null;
  return { label: match[1].trim(), href: match[2].trim(), separator: match[3], after: match[4] };
};

// A value holding no markdown link keeps a Label: value row; a linked value
// (one or several links, alone or with prose) drops to the item forms.
export const labelValueParts = (text: string): { label: string; value: string } | null => {
  const match = LABEL_VALUE.exec(text.trim());
  if (match === null) return null;
  const label = match[2].trim();
  const value = match[4].trim();
  if (label.length === 0 || ANY_LINK.test(value)) return null;
  return { label, value };
};

const boldLeadParts = (text: string): { title: string; body: string } | null => {
  const match = BOLD_LEAD.exec(text.trim());
  return match === null ? null : { title: match[1].trim(), body: match[2].trim() };
};

// D8: an item body that is exactly one link writes link text as body and the
// target as href; a body starting with a link and holding more text is a
// LINK_LED_BODY misfit. Returns the corrected record, else reports.
function linkBody(body: string, record: Record<string, unknown>, ctx: GrammarContext, unit: WriterUnit): Record<string, unknown> {
  const lone = loneLinkParts(body);
  // A body that is exactly one link writes link text as content and the
  // target as href — the form normalizeItem produces for the same line.
  if (lone !== null) {
    return { ...record, content: lone.label, href: lone.href };
  }
  const led = linkLeadParts(body);
  if (led !== null && led.after.trim() !== '') {
    ctx.report({ code: 'LINK_LED_BODY', line: unit.line, detail: ctx.prop });
  }
  return { ...record, content: body };
}

// One list line (or one plain paragraph line) -> item. Link-led, bold-led
// and Label: value (inside a uniform run) come before the plain string form.
export function lineItem(text: string, ctx: GrammarContext, unit: WriterUnit, inRowRun: boolean): Item {
  const led = linkLeadParts(text);
  if (led !== null) {
    if (led.separator === undefined && led.after.trim() !== '') {
      ctx.report({ code: 'LINK_LED_BODY', line: unit.line, detail: ctx.prop });
      return { title: led.label, href: led.href, content: text.trim() };
    }
    const item: Record<string, unknown> = { title: led.label, href: led.href };
    return led.after.trim() === '' ? item : { ...item, content: led.after.trim() };
  }
  const row = labelValueParts(text);
  if (row !== null && inRowRun) {
    return { label: row.label, value: row.value };
  }
  const bold = boldLeadParts(text);
  if (bold !== null) {
    if (bold.body.trim() === '') return { title: bold.title.replace(STRIP_BOLD, '').trim() };
    return linkBody(bold.body, { title: bold.title }, ctx, unit);
  }
  const plain = text.trim();
  // A plain text item dropping an embedded link loses its href field;
  // misfit only when the collection declares href required.
  if (ANY_LINK.test(plain) && (ctx.spec?.required ?? []).includes('href')) {
    ctx.report({ code: 'ITEM_FIELD_MISSING', line: unit.line, detail: 'href' });
  }
  return plain;
}

// Whether one contiguous run of list lines (or one paragraph's lines) parses
// as Label: value rows: every line matches and no value holds a link.
export function isRowRun(lines: string[]): boolean {
  return lines.length > 0 && lines.every((line) => labelValueParts(line) !== null);
}

const OFFICE_LABELS: Record<string, string> = {
  address: 'address',
  phone: 'phone',
  hours: 'hours',
  rating: 'rating',
  // Buffalo custom pages write the row "Google rating: 4.9 of 5": the
  // office item field set has no google-rating slot, so it maps to rating.
  'google-rating': 'rating',
};

// Office rows (office-directory): an H3 (linked -> name+href) over Label:
// value children maps onto the office item fields.
export function officeItem(unit: WriterUnit, children: WriterUnit[], ctx: GrammarContext): Item {
  const headingText = unit.text;
  const led = linkLeadParts(headingText);
  const lone = loneLinkParts(headingText);
  const item: Record<string, unknown> = {};
  if (lone !== null) {
    item.name = lone.label;
    item.href = lone.href;
  } else if (led !== null) {
    item.name = led.label;
    item.href = led.href;
  } else {
    item.name = headingText.replace(STRIP_BOLD, '').trim();
  }
  for (const child of children) {
    for (const line of child.lines ?? [child.text]) {
      const match = LABEL_VALUE.exec(line.trim());
      if (match === null || match[2].trim().length === 0) {
        ctx.report({ code: 'OFFICE_ROWS_UNLABELED', line: child.line, detail: ctx.prop });
        continue;
      }
      const row = { label: match[2].trim(), value: match[4].trim() };
      const field = OFFICE_LABELS[row.label.toLowerCase().replace(/\s+/g, '-')];
      if (field === undefined || item[field] !== undefined) {
        ctx.report({ code: 'ORPHAN_CONTENT', line: child.line, detail: ctx.prop });
        continue;
      }
      if (field === 'phone') {
        const phone = loneLinkParts(row.value) ?? linkLeadParts(row.value);
        if (phone !== null) {
          item.phone = phone.label;
          item.phoneHref = phone.href;
        } else {
          item.phone = row.value;
        }
      } else {
        item[field] = row.value;
      }
    }
  }
  return item;
}

// Quote unit -> {content, attribution}. The last quote line is the
// attribution when the quote holds two or more text lines; a one-line quote
// takes its attribution from the following paragraph when present.
export function quoteItem(
  unit: WriterUnit,
  nextUnit: WriterUnit | undefined,
): { item: { content: string; attribution?: string }; consumesNext: boolean } {
  const lines = (unit.lines ?? [unit.text]).filter((line) => line.trim() !== '');
  if (lines.length >= 2) {
    const last = lines[lines.length - 1];
    const dash = DASH_LEAD.test(last.trim());
    const content = lines.slice(0, -1).join(' ').trim();
    return {
      item: { content, attribution: last.replace(DASH_LEAD, '').replace(STRIP_BOLD, '').trim() },
      consumesNext: false,
    };
  }
  const content = (lines[0] ?? '').trim();
  if (nextUnit !== undefined && nextUnit.kind === 'paragraph' && nextUnit.container === unit.container) {
    return {
      item: { content, attribution: nextUnit.text.replace(DASH_LEAD, '').replace(STRIP_BOLD, '').trim() },
      consumesNext: true,
    };
  }
  return { item: { content }, consumesNext: false };
}

const stripOrdinalText = (text: string): string => text.replace(ORDINAL, '');

// Heading unit (H3) -> item. faq shapes the question/answer pair; ordered
// steps drop a leading ordinal; children fold into content.
export function headingItem(unit: WriterUnit, children: WriterUnit[], ctx: GrammarContext): Item {
  const role = ctx.role;
  const headingText = unit.text.trim();
  const single = children.length === 1 ? children[0] : undefined;
  const singleLink = single === undefined ? null : loneLinkParts(single.text);
  const content = (singleLink !== null ? `[${singleLink.label}](${singleLink.href})` : joinWriterUnits(children)).trim();
  if (role === 'faq') {
    const item: Record<string, unknown> = { question: headingText };
    if (content !== '') item.answer = content;
    return item;
  }
  if (ctx.spec?.kind === 'ordered-steps' || role === 'process-steps') {
    const item: Record<string, unknown> = { title: stripOrdinalText(headingText) };
    return content === '' ? item : linkBody(content, item, ctx, unit);
  }
  if (ctx.spec?.kind === 'gallery' || role === 'client-gallery') {
    const item: Record<string, unknown> = { heading: headingText };
    if (content !== '') item.caption = content;
    return item;
  }
  if (role === 'tv-appearances' && content !== '') {
    const lone = loneLinkParts(content);
    if (lone !== null) {
      const item: Record<string, unknown> = { heading: headingText, linkText: lone.label, href: lone.href };
      return item;
    }
  }
  const item: Record<string, unknown> = { heading: headingText };
  return content === '' ? item : linkBody(content, item, ctx, unit);
}

// Table row -> item: two columns only (a wider table is TABLE_COLUMNS,
// reported once per collection by the caller). Cell one gives title (+ href
// when it is a lone link); cell two runs the shared item-body grammar:
// lone link -> content+href, link-led -> LINK_LED_BODY, text -> content.
export function tableRowItem(unit: WriterUnit, ctx: GrammarContext): Item | null {
  const cells = unit.cells ?? [];
  if (cells.length !== 2) {
    ctx.report({ code: 'TABLE_COLUMNS', line: unit.line, detail: String(cells.length) });
    return null;
  }
  const lone = loneLinkParts(cells[0]);
  const led = linkLeadParts(cells[0]);
  const item: Record<string, unknown> = {};
  if (lone !== null) {
    item.title = lone.label;
    item.href = lone.href;
  } else if (led !== null) {
    item.title = led.label;
    item.href = led.href;
  } else {
    item.title = cells[0].replace(STRIP_BOLD, '').trim();
  }
  return cells[1].trim() === '' ? item : linkBody(cells[1].trim(), item, ctx, unit);
}

// Item-field check: spec.required fields must be present and non-empty.
export function checkItemFields(item: Item, spec: CollectionSpec | undefined, ctx: GrammarContext, unit: WriterUnit): void {
  for (const field of spec?.required ?? []) {
    const value = isRecord(item) ? item[field] : undefined;
    if (value === undefined || (typeof value === 'string' && value.trim() === '')) {
      ctx.report({ code: 'ITEM_FIELD_MISSING', line: unit.line, detail: field });
    }
  }
}

export function assertItemStable(item: Item): void {
  if (JSON.stringify(normalizeItem(item)) !== JSON.stringify(item)) {
    throw Object.assign(
      new Error('ITEM_NOT_NORMALIZED: item rewrites under normalizeItem: ' + JSON.stringify(item)),
      { code: 'ITEM_NOT_NORMALIZED' }
    );
  }
}
