#!/usr/bin/env bun
// Family-membership resolver: the one assignment rule every membership reader
// shares. Approved template compositions' pages[] own family membership; custom
// compositions (custom/<slug>.json claims unit <slug>) and the explicit
// secondary list complete the assignment. Writer page_type, IA pageType, folder
// names and data files never decide membership; the join key is the writer
// census unit_id.
//
// Usage:
//   family-membership.ts check --compositions <dir> (--writer-manifest <file> --secondary <file>
//     | --landing-census <dir> --offer-slug <slug>)
//
// Census mode builds the same manifest in-process from the landing copy folder
// (readLandingCensus) and takes its SECONDARY list from the census legal pages;
// routes come from offerRoutes, never from a second route rule.
//
// check resolves the writer census (manifest units[]) against the compositions
// dir (custom/*.json + templates/*.json) and the secondary unit list. Every
// non-generated census unit must land in exactly one of {custom, family,
// secondary, status}; a unit whose route maps through _shared/scripts/
// status-kind.js fills the status bucket, and units with generated: set are
// excluded from assignment checks. Prints {families, custom, secondary,
// status} as JSON on stdout and exits 0, or
// prints the AssignmentError[] JSON array sorted by unit then error and
// exits 1. A census unit with no written artifact (path missing relative to
// the writer manifest's directory) fails UNIT_NO_ARTIFACT when assigned,
// or UNIT_NO_ARTIFACT_NO_ASSIGNMENT when unassigned. An existing artifact
// without an assignment fails UNASSIGNED_PAGE.
// Exit 2 on usage errors.
//
// Stem gate (page-planner.md Step 2b's one-template-per-stem rule): in
// writer-manifest mode, when <compositions>/manifest.yaml exists and some
// unit carries a non-null wireframe_path of the form
// <root>/wireframes/<name>.md, check resolves each template member's census
// route through the shared wireframe reader at <root> and refuses a
// template whose members span stems, two template files holding one stem,
// and a template file no manifest unit claims that is not named its stem.
// Landing census mode never opens the manifest, and a missing or all-null
// manifest leaves the output below unchanged.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { inspect } from 'node:util';
import * as yaml from 'js-yaml';
import { fileExists } from './batch-size-fit';
import { readLandingCensus } from '../libraries/landing-census';
import { resolveRepoPathField } from '../libraries/repo-paths/index';
import { joinRoute, readWireframes, WireframeError } from '../libraries/wireframe/wireframe';
import type { Wireframes } from '../libraries/wireframe/wireframe';
import { offerRoutes } from './offer-routes';
import { routeKey } from './route-key';
import statusKindModule from './status-kind.js';

const { statusKindForRoute } = statusKindModule as {
  statusKindForRoute: (route: string) => string | null;
};

export type Producer = 'composer' | 'planner' | 'writer';

export interface CustomComposition {
  slug: string;
}

export interface TemplateComposition {
  key: string;
  templateType: string;
  pages: string[];
}

export interface WriterUnit {
  unit_id: string;
  unit_type: string;
  path: string | null;
  route: string | null;
  status: string | null;
  page_type?: string;
  generated?: string;
}

// dir is the manifest file's directory: unit.path resolves against it.
export interface WriterManifest {
  dir: string;
  units: WriterUnit[];
}

// One unit of the planner manifest.yaml found in the compositions dir:
// path is the unit's composition output path relative to the dir.
export interface PlannerUnitRef {
  unit_id: string;
  path: string;
}

export interface StemGate {
  set: Wireframes;
  manifestUnits: PlannerUnitRef[];
}

export interface ResolveInput {
  compositions: { custom: CustomComposition[]; templates: TemplateComposition[] };
  writerManifest: WriterManifest;
  secondaryUnitIds: string[];
  stemGate?: StemGate;
  manifestErrors?: AssignmentError[];
}

export interface AssignmentError {
  error: string;
  unit: string;
  producer: Producer;
  detail: string;
}

export type ResolveResult =
  | { ok: true; families: Record<string, string[]>; custom: string[]; secondary: string[]; status: string[] }
  | { ok: false; errors: AssignmentError[] };

const err = (error: string, unit: string, producer: Producer, detail: string): AssignmentError =>
  ({ error, unit, producer, detail });

