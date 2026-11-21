#!/usr/bin/env bun
// Image-slot assignment stage (image-slot-assignment leaf, plan D1+D7).
//
// assign resolves every declared image slot on every instantiated page into
// <compositions_dir>/assignment-manifest.json and normalizes a section's
// singular image with media_path to images: [{slot: 'image', media_path}] in
// the composition file. Reviewed composition media_path values are kept
// verbatim and recorded with the hash of the real file bytes and
// pool_revision 'reviewed'; every other declared slot is pool-picked from the
// photo map (deterministic: entries sorted by source_path, first unclaimed
// per slot name, so one source_identity never repeats for a slot across
// entities; logos are never picked). check is the single gap predicate over
// both domains: composition files (media_path fills, manifest fills) and
// wired data (src fills under src/data), reporting missing, suggestion_only,
// empty_plural, empty_pool and shared_identity gaps.
//
// Usage:
//   image-slot-assignment.ts assign --compositions <dir> [--writer-manifest <file>] [--secondary <file>] --pool-map <file>
//   image-slot-assignment.ts check  --compositions <dir> [--data <dir>] [--pool-map <file>]
//
// assign prints {manifest_path, assigned, gaps} and exits 0 on success (gaps
// are data). When any template composition exists, --writer-manifest and
// --secondary are required: a missing or unreadable one, or any membership
// resolver error, exits 1 before any composition file or the manifest is
// written — resolver errors print the {error, unit, producer, detail}[] list
// on stderr. Missing reviewed CUSTOM fill bytes exit 1 with
// SITE_MEDIA_DERIVATIVE_MISSING:<page>:<section>:<slot>:<source_path> on stderr.
// check prints the SlotGap[] JSON; exit 0 on empty, 1 on non-empty.
// Missing required flag -> usage exit 2.
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import {
  loadCompositions,
  loadSecondary,
  loadWriterManifest,
  resolveFamilies,
} from './family-membership';
import type { PhotoMap } from './photo-intake-optimizer';

export const ASSIGNMENT_MANIFEST_NAME = 'assignment-manifest.json';

export interface AssignedImage {
  source_identity: string;
  derivative_hash: string;
  pool_revision: string;
}

export interface SlotAssignment {
  page: string;
  section: string;
  slot: string;
  assigned: AssignedImage;
}

export interface AssignmentManifest {
  revision: string;
  pool_revision: string;
  slots: SlotAssignment[];
}

export type SlotGapCode = 'missing' | 'suggestion_only' | 'empty_plural' | 'empty_pool' | 'shared_identity';

export interface SlotGap {
  page: string;
  section: string;
  slot: string;
  code: SlotGapCode;
}

export interface AssignInput {
  compositions_dir: string;
  pool_map_path: string;
  writer_manifest_path?: string;
  secondary_path?: string;
}

export interface CheckInput {
  compositions_dir: string;
  data_dir?: string;
  pool_map_path?: string;
}

const sha256Hex = (bytes: Buffer): string => createHash('sha256').update(bytes).digest('hex');

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

// ---------------------------------------------------------------------------
// Composition loading. A slug field wins over the file stem for custom;
// each template file's stem is its family key (templateType stays a label).
// ---------------------------------------------------------------------------

interface CompositionDoc {
  file: string;
  data: Record<string, unknown>;
  sections: Record<string, unknown>[];
  entities: string[]; // custom: [slug]; template: resolved family members
  templateType: string | null;
}

// composition-v1 keeps sections at top level; template-composition-v1 keeps
// them under contentArea. Accept both so legacy custom files carrying
// contentArea still resolve.
const sectionsOf = (data: Record<string, unknown>): Record<string, unknown>[] => {
  if (Array.isArray(data.sections)) return data.sections.filter(isRecord);
  const contentArea = data.contentArea;
  if (isRecord(contentArea) && Array.isArray(contentArea.sections)) {
    return contentArea.sections.filter(isRecord);
  }
  return [];
};

const listJson = (dir: string): string[] =>
  existsSync(dir)
    ? readdirSync(dir).filter((f) => f.endsWith('.json') && f !== ASSIGNMENT_MANIFEST_NAME).sort()
    : [];

