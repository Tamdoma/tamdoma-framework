/**
 * derive.ts — per member, composition binding.props resolve against the
 * writer unit inventory and produce typed props (plan D2/D4/D11). Each
 * bound prop claims writer units by its kind's positional rule; a unit no
 * prop claims is ORPHAN_CONTENT (units disputed by a SCALAR_CLAIM_TIE are
 * claimed by no prop and raise none), one claimed twice is
 * DUPLICATE_UNIT_CLAIM.
 * Collection props write arrays of stable items; scalar text props join
 * claimed text; lone-link units feed *Text/*Href pairs or a cta[] item.
 */
import bindingResolution from '../../../../_shared/libraries/binding-resolution/index.js';
import {
  SECTION_SHAPE_BY_ROLE,
  type CollectionSpec,
  type PropSpec,
  type SectionRole,
} from '../../../../_shared/schemas/section-shape-contract';
import {
  assertItemStable,
  checkItemFields,
  headingItem,
  isRowRun,
  labelValueParts,
  lineItem,
  officeItem,
  quoteItem,
  tableRowItem,
  type GrammarContext,
  type Item,
} from './item-grammar.ts';
import { PROJECTION_BUILDERS, type PlanRouteEntry } from './projections.ts';
import { joinWriterUnits, type WriterSection, type WriterUnit } from './writer-units.ts';

const { parseRef, resolveRefTargets, propBinding, bindingPropsOf, valueBlank, blankShownCovered } =
  bindingResolution as {
    parseRef: (ref: string) => { source: string; frag: string | null; headingOnly?: boolean };
    resolveRefTargets: (ref: string, inventory: { units: WriterUnit[] }) => { units: WriterUnit[]; missing: boolean };
    propBinding: (value: unknown) => { kind: 'ref'; refs: string[] } | { kind: 'literal'; value: unknown } | { kind: 'projection'; projection: string };
    bindingPropsOf: (binding: unknown) => Record<string, unknown>;
    valueBlank: (value: unknown) => boolean;
    blankShownCovered: (prop: string, options: {
      props: Record<string, unknown>;
      render: Record<string, unknown>;
      units: { units: WriterUnit[] };
      collectionProps?: ReadonlySet<string> | readonly string[];
      scalarCopyKinds?: Record<string, string> | null;
      listCollectionProps?: readonly string[];
    }) => boolean;
  };

export interface CompositionSectionShape {
  order?: number;
  component?: string;
  shape?: string;
  conditional?: boolean;
  props?: Record<string, unknown>;
  binding?: {
    consumer_id?: string;
    sources?: string[];
    component?: string;
    props?: Record<string, unknown>;
    shown?: string[];
    outside?: Record<string, unknown>;
  };
  images?: unknown[];
  image?: unknown;
  variant?: string;
}

export interface Misfit {
  code: string;
  file: string;
  line: number;
  section: string;
  detail?: string;
}

export interface DeriveContext {
  page: string;
  pageKind?: 'template' | 'custom';
  file: string;
  role: string;
  cid: string;
  sectionById: Map<string, WriterSection>;
  misfits: Misfit[];
  reported: Set<string>;
  // Fields a SCALAR_CLAIM_TIE left competing (order-free-claims D1):
  // shownErrors skips their blank-shown follow-on.
  tiedFields?: Set<string>;
  itemUnits?: Map<Item, WriterUnit>;
  // The SEO plan row's h1 for this page (leaf h1-from-seo-plan D2): null
  // when a plan is bound but the route lacks a row or an empty h1 cell,
  // undefined when no plan is bound at all. A non-empty value is the one
  // home of the hero H1.
  planH1?: string | null;
  check?: boolean;
  pagePlan?: PlanRouteEntry[];
  pageRoute?: string;
}

const LONE_LINK = /^\[[^\]]+\]\([^)\s]+\)\s*$/;
const ANY_LINK_UNIT = /\[[^\]]+\]\([^)\s]+\)/;
// A "Label: <value>" line (office rows: the address/phone/hours members
// under an office H3, linked values included). A label holding a link is
// the services-grid item form "[x](y): desc", never a row.
const LABEL_ROW = /^(\*\*)?([^:*\n\[]{1,60}?):(\*\*)?\s+(.+)$/;
const isOfficeRow = (text: string): boolean => LABEL_ROW.test(text.trim());
const BOLD_STRIP = /\*\*/g;

const loneLink = (text: string): { label: string; href: string } | null => {
  const match = /^\[([^\]]+)\]\(([^)\s]+)\)\s*$/.exec(text.trim());
  return match === null ? null : { label: match[1].trim(), href: match[2].trim() };
};

const isScalarLinks = (spec: PropSpec | undefined): boolean => spec === 'links';
const collectionSpec = (spec: PropSpec | undefined): CollectionSpec | undefined =>
  typeof spec === 'object' && spec !== null ? spec as CollectionSpec : undefined;

const TEXT_PROP_KINDS = new Set(['lead', 'prose', 'quote']);
const LINK_PAIR = /^(.*)Text$/;

function report(ctx: DeriveContext, code: string, unit: WriterUnit | undefined, detail?: string): void {
  const key = code === 'ORPHAN_CONTENT'
    ? ctx.cid + '|' + code + '|' + (unit?.id ?? String(unit?.line ?? 1))
    : ctx.cid + '|' + code;
  if (ctx.reported.has(key)) return;
  ctx.reported.add(key);
  ctx.misfits.push({
    code,
    file: ctx.file,
    line: unit?.line ?? 1,
    section: ctx.cid,
    ...(detail !== undefined ? { detail } : {}),
  });
}

// A raw binding value carrying a projection name: the shape
// { projection: '<name>' } deriveBoundEntry builds from the page plan
// instead of writer units.
const projectionNameOf = (value: unknown): string | undefined => {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return undefined;
  const projection = (value as Record<string, unknown>).projection;
  return typeof projection === 'string' ? projection : undefined;
};

// Units a prop's refs resolve to, in ref order, deduped, minus units any
// earlier prop in this section already claimed.
function propCandidates(
  refs: string[],
  inventory: { units: WriterUnit[] },
  ctx: DeriveContext
): { units: WriterUnit[]; missing: string[] } {
  const units: WriterUnit[] = [];
  const seen = new Set<string>();
  const missing: string[] = [];
  for (const ref of refs) {
    const resolved = resolveRefTargets(ref, inventory);
    if (resolved.missing) missing.push(ref);
    for (const unit of resolved.units) {
      if (seen.has(unit.id)) continue;
      seen.add(unit.id);
      units.push(unit);
    }
  }
  return { units, missing };
}

const isHeadingUnit = (unit: WriterUnit): boolean => unit.kind === 'heading';
const isLowHeading = (unit: WriterUnit): boolean =>
  unit.kind === 'heading' && (unit.level ?? 3) <= 2;

