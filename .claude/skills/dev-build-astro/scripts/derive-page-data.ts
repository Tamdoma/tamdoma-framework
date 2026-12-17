#!/usr/bin/env bun
/**
 * derive-page-data.ts — the derivation runner (leaf page-data-build-entry).
 *
 * Owns the whole page-data derivation for one website project: resolves
 * family membership from the writer census and compositions, runs
 * extract-template-family.ts once per resolved unit set (one per template
 * family, one per custom page, one for the secondary set, one for the
 * status set), and then sweeps stale derivation-owned files out of
 * <project>/src/data. prep/derive-page-data.md and the build entry both
 * invoke this script, so prep-time and build-time derivation are the same
 * code path.
 *
 * Usage:
 *   bun derive-page-data.ts --project <project-root>
 *     --writer-content <writer-deliverables-dir>
 *     --compositions <composition-maps-dir>
 *     [--component-map <path>]
 *     [--meta-mapping <path>]
 *     [--page-plan <path>]
 *     [--site-media-map <path>]
 *   bun derive-page-data.ts --check --writer-content <dir>
 *     --compositions <dir> [the same optional inputs]
 *
 * --check derives every set the same way, names every failing one and
 * writes nothing; it needs no project.
 *
 * The assignment manifest is
 * <compositions>/assignment-manifest.json when present, the site media map
 * is <project>/public/site-media-map.json (extract-template-family halts
 * when a composition run needs it and it is absent). Status units with no
 * --meta-mapping bound halt INVALID_INPUT; a write-content writer manifest
 * with no --meta-mapping bound halts META_MAPPING_REQUIRED.
 *
 * Sweep: after every set's extraction exits 0, delete every file under
 * <project>/src/data carrying top-level "derived": true whose path no unit
 * of this run wrote. Files under a shared/ segment or beneath a path
 * segment beginning with "_" are never touched; directories are never
 * deleted. A failed extraction aborts before the sweep: a partial
 * derivation never deletes.
 *
 * Exit 0 prints one DERIVE_PAGE_DATA summary; exit 1 names the failing
 * set with the extraction output attached.
 */
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { spawnSync } from 'node:child_process';
import yaml from 'js-yaml';

const EXTRACT: string = join(import.meta.dir, 'extract-template-family.ts');
const MEMBERSHIP: string = resolve(import.meta.dir, '../../_shared/scripts/family-membership.ts');

function halt(code: string, detail: string): never {
  console.error(`HALT: ${code}: ${detail}`);
  process.exit(1);
}

interface CliArgs {
  check: boolean;
  project: string;
  writerContent: string;
  compositions: string;
  componentMap?: string;
  metaMapping?: string;
  siteMediaMap?: string;
  pagePlan?: string;
}

function parseArgs(argv: string[]): CliArgs {
  const args: Record<string, string> = {};
  let check = false;
  for (let i = 0; i < argv.length; i += 1) {
    const key = argv[i];
    if (!key.startsWith('--')) halt('INVALID_INPUT', `expected --flag, got "${key}"`);
    if (key === '--check') {
      check = true;
      continue;
    }
    const value = argv[i + 1];
    if (value === undefined || value.startsWith('--')) {
      halt('INVALID_INPUT', `expected --flag value pairs, got "${argv.slice(i).join(' ')}"`);
    }
    args[key.slice(2)] = value;
    i += 1;
  }
  for (const required of [...(check ? [] : ['project']), 'writer-content', 'compositions']) {
    if (!args[required]) halt('INVALID_INPUT', `missing required --${required}`);
  }
  return {
    check,
    project: args.project ?? '',
    writerContent: args['writer-content']!,
    compositions: args.compositions!,
    componentMap: args['component-map'],
    metaMapping: args['meta-mapping'],
    siteMediaMap: args['site-media-map'],
    pagePlan: args['page-plan'],
  };
}