const loadDocs = (compositionsDir: string): { custom: { file: string; slug: string; doc: CompositionDoc }[]; templates: { file: string; key: string; templateType: string; pages: string[]; doc: CompositionDoc }[] } => {
  const custom = listJson(join(compositionsDir, 'custom')).map((file) => {
    const abs = join(compositionsDir, 'custom', file);
    const data = JSON.parse(readFileSync(abs, 'utf8')) as Record<string, unknown>;
    const slug = typeof data.slug === 'string' && data.slug !== '' ? data.slug : basename(file, '.json');
    const doc: CompositionDoc = { file: abs, data, sections: sectionsOf(data), entities: [slug], templateType: null };
    return { file: abs, slug, doc };
  });
  const templates = listJson(join(compositionsDir, 'templates')).map((file) => {
    const abs = join(compositionsDir, 'templates', file);
    const data = JSON.parse(readFileSync(abs, 'utf8')) as Record<string, unknown>;
    const templateType = (typeof data.templateType === 'string' && data.templateType !== ''
      ? data.templateType
      : basename(file, '.json')).toLowerCase();
    const pages = Array.isArray(data.pages) ? data.pages.map((p) => String(p)) : [];
    const doc: CompositionDoc = { file: abs, data, sections: sectionsOf(data), entities: [], templateType };
    return { file: abs, key: basename(file, '.json'), templateType, pages, doc };
  });
  return { custom, templates };
};

// Deterministic section identity: consumer id, then the scalar content
// authority, then the component id, then order. Two pages can never share one
// composition file's section instance except through a template, so this is
// only required to be stable per page.
const sectionIdOf = (section: Record<string, unknown>, index: number): string => {
  if (typeof section.consumer === 'string' && section.consumer !== '') return section.consumer;
  for (const key of ['content_source', 'content_mapping']) {
    const v = section[key];
    if (typeof v === 'string' && v !== '') return v;
  }
  if (typeof section.component === 'string' && section.component !== '') return section.component;
  const order = typeof section.order === 'number' ? section.order : index + 1;
  return 'section-' + order;
};

// ---------------------------------------------------------------------------
// Declared slots. A section declares image slots through its images[] entries,
// else through its singular image object (canonical slot name 'image'), else
// through variant 'image' (one 'image' slot). An images key that is an array
// supersedes image entirely; an empty array is one empty_plural gap and
// declares nothing further.
// ---------------------------------------------------------------------------

interface SlotDecl {
  slot: string;
  fill: string | null; // media_path (composition) or src (wired) already bound
  hasSuggestion: boolean;
  // Template images[] entries may carry per-member media paths under by_page;
  // each present member binds a reviewed assignment, absent members none.
  byPage: Record<string, { media_path: string }> | null;
}

interface SectionDecls {
  decls: SlotDecl[];
  emptyPlural: boolean;
}

const compositionDecls = (section: Record<string, unknown>): SectionDecls => {
  if (Array.isArray(section.images)) {
    const decls = section.images.flatMap((entry): SlotDecl[] => {
      if (!isRecord(entry)) return [];
      const slot = typeof entry.slot === 'string' && entry.slot !== '' ? entry.slot : 'image';
      const media = typeof entry.media_path === 'string' && entry.media_path !== '' ? entry.media_path : null;
      const byPage = isRecord(entry.by_page)
        ? Object.fromEntries(Object.entries(entry.by_page).flatMap(([member, v]): [string, { media_path: string }][] => {
            if (!isRecord(v)) return [];
            const mp = v.media_path;
            return typeof mp === 'string' && mp !== '' ? [[member, { media_path: mp }]] : [];
          }))
        : null;
      return [{ slot, fill: media, hasSuggestion: false, byPage }];
    });
    return { decls, emptyPlural: decls.length === 0 };
  }
  const image = isRecord(section.image) ? section.image : null;
  if (image !== null) {
    const media = typeof image.media_path === 'string' && image.media_path !== '' ? image.media_path : null;
    const suggestion = typeof image.suggestion === 'string' && image.suggestion !== '';
    return { decls: [{ slot: 'image', fill: media, hasSuggestion: suggestion, byPage: null }], emptyPlural: false };
  }
  if (section.variant === 'image') {
    return { decls: [{ slot: 'image', fill: null, hasSuggestion: false, byPage: null }], emptyPlural: false };
  }
  return { decls: [], emptyPlural: false };
};