const isItemHead = (unit: WriterUnit): boolean =>
  unit.kind === 'group-label' || (unit.kind === 'heading' && (unit.level ?? 3) === 3);

const lastItemHeadId = (units: WriterUnit[], all: WriterUnit[]): string | undefined => {
  let best: WriterUnit | undefined;
  let bestIndex = -1;
  for (const unit of units) {
    if (!isItemHead(unit)) continue;
    const index = all.findIndex((candidate) => candidate.id === unit.id);
    if (index > bestIndex) { best = unit; bestIndex = index; }
  }
  return best?.id;
};

const itemChildren = (unit: WriterUnit, all: WriterUnit[], excludeTrailingParagraphs = false): WriterUnit[] => {
  const start = all.findIndex((candidate) => candidate.id === unit.id);
  if (start === -1) return [];
  const out: WriterUnit[] = [];
  for (let i = start + 1; i < all.length; i += 1) {
    const next = all[i];
    if (next === undefined || next.kind === 'heading' || next.kind === 'group-label') break;
    if (next.kind === 'table-row-part') continue;
    out.push(next);
  }
  if (excludeTrailingParagraphs && out.length > 1) {
    let trailing = 0;
    while (trailing < out.length && out[out.length - 1 - trailing]?.kind === 'paragraph') trailing += 1;
    const drop = Math.min(trailing, out.length - 1);
    if (drop > 0) out.length -= drop;
  }
  return out;
};

const loneLinkUnit = (unit: WriterUnit): boolean =>
  (unit.kind === 'paragraph' || unit.kind === 'list-line') &&
  (unit.lines === undefined || unit.lines.length === 1) &&
  LONE_LINK.test(unit.text.trim());

// Group structures in candidate order: a group-label paragraph or an H3
// heading whose children are all list-lines, plus those children.
interface GroupStructure {
  label: WriterUnit;
  children: WriterUnit[];
}
function groupStructures(candidates: WriterUnit[], all: WriterUnit[]): GroupStructure[] {
  const out: GroupStructure[] = [];
  const indexOf = new Map(all.map((unit, index) => [unit.id, index]));
  for (const unit of candidates) {
    if (unit.kind === 'group-label') {
      const start = indexOf.get(unit.id);
      if (start === undefined) continue;
      const children: WriterUnit[] = [];
      for (let i = start + 1; i < all.length; i += 1) {
        const next = all[i];
        if (next === undefined || next.kind !== 'list-line') break;
        children.push(next);
      }
      const hasLinkedChild = children.some((child) => ANY_LINK_UNIT.test(child.text));
      if (children.length > 0 && hasLinkedChild && children.every((child) => !isOfficeRow(child.text))) {
        out.push({ label: unit, children });
      }
      continue;
    }
    if (unit.kind === 'heading' && (unit.level ?? 3) === 3) {
      const start = indexOf.get(unit.id);
      if (start === undefined) continue;
      const children: WriterUnit[] = [];
      for (let i = start + 1; i < all.length; i += 1) {
        const next = all[i];
        if (next === undefined || next.kind !== 'list-line') break;
        children.push(next);
      }
      // Group structures are labels over LINK lists; an H3 over text items
      // is item grammar, not a group. The office-directory form — an H3
      // over "Label: value" lines whose values may hold links (Phone:) —
      // is office rows, never a group.
      const hasLinkedChild = children.some((child) => ANY_LINK_UNIT.test(child.text));
      if (children.length > 0 && hasLinkedChild && children.every((child) => !isOfficeRow(child.text))) {
        out.push({ label: unit, children });
      }
    }
  }
  return out;
}

// The item-producing units a collection prop claims: list lines, table
// rows, H3/heading item units, quotes, and (for links collections) link
// paragraphs; group children belong to groups when it is bound.
function itemUnits(
  candidates: WriterUnit[],
  all: WriterUnit[],
  specKind: string,
  groupsBound: boolean,
  groups: GroupStructure[]
): WriterUnit[] {
  const groupIds = new Set(groups.flatMap((group) => [group.label.id, ...group.children.map((child) => child.id)]));
  return candidates.filter((unit) => {
    if (groupsBound && groupIds.has(unit.id)) return false;
    switch (unit.kind) {
      case 'list-line': return true;
      case 'table-row': return specKind !== 'prose-units';
      case 'table-header': return specKind !== 'prose-units';
      case 'quote': return specKind === 'collection' || specKind === 'prose-units';
      case 'heading': return (unit.level ?? 3) === 3;
      case 'group-label': return true;
      case 'paragraph': return specKind === 'rows' && isRowRun(unit.lines ?? [unit.text]);
      default: return false;
    }
  });
}