export const resolveFamilies = (input: ResolveInput): ResolveResult => {
  const units = input.writerManifest.units;
  const errors: AssignmentError[] = [];
  errors.push(...(input.manifestErrors ?? []));

  const idCount = new Map<string, number>();
  for (const u of units) idCount.set(u.unit_id, (idCount.get(u.unit_id) ?? 0) + 1);
  for (const [id, n] of idCount) {
    if (n > 1) {
      errors.push(err('DUPLICATE_UNIT_ID', id, 'writer', 'writer manifest carries unit_id ' + id + ' ' + n + ' times'));
    }
  }

  const byRoute = new Map<string, { id: string; route: string }[]>();
  for (const u of units) {
    if (u.route === null) continue;
    const key = routeKey(u.route);
    byRoute.set(key, [...(byRoute.get(key) ?? []), { id: u.unit_id, route: u.route }]);
  }
  for (const group of byRoute.values()) {
    if (group.length < 2) continue;
    const sorted = group.map((g) => g.id).sort();
    const rawRoutes = [...new Set(group.map((g) => g.route))].sort();
    for (const id of sorted) {
      errors.push(err('DUPLICATE_ROUTE', id, 'writer', 'routes ' + rawRoutes.join(' ') + ' are written by ' + sorted.join(' ')));
    }
  }

  const customSlugs = new Set<string>(input.compositions.custom.map((c) => c.slug));
  const census = new Set<string>(units.map((u) => u.unit_id));
  const secondary = new Set<string>(input.secondaryUnitIds);

  const templates = [...input.compositions.templates].sort((a, b) =>
    a.key.localeCompare(b.key));
  const familyOf = new Map<string, string[]>();
  const routeOf = new Map<string, string | null>(units.map((u) => [u.unit_id, u.route]));
  const claimedPaths = new Set<string>((input.stemGate?.manifestUnits ?? []).map((u) => u.path));
  const stemsSeen = new Map<string, string[]>();
  for (const t of templates) {
    for (const p of t.pages) familyOf.set(p, [...(familyOf.get(p) ?? []), t.key]);
    if (t.pages.length === 0) {
      errors.push(err('EMPTY_FAMILY', t.key, 'composer', 'template composition ' + t.key + ' has an empty pages[]'));
      continue;
    }
    for (const p of t.pages) {
      if (!census.has(p)) {
        errors.push(err('FAMILY_MEMBER_NO_WRITER_PAGE', p, 'composer',
          'family ' + t.key + ' pages[] lists ' + p + ' but no writer census unit carries that unit_id'));
      }
    }
    if (input.stemGate !== undefined) {
      const stems: string[] = [];
      for (const p of t.pages) {
        const route = routeOf.get(p);
        if (route === undefined) continue;
        if (route === null) {
          errors.push(err('MEMBER_NO_STEM', p, 'composer',
            'family ' + t.key + ' member ' + p + ' has census route null'));
          continue;
        }
        try {
          const stem = joinRoute(input.stemGate.set, route).stem;
          if (!stems.includes(stem)) stems.push(stem);
        } catch (e) {
          if (!(e instanceof WireframeError)) throw e;
          errors.push(err('MEMBER_NO_STEM', p, 'composer',
            'family ' + t.key + ' member ' + p + ' route ' + route + ': ' + e.message));
        }
      }
      if (stems.length > 1) {
        errors.push(err('FAMILY_SPLIT_STEMS', t.key, 'composer',
          'template ' + t.key + ' members resolve to stems ' + [...stems].sort().join(' ')));
      } else if (stems.length === 1) {
        const stem = stems[0]!;
        stemsSeen.set(stem, [...(stemsSeen.get(stem) ?? []), t.key]);
        if (t.key !== stem && !claimedPaths.has('templates/' + t.key + '.json')) {
          errors.push(err('TEMPLATE_KEY_NOT_STEM', t.key, 'composer',
            'template file ' + t.key + '.json is named ' + t.key + ' but its members resolve to stem ' + stem
            + ' and no manifest unit claims templates/' + t.key + '.json'));
        }
      }
    }
  }
  for (const [stem, keys] of stemsSeen) {
    if (keys.length > 1) {
      errors.push(err('STEM_IN_TWO_TEMPLATES', stem, 'composer',
        'stem ' + stem + ' is held by template files ' + keys.map((k) => k + '.json').join(' ')));
    }
  }

  const statusUnits = new Set<string>();
  for (const u of units) {
    if (u.generated !== undefined) continue;
    const isStatus = u.route !== null && statusKindForRoute(u.route) !== null;
    if (isStatus) statusUnits.add(u.unit_id);
    const fams = (familyOf.get(u.unit_id) ?? []).sort();
    const isCustom = customSlugs.has(u.unit_id);
    const assigned: boolean = isCustom || fams.length > 0 || secondary.has(u.unit_id) || isStatus;
    const artifact: boolean = u.path !== null && fileExists(join(input.writerManifest.dir, u.path));
    if (assigned && !artifact) {
      errors.push(err('UNIT_NO_ARTIFACT', u.unit_id, 'writer',
        'assigned unit ' + u.unit_id + ' has no artifact at ' + (u.path ?? '<no path field>')));
    }
    if (secondary.has(u.unit_id) && (isCustom || fams.length > 0)) {
      errors.push(err('SECONDARY_AND_COMPOSITION', u.unit_id, 'planner',
        'explicit secondary assignment and composition both claim ' + u.unit_id));
    }
    if (isCustom && fams.length > 0) {
      errors.push(err('CUSTOM_AND_FAMILY', u.unit_id, 'composer',
        fams.length === 1
          ? 'custom composition and family ' + fams[0] + ' both claim ' + u.unit_id
          : 'custom composition and families ' + fams.join(' ') + ' both claim ' + u.unit_id));
      continue;
    }
    if (fams.length > 1) {
      errors.push(err('PAGE_IN_TWO_FAMILIES', u.unit_id, 'composer',
        u.unit_id + ' appears in pages[] of families ' + fams.join(' ')));
      continue;
    }
    if (isCustom || fams.length === 1 || secondary.has(u.unit_id) || isStatus) continue;
    if (artifact) {
      errors.push(err('UNASSIGNED_PAGE', u.unit_id, 'planner',
        'written page ' + u.unit_id + ' has no custom composition, family pages[] listing or secondary assignment'));
    } else {
      errors.push(err('UNIT_NO_ARTIFACT_NO_ASSIGNMENT', u.unit_id, 'writer',
        'no artifact at ' + (u.path ?? '<no path field>') + ' and no composition or secondary assignment covers ' + u.unit_id));
    }
  }

  if (errors.length > 0) {
    errors.sort((a, b) => a.unit.localeCompare(b.unit) || a.error.localeCompare(b.error));
    return { ok: false, errors };
  }

  // secondary emits only census units with no composition claim, and status
  // only census units no family/custom/secondary claim covers, so the four
  // output sets partition every assigned unit into exactly one bucket.
  const claimed = new Set<string>([...customSlugs, ...familyOf.keys()]);
  const statusClaimed = new Set<string>([...claimed, ...secondary]);
  return {
    ok: true,
    families: Object.fromEntries(templates.map((t) => [t.key, [...t.pages].sort()])),
    custom: [...customSlugs].sort(),
    secondary: [...secondary].filter((id) => census.has(id) && !claimed.has(id)).sort(),
    status: [...statusUnits].filter((id) => !statusClaimed.has(id)).sort(),
  };
};

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const loadJsonDir = (dir: string): { file: string; data: Record<string, unknown> }[] => {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((f) => ({ file: f, data: JSON.parse(readFileSync(join(dir, f), 'utf8')) as Record<string, unknown> }));
};

