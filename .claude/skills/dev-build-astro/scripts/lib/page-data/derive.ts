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
import type { WriterSection, WriterUnit } from './writer-units.ts';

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
      unionCollectionProps?: readonly string[];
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
  const key = ctx.cid + '|' + code;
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

const childrenOf = (unit: WriterUnit, all: WriterUnit[]): WriterUnit[] =>
  all.filter((candidate) => candidate.container === unit.id);

const itemChildren = (unit: WriterUnit, all: WriterUnit[]): WriterUnit[] => {
  const start = all.findIndex((candidate) => candidate.id === unit.id);
  if (start === -1) return [];
  const out: WriterUnit[] = [];
  let runKind: string | null = null;
  let lastEnd = -1;
  for (let i = start + 1; i < all.length; i += 1) {
    const next = all[i];
    if (next === undefined || next.kind === 'heading') break;
    if (next.kind === 'table-row-part') continue;
    // A blank line between siblings ends the item body; the heading->first
    // child gap is normal markdown and does not.
    if (out.length > 0 && next.line > lastEnd + 1) break;
    if (runKind === null) runKind = next.kind;
    else if (next.kind !== runKind) break;
    out.push(next);
    lastEnd = next.line + (next.lines?.length ?? 1) - 1;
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
      if (children.length > 0) out.push({ label: unit, children });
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

function produceItems(units: WriterUnit[], all: WriterUnit[], ctx: DeriveContext, spec: CollectionSpec | undefined, prop: string, groups: GroupStructure[], consume: (unit: WriterUnit) => void, absorbedIds?: Set<string>): Item[] {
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
      const kids = itemChildren(unit, all);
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
      const kids = itemChildren(unit, all);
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
  const recordTie = (fields: string[], units: WriterUnit[]): void => {
    const sortedFields = [...new Set(fields)].sort();
    const sortedUnits = [...new Map(units.map((unit) => [unit.id, unit])).values()].sort(bySourceLine);
    for (const field of sortedFields) tiedFields.add(field);
    for (const unit of sortedUnits) disputed.set(unit.id, unit);
    ctx.misfits.push({
      code: 'SCALAR_CLAIM_TIE',
      file: ctx.file,
      line: sortedUnits[0]?.line ?? 1,
      section: cid,
      detail: `${sortedFields.join(', ')}: ${sortedUnits.map((unit) => `${unit.source_ref}:${unit.line} ${JSON.stringify(unit.text.slice(0, 60))}`).join(', ')}`,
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
  const claimCollection = (prop: BoundProp, units: WriterUnit[]): WriterUnit[] => {
    const claimed = mark(prop.name, units);
    collectionClaimed.push(...claimed);
    for (const unit of claimed) {
      if (unit.kind !== 'heading' && unit.kind !== 'group-label') continue;
      for (const child of itemChildren(unit, all)) {
        if (claimedIds.has(child.id)) continue;
        claimedIds.add(child.id);
        absorbedIds.add(child.id);
        claims.set(prop.name, [...(claims.get(prop.name) ?? []), child]);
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
      claimCollection(prop, claimUnits);
      const produced = produceGroups(groups, all, ctx, spec);
      if (produced.length > 0) values[prop.name] = produced;
      continue;
    }
    const wanted = itemUnits(candidates, all, spec.kind, groupsBound, allGroupStructures);
    const claimed = claimCollection(prop, wanted);
    const itemUnitsClaimed = claimed.filter((unit) => childrenOf(unit, all).every((child) => !wanted.includes(child)) || true);
    void itemUnitsClaimed;
    const produced = produceItems(wanted.filter((unit) => claimedIds.has(unit.id)), all, ctx, spec, prop.name, allGroupStructures, (unit) => {
      claimedIds.add(unit.id);
      claims.set(prop.name, [...(claims.get(prop.name) ?? []), unit]);
    }, absorbedIds);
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
  // A writer line that restates a heading already claimed is part of that
  // heading's copy, not a second leaf: fold those units into the heading
  // prop's claim so scalar props never write duplicate text.
  const normalizeCopy = (value: string): string =>
    value.replace(/\]\([^)]*\)/g, ']').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const headingUnits: WriterUnit[] = bound
    .filter((prop) => prop.spec === 'heading' && !prop.excluded)
    .flatMap((prop) => claims.get(prop.name) ?? []);
  const headingText = headingUnits.map((unit) => normalizeCopy(unit.text)).filter((text) => text !== '');
  const foldsIntoHeading = (unit: WriterUnit): boolean =>
    headingText.length > 0 && headingText.some((text) => (' ' + normalizeCopy(unit.text) + ' ').includes(' ' + text + ' '));
  for (const prop of bound) {
    if (prop.spec !== 'heading' || prop.excluded) continue;
    for (const unit of candidatesOf.get(prop.name)?.units ?? []) {
      if (claimedIds.has(unit.id) || unit.kind !== 'heading' || !foldsIntoHeading(unit)) continue;
      claimedIds.add(unit.id);
      claims.set(prop.name, [...(claims.get(prop.name) ?? []), unit]);
      values[prop.name] = String(values[prop.name] ?? '') + '\n\n' + unit.text;
    }
  }
  const itemPositions = collectionClaimed.map((unit) => positionOf.get(unit)).filter((pos): pos is number => pos !== undefined);
  const firstItem = itemPositions.length === 0 ? -1 : Math.min(...itemPositions);
  const lastItem = itemPositions.length === 0 ? -1 : Math.max(...itemPositions);
  const claimableText = (unit: WriterUnit): boolean =>
    unit.kind === 'paragraph' || unit.kind === 'list-line' || unit.kind === 'table-row' || unit.kind === 'quote' || unit.kind === 'group-label'
    // An unclaimed subheading can be part of custom prose, as in about-story.
    || (ctx.pageKind === 'custom' && unit.kind === 'heading' && (unit.level ?? 3) >= 3);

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
      .filter((unit) => !claimedIds.has(unit.id) && !disputed.has(unit.id) && claimableText(unit))
      .sort(byLineSource));
  }
  const assignments = new Map<string, WriterUnit[]>();
  const allocatedIds = new Set<string>();
  const assignUnits = (prop: BoundProp, units: WriterUnit[]): void => {
    const fresh = units.filter((unit) => !allocatedIds.has(unit.id));
    if (fresh.length === 0) return;
    assignments.set(prop.name, fresh);
    for (const unit of fresh) allocatedIds.add(unit.id);
  };
  const tieGroups: { fields: string[]; units: Map<string, WriterUnit> }[] = [];
  const deferTie = (fields: string[], units: WriterUnit[]): void => {
    tieGroups.push({ fields, units: new Map(units.map((unit) => [unit.id, unit])) });
  };

  // Explicit fragment owners claim exactly their resolved units; one unit
  // owned by two explicit props is a tie, never a binding-order winner.
  const explicitUnitProps = new Map<string, { unit: WriterUnit; props: BoundProp[] }>();
  for (const prop of scalarProps) {
    const fragUnitIds = new Set<string>();
    for (const ref of prop.refs) {
      const parsed = parseRef(ref);
      if (parsed.frag === null || parsed.headingOnly === true) continue;
      for (const unit of resolveRefTargets(ref, { units: inventoryUnits }).units) fragUnitIds.add(unit.id);
    }
    if (fragUnitIds.size === 0) continue;
    for (const unit of freeOf.get(prop.name) ?? []) {
      if (!fragUnitIds.has(unit.id)) continue;
      const entry = explicitUnitProps.get(unit.id) ?? { unit, props: [] };
      entry.props.push(prop);
      explicitUnitProps.set(unit.id, entry);
    }
  }
  const explicitTied = new Set<string>();
  for (const { unit, props: owners } of explicitUnitProps.values()) {
    if (owners.length > 1) {
      recordTie(owners.map((owner) => owner.name), [unit]);
      for (const owner of owners) explicitTied.add(owner.name);
    }
  }
  for (const { unit, props: owners } of explicitUnitProps.values()) {
    if (owners.length === 1) assignUnits(owners[0] as BoundProp, [unit]);
  }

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
    /Text$/.test(prop.name) && !assignments.has(prop.name) && !explicitTied.has(prop.name));
  if (ctx.role === 'hero' && labelProps.length === 1) {
    const label = labelProps[0] as BoundProp;
    const markPresent = scalarProps.some((prop) => PRE_HEADLINE.has(prop.name));
    const third = poolAll[2];
    if (shownNames.includes(label.name) && !markPresent && poolAll.length === 3 && third !== undefined
      && poolAll.every((unit) => unit.kind === 'paragraph')
      && (freeOf.get(label.name) ?? []).some((unit) => unit.id === third.id)) {
      assignUnits(label, [third]);
    }
  }

  const remaining = scalarProps.filter((prop) => !assignments.has(prop.name) && !explicitTied.has(prop.name));
  const pool = poolAll.filter((unit) => !allocatedIds.has(unit.id));
  const segments = segmentOf(pool);
  const markWindow = (prop: BoundProp): WriterUnit[] => {
    const mine = new Set((freeOf.get(prop.name) ?? []).map((unit) => unit.id));
    const seg = segments.pre.length > 0 ? segments.pre : firstItem === -1 ? pool : segments.mid.length > 0 ? segments.mid : pool;
    return seg.filter((unit) => mine.has(unit.id));
  };
  const marks = remaining.filter((prop) => PRE_HEADLINE.has(prop.name));
  if (marks.length === 1) {
    const markProp = marks[0] as BoundProp;
    const windowUnits = markWindow(markProp);
    assignUnits(markProp, remaining.length === 1 ? windowUnits : windowUnits.slice(0, 1));
  } else if (marks.length >= 2) {
    const firstUnits: WriterUnit[] = [];
    for (const markProp of marks) {
      const first = markWindow(markProp)[0];
      if (first !== undefined) firstUnits.push(first);
    }
    deferTie(marks.map((prop) => prop.name), firstUnits);
    // Reserve the disputed first units: ordinary props take only the rest.
    for (const unit of firstUnits) allocatedIds.add(unit.id);
  }

  const ordinary = remaining.filter((prop) => !PRE_HEADLINE.has(prop.name) && !/Text$/.test(prop.name));
  const unassigned = remaining.filter((prop) => !assignments.has(prop.name) && !PRE_HEADLINE.has(prop.name));
  if (ordinary.length === 0 && marks.length === 0 && unassigned.length === 1) {
    const sole = unassigned[0] as BoundProp;
    const poolIds = new Set(pool.map((unit) => unit.id));
    assignUnits(sole, (freeOf.get(sole.name) ?? []).filter((unit) => poolIds.has(unit.id)));
  } else if (ordinary.length === 1) {
    const prop = ordinary[0] as BoundProp;
    const mine = new Set((freeOf.get(prop.name) ?? []).map((unit) => unit.id));
    assignUnits(prop, pool.filter((unit) => mine.has(unit.id) && !allocatedIds.has(unit.id)));
  } else if (ordinary.length >= 2) {
    const poolAfter = pool.filter((unit) => !allocatedIds.has(unit.id));
    const seg = segmentOf(poolAfter);
    const windowOf = (prop: BoundProp): { key: string; units: WriterUnit[] } => {
      const mine = new Set((freeOf.get(prop.name) ?? []).map((unit) => unit.id));
      const inMine = (units: WriterUnit[]): WriterUnit[] => units.filter((unit) => mine.has(unit.id));
      // A lead owns the pre/mid windows, prose the post/mid windows; a
      // lead never falls back to post (outro territory) nor prose to pre.
      if (prop.spec === 'lead' || prop.name === 'intro') {
        if (seg.pre.length > 0) return { key: 'pre', units: inMine(seg.pre) };
        return { key: 'mid', units: inMine(seg.mid) };
      }
      if (seg.post.length > 0) return { key: 'post', units: inMine(seg.post) };
      return { key: 'mid', units: inMine(seg.mid) };
    };
    const byWindow = new Map<string, BoundProp[]>();
    const windowUnitsOf = new Map<string, WriterUnit[]>();
    for (const prop of ordinary) {
      const { key, units } = windowOf(prop);
      byWindow.set(key, [...(byWindow.get(key) ?? []), prop]);
      windowUnitsOf.set(key, [...(windowUnitsOf.get(key) ?? []), ...units]);
    }
    for (const [key, props] of byWindow) {
      const segUnits = [...new Map((windowUnitsOf.get(key) ?? []).map((unit) => [unit.id, unit])).values()];
      if (segUnits.length === 0) continue;
      if (props.length === 1) assignUnits(props[0] as BoundProp, segUnits);
      else deferTie(props.map((prop) => prop.name), segUnits);
    }
  }

  // Units no prop took that a tied field wanted are disputed too: they
  // raise no orphan and no follow-on blank finding.
  for (const group of tieGroups) {
    const wanted = new Set(group.fields.flatMap((field) => (freeOf.get(field) ?? []).map((unit) => unit.id)));
    for (const unit of pool) {
      if (!allocatedIds.has(unit.id) && wanted.has(unit.id)) group.units.set(unit.id, unit);
    }
  }
  for (const group of tieGroups) recordTie(group.fields, [...group.units.values()]);

  for (const prop of scalarProps) {
    const assigned = assignments.get(prop.name) ?? [];
    const claimed = assigned.length === 0 ? [] : mark(prop.name, assigned);
    if (claimed.length === 0) continue;
    const text = claimed.map((unit) => unit.text).join('\n\n');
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
    if (spec === undefined || prop.name === 'cta') continue;
    const candidates = candidatesOf.get(prop.name)?.units ?? [];
    const free = candidates.filter((unit) =>
      !claimedIds.has(unit.id) && !disputed.has(unit.id) && unit.kind !== 'table-row-part' && !(loneLinkUnit(unit)));
    if (free.length === 0) continue;
    const extra: WriterUnit[] = [];
    for (const unit of free) {
      extra.push(unit);
      if (unit.kind !== 'heading' && unit.kind !== 'group-label') continue;
      for (const child of itemChildren(unit, all)) {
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
      absorbedIds
    );
    if (Array.isArray(existing)) {
      existing.push(...produced);
    } else if (produced.length > 0) {
      values[prop.name] = produced;
    }
  }

  // Leaf parity contract: every claimed writer line must be visible inside
  // exactly one prop leaf (the test counts normalized containment over each
  // prop's leaves). A leaf is a scalar string or one item record. Lines that
  // land in two leaves merge those leaves; lines landing in none fold into
  // the leaf of a claimed heading they echo, else into a neighbor's leaf.
  type LeafRef =
    | { kind: 'scalar'; prop: string }
    | { kind: 'elem'; prop: string; index: number }
    | { kind: 'record'; prop: string; record: Record<string, unknown>; foldField: string };
  const foldFields = ['content', 'description', 'body', 'intro', 'lead', 'text', 'value', 'question', 'answer'];
  const LEAF_NON_COPY = new Set([
    'href', 'phoneHref', 'src', 'alt', 'slot', 'width', 'height', 'candidates',
    'treatment', 'source', 'media_path', 'thumbnail', 'ordered',
    'sectionId', 'component', 'parseStatus', 'pageType', 'variant', 'shape',
  ]);
  const recordCopyScalars = (node: unknown, out: string[]): string[] => {
    if (typeof node === 'string') { out.push(node); return out; }
    if (Array.isArray(node)) { for (const v of node) recordCopyScalars(v, out); return out; }
    if (node !== null && typeof node === 'object') {
      for (const [key, value] of Object.entries(node as Record<string, unknown>)) {
        if (LEAF_NON_COPY.has(key)) continue;
        recordCopyScalars(value, out);
      }
    }
    return out;
  };
  const leafParts = (leaf: LeafRef): string[] => {
    if (leaf.kind === 'scalar') {
      const value = values[leaf.prop];
      return typeof value === 'string' && value !== '' ? value.split('\n\n') : [];
    }
    if (leaf.kind === 'elem') {
      const arr = values[leaf.prop];
      const value = Array.isArray(arr) ? arr[leaf.index] : undefined;
      return typeof value === 'string' && value !== '' ? [value] : [];
    }
    return recordCopyScalars(leaf.record, []).flatMap((v) => v.split('\n\n'));
  };
  const leafText = (leaf: LeafRef): string => leafParts(leaf).join(' ');
  const leafContains = (leaf: LeafRef, norm: string): boolean =>
    (' ' + normalizeCopy(leafText(leaf)) + ' ').includes(' ' + norm + ' ');
  const leafFoldField = (rec: Record<string, unknown>): string => {
    for (const field of foldFields) if (typeof rec[field] === 'string') return field;
    return 'content';
  };
  const leavesOf = (): LeafRef[] => {
    const out: LeafRef[] = [];
    for (const [key, value] of Object.entries(values)) {
      if (typeof value === 'string' && value !== '') out.push({ kind: 'scalar', prop: key });
      else if (Array.isArray(value)) {
        for (const record of value) {
          if (record !== null && typeof record === 'object' && !Array.isArray(record)) {
            out.push({ kind: 'record', prop: key, record: record as Record<string, unknown>, foldField: '' });
          } else if (typeof record === 'string' && record !== '') {
            out.push({ kind: 'elem', prop: key, index: value.indexOf(record) });
          }
        }
      }
    }
    for (const leaf of out) {
      if (leaf.kind === 'record') leaf.foldField = leafFoldField(leaf.record);
    }
    return out;
  };
  const appendToLeaf = (leaf: LeafRef, text: string): void => {
    if (text === '') return;
    if (leaf.kind === 'elem') {
      const arr = values[leaf.prop];
      if (Array.isArray(arr) && typeof arr[leaf.index] === 'string') arr[leaf.index] = arr[leaf.index] + '\n\n' + text;
      return;
    }
    if (leaf.kind === 'scalar') {
      const value = values[leaf.prop];
      values[leaf.prop] = (typeof value === 'string' && value !== '' ? value + '\n\n' : '') + text;
    } else {
      const rec = leaf.record;
      rec[leaf.foldField] = (typeof rec[leaf.foldField] === 'string' && rec[leaf.foldField] !== '' ? String(rec[leaf.foldField]) + '\n\n' : '') + text;
    }
  };
  const removeLeafText = (leaf: LeafRef, norm: string): void => {
    if (leaf.kind === 'elem') {
      const arr = values[leaf.prop];
      if (Array.isArray(arr) && (' ' + normalizeCopy(String(arr[leaf.index] ?? '')) + ' ').includes(' ' + norm + ' ')) {
        arr.splice(leaf.index, 1);
        if (arr.length === 0) delete values[leaf.prop];
      }
      return;
    }
    if (leaf.kind === 'scalar') {
      const value = values[leaf.prop];
      if (typeof value !== 'string') return;
      const parts = value.split('\n\n').filter((part) => !(' ' + normalizeCopy(part) + ' ').includes(' ' + norm + ' '));
      if (parts.length === 0) delete values[leaf.prop]; else values[leaf.prop] = parts.join('\n\n');
      return;
    }
    for (const field of Object.keys(leaf.record)) {
      const v = leaf.record[field];
      if (typeof v !== 'string') continue;
      const parts = v.split('\n\n').filter((part) => !(' ' + normalizeCopy(part) + ' ').includes(' ' + norm + ' '));
      if (parts.length !== v.split('\n\n').length) {
        if (parts.length === 0) delete leaf.record[field]; else leaf.record[field] = parts.join('\n\n');
      }
    }
  };
  const claimOf = (unit: WriterUnit): string | undefined => {
    for (const [prop, units] of claims) if (units.some((u) => u.id === unit.id)) return prop;
    return undefined;
  };
  const moveClaim = (unit: WriterUnit, to: string): void => {
    const from = claimOf(unit);
    if (from === to) return;
    if (from !== undefined) claims.set(from, (claims.get(from) ?? []).filter((u) => u.id !== unit.id));
    claims.set(to, [...(claims.get(to) ?? []), unit]);
  };
  // One entry per writer line the test would count: multi-line units
  // (paragraphs, quotes) contribute each source line separately.
  interface ClaimedLine { unit: WriterUnit; text: string; id: string; line: number; kind: WriterUnit['kind'] }
  const claimedLine: ClaimedLine[] = [...claims.entries()]
    .flatMap(([, units]) => units)
    .flatMap((unit) => (unit.lines ?? [unit.text])
      .map((text, index) => ({ unit, text, id: unit.id + '#' + index, line: unit.line + index, kind: unit.kind }))
      .filter((line) => line.text.trim() !== ''));
  const normLine = (line: ClaimedLine): string => normalizeCopy(line.text);
  // Rule 6 parity ties (D5): distinct units with equal text under explicit
  // fragment owners are refused with both locations, never deduped into
  // one empty field by leaf order. Both values stand; the folding below
  // skips disputed units.
  {
    const explicitScalarNames = new Set(scalarProps
      .filter((prop) => prop.refs.some((ref) => {
        const parsed = parseRef(ref);
        return parsed.frag !== null && parsed.headingOnly !== true;
      }))
      .map((prop) => prop.name));
    const byNorm = new Map<string, Map<string, { unit: WriterUnit; props: Set<string> }>>();
    for (const [prop, units] of claims) {
      if (!explicitScalarNames.has(prop)) continue;
      for (const unit of units) {
        if (unit.kind !== 'paragraph' && unit.kind !== 'list-line' && unit.kind !== 'quote') continue;
        const norm = normalizeCopy(unit.text);
        if (norm === '') continue;
        const perUnit = byNorm.get(norm) ?? new Map();
        const entry = perUnit.get(unit.id) ?? { unit, props: new Set<string>() };
        entry.props.add(prop);
        perUnit.set(unit.id, entry);
        byNorm.set(norm, perUnit);
      }
    }
    const tieByUnit = new Map<string, { fields: Set<string>; units: WriterUnit[] }>();
    for (const perUnit of byNorm.values()) {
      if (perUnit.size < 2) continue;
      const fields = new Set<string>([...perUnit.values()].flatMap((entry) => [...entry.props]));
      if (fields.size < 2) continue;
      for (const { unit } of perUnit.values()) {
        const group = tieByUnit.get(unit.id) ?? { fields: new Set<string>(), units: [] };
        group.units = [...perUnit.values()].map((entry) => entry.unit);
        for (const field of fields) group.fields.add(field);
        tieByUnit.set(unit.id, group);
      }
    }
    const recordedGroups = new Set<string>();
    for (const group of tieByUnit.values()) {
      const key = [...group.fields].sort().join(',') + '|' + group.units.map((unit) => unit.id).sort().join(',');
      if (recordedGroups.has(key)) continue;
      recordedGroups.add(key);
      recordTie([...group.fields], group.units);
    }
  }
  // `Label: value` child lines split into named fields (office rows): the
  // label word lands nowhere, so a raw-line miss retries on the value part.
  const LABEL_VALUE = /^(\*\*)?([^:*\n]{1,60}?):(\*\*)?\s+(.+)$/;
  const coverageOf = (leaves: LeafRef[]): Map<string, LeafRef[]> => {
    const map = new Map<string, LeafRef[]>();
    for (const line of claimedLine) {
      const norm = normLine(line);
      if (norm === '') { map.set(line.id, []); continue; }
      let hit = leaves.filter((leaf) => leafContains(leaf, norm));
      if (hit.length === 0) {
        const label = LABEL_VALUE.exec(line.text.trim());
        if (label !== null) {
          const valueNorm = normalizeCopy(label[4].trim());
          if (valueNorm !== '') hit = leaves.filter((leaf) => leafContains(leaf, valueNorm));
        }
      }
      map.set(line.id, hit);
    }
    return map;
  };
  const isHeadingLike = (unit: WriterUnit): boolean => unit.kind === 'heading' || unit.kind === 'group-label';
  for (let guard = 0; guard < 60; guard++) {
    let changed = false;
    const leaves = leavesOf();
    const coverage = coverageOf(leaves);
    // Duplicated content is a claimed line covered by 2+ leaves, or a leaf
    // part fully echoed inside a different leaf. The leaf covering the most
    // claimed lines keeps the text; the others lose the duplicated parts.
    // Only text-producing units dedupe: heading-, group-label- and
    // table-derived lines write STRUCTURED fields (title/question/name/
    // cells), and their text echoing inside a sibling leaf is coincidence,
    // not duplication — deleting it drops a claimed writer unit.
    const dupLines: ClaimedLine[] = claimedLine.filter((u) => {
      if (u.kind !== 'paragraph' && u.kind !== 'list-line' && u.kind !== 'quote') return false;
      if (disputed.has(u.unit.id)) return false;
      // A link unit claimed by both halves of its own pair is one unit:
      // label and href leaves both stand (rule 6 as clarified).
      if (linkTextClaims.has(u.unit.id) && linkHrefClaims.has(u.unit.id)) return false;
      return (coverage.get(u.id) ?? []).length > 1;
    });
    if (dupLines.length > 0) {
      const line = dupLines[0];
      const norm = normLine(line);
      const covered = coverage.get(line.id) ?? [];
      const keep = covered.reduce((best, leaf) =>
        claimedLine.filter((u) => coverage.get(u.id)?.includes(leaf)).length >
        claimedLine.filter((u) => coverage.get(u.id)?.includes(best)).length ? leaf : best, covered[0]);
      for (const leaf of covered) {
        if (leaf === keep) continue;
        removeLeafText(leaf, norm);
        if (leaf.kind === 'record' && leafParts(leaf).length === 0) {
          const arr = values[leaf.prop];
          if (Array.isArray(arr)) {
            arr.splice(arr.indexOf(leaf.record), 1);
            if (arr.length === 0) delete values[leaf.prop];
          }
        }
      }
      changed = true;
      continue;
    }
    // 2. Echo fold: a leafless line containing a claimed heading line folds
    //    into the heading's leaf.
    const leafless = claimedLine.filter((u) => {
      if (u.kind === 'heading' || u.kind === 'group-label' || u.kind === 'table-header' || u.kind === 'table-row-part') return false;
      return (coverage.get(u.id) ?? []).length === 0;
    });
    const foldTarget = (line: ClaimedLine): LeafRef | undefined => {
      const norm = normLine(line);
      const echoes = claimedLine.filter((u) =>
        isHeadingLike(u.unit) && u.unit.id !== line.unit.id && normLine(u) !== '' &&
        (' ' + norm + ' ').includes(' ' + normLine(u) + ' '));
      for (const heading of echoes) {
        const leaf = (coverage.get(heading.id) ?? [])[0];
        if (leaf !== undefined) return leaf;
      }
      return undefined;
    };
    const echo = leafless.find((line) => foldTarget(line) !== undefined);
    if (echo !== undefined) {
      const target = foldTarget(echo);
      if (target !== undefined) {
        appendToLeaf(target, echo.text);
        moveClaim(echo.unit, target.prop);
        changed = true;
        continue;
      }
    }
    // 3. Neighbor fold: remaining leafless lines append to the nearest
    //    claimed neighbor's leaf.
    if (leafless.length > 0) {
      const line = leafless[0];
      const byLine = [...claimedLine].sort((a, b) => a.line - b.line);
      const idx = byLine.findIndex((u) => u.id === line.id);
      const candidates = [...byLine.slice(0, idx).reverse(), ...byLine.slice(idx + 1)];
      const neighborLeaf = candidates.map((u) => (coverage.get(u.id) ?? [])[0]).find((leaf) => leaf !== undefined);
      if (neighborLeaf !== undefined) {
        appendToLeaf(neighborLeaf, line.text);
        moveClaim(line.unit, neighborLeaf.prop);
        changed = true;
        continue;
      }
      changed = true; // no leaf exists yet; keep unit claimed (orphan reports elsewhere)
      break;
    }
    if (!changed) break;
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
  return {
    values: orderedValues, claims, linkTextClaims, linkHrefClaims,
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
  const unionCollectionProps = [...new Set(Object.values(SECTION_SHAPE_BY_ROLE)
    .flatMap((entry) => Object.entries(entry.component_props)
      .filter(([, spec]) => typeof spec === 'object' && spec !== null)
      .map(([name]) => name)))];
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
    if (!blankShownCovered(field, { props, render, units: inventory, collectionProps, scalarCopyKinds, listCollectionProps, unionCollectionProps })) {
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