function produceItems(units: WriterUnit[], all: WriterUnit[], ctx: DeriveContext, spec: CollectionSpec | undefined, prop: string, groups: GroupStructure[], consume: (unit: WriterUnit) => void, absorbedIds?: Set<string>, outroBound = false): Item[] {
  const lastHeadId = lastItemHeadId(units, all);
  const gctx: GrammarContext = {
    role: ctx.role,
    prop,
    spec,
    groupsBound: groups.length > 0,
    report: (m) => report(ctx, m.code, unitAt(all, m.line), m.detail),
  };
  const items: Item[] = [];
  const pushItem = (item: Item, unit: WriterUnit): void => {
    noteItem(ctx, item, unit);
    items.push(item);
  };
  const quoteConsumed = new Set<string>();
  const indexOf = new Map(all.map((unit, index) => [unit.id, index]));
  // Mixed-unit rule (D4): bare item lines before the FIRST heading item
  // mix shapes; lines under heading items are item content, not a mix.
  let sawHeadingItem = false;
  let sawBareLine = false;
  let pendingListRun: WriterUnit[] = [];
  const flushListRun = (): void => {
    if (pendingListRun.length === 0) return;
    const texts = pendingListRun.map((unit) => unit.text);
    if (isRowRun(texts)) {
      for (const [index, text] of texts.entries()) {
        const row = labelValueParts(text);
        const unit = pendingListRun[index];
        if (row !== null && unit !== undefined) pushItem({ label: row.label, value: row.value }, unit);
      }
    } else {
      for (const unit of pendingListRun) {
        const item = lineItem(unit.text, gctx, unit, false);
        checkItemFields(item, spec, gctx, unit);
        pushItem(item, unit);
      }
    }
    pendingListRun = [];
  };
  for (const unit of units) {
    if (quoteConsumed.has(unit.id) || absorbedIds?.has(unit.id)) continue;
    if (unit.kind === 'list-line') {
      sawBareLine = sawBareLine || !sawHeadingItem;
      pendingListRun.push(unit);
      continue;
    }
    if (unit.kind === 'table-header') {
      flushListRun();
      if ((unit.cells ?? []).length > 2) {
        report(ctx, 'TABLE_COLUMNS', unit, String((unit.cells ?? []).length));
      }
      continue;
    }
    if (unit.kind === 'table-row') {
      flushListRun();
      sawBareLine = sawBareLine || !sawHeadingItem;
      const item = spec?.kind === 'rows' && (spec.item_fields ?? []).includes('name')
        ? null
        : tableRowItem(unit, gctx);
      if (item !== null) {
        checkItemFields(item, spec, gctx, unit);
        pushItem(item, unit);
      }
      continue;
    }
    flushListRun();
    if (unit.kind === 'quote') {
      sawBareLine = sawBareLine || !sawHeadingItem;
      const nextIndex = (indexOf.get(unit.id) ?? -1) + 1;
      const next = all[nextIndex];
      const { item, consumesNext } = quoteItem(unit, next);
      if (consumesNext && next !== undefined) {
        quoteConsumed.add(next.id);
        consume(next);
      }
      pushItem(item, unit);
      continue;
    }
    if (unit.kind === 'heading') {
      flushListRun();
      sawHeadingItem = true;
      const kids = itemChildren(unit, all, outroBound && unit.id === lastHeadId);
      const item = spec?.kind === 'rows' && (spec.item_fields ?? []).includes('name')
        ? officeItem(unit, kids, gctx)
        : headingItem(unit, kids, gctx);
      checkItemFields(item, spec, gctx, unit);
      pushItem(item, unit);
      continue;
    }
    if (unit.kind === 'group-label') {
      flushListRun();
      sawHeadingItem = true;
      sawBareLine = false;
      const kids = itemChildren(unit, all, outroBound && unit.id === lastHeadId);
      pushItem(headingItem({ ...unit, text: unit.text.replace(BOLD_STRIP, '') }, kids, gctx), unit);
      continue;
    }
    if (unit.kind === 'paragraph') {
      flushListRun();
      sawBareLine = sawBareLine || !sawHeadingItem;
      const lines = unit.lines ?? [unit.text];
      if (isRowRun(lines)) {
        for (const line of lines) {
          const row = labelValueParts(line);
          if (row !== null) pushItem({ label: row.label, value: row.value }, unit);
        }
      } else if (lines.length === 1) {
        const item = lineItem(lines[0], gctx, unit, false);
        checkItemFields(item, spec, gctx, unit);
        pushItem(item, unit);
      } else {
        pushItem(lines.join('\n'), unit);
      }
      continue;
    }
  }
  flushListRun();
  // Bare lines mixed with heading items is a misfit; a group structure
  // present but unbound already reports GROUP_WITHOUT_PROP instead.
  if (sawHeadingItem && sawBareLine && groups.length === 0) {
    // The anchor is the section's H1/H2 heading (the locked C1 location),
    // then the first heading item, then the first non-group unit.
    const anchor =
      all.find((unit) => unit.kind === 'heading' && (unit.level ?? 3) <= 2) ??
      units.find((unit) => unit.kind === 'heading') ??
      units.find((unit) => unit.kind !== 'group-label');
    report(ctx, 'COLLECTION_MIXED_UNITS', anchor, undefined);
  }
  return items;
}

function produceGroups(groups: GroupStructure[], all: WriterUnit[], ctx: DeriveContext, spec: CollectionSpec | undefined): Item[] {
  const nested: CollectionSpec | undefined = spec?.nested?.items;
  const gctx: GrammarContext = {
    role: ctx.role,
    prop: 'groups',
    spec: nested,
    groupsBound: true,
    report: (m) => report(ctx, m.code, unitAt(all, m.line), m.detail),
  };
  return groups.map((group) => {
    const record = {
      heading: group.label.text.replace(BOLD_STRIP, '').trim(),
      items: group.children.map((child) => {
        const item = lineItem(child.text, gctx, child, false);
        checkItemFields(item, nested, gctx, child);
        noteItem(ctx, item, child);
        return item;
      }),
    };
    noteItem(ctx, record, group.label);
    return record;
  });
}

const unitAt = (units: WriterUnit[], line: number): WriterUnit | undefined =>
  units.find((unit) => unit.line === line);

// The stability gate reports the writer unit an item was produced from.
const noteItem = (ctx: DeriveContext, item: Item, unit: WriterUnit): void => {
  if (ctx.itemUnits === undefined) ctx.itemUnits = new Map<Item, WriterUnit>();
  ctx.itemUnits.set(item, unit);
};

interface ClaimOutcome {
  values: Record<string, unknown>;
  claims: Map<string, WriterUnit[]>;
  linkTextClaims: Map<string, Set<string>>;
  linkHrefClaims: Map<string, Set<string>>;
  disputedUnitIds: string[];
  unclaimedUnits: WriterUnit[];
}