// ---------------------------------------------------------------------------
// Manifest IO
// ---------------------------------------------------------------------------

const manifestPathOf = (compositionsDir: string): string => join(compositionsDir, ASSIGNMENT_MANIFEST_NAME);

const loadManifest = (compositionsDir: string): AssignmentManifest => {
  const file = manifestPathOf(compositionsDir);
  if (!existsSync(file)) return { revision: '', pool_revision: '', slots: [] };
  const data = JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>;
  const slots = Array.isArray(data.slots) ? data.slots.flatMap((s): SlotAssignment[] => {
    if (!isRecord(s) || !isRecord(s.assigned)) return [];
    if (typeof s.page !== 'string' || typeof s.section !== 'string' || typeof s.slot !== 'string') return [];
    const a = s.assigned;
    return [{
      page: s.page,
      section: s.section,
      slot: s.slot,
      assigned: {
        source_identity: typeof a.source_identity === 'string' ? a.source_identity : '',
        derivative_hash: typeof a.derivative_hash === 'string' ? a.derivative_hash : '',
        pool_revision: typeof a.pool_revision === 'string' ? a.pool_revision : '',
      },
    }];
  }) : [];
  return {
    revision: typeof data.revision === 'string' ? data.revision : '',
    pool_revision: typeof data.pool_revision === 'string' ? data.pool_revision : '',
    slots,
  };
};

const readPoolMap = (poolMapPath: string): Pick<PhotoMap, 'revision' | 'entries'> =>
  existsSync(poolMapPath)
    ? JSON.parse(readFileSync(poolMapPath, 'utf8')) as PhotoMap
    : { revision: 'empty-pool', entries: [] };

// Composition media_path values are project-relative ('/.spec/...' or
// 'public/...' style, leading slash tolerated). Resolve to real bytes by
// stripping the leading slash and walking ancestors of compositions_dir until
// the path lands; cwd is the final fallback.
const resolveMediaBytes = (mediaPath: string, compositionsDir: string): Buffer | null => {
  const rel = mediaPath.startsWith('/') ? mediaPath.slice(1) : mediaPath;
  for (let dir = resolve(compositionsDir); ; dir = dirname(dir)) {
    const candidate = join(dir, rel);
    if (existsSync(candidate) && statSync(candidate).isFile()) return readFileSync(candidate);
    const parent = dirname(dir);
    if (parent === dir) break;
  }
  const cwdCandidate = resolve(rel);
  if (existsSync(cwdCandidate) && statSync(cwdCandidate).isFile()) return readFileSync(cwdCandidate);
  return null;
};

const manifestRevision = (slots: SlotAssignment[]): string => {
  const canonical = JSON.stringify(
    [...slots].sort((a, b) =>
      (a.page + '|' + a.section + '|' + a.slot).localeCompare(b.page + '|' + b.section + '|' + b.slot)),
  );
  return sha256Hex(Buffer.from(canonical, 'utf8')).slice(0, 16);
};

// ---------------------------------------------------------------------------
// assign
// ---------------------------------------------------------------------------

