/**
 * status.ts — the non-composition page derivations.
 *
 * Status archetype (plan D7): one writer manifest unit whose route the
 * shared status-kind map covers. The fixed binding writes exactly
 * {meta, hero, block?, home, homeHref} — the keys the StatusPanel
 * contract reads; slug, route and pageType are absent by design.
 *   hero = {title: the SEO plan row's h1, lead: first section's prose}
 *   home/homeHref = the first section's lone-link unit (text / target;
 *   form-error gives /contact)
 *   block = {heading: second section's heading, body: its raw text after
 *   the heading line} — present only when a second writer section exists.
 * Status derivation always runs with a plan bound (leaf h1-from-seo-plan
 * D5): the extraction halts without --meta-mapping before any invocation,
 * so the plan row's non-empty h1 is required unconditionally and no
 * writer-heading fallback exists.
 * Codes: STATUS_ROUTE_UNMAPPED (unit route covers no kind),
 * STATUS_META_MISSING (no plan row or an empty h1 cell; detail names the
 * route), STATUS_FIELD_MISSING (missing onward link),
 * ORPHAN_CONTENT per unit of a third or later section.
 *
 * Secondary (legal) pages: {slug, route, pageType: 'CUSTOM', meta?,
 * content} where content is the writer body verbatim with the
 * <!-- section --> / <!-- /section --> marker lines stripped — every
 * writer unit lands once. Under a bound plan the content carries the
 * plan row's h1 as its `#` line: a leading writer `#` line is replaced,
 * otherwise `# <plan h1>` plus one blank line is inserted at the start
 * (never duplicated). A route with no row or an empty h1 cell reports
 * H1_MISSING naming the route.
 */
import statusKindModule from '../../../../_shared/scripts/status-kind.js';
import { parseWriterSections, type WriterUnit } from './writer-units.ts';
import type { Misfit } from './derive.ts';

const { statusKindForRoute } = statusKindModule as {
  statusKindForRoute: (route: string) => string | null;
};

export interface WriterPageInput {
  slug: string;
  relFile: string;
  route?: string;
  body: string;
  bodyOffset: number;
}

export interface PlanRow {
  route: string;
  title: string;
  description: string;
  h1: string;
  primary_keyword: string;
}

export interface PageOutcome {
  data: Record<string, unknown> | null;
  misfits: Misfit[];
}

const normalizeRoute = (route: string): string => {
  let normalized = route.toLowerCase().split('#')[0];
  if (!normalized.startsWith('/')) normalized = '/' + normalized;
  if (normalized.length > 1) normalized = normalized.replace(/\/+$/, '');
  return normalized.length === 0 ? '/' : normalized;
};

const LONE_LINK = /^\[([^\]]+)\]\(([^)\s]+)\)\s*$/;

const loneLink = (text: string): { label: string; href: string } | null => {
  const match = LONE_LINK.exec(text.trim());
  return match === null ? null : { label: match[1].trim(), href: match[2].trim() };
};

const anchor = (misfits: Misfit[], page: WriterPageInput, code: string, line: number, detail: string): void => {
  misfits.push({ code, file: page.relFile, line, section: 'status', detail });
};

// The one text-bearing line a heading unit's own line contributes; raw
// section text minus that line is block.body verbatim.
const sectionBody = (section: { units: WriterUnit[]; rawLines?: { raw: string; number: number }[] }): string => {
  const headingUnit = section.units.find((unit) => unit.kind === 'heading');
  const headingLine = headingUnit?.line;
  const lines = (section.rawLines ?? [])
    .filter((line) => line.number !== headingLine)
    .map((line) => line.raw);
  return lines.join('\n').replace(/^\n+|\n+$/g, '');
};