// One bound section -> {values, claims}. Claims track the units each prop
// consumed so orphan and duplicate detection can run.
export function deriveBoundEntry(
  section: CompositionSectionShape,
  role: SectionRole,
  cid: string,
  sources: string[],
  ctx: DeriveContext
): ClaimOutcome {
  const roleEntry = SECTION_SHAPE_BY_ROLE[role];
  const componentProps = (roleEntry?.component_props ?? {}) as Record<string, PropSpec>;
  const binding = section.binding ?? {};
  const props = bindingPropsOf(binding);
  const inventoryUnits: WriterUnit[] = sources.flatMap((source) => ctx.sectionById.get(source)?.units ?? []);

  const values: Record<string, unknown> = {};
  const claims = new Map<string, WriterUnit[]>();
  const claimedIds = new Set<string>();
  const linkTextClaims = new Map<string, Set<string>>();
  const linkHrefClaims = new Map<string, Set<string>>();
  const dbg = (prop: string, units: WriterUnit[]): void => {
  };
  const mark = (prop: string, units: WriterUnit[]): WriterUnit[] => {
    dbg(prop, units);
    const seen = new Set<string>();
    const fresh = units.filter((unit) => {
      if (seen.has(unit.id)) return false;
      seen.add(unit.id);
      if (claimedIds.has(unit.id)) {
        report(ctx, 'DUPLICATE_UNIT_CLAIM', unit, prop);
        return false;
      }
      return true;
    });
    for (const unit of fresh) claimedIds.add(unit.id);
    claims.set(prop, [...(claims.get(prop) ?? []), ...fresh]);
    return fresh;
  };

  // Order-free-claims ties (D1): one SCALAR_CLAIM_TIE per tie group pushed
  // straight to ctx.misfits (report() dedupes by cid|code and would drop
  // later groups), naming every competing field and every disputed unit's
  // source and line in stable order regardless of binding key order.
  if (ctx.tiedFields === undefined) ctx.tiedFields = new Set<string>();
  const tiedFields: Set<string> = ctx.tiedFields;
  const disputed = new Map<string, WriterUnit>();
  const bySourceLine = (a: WriterUnit, b: WriterUnit): number =>
    a.source_ref.localeCompare(b.source_ref) || a.line - b.line || a.id.localeCompare(b.id);
  const recordTie = (fields: string[], units: WriterUnit[], reason?: string): void => {
    const sortedFields = [...new Set(fields)].sort();
    const sortedUnits = [...new Map(units.map((unit) => [unit.id, unit])).values()].sort(bySourceLine);
    for (const field of sortedFields) tiedFields.add(field);
    for (const unit of sortedUnits) disputed.set(unit.id, unit);
    ctx.misfits.push({
      code: 'SCALAR_CLAIM_TIE',
      file: ctx.file,
      line: sortedUnits[0]?.line ?? 1,
      section: cid,
      detail: `${sortedFields.join(', ')}: ${[
        ...sortedUnits.map((unit) => `${unit.source_ref}:${unit.line} ${JSON.stringify(unit.text.slice(0, 60))}`),
        reason,
      ].filter(Boolean).join(', ')}`,
    });
  };

  // Phase 0: classify bound props and compute candidates.
  interface BoundProp {
    name: string;
    spec: PropSpec | undefined;
    refs: string[];
    literal?: unknown;
    projection?: string;
    refused?: boolean;
    excluded: boolean;
  }
  const bound: BoundProp[] = [];
  const dualSource = new Set<string>();
  for (const [name, raw] of Object.entries(props)) {
    const spec = componentProps[name];
    // Projection-bound props build from the page plan, not writer units:
    // classify them on the raw value before propBinding reads the object
    // as a literal. A malformed or unbuildable projection is refused; a
    // refused or unrefused projection prop carries no refs, so every
    // claiming phase below passes over it untouched.
    const projection = projectionNameOf(raw);
    if (projection !== undefined) {
      const record = raw as Record<string, unknown>;
      let refused = false;
      if ('ref' in record || 'literal' in record) {
        report(ctx, 'PROJECTION_DUAL_KEY', inventoryUnits[0], name);
        refused = true;
      }
      // Own-key lookup only: an inherited key ('constructor', 'hasOwnProperty')
      // is not a registered projection and must refuse as unknown.
      const builder = Object.prototype.hasOwnProperty.call(PROJECTION_BUILDERS, projection)
        ? PROJECTION_BUILDERS[projection]
        : undefined;
      if (builder === undefined) {
        report(ctx, 'PROJECTION_UNKNOWN', inventoryUnits[0], name + ' ' + projection);
        refused = true;
      } else if (ctx.check !== true) {
        if (ctx.pagePlan === undefined) {
          report(ctx, 'PROJECTION_PLAN_MISSING', inventoryUnits[0], name);
          refused = true;
        } else if (ctx.pageRoute === undefined || builder(ctx.pagePlan, ctx.pageRoute) === null) {
          report(ctx, 'PROJECTION_ROUTE_UNMATCHED', inventoryUnits[0], name);
          refused = true;
        }
      }
      bound.push({ name, spec, refs: [], projection, excluded: false, ...(refused ? { refused: true } : {}) });
      continue;
    }
    const parsed = propBinding(raw);
    // Hero display props bound to the writer but overridden in section.props
    // resolve to nothing: the override is skipped, not a dual-source error.
    const heroDisplaySkip = ctx.role === 'hero'
      && (name === 'subheadline' || name === 'body')
      && parsed.kind === 'ref'
      && section.props !== undefined
      && Object.prototype.hasOwnProperty.call(section.props, name)
      && !valueBlank(section.props[name]);
    if (heroDisplaySkip) {
      bound.push({ name, spec: spec ?? 'lead', refs: parsed.refs, excluded: true });
      continue;
    }
    if (parsed.kind === 'ref' && spec === undefined) {
      const first = inventoryUnits[0];
      report(ctx, 'PROP_NOT_IN_ROLE', first, name);
      bound.push({ name, spec: undefined, refs: parsed.refs, excluded: true });
      continue;
    }
    if (parsed.kind === 'ref' && section.props !== undefined
      && Object.prototype.hasOwnProperty.call(section.props, name)
      && !valueBlank(section.props[name])) {
      dualSource.add(name);
      bound.push({ name, spec, refs: parsed.refs, excluded: true });
      continue;
    }
    bound.push(parsed.kind === 'ref'
      ? { name, spec, refs: parsed.refs, excluded: false }
      : parsed.kind === 'projection'
        ? { name, spec, refs: [], projection: parsed.projection, excluded: false, refused: true }
        : { name, spec, refs: [], literal: parsed.value, excluded: false });
  }
  if (dualSource.size > 0) {
    report(ctx, 'PROP_DUAL_SOURCE', inventoryUnits[0], [...dualSource].join(','));
  }

  const candidatesOf = new Map<string, { units: WriterUnit[] }>();
  for (const prop of bound) {
    if (prop.excluded || prop.refs.length === 0) continue;
    const { units, missing } = propCandidates(prop.refs, { units: inventoryUnits }, ctx);
    for (const ref of missing) {
      const sourceUnits = ctx.sectionById.get(parseRef(ref).source)?.units;
      report(ctx, 'MISSING_CONTENT_SOURCE', sourceUnits?.[0] ?? inventoryUnits[0], ref);
    }
    candidatesOf.set(prop.name, { units });
  }

  const all = inventoryUnits;
  const groupsBound = bound.some((prop) => prop.name === 'groups' && !prop.excluded && prop.refs.length > 0);
  const allGroupStructures = groupStructures(all, all);
  if (!groupsBound && allGroupStructures.length > 0) {
    report(ctx, 'GROUP_WITHOUT_PROP', allGroupStructures[0].label, undefined);
  }

  // Phase 1: heading-kind props claim H1/H2 units. Under a plan, a
  // hero-role heading prop takes the plan h1 verbatim and claims nothing
  // (leaf h1-from-seo-plan D2); non-hero heading props are unchanged.
  // Heading props competing for one heading unit are a tie (rule 5 as
  // corrected): no winner, the shared units stay unclaimed and disputed.
  const headingProps = bound.filter((prop) =>
    !prop.excluded && prop.refs.length > 0 && prop.spec === 'heading');
  if (ctx.planH1 !== undefined && ctx.planH1 !== null && ctx.role === 'hero') {
    for (const prop of headingProps) values[prop.name] = ctx.planH1;
  } else {
    const headingsOf = new Map<string, WriterUnit[]>();
    const competitorsOf = new Map<string, string[]>();
    for (const prop of headingProps) {
      const headings = (candidatesOf.get(prop.name)?.units ?? []).filter(isLowHeading);
      headingsOf.set(prop.name, headings);
      for (const unit of headings) {
        competitorsOf.set(unit.id, [...(competitorsOf.get(unit.id) ?? []), prop.name]);
      }
    }
    const sharedUnits = [...competitorsOf.entries()]
      .filter(([, names]) => names.length > 1)
      .map(([unitId]) => inventoryUnits.find((unit) => unit.id === unitId) as WriterUnit);
    if (sharedUnits.length > 0) {
      recordTie([...new Set(sharedUnits.flatMap((unit) => competitorsOf.get(unit.id) ?? []))], sharedUnits);
    }
    for (const prop of headingProps) {
      const own = (headingsOf.get(prop.name) ?? []).filter((unit) => (competitorsOf.get(unit.id) ?? []).length === 1);
      values[prop.name] = mark(prop.name, own).map((unit) => unit.text).join('\n');
    }
  }

  // Phase 2: the cta collection claims lone-link units.
  for (const prop of bound) {
    if (prop.excluded || prop.refs.length === 0) continue;
    const spec = collectionSpec(prop.spec);
    if (spec?.kind !== 'collection' || !(spec.item_fields ?? []).includes('text')) continue;
    const candidates = candidatesOf.get(prop.name)?.units ?? [];
    const claimed = mark(prop.name, candidates.filter(loneLinkUnit));
    const items = claimed.flatMap((unit) => {
      const link = loneLink(unit.text);
      return link === null ? [] : [{ text: link.label, href: link.href }];
    });
    if (items.length > 0) values[prop.name] = items;
  }

  // Phase 3: *Text/*Href pairs claim lone-link units.
  const linkUnits = (): WriterUnit[] => {
    const out: WriterUnit[] = [];
    for (const prop of bound) {
      if (prop.excluded || prop.refs.length === 0) continue;
      out.push(...(candidatesOf.get(prop.name)?.units ?? []).filter(loneLinkUnit));
    }
    return out;
  };
  const lonePool = linkUnits();
  // Both ref-bound halves of a pair must claim the same lone link (rule 2
  // as corrected): one candidate unit feeds label and href and leaves
  // Phase 6; more than one candidate, or halves resolving to different
  // units, is one tie naming both sources and lines. A lone *Text half
  // (literal or absent target) claims its single candidate the same way.
  const satisfiedLinkText = new Set<string>();
  const pairClaimedBy = new Map<string, string>();
  const claimLoneLink = (side: 'text' | 'href', prop: BoundProp, unit: WriterUnit, base: string): boolean => {
    if (pairClaimedBy.has(unit.id) && pairClaimedBy.get(unit.id) !== base) {
      report(ctx, 'DUPLICATE_UNIT_CLAIM', unit, prop.name);
      return false;
    }
    const link = loneLink(unit.text);
    if (link === null) return false;
    pairClaimedBy.set(unit.id, base);
    claimedIds.add(unit.id);
    claims.set(prop.name, [...(claims.get(prop.name) ?? []), unit]);
    if (side === 'text') {
      const claimedFor = linkTextClaims.get(unit.id) ?? new Set<string>();
      claimedFor.add(prop.name);
      linkTextClaims.set(unit.id, claimedFor);
      values[prop.name] = link.label;
      satisfiedLinkText.add(prop.name);
    } else {
      const claimedFor = linkHrefClaims.get(unit.id) ?? new Set<string>();
      claimedFor.add(prop.name);
      linkHrefClaims.set(unit.id, claimedFor);
      values[prop.name] = link.href;
    }
    return true;
  };
  const pairSides = new Map<string, { text?: BoundProp; href?: BoundProp }>();
  for (const prop of bound) {
    if (prop.excluded || prop.refs.length === 0) continue;
    const textMatch = LINK_PAIR.exec(prop.name);
    const hrefMatch = /Href$/.test(prop.name) && prop.spec === 'links';
    if (textMatch === null && !hrefMatch) continue;
    const base = textMatch !== null ? textMatch[1] : prop.name.slice(0, -'Href'.length);
    const sides = pairSides.get(base) ?? {};
    if (textMatch !== null) sides.text = prop; else sides.href = prop;
    pairSides.set(base, sides);
  }
  const loneUnitsOf = (prop: BoundProp): WriterUnit[] =>
    (candidatesOf.get(prop.name)?.units ?? []).filter(loneLinkUnit);
  for (const base of [...pairSides.keys()].sort()) {
    const { text: textProp, href: hrefProp } = pairSides.get(base) as { text?: BoundProp; href?: BoundProp };
    const textUnits = textProp === undefined ? [] : loneUnitsOf(textProp);
    const hrefUnits = hrefProp === undefined ? [] : loneUnitsOf(hrefProp);
    const union = [...new Map([...textUnits, ...hrefUnits].map((unit) => [unit.id, unit])).values()];
    if (textProp && hrefProp && (textUnits.length === 0 || hrefUnits.length === 0)) {
      const missing = [textProp, hrefProp].filter((prop) => loneUnitsOf(prop).length === 0);
      const refs = missing.flatMap((prop) => prop.refs).sort();
      recordTie([textProp.name, hrefProp.name], union, `no lone link in ${refs.join(', ')}`);
      continue;
    }
    if (union.length === 0) continue;
    if (union.length > 1) {
      recordTie(
        [textProp?.name, hrefProp?.name].filter((name): name is string => name !== undefined),
        union
      );
      continue;
    }
    const unit = union[0] as WriterUnit;
    if (textProp !== undefined && textUnits.length > 0) claimLoneLink('text', textProp, unit, base);
    if (hrefProp !== undefined && hrefUnits.length > 0) claimLoneLink('href', hrefProp, unit, base);
  }
  // A lone-link unit claimed only for text drops its target.
  for (const [unitId, textProps] of linkTextClaims) {
    if ((linkHrefClaims.get(unitId)?.size ?? 0) > 0) continue;
    const unit = lonePool.find((candidate) => candidate.id === unitId) ?? all.find((candidate) => candidate.id === unitId);
    const hasHrefProp = bound.some((prop) =>
      !prop.excluded && prop.refs.length > 0 && /Href$/.test(prop.name) && (prop.spec === 'links' || prop.spec === 'prose'));
    if (!hasHrefProp && unit !== undefined) {
      report(ctx, 'LINK_TARGET_DROPPED', unit, [...textProps].join(','));
    }
  }

  // Phase 4: collection kinds claim item units.
  const collectionClaimed: WriterUnit[] = [];
  const absorbedIds = new Set<string>();
  const outroBound = bound.some((prop) => prop.name === 'outro' && !prop.excluded && prop.refs.length > 0);
  const claimCollection = (prop: BoundProp, units: WriterUnit[], absorb = true): WriterUnit[] => {
    const lastHeadId = lastItemHeadId(units, all);
    const childrenOfHead = (unit: WriterUnit): WriterUnit[] =>
      itemChildren(unit, all, outroBound && unit.id === lastHeadId);
    if (absorb) {
      for (const unit of units) {
        if (!isItemHead(unit)) continue;
        for (const child of childrenOfHead(unit)) absorbedIds.add(child.id);
      }
    }
    const claimed = mark(prop.name, units);
    collectionClaimed.push(...claimed);
    if (absorb) {
      for (const unit of units) {
        if (!isItemHead(unit)) continue;
        for (const child of childrenOfHead(unit)) {
          if (claimedIds.has(child.id)) continue;
          claimedIds.add(child.id);
          claims.set(prop.name, [...(claims.get(prop.name) ?? []), child]);
        }
      }
    }
    return claimed;
  };
  for (const prop of bound) {
    if (prop.excluded || prop.refs.length === 0) continue;
    const spec = collectionSpec(prop.spec);
    if (spec === undefined || prop.name === 'cta') continue;
    if (spec.kind === 'collection' && (spec.item_fields ?? []).includes('text')) continue;
    const candidates = candidatesOf.get(prop.name)?.units ?? [];
    if (spec.kind === 'groups') {
      const groups = groupStructures(candidates, all);
      const claimUnits = groups.flatMap((group) => [group.label, ...group.children]);
      claimCollection(prop, claimUnits, false);
      const produced = produceGroups(groups, all, ctx, spec);
      if (produced.length > 0) values[prop.name] = produced;
      continue;
    }
    const wanted = itemUnits(candidates, all, spec.kind, groupsBound, allGroupStructures);
    claimCollection(prop, wanted);
    const produced = produceItems(wanted.filter((unit) => claimedIds.has(unit.id)), all, ctx, spec, prop.name, allGroupStructures, (unit) => {
      claimedIds.add(unit.id);
      claims.set(prop.name, [...(claims.get(prop.name) ?? []), unit]);
    }, absorbedIds, outroBound);
    if (produced.length > 0) values[prop.name] = produced;
    continue;
  }

  // Phase 5: quote-kind scalars claim quote units.
  for (const prop of bound) {
    if (prop.excluded || prop.refs.length === 0 || prop.spec !== 'quote') continue;
    const candidates = candidatesOf.get(prop.name)?.units ?? [];
    const quotes = candidates.filter((unit) => unit.kind === 'quote');
    const attributionBound = bound.some((other) => other.name === 'attribution' && !other.excluded && other.refs.length > 0);
    const claimed = mark(prop.name, quotes);
    const texts: string[] = [];
    for (const unit of claimed) {
      const lines = (unit.lines ?? [unit.text]).filter((line) => line.trim() !== '');
      if (attributionBound && lines.length >= 2) {
        values.attribution = lines[lines.length - 1].replace(/^[-—–]\s*/, '').replace(BOLD_STRIP, '').trim();
        texts.push(lines.slice(0, -1).join(' '));
      } else {
        texts.push(lines.join(' '));
      }
    }
    if (texts.length > 0) values[prop.name] = texts.join('\n\n');
  }

  // Phase 6: scalar text props (lead/prose) claim by positional windows over
  // the collection-claimed positions; a sole scalar takes every leftover.
  const scalarProps = bound.filter((prop) =>
    !prop.excluded && prop.refs.length > 0 && !satisfiedLinkText.has(prop.name) && !tiedFields.has(prop.name) &&
    (prop.spec === 'lead' || prop.spec === 'prose' || (prop.spec === 'links' && prop.name !== 'ctaHref') || prop.spec === undefined));
  const positionOf = new Map<WriterUnit, number>();
  const orderedCandidates = [...new Set(bound.flatMap((prop) => candidatesOf.get(prop.name)?.units ?? []))]
    .sort((a, b) => a.line - b.line);
  orderedCandidates.forEach((unit, index) => { positionOf.set(unit, index); });
  const normalizeCopy = (value: string): string =>
    value.replace(/\]\([^)]*\)/g, ']').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const itemPositions = collectionClaimed.map((unit) => positionOf.get(unit)).filter((pos): pos is number => pos !== undefined);
  const firstItem = itemPositions.length === 0 ? -1 : Math.min(...itemPositions);
  const lastItem = itemPositions.length === 0 ? -1 : Math.max(...itemPositions);
  const LABEL_FIELDS = new Set(['ctaText', 'submitLabel', 'formTitle']);
  const claimableText = (propName: string, unit: WriterUnit): boolean => {
    if (LABEL_FIELDS.has(propName)) return unit.kind === 'paragraph';
    return unit.kind === 'paragraph' || unit.kind === 'list-line' || unit.kind === 'table-row' || unit.kind === 'table-header' || unit.kind === 'quote' || unit.kind === 'group-label'
      || (unit.kind === 'heading' && (unit.level ?? 3) >= 3);
  };

  // Allocation is binding-order free (rules 1, 3, 4, 5): explicit fragment
  // owners take their units, a hero *Text label takes the third line of an
  // exact hook/value/CTA pool, one mark takes the first unit, and the
  // remaining lead/prose props take their collection windows or tie.
  const PRE_HEADLINE = new Set(['eyebrow', 'subhead', 'subheadline']);
  const byLineSource = (a: WriterUnit, b: WriterUnit): number =>
    a.line - b.line || a.source_ref.localeCompare(b.source_ref) || a.id.localeCompare(b.id);
  const freeOf = new Map<string, WriterUnit[]>();
  for (const prop of scalarProps) {
    freeOf.set(prop.name, (candidatesOf.get(prop.name)?.units ?? [])
      .filter((unit) => !claimedIds.has(unit.id) && !disputed.has(unit.id) && claimableText(prop.name, unit)));
  }
  const assignments = new Map<string, WriterUnit[]>();
  const allocatedIds = new Set<string>();
  const assignUnits = (prop: BoundProp, units: WriterUnit[]): void => {
    const fresh = units.filter((unit) => !allocatedIds.has(unit.id));
    if (fresh.length === 0) return;
    assignments.set(prop.name, fresh);
    for (const unit of fresh) allocatedIds.add(unit.id);
  };
  // A window limits eligibility. Only shared units make a tie.
  const allocate = (props: BoundProp[], eligible: (prop: BoundProp) => WriterUnit[]): void => {
    const wanted = props.map((prop) => ({ prop, units: eligible(prop) }));
    const owners = new Map<string, string[]>();
    for (const { prop, units } of wanted) {
      for (const unit of units) owners.set(unit.id, [...(owners.get(unit.id) ?? []), prop.name]);
    }
    const conflicts = new Map<string, WriterUnit[]>();
    for (const { prop, units } of wanted) {
      const unique: WriterUnit[] = [];
      for (const unit of units) {
        const names = owners.get(unit.id)!;
        if (names.length === 1) unique.push(unit);
        else if (names[0] === prop.name) {
          const key = [...names].sort().join(',');
          conflicts.set(key, [...(conflicts.get(key) ?? []), unit]);
        }
      }
      assignUnits(prop, unique);
    }
    for (const [names, units] of conflicts) recordTie(names.split(','), units);
  };

  // Explicit fragment owners claim exactly their resolved units; one unit
  // owned by two explicit props is a tie, never a binding-order winner.
  const explicit = scalarProps.filter((prop) => prop.refs.some((ref) => {
    const parsed = parseRef(ref);
    return parsed.frag !== null && !parsed.headingOnly;
  }));
  allocate(explicit, (prop) => freeOf.get(prop.name) ?? []);

  const poolAll = [...new Map(scalarProps.flatMap((prop) => freeOf.get(prop.name) ?? []).map((unit) => [unit.id, unit])).values()]
    .filter((unit) => !allocatedIds.has(unit.id) && !disputed.has(unit.id))
    .sort(byLineSource);
  const segmentOf = (units: WriterUnit[]): { pre: WriterUnit[]; mid: WriterUnit[]; post: WriterUnit[] } => {
    if (firstItem === -1) return { pre: [], mid: units, post: [] };
    const pre = units.filter((unit) => (positionOf.get(unit) ?? Infinity) < firstItem);
    const post = units.filter((unit) => (positionOf.get(unit) ?? -Infinity) > lastItem);
    const mid = units.filter((unit) => !pre.includes(unit) && !post.includes(unit));
    return { pre, mid, post };
  };

  // Rule 3: in a hero whose free paragraphs are exactly hook, value and a
  // plain CTA line, a shown ref-bound *Text label owns the third line.
  const shownNames = Array.isArray(binding.shown) ? binding.shown : [];
  const labelProps = scalarProps.filter((prop) =>
    /Text$/.test(prop.name) && !assignments.has(prop.name) && !tiedFields.has(prop.name));
  if (ctx.role === 'hero' && labelProps.length === 1) {
    const label = labelProps[0] as BoundProp;
    const third = poolAll[2];
    if (shownNames.includes(label.name) && poolAll.length === 3 && third !== undefined
      && poolAll.every((unit) => unit.kind === 'paragraph')
      && (freeOf.get(label.name) ?? []).some((unit) => unit.id === third.id)) {
      assignUnits(label, [third]);
    }
  }

  const remaining = scalarProps.filter((prop) => !assignments.has(prop.name) && !tiedFields.has(prop.name));
  const pool = poolAll.filter((unit) => !allocatedIds.has(unit.id));
  const segments = segmentOf(pool);
  const markWindow = (prop: BoundProp): WriterUnit[] => {
    const mine = new Set((freeOf.get(prop.name) ?? []).map((unit) => unit.id));
    const seg = segments.pre.length > 0 ? segments.pre : firstItem === -1 ? pool : segments.mid.length > 0 ? segments.mid : pool;
    return seg.filter((unit) => mine.has(unit.id));
  };
  const marks = remaining.filter((prop) => PRE_HEADLINE.has(prop.name));
  allocate(marks, (prop) => {
    const units = markWindow(prop);
    return remaining.length === marks.length ? units : units.slice(0, 1);
  });

  const ordinary = remaining.filter((prop) => !PRE_HEADLINE.has(prop.name) && !/Text$/.test(prop.name));
  const unassigned = remaining.filter((prop) => !assignments.has(prop.name) && !PRE_HEADLINE.has(prop.name));
  if (ctx.role !== 'hero' && ordinary.length === 0 && marks.length === 0 && unassigned.length === 1) {
    const sole = unassigned[0] as BoundProp;
    const poolIds = new Set(pool.map((unit) => unit.id));
    assignUnits(sole, (freeOf.get(sole.name) ?? []).filter((unit) => poolIds.has(unit.id)));
  } else {
    allocate(ordinary, (prop) => {
      const free = (freeOf.get(prop.name) ?? []).filter((unit) =>
        !allocatedIds.has(unit.id) && !disputed.has(unit.id));
      if (ordinary.length === 1) return free;
      const { pre, mid, post } = segmentOf(free);
      const window = prop.spec === 'lead' || prop.name === 'intro' ? pre : post;
      return window.length > 0 ? window : mid;
    });
  }

  for (const prop of scalarProps) {
    const assigned = assignments.get(prop.name) ?? [];
    const claimed = assigned.length === 0 ? [] : mark(prop.name, assigned);
    if (claimed.length === 0) continue;
    const text = joinWriterUnits(claimed);
    values[prop.name] = isScalarLinks(prop.spec) && claimed.length === 1
      ? (loneLink((claimed[0] as WriterUnit).text)?.href ?? text)
      : text;
  }

  // Phase 7: collection leftovers — a collection prop absorbs any candidate
  // unit still unclaimed (multi-source members put whole sources under one
  // collection prop).
  for (const prop of bound) {
    if (prop.excluded || prop.refs.length === 0) continue;
    const spec = collectionSpec(prop.spec);
    if (spec === undefined || prop.name === 'cta' || spec.kind === 'groups') continue;
    const candidates = candidatesOf.get(prop.name)?.units ?? [];
    const free = candidates.filter((unit) =>
      !claimedIds.has(unit.id) && !disputed.has(unit.id) && unit.kind !== 'table-row-part' && !(loneLinkUnit(unit))
      && !(unit.container !== undefined && claimedIds.has(unit.container)
        && !(unit.kind === 'paragraph' && isRowRun(unit.lines ?? [unit.text]))
        && (spec.required ?? []).length === 0));
    if (free.length === 0) continue;
    const extra: WriterUnit[] = [];
    const lastHeadId = lastItemHeadId(free, all);
    for (const unit of free) {
      extra.push(unit);
      if (unit.kind !== 'heading' && unit.kind !== 'group-label') continue;
      for (const child of itemChildren(unit, all, outroBound && unit.id === lastHeadId)) {
        if (claimedIds.has(child.id)) continue;
        extra.push(child);
        absorbedIds.add(child.id);
      }
    }
    const claimed = mark(prop.name, extra);
    collectionClaimed.push(...claimed);
    const existing = values[prop.name];
    const produced = produceItems(
      claimed.filter((unit) => unit.kind !== 'table-row-part'),
      all, ctx, spec, prop.name, allGroupStructures,
      (unit) => { claimedIds.add(unit.id); },
      absorbedIds,
      outroBound
    );
    if (Array.isArray(existing)) {
      existing.push(...produced);
    } else if (produced.length > 0) {
      values[prop.name] = produced;
    }
  }

  // Distinct assigned lines with equal text must not be folded by leaf order.
  const byCopy = new Map<string, { fields: Set<string>; units: WriterUnit[] }>();
  for (const prop of scalarProps) {
    for (const unit of claims.get(prop.name) ?? []) {
      if (unit.kind !== 'paragraph' && unit.kind !== 'list-line' && unit.kind !== 'quote') continue;
      const text = normalizeCopy(unit.text);
      if (!text) continue;
      const group = byCopy.get(text) ?? { fields: new Set<string>(), units: [] };
      group.fields.add(prop.name);
      group.units.push(unit);
      byCopy.set(text, group);
    }
  }
  for (const { fields, units } of byCopy.values()) {
    if (fields.size > 1) recordTie([...fields], units);
  }
  // D5 stability gate: every item the derivation wrote must read back
  // identical under normalizeItem; an unstable item reports
  // ITEM_NOT_NORMALIZED at the writer unit that produced it.
  const assertStable = (item: Item): void => {
    try {
      assertItemStable(item);
    } catch {
      report(ctx, 'ITEM_NOT_NORMALIZED', ctx.itemUnits?.get(item), undefined);
    }
    if (item !== null && typeof item === 'object' && !Array.isArray(item) && 'items' in item && Array.isArray(item.items)) {
      for (const nested of item.items as Item[]) assertStable(nested);
    }
  };
  for (const value of Object.values(values)) {
    if (Array.isArray(value)) for (const item of value as Item[]) assertStable(item);
  }

  // Literal binding props write verbatim.
  for (const prop of bound) {
    if (prop.excluded || prop.literal === undefined) continue;
    values[prop.name] = prop.literal;
  }

  // Projection binding props write the built items in write mode; check
  // mode builds nothing and writes nothing.
  for (const prop of bound) {
    if (prop.projection === undefined || prop.refused === true || ctx.check === true) continue;
    const builder = PROJECTION_BUILDERS[prop.projection];
    if (builder === undefined || ctx.pagePlan === undefined || ctx.pageRoute === undefined) continue;
    const built = builder(ctx.pagePlan, ctx.pageRoute);
    if (built !== null) values[prop.name] = built;
  }

  // Emit keys in binding.props declaration order; side-filled props (like
  // attribution) that are not declared sort last in fill order.
  const orderedValues: Record<string, unknown> = {};
  for (const prop of bound) {
    if (!prop.excluded && Object.prototype.hasOwnProperty.call(values, prop.name)) {
      orderedValues[prop.name] = values[prop.name];
    }
  }
  for (const [key, value] of Object.entries(values)) {
    if (!(key in orderedValues)) orderedValues[key] = value;
  }
  for (const [name, units] of claims) {
    claims.set(name, units.filter((unit) => !disputed.has(unit.id)));
  }
  return {
    values: orderedValues, claims, linkTextClaims, linkHrefClaims,
    unclaimedUnits: orderedCandidates.filter((unit) => !claimedIds.has(unit.id) && !disputed.has(unit.id)),
    disputedUnitIds: [...disputed.values()].sort(bySourceLine).map((unit) => unit.id),
  };
}