export const assignImageSlots = (input: AssignInput): AssignmentManifest => {
  const compositionsDir = resolve(input.compositions_dir);
  const poolMap = readPoolMap(resolve(input.pool_map_path));

  const { custom, templates } = loadDocs(compositionsDir);

  // Templates expand through resolveFamilies only, and a template in the tree
  // makes membership binding: the writer manifest and SECONDARY list are
  // required inputs, and any resolver error aborts the run before a single
  // composition file or the manifest is written. Custom-only trees never
  // read census inputs.
  let templateEntities = new Map<string, string[]>();
  if (templates.length > 0) {
    if (input.writer_manifest_path === undefined) {
      throw new Error('assign: template compositions exist; --writer-manifest is required');
    }
    if (input.secondary_path === undefined) {
      throw new Error('assign: template compositions exist; --secondary is required');
    }
    if (!existsSync(input.writer_manifest_path)) {
      throw new Error('assign: writer manifest not found: ' + input.writer_manifest_path);
    }
    if (!existsSync(input.secondary_path)) {
      throw new Error('assign: secondary list not found: ' + input.secondary_path);
    }
    const resolved = resolveFamilies({
      compositions: loadCompositions(compositionsDir),
      writerManifest: loadWriterManifest(input.writer_manifest_path),
      secondaryUnitIds: loadSecondary(input.secondary_path),
    });
    if (!resolved.ok) throw new Error(JSON.stringify(resolved.errors));
    templateEntities = new Map(Object.entries(resolved.families));
  }
  const docs = [
    ...custom.map((c) => c.doc),
    ...templates.map((t) => {
      t.doc.entities = templateEntities.get(t.key) ?? [];
      return t.doc;
    }),
  ];

  // D7: singular image holding media_path normalizes to images: [{slot:
  // 'image', media_path}] written back to the composition file. A suggestion-
  // only image produces no images[] entry and stays as authored.
  for (const doc of docs) {
    // Custom singular image with media_path normalizes into images[] on disk.
    // Template sections are shared across entities, so a media_path there is
    // inert placeholder data and is left untouched rather than normalized in.
    if (doc.templateType !== null) continue;
    let changed = false;
    for (const section of doc.sections) {
      const image = isRecord(section.image) ? section.image : null;
      if (image === null || Array.isArray(section.images)) continue;
      const media = typeof image.media_path === 'string' && image.media_path !== '' ? image.media_path : null;
      if (media === null) continue;
      section.images = [{ slot: 'image', media_path: media }];
      delete section.image;
      changed = true;
    }
    if (changed) writeFileSync(doc.file, JSON.stringify(doc.data, null, 2) + '\n', 'utf8');
  }

  // Pool picks: entries sorted by source_path (map already sorts), logos never
  // picked. claimKey is the slot name alone: the same slot name on different
  // entities never repeats a source_identity.
  const eligible = poolMap.entries.filter((e) => e.kind !== 'logo');
  const claimed = new Set<string>();
  const seen = new Set<string>();
  const slots: SlotAssignment[] = [];

  for (const doc of docs) {
    for (const page of doc.entities) {
      for (const [index, section] of doc.sections.entries()) {
        const sectionId = sectionIdOf(section, index);
        for (const decl of compositionDecls(section).decls) {
          const dedupeKey = page + '|' + sectionId + '|' + decl.slot;
          if (seen.has(dedupeKey)) continue;
          seen.add(dedupeKey);
          if (decl.byPage !== null && doc.templateType !== null) {
            // by_page: each named member binds its own media_path as a
            // reviewed assignment; members absent from by_page get no entry.
            // by_page slots never pool-pick and claim no pool identity.
            const member = decl.byPage[page];
            if (member === undefined) continue;
            const bytes = resolveMediaBytes(member.media_path, compositionsDir);
            if (bytes === null) throw new Error('SITE_MEDIA_DERIVATIVE_MISSING:' + page + ':' + sectionId + ':' + decl.slot + ':' + member.media_path);
            slots.push({
              page,
              section: sectionId,
              slot: decl.slot,
              assigned: { source_identity: member.media_path, derivative_hash: sha256Hex(bytes), pool_revision: 'reviewed' },
            });
            continue;
          }
          if (decl.fill !== null && doc.templateType === null) {
            // Reviewed assignment: media_path verbatim, real bytes hashed.
            const bytes = resolveMediaBytes(decl.fill, compositionsDir);
            const rel = decl.fill.startsWith('/') ? decl.fill.slice(1) : decl.fill;
            const relSet = new Set(eligible.map((e) => e.source_path));
            if (relSet.has(rel)) claimed.add(decl.slot + '|' + rel);
            if (bytes === null) throw new Error('SITE_MEDIA_DERIVATIVE_MISSING:' + page + ':' + sectionId + ':' + decl.slot + ':' + decl.fill);
            slots.push({
              page,
              section: sectionId,
              slot: decl.slot,
              assigned: { source_identity: decl.fill, derivative_hash: sha256Hex(bytes), pool_revision: 'reviewed' },
            });
            continue;
          }
          const pick = eligible.find((e) => !claimed.has(decl.slot + '|' + e.source_path));
          if (pick === undefined) continue;
          claimed.add(decl.slot + '|' + pick.source_path);
          slots.push({
            page,
            section: sectionId,
            slot: decl.slot,
            assigned: { source_identity: pick.source_path, derivative_hash: pick.output_hash, pool_revision: poolMap.revision },
          });
        }
      }
    }
  }

  const manifest: AssignmentManifest = { revision: manifestRevision(slots), pool_revision: poolMap.revision, slots };
  writeFileSync(manifestPathOf(compositionsDir), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  return manifest;
};

// ---------------------------------------------------------------------------
// check
// ---------------------------------------------------------------------------

const sortGaps = (gaps: SlotGap[]): SlotGap[] =>
  gaps.sort((a, b) =>
    (a.page + '|' + a.section + '|' + a.slot + '|' + a.code)
      .localeCompare(b.page + '|' + b.section + '|' + b.slot + '|' + b.code));

// Composition domain: every declared slot on every instantiated page (custom
// slugs plus every template pages[] entry) is checked against the section's
// own media_path fill and the manifest.
const checkComposition = (compositionsDir: string, poolEligible: number | null): SlotGap[] => {
  const { custom, templates } = loadDocs(compositionsDir);
  const manifest = loadManifest(compositionsDir);
  const byKey = new Map(manifest.slots.map((s) => [s.page + '|' + s.section + '|' + s.slot, s]));
  const gaps: SlotGap[] = [];
  const fills: { page: string; section: string; slot: string; identity: string }[] = [];

  for (const doc of [...custom.map((c) => c.doc), ...templates.map((t) => { t.doc.entities = t.pages; return t.doc; })]) {
    for (const page of doc.entities) {
      for (const [index, section] of doc.sections.entries()) {
        const sectionId = sectionIdOf(section, index);
        const { decls, emptyPlural } = compositionDecls(section);
        if (emptyPlural) {
          gaps.push({ page, section: sectionId, slot: 'image', code: 'empty_plural' });
          continue;
        }
        for (const decl of decls) {
          const manifestEntry = byKey.get(page + '|' + sectionId + '|' + decl.slot);
          if (manifestEntry !== undefined && manifestEntry.assigned.pool_revision !== 'reviewed') {
            fills.push({ page, section: sectionId, slot: decl.slot, identity: manifestEntry.assigned.source_identity });
          }
          if (doc.templateType !== null) {
            if (decl.byPage !== null && manifestEntry === undefined) {
              // A member absent from by_page is always missing, regardless of
              // the pool or a suggestion on the shared entry.
              gaps.push({ page, section: sectionId, slot: decl.slot, code: 'missing' });
              continue;
            }
            // Template slots are per-entity: the assignment manifest is the
            // binding. A media_path authored on the shared template section
            // is a placeholder, never a fill (C3: no sample fan-out).
            if (manifestEntry === undefined) {
              const code: SlotGapCode =
                poolEligible === 0 ? 'empty_pool'
                : decl.hasSuggestion ? 'suggestion_only'
                : 'missing';
              gaps.push({ page, section: sectionId, slot: decl.slot, code });
            }
            continue;
          }
          // Custom slots: a manifest entry proposes an assignment; it never
          // satisfies the composition fill. Only media_path on the slot does.
          if (decl.fill !== null && manifestEntry !== undefined) continue;
          if (decl.fill !== null) continue;
          const code: SlotGapCode =
            poolEligible === 0 ? 'empty_pool'
            : decl.hasSuggestion ? 'suggestion_only'
            : 'missing';
          gaps.push({ page, section: sectionId, slot: decl.slot, code });
        }
      }
    }
  }

  return [...gaps, ...sharedIdentityGaps(fills)];
};

const sharedIdentityGaps = (
  fills: { page: string; section: string; slot: string; identity: string }[],
): SlotGap[] => {
  const bySlotIdentity = new Map<string, { page: string; section: string; slot: string }[]>();
  for (const f of fills) {
    const key = f.slot + '|' + f.identity;
    bySlotIdentity.set(key, [...(bySlotIdentity.get(key) ?? []), f]);
  }
  const gaps: SlotGap[] = [];
  for (const bound of bySlotIdentity.values()) {
    if (new Set(bound.map((f) => f.page)).size < 2) continue;
    for (const f of bound) gaps.push({ page: f.page, section: f.section, slot: f.slot, code: 'shared_identity' });
  }
  return gaps;
};

// Wired domain: src/data-style entries declare slots through images[] (the
// normalized SectionImage shape; singular image is content-extraction output
// and fills 'image'). A non-empty src fills; a manifest-declared slot with no
// wired fill reports missing.
const checkWired = (compositionsDir: string, dataDir: string): SlotGap[] => {
  interface WiredSlot { route: string; section: string; slot: string; src: string }
  const wiredSlots: WiredSlot[] = [];
  const declaredSections = new Map<string, { route: string; section: string; emptyPlural: boolean }>();

  const routeOf = (file: string): string => {
    const stem = basename(file, '.json');
    return stem === 'home' || stem === 'homepage' || stem === 'index' ? '/' : '/' + stem + '/';
  };

  const collect = (value: unknown, route: string, sectionId: string): void => {
    if (Array.isArray(value)) {
      for (const [i, item] of value.entries()) collect(item, route, sectionId + '-' + i);
      return;
    }
    if (!isRecord(value)) return;
    const component = typeof value.component === 'string' ? value.component : '';
    const imagesWasArray = Array.isArray(value.images);
    const images = imagesWasArray ? (value.images as unknown[]).flatMap((item, i) => {
      if (!isRecord(item)) return [];
      const slot = typeof item.slot === 'string' && item.slot !== '' ? item.slot : 'image-' + (i + 1);
      const src = typeof item.src === 'string' ? item.src : '';
      return [{ slot, src }];
    }) : [];
    const entryKey = route + '|' + sectionId;
    if (component !== '' || images.length > 0 || imagesWasArray) {
      if (images.length > 0) {
        for (const im of images) wiredSlots.push({ route, section: sectionId, slot: im.slot, src: im.src });
      } else if (imagesWasArray && (value.images as unknown[]).length === 0) {
        declaredSections.set(entryKey, { route, section: sectionId, emptyPlural: true });
      }
      const singular = isRecord(value.image) && typeof value.image.src === 'string' && value.image.src !== ''
        ? { slot: 'image', src: value.image.src }
        : null;
      if (singular !== null && !images.some((im) => im.slot === 'image')) {
        wiredSlots.push({ route, section: sectionId, slot: 'image', src: singular.src });
      }
    }
    for (const [key, nested] of Object.entries(value)) {
      if (key === 'images' || key === 'image') continue;
      collect(nested, route, key);
    }
  };

  const walk = (dir: string): void => {
    for (const name of readdirSync(dir)) {
      const abs = join(dir, name);
      if (statSync(abs).isDirectory()) walk(abs);
      else if (name.endsWith('.json')) collect(JSON.parse(readFileSync(abs, 'utf8')), routeOf(abs), basename(name, '.json'));
    }
  };
  walk(dataDir);

  const manifest = loadManifest(compositionsDir);
  const { custom } = loadDocs(compositionsDir);
  const manifestRoute = (page: string): string =>
    page === 'home' || page === 'homepage' || page === 'index' ? '/' : '/' + page + '/';
  // Wired shared_identity exempts reviewed fills: custom composition
  // media_path slots and manifest slots carrying pool_revision 'reviewed'.
  const reviewedKeys = new Set<string>([
    ...custom.flatMap(({ slug, doc }) => {
      const route = manifestRoute(slug);
      return doc.sections.flatMap((section, index) => compositionDecls(section).decls
        .filter((decl) => decl.fill !== null)
        .map((decl) => route + '|' + sectionIdOf(section, index) + '|' + decl.slot));
    }),
    ...manifest.slots
      .filter((m) => m.assigned.pool_revision === 'reviewed')
      .map((m) => manifestRoute(m.page) + '|' + m.section + '|' + m.slot),
  ]);
  const gaps: SlotGap[] = [];
  for (const d of declaredSections.values()) {
    gaps.push({ page: d.route, section: d.section, slot: 'image', code: 'empty_plural' });
  }
  const fills: { page: string; section: string; slot: string; identity: string }[] = [];
  for (const w of wiredSlots) {
    if (w.src === '') {
      gaps.push({ page: w.route, section: w.section, slot: w.slot, code: 'missing' });
    } else if (!reviewedKeys.has(w.route + '|' + w.section + '|' + w.slot)) {
      fills.push({ page: w.route, section: w.section, slot: w.slot, identity: w.src });
    }
  }
  const wiredKeys = new Set(wiredSlots.map((w) => w.route + '|' + w.section + '|' + w.slot));
  for (const m of manifest.slots) {
    const route = manifestRoute(m.page);
    if (wiredKeys.has(route + '|' + m.section + '|' + m.slot)) continue;
    gaps.push({ page: m.page, section: m.section, slot: m.slot, code: 'missing' });
  }
  return [...gaps, ...sharedIdentityGaps(fills)];
};

export const checkImageSlots = (input: CheckInput): SlotGap[] => {
  const compositionsDir = resolve(input.compositions_dir);
  const poolMap = input.pool_map_path === undefined ? null : readPoolMap(resolve(input.pool_map_path));
  const eligible = poolMap === null ? null : poolMap.entries.filter((e) => e.kind !== 'logo').length;
  const gaps = checkComposition(compositionsDir, eligible);
  if (input.data_dir !== undefined) {
    if (!existsSync(input.data_dir) || !statSync(input.data_dir).isDirectory()) {
      throw new Error('image-slot-assignment: --data dir not found: ' + input.data_dir);
    }
    gaps.push(...checkWired(compositionsDir, resolve(input.data_dir)));
  }
  return sortGaps(gaps);
};

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

const usage = (): void => {
  process.stderr.write(
    'usage: image-slot-assignment.ts assign --compositions <dir> [--writer-manifest <file>] [--secondary <file>] --pool-map <file>\n' +
    '         (--writer-manifest and --secondary are required when templates/ holds compositions)\n' +
    '       image-slot-assignment.ts check --compositions <dir> [--data <dir>] [--pool-map <file>]\n',
  );
  process.exit(2);
};

const parseFlags = (args: string[], allowed: string[], requiredFlags: string[]): Map<string, string> => {
  const flags = new Map<string, string>();
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === undefined || !a.startsWith('--') || i + 1 >= args.length || flags.has(a) || !allowed.includes(a)) usage();
    flags.set(a, args[i + 1] as string);
    i++;
  }
  for (const key of requiredFlags) {
    if (!flags.has(key)) usage();
  }
  return flags;
};