// custom/<slug>.json claims unit <slug>; the slug field wins when the file
// carries one, else the filename basename. Each templates/<stem>.json is its
// own family keyed by the file stem; templateType survives only as a label
// (dev-build-emdash still imports it for its own type buckets). Its load
// rule stays: the field wins, else the basename, lowercased.
export const loadCompositions = (dir: string): { custom: CustomComposition[]; templates: TemplateComposition[] } => ({
  custom: loadJsonDir(join(dir, 'custom')).map(({ file, data }) => ({
    slug: typeof data.slug === 'string' && data.slug !== '' ? data.slug : basename(file, '.json'),
  })),
  templates: loadJsonDir(join(dir, 'templates')).map(({ file, data }) => ({
    key: basename(file, '.json'),
    templateType: (typeof data.templateType === 'string' && data.templateType !== ''
      ? data.templateType
      : basename(file, '.json')).toLowerCase(),
    pages: Array.isArray(data.pages) ? data.pages.map((p) => String(p)) : [],
  })),
});

export const loadWriterManifest = (file: string): WriterManifest => {
  const data = yaml.load(readFileSync(file, 'utf8'));
  const rec = isRecord(data) ? data : {};
  const rawUnits = Array.isArray(rec.units) ? rec.units : [];
  const units = rawUnits.map((entry): WriterUnit => {
    const u = isRecord(entry) ? entry : {};
    if (typeof u.unit_id !== 'string' || u.unit_id === '') {
      throw new Error('family-membership: writer manifest unit missing unit_id: ' + JSON.stringify(entry));
    }
    return {
      unit_id: u.unit_id,
      unit_type: typeof u.unit_type === 'string' ? u.unit_type : '',
      path: typeof u.path === 'string' && u.path !== '' ? u.path : null,
      route: typeof u.route === 'string' && u.route !== '' ? u.route : null,
      status: typeof u.status === 'string' ? u.status : null,
      page_type: typeof u.page_type === 'string' ? u.page_type : undefined,
      generated: u.generated === undefined || u.generated === null ? undefined : String(u.generated),
    };
  });
  return { dir: dirname(resolve(file)), units };
};