// shown coverage: every name in binding.shown resolves non-blank or holds a
// recorded exemption (outside props, the groups fill for items, or
// blankShownCovered over the claim map).
export function shownErrors(
  section: CompositionSectionShape,
  role: SectionRole,
  values: Record<string, unknown>,
  claims: Map<string, WriterUnit[]>,
  inventory: { units: WriterUnit[] },
  ctx: DeriveContext,
  thin?: { collectionProps: ReadonlySet<string> | readonly string[]; thinValid: boolean }
): Misfit[] {
  const collectionProps = new Set<string>(thin?.collectionProps ?? []);
  const thinValid = thin?.thinValid ?? false;
  const binding = section.binding ?? {};
  const shown = Array.isArray(binding.shown) ? binding.shown : [];
  if (shown.length === 0) return [];
  const sectionStart = (binding.sources ?? [])
    .map((source) => ctx.sectionById.get(source)?.markerLine)
    .find((line): line is number => line !== undefined) ?? inventory.units[0]?.line ?? 1;
  const bindingLine = (field: string): number => {
    const parsed = propBinding(props[field]);
    if (parsed.kind !== 'ref') return sectionStart;
    const lines = parsed.refs
      .flatMap((ref) => resolveRefTargets(ref, inventory).units)
      .map((unit) => unit.line);
    return lines.length > 0 ? Math.min(...lines) : sectionStart;
  };
  const outside = binding.outside !== null && typeof binding.outside === 'object' && !Array.isArray(binding.outside)
    ? new Set(Object.keys(binding.outside))
    : new Set<string>();
  const known = new Set<string>();
  for (const entry of Object.values(SECTION_SHAPE_BY_ROLE)) {
    for (const name of Object.keys(entry.component_props)) known.add(name);
  }
  const props = bindingPropsOf(binding);
  const LIST_KINDS = new Set(['collection', 'prose-units', 'ordered-steps', 'groups']);
  const roleEntry = SECTION_SHAPE_BY_ROLE[role];
  const scalarCopyKinds: Record<string, string> | null = roleEntry === undefined ? null : Object.fromEntries(
    Object.entries(roleEntry.component_props).filter(([, spec]) => typeof spec === 'string')) as Record<string, string>;
  const listCollectionProps: string[] = roleEntry === undefined ? [] : Object.entries(roleEntry.component_props)
    .filter(([name, spec]) => (name === 'items' || name === 'steps' || name === 'groups')
      && typeof spec === 'object' && spec !== null && LIST_KINDS.has((spec as CollectionSpec).kind))
    .map(([name]) => name);
  const render: Record<string, WriterUnit[]> = {};
  for (const [prop, units] of claims) render[prop] = units;
  const errors: Misfit[] = [];
  for (const field of shown) {
    if (outside.has(field) || !known.has(field)) continue;
    if (!valueBlank(values[field])) continue;
    if (ctx.tiedFields?.has(field)) continue;
    if (field === 'items' && !valueBlank(values.groups)) continue;
    if (ctx.check === true && projectionNameOf(props[field]) !== undefined) continue;
    // A blank collection prop is valid when the component declares the thin
    // form (write mode) or unjudged (check mode, thinValid true throughout);
    // undeclared it is a finding, never rescued by scalar coverage.
    if (collectionProps.has(field) && thinValid) continue;
    if (propBinding(props[field]).kind !== 'ref') {
      if (valueBlank(values[field])) {
        errors.push({ code: 'SECTION_FIELD_EMPTY', file: ctx.file, line: bindingLine(field), section: ctx.cid, detail: `shown:${field}` });
      }
      continue;
    }
    if (!blankShownCovered(field, { props, render, units: inventory, collectionProps, scalarCopyKinds, listCollectionProps })) {
      errors.push({ code: 'SECTION_FIELD_EMPTY', file: ctx.file, line: bindingLine(field), section: ctx.cid, detail: `shown:${field}` });
    }
  }
  return errors;
}

export interface PageDerivation {
  entries: Record<string, unknown>;
  claims: Map<string, WriterUnit[]>;
  misfits: Misfit[];
}

export { valueBlank };