interface Membership {
  families: Record<string, string[]>;
  custom: string[];
  secondary: string[];
  status: string[];
}

interface Invocation {
  label: string;
  family: string;
  members: string[];
  composition?: string;
  kind?: 'secondary' | 'status';
}

function runExtract(invocation: Invocation, membersFile: string, shared: {
  check: boolean;
  writerManifest: string;
  writer: string;
  out: string;
  siteMediaMap?: string;
  componentMap?: string;
  assignmentManifest?: string;
  metaMapping?: string;
  pagePlan?: string;
}): { ok: boolean; output: string } {
  const args: string[] = [
    EXTRACT,
    '--family', invocation.family,
    '--members', membersFile,
    '--writer-manifest', shared.writerManifest,
    '--writer', shared.writer,
    ...(shared.check ? ['--check'] : ['--out', shared.out]),
  ];
  if (invocation.composition !== undefined) args.push('--composition', invocation.composition);
  if (invocation.kind !== undefined) args.push('--kind', invocation.kind);
  if (invocation.kind === undefined) {
    if (shared.siteMediaMap !== undefined) args.push('--site-media-map', shared.siteMediaMap);
    if (shared.componentMap !== undefined) args.push('--component-map', shared.componentMap);
  }
  if (shared.assignmentManifest !== undefined && invocation.composition !== undefined) {
    args.push('--assignment-manifest', shared.assignmentManifest);
  }
  if (shared.metaMapping !== undefined) args.push('--meta-mapping', shared.metaMapping);
  if (shared.pagePlan !== undefined) args.push('--page-plan', shared.pagePlan);
  const proc = spawnSync('bun', args, { encoding: 'utf8', timeout: 120000 });
  const output: string = (proc.stdout ?? '') + (proc.stderr ?? '');
  return { ok: proc.status === 0, output };
}

// Written path of one member of one invocation, relative to src/data.
function writtenRel(invocation: Invocation, member: string): string {
  return `${invocation.family}/${member}.json`;
}

function isDerivationOwned(file: string): boolean {
  try {
    const parsed: unknown = JSON.parse(readFileSync(file, 'utf8'));
    return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)
      && (parsed as Record<string, unknown>).derived === true;
  } catch {
    return false;
  }
}

function sweep(dataRoot: string, written: Set<string>): string[] {
  const deleted: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const abs: string = join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(abs);
        continue;
      }
      if (!entry.name.endsWith('.json')) continue;
      const rel: string = relative(dataRoot, abs).split(sep).join('/');
      const segments: string[] = rel.split('/');
      if (segments.includes('shared') || segments.some((s) => s.startsWith('_'))) continue;
      if (!isDerivationOwned(abs)) continue;
      if (written.has(rel)) continue;
      unlinkSync(abs);
      deleted.push(rel);
    }
  };
  if (existsSync(dataRoot)) walk(dataRoot);
  return deleted.sort();
}