const main = (): void => {
  const [sub, ...rest] = process.argv.slice(2);
  try {
    if (sub === 'assign') {
      const flags = parseFlags(rest, ['--compositions', '--writer-manifest', '--secondary', '--pool-map'], ['--compositions', '--pool-map']);
      const input: AssignInput = {
        compositions_dir: flags.get('--compositions') as string,
        pool_map_path: flags.get('--pool-map') as string,
      };
      const wm = flags.get('--writer-manifest');
      if (wm !== undefined) input.writer_manifest_path = wm;
      const sec = flags.get('--secondary');
      if (sec !== undefined) input.secondary_path = sec;
      const manifest = assignImageSlots(input);
      const gaps = checkImageSlots({ compositions_dir: input.compositions_dir, pool_map_path: input.pool_map_path });
      process.stdout.write(JSON.stringify({ manifest_path: manifestPathOf(resolve(input.compositions_dir)), assigned: manifest.slots.length, gaps: gaps.length }) + '\n');
    } else if (sub === 'check') {
      const flags = parseFlags(rest, ['--compositions', '--data', '--pool-map'], ['--compositions']);
      const input: CheckInput = { compositions_dir: flags.get('--compositions') as string };
      const data = flags.get('--data');
      if (data !== undefined) input.data_dir = data;
      const pool = flags.get('--pool-map');
      if (pool !== undefined) input.pool_map_path = pool;
      const gaps = checkImageSlots(input);
      process.stdout.write(JSON.stringify(gaps, null, 2) + '\n');
      process.exit(gaps.length === 0 ? 0 : 1);
    } else {
      usage();
    }
  } catch (e) {
    process.stderr.write((e instanceof Error ? e.message : String(e)) + '\n');
    process.exit(1);
  }
};

if (import.meta.main) main();