// Census file stem -> the route segment offerRoutes emits for it. The base
// page owns routes[0]; every other page is found by its segment, so a new
// census file names its route instead of taking an array slot.
const CENSUS_ROUTE_SEGMENT = new Map<string, string>([
  ['landing-page', ''],
  ['disclaimer', '/disclaimer'],
  ['privacy-policy', '/privacy'],
]);

// Census mode: the landing copy folder is the writer census. dir stays the
// census dir so unit paths resolve against it; page_type and generated stay
// undefined, and the census legal pages are the SECONDARY list.
export const loadCensus = (dir: string, offerSlug: string): { manifest: WriterManifest; secondaryUnitIds: string[] } => {
  const census = readLandingCensus(dir);
  const offer = offerRoutes(offerSlug, []);
  const emitted = [...offer.routes, ...offer.optional_routes];
  const units = [census.basePage, ...census.legalPages.map((p) => p.file)].map((file): WriterUnit => {
    const unitId = basename(file, '.md');
    const segment = CENSUS_ROUTE_SEGMENT.get(unitId);
    if (segment === undefined) {
      throw new Error('family-membership: landing census file ' + file + ' has no offer route in offerRoutes');
    }
    const route = segment === '' ? offer.routes[0] : emitted.find((r) => r.endsWith(segment));
    if (route === undefined) {
      throw new Error('family-membership: offerRoutes emits no route ending ' + segment + ' for census file ' + file);
    }
    return { unit_id: unitId, unit_type: 'page', path: file, route, status: null };
  });
  return { manifest: { dir, units }, secondaryUnitIds: census.legalPages.map((p) => basename(p.file, '.md')) };
};

export const loadSecondary = (file: string): string[] =>
  readFileSync(file, 'utf8')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '' && !line.startsWith('#'));

const WRITER_FLAGS = ['--compositions', '--writer-manifest', '--secondary'];
const CENSUS_FLAGS = ['--compositions', '--landing-census', '--offer-slug'];

const usage = (): void => {
  process.stderr.write(
    'usage: family-membership.ts check --compositions <dir> (--writer-manifest <file> --secondary <file>'
    + ' | --landing-census <dir> --offer-slug <slug>)\n',
  );
  process.exit(2);
};

const required = (flags: Map<string, string>, key: string): string => {
  const v = flags.get(key);
  if (v === undefined) {
    usage();
    throw new Error('unreachable: usage() exits');
  }
  return v;
};