function main(): void {
  const args = parseArgs(process.argv.slice(2));
  const writerManifest: string = join(args.writerContent, 'manifest.yaml');
  if (!existsSync(writerManifest)) halt('INVALID_INPUT', `writer manifest not found: ${writerManifest}`);
  // A write-content census cannot derive without the SEO plan (leaf
  // h1-from-seo-plan D7): the writer `#` line is not a fallback the
  // write-content lane may silently keep.
  const manifestTop = yaml.load(readFileSync(writerManifest, 'utf8'));
  if (typeof manifestTop === 'object' && manifestTop !== null && !Array.isArray(manifestTop)
    && (manifestTop as Record<string, unknown>).skill === 'write-content'
    && args.metaMapping === undefined) {
    halt('META_MAPPING_REQUIRED', `${resolve(writerManifest)} is a write-content manifest; pass --meta-mapping`);
  }
  const staging: string = mkdtempSync(join(tmpdir(), 'derive-members-'));
  // membership.ts reads the secondary list file unconditionally; an absent
  // one means an empty set, never a write into the compositions input dir.
  const compositionSecondary: string = join(args.compositions, '_secondary-units.txt');
  const secondaryFile: string = existsSync(compositionSecondary)
    ? compositionSecondary
    : join(staging, '_secondary-units.txt');
  if (!existsSync(compositionSecondary)) writeFileSync(secondaryFile, '');

  const membership = spawnSync('bun', [
    MEMBERSHIP, 'check',
    '--compositions', args.compositions,
    '--writer-manifest', writerManifest,
    '--secondary', secondaryFile,
  ], { encoding: 'utf8', timeout: 60000 });
  if (membership.status !== 0) {
    process.stderr.write('DERIVE_MEMBERSHIP_FAILED\n' + (membership.stdout ?? '') + (membership.stderr ?? ''));
    process.exit(1);
  }
  const sets = JSON.parse(membership.stdout) as Membership;

  const componentMap: string | undefined = args.componentMap;
  const metaMapping: string | undefined = args.metaMapping;
  if (sets.status.length > 0 && metaMapping === undefined) {
    halt('INVALID_INPUT', `status units ${sets.status.join(', ')} require the meta mapping; pass --meta-mapping`);
  }

  const invocations: Invocation[] = [];
  for (const [stem, members] of Object.entries(sets.families)) {
    if (members.length === 0) continue;
    invocations.push({
      label: `family ${stem}`,
      family: stem,
      members,
      composition: join(args.compositions, 'templates', `${stem}.json`),
    });
  }
  for (const slug of sets.custom) {
    invocations.push({
      label: `custom ${slug}`,
      family: 'pages',
      members: [slug],
      composition: join(args.compositions, 'custom', `${slug}.json`),
    });
  }
  if (sets.secondary.length > 0) {
    invocations.push({ label: 'secondary', family: 'pages', members: sets.secondary, kind: 'secondary' });
  }
  if (sets.status.length > 0) {
    invocations.push({ label: 'status', family: 'pages', members: sets.status, kind: 'status' });
  }

  const siteMediaMap: string = args.siteMediaMap ?? join(args.project, 'public', 'site-media-map.json');
  const assignmentManifest: string = join(args.compositions, 'assignment-manifest.json');
  const shared = {
    check: args.check,
    writerManifest,
    writer: args.writerContent,
    out: args.project,
    siteMediaMap: existsSync(siteMediaMap) ? siteMediaMap : undefined,
    componentMap,
    assignmentManifest: existsSync(assignmentManifest) ? assignmentManifest : undefined,
    metaMapping,
    pagePlan: args.pagePlan,
  };

  try {
    const written = new Set<string>();
    const counts: string[] = [];
    for (const invocation of invocations) {
      const membersFile: string = join(staging, `${invocation.label.replace(/\s+/g, '-')}.json`);
      writeFileSync(membersFile, JSON.stringify(invocation.members));
      const result = runExtract(invocation, membersFile, shared);
      if (!result.ok) {
        process.stderr.write(`DERIVE_FAILED ${invocation.label}\n${result.output}`);
        process.exitCode = 1;
        if (args.check) continue;
        return;
      }
      for (const member of invocation.members) written.add(writtenRel(invocation, member));
      counts.push(`${invocation.label}=${invocation.members.length}`);
    }
    if (process.exitCode === 1) return;
    if (args.check) {
      console.log(`DERIVE_CHECKED ${counts.join(', ')}`);
      return;
    }
    const deleted: string[] = sweep(join(args.project, 'src', 'data'), written);
    for (const rel of deleted) console.log(`DERIVE_SWEPT ${rel}`);
    console.log('DERIVE_PAGE_DATA');
    console.log(`sets: ${counts.length > 0 ? counts.join(', ') : 'none'}`);
    console.log(`swept: ${deleted.length}`);
  } finally {
    rmSync(staging, { recursive: true, force: true });
  }
}

if (import.meta.main) main();