export function deriveStatusPage(
  page: WriterPageInput,
  metaMap: Map<string, PlanRow>
): PageOutcome {
  const misfits: Misfit[] = [];
  const route = page.route === undefined ? '' : normalizeRoute(page.route);
  if (statusKindForRoute(route) === null) {
    anchor(misfits, page, 'STATUS_ROUTE_UNMAPPED', 1, `route ${route === '' ? '<absent>' : route} maps to no status kind`);
    return { data: null, misfits };
  }
  const metaRow = metaMap.get(route);
  if (metaRow === undefined) {
    anchor(misfits, page, 'STATUS_META_MISSING', 1, `no meta row for ${route}`);
    return { data: null, misfits };
  }
  if (typeof metaRow.h1 !== 'string' || metaRow.h1 === '') {
    anchor(misfits, page, 'STATUS_META_MISSING', 1, `no h1 for ${route}`);
    return { data: null, misfits };
  }

  const { sections } = parseWriterSections(page.body, page.bodyOffset);
  const first = sections[0];
  if (first === undefined) {
    anchor(misfits, page, 'STATUS_FIELD_MISSING', 1, `${page.slug}/status:hero — no writer section`);
    return { data: null, misfits };
  }
  const heading = first.units.find((unit) => unit.kind === 'heading');
  const links = first.units
    .filter((unit) => unit.kind === 'paragraph' || unit.kind === 'list-line')
    .map((unit) => ({ unit, link: loneLink(unit.text) }))
    .filter((entry): entry is { unit: WriterUnit; link: { label: string; href: string } } => entry.link !== null);
  if (links.length !== 1) {
    anchor(misfits, page, 'STATUS_FIELD_MISSING',
      links[0]?.unit.line ?? heading?.line ?? first.markerLine,
      `${page.slug}/${first.id}:status:home — ${links.length} onward link units`);
    return { data: null, misfits };
  }

  const lead = first.units
    .filter((unit) => unit.kind === 'paragraph' && !loneLink(unit.text))
    .map((unit) => unit.text)
    .join('\n\n')
    .trim();

  const data: Record<string, unknown> = {
    meta: { title: metaRow.title, description: metaRow.description },
    hero: lead === '' ? { title: metaRow.h1 } : { title: metaRow.h1, lead },
  };
  const second = sections[1];
  if (second !== undefined) {
    const blockHeading = second.units.find((unit) => unit.kind === 'heading');
    const body = sectionBody(second);
    data.block = blockHeading === undefined
      ? { body }
      : { heading: blockHeading.text, body };
  }
  data.home = links[0].link.label;
  data.homeHref = links[0].link.href;

  // Units of a third or later section have no binding to land in.
  for (const section of sections.slice(2)) {
    for (const unit of section.units) {
      misfits.push({ code: 'ORPHAN_CONTENT', file: page.relFile, line: unit.line, section: section.id, detail: unit.text.slice(0, 60) });
    }
  }
  if (misfits.length > 0) return { data: null, misfits };
  return { data, misfits };
}

export function deriveSecondaryPage(
  page: WriterPageInput,
  metaMap: Map<string, PlanRow> | null
): PageOutcome {
  const misfits: Misfit[] = [];
  const { sections } = parseWriterSections(page.body, page.bodyOffset);
  let content = sections
    .map((section) => (section.rawLines ?? []).map((line) => line.raw).join('\n').replace(/^\n+|\n+$/g, ''))
    .filter((body) => body !== '')
    .join('\n\n')
    .trimEnd();

  const data: Record<string, unknown> = {
    slug: page.slug,
    ...(page.route !== undefined ? { route: normalizeRoute(page.route) } : {}),
    pageType: 'CUSTOM',
  };
  if (metaMap !== null) {
    const route = page.route === undefined ? '' : normalizeRoute(page.route);
    const row = route === '' ? undefined : metaMap.get(route);
    if (typeof row?.h1 !== 'string' || row.h1 === '') {
      misfits.push({
        code: 'H1_MISSING',
        file: page.relFile,
        line: sections[0]?.markerLine ?? 1,
        section: sections[0]?.id ?? '-',
        detail: `route ${route === '' ? '<absent>' : route}`,
      });
      return { data: null, misfits };
    }
    const meta: Record<string, unknown> = {};
    for (const field of ['title', 'description'] as const) {
      const value = row[field];
      if (typeof value === 'string' && value !== '') meta[field] = value;
    }
    if (Object.keys(meta).length > 0) data.meta = meta;
    // Replace-or-insert, never duplicate (leaf h1-from-seo-plan D6): a
    // leading writer `#` line is replaced, otherwise the plan h1 plus one
    // blank line goes in at the content start.
    content = content.startsWith('# ')
      ? content.replace(/^#[^\n]*/, () => '# ' + row.h1)
      : '# ' + row.h1 + '\n\n' + content;
  }
  data.content = content;
  return { data, misfits };
}