// Builds the stem gate from the manifest's non-null wireframe_path values.
// Every declared path must have the <root>/wireframes/<name>.md form, all
// roots must agree, and the one root must hold a readable wireframe set;
// violations become manifestErrors and leave stemGate null so the resolve
// still runs without stem checks and the errors print in the same sorted
// array.
const stemGateOf = (file: string): { stemGate: StemGate | null; manifestErrors: AssignmentError[] } => {
  const data = yaml.load(readFileSync(file, 'utf8'));
  const rec = isRecord(data) ? data : {};
  const rawUnits = Array.isArray(rec.units) ? rec.units : [];
  const manifestUnits: PlannerUnitRef[] = [];
  const manifestErrors: AssignmentError[] = [];
  const roots: { unit: string; raw: string; resolved: string }[] = [];
  for (const entry of rawUnits) {
    const u = isRecord(entry) ? entry : {};
    const unit: string = typeof u.unit_id === 'string' && u.unit_id !== '' ? u.unit_id : '<unnamed unit>';
    const path: string = typeof u.path === 'string' ? u.path : '';
    manifestUnits.push({ unit_id: unit, path });
    const p = u.wireframe_path;
    if (p === null || p === undefined) continue;
    if (typeof p !== 'string' || !/\/wireframes\/[^/]+\.md$/.test(p)) {
      manifestErrors.push(err('WIREFRAME_PATH_INVALID', unit, 'planner',
        'unit ' + unit + ' wireframe_path ' + inspect(p) + ' is not of the form <root>/wireframes/<name>.md'));
      continue;
    }
    const root: string = dirname(dirname(p));
    roots.push({ unit, raw: p, resolved: resolve(resolveRepoPathField(root)) });
  }
  const distinctRoots = [...new Set(roots.map((r) => r.resolved))];
  if (distinctRoots.length > 1) {
    manifestErrors.push(err('WIREFRAME_ROOTS_DISAGREE', 'manifest.yaml', 'planner',
      'manifest wireframe_path values resolve to two roots ' + distinctRoots.slice(0, 2).join(' and ')));
    return { stemGate: null, manifestErrors };
  }
  if (manifestErrors.length > 0 || roots.length === 0) return { stemGate: null, manifestErrors };
  const root: string = roots[0]!.resolved;
  try {
    const set: Wireframes = readWireframes(root);
    if (set.stems.size === 0) {
      throw new WireframeError('LAYOUT_INVALID', join(root, 'wireframes'), 'no stem markdown files');
    }
    return { stemGate: { set, manifestUnits }, manifestErrors };
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    for (const r of roots) {
      manifestErrors.push(err('WIREFRAME_PATH_INVALID', r.unit, 'planner',
        'unit ' + r.unit + ' wireframe_path ' + r.raw + ' names a root holding no readable wireframe set: ' + message));
    }
    return { stemGate: null, manifestErrors };
  }
};

const check = (args: string[]): void => {
  const flags = new Map<string, string>();
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === undefined || !a.startsWith('--') || i + 1 >= args.length || flags.has(a)) usage();
    flags.set(a, args[i + 1] as string);
    i++;
  }
  const censusMode = flags.has('--landing-census');
  const expected = [...(censusMode ? CENSUS_FLAGS : WRITER_FLAGS)].sort().join(' ');
  if ([...flags.keys()].sort().join(' ') !== expected) usage();
  const compositionsDir = required(flags, '--compositions');
  const compositions = loadCompositions(compositionsDir);
  const census = censusMode ? loadCensus(required(flags, '--landing-census'), required(flags, '--offer-slug')) : null;
  const gate = !censusMode && existsSync(join(compositionsDir, 'manifest.yaml'))
    ? stemGateOf(join(compositionsDir, 'manifest.yaml'))
    : null;
  const result = resolveFamilies(
    census === null
      ? {
        compositions,
        writerManifest: loadWriterManifest(required(flags, '--writer-manifest')),
        secondaryUnitIds: loadSecondary(required(flags, '--secondary')),
        stemGate: gate?.stemGate ?? undefined,
        manifestErrors: gate !== null && gate.manifestErrors.length > 0 ? gate.manifestErrors : undefined,
      }
      : { compositions, writerManifest: census.manifest, secondaryUnitIds: census.secondaryUnitIds },
  );
  if (result.ok === false) {
    process.stdout.write(JSON.stringify(result.errors, null, 2) + '\n');
    process.exit(1);
  }
  process.stdout.write(JSON.stringify(
    { families: result.families, custom: result.custom, secondary: result.secondary, status: result.status },
    null,
    2,
  ) + '\n');
};

const main = (): void => {
  const [sub, ...rest] = process.argv.slice(2);
  try {
    if (sub === 'check') check(rest);
    else usage();
  } catch (e) {
    process.stderr.write((e instanceof Error ? e.message : String(e)) + '\n');
    process.exit(1);
  }
};

if (import.meta.main) main();
