#!/usr/bin/env bun
/**
 * build-entry.ts — the one framework build command (leaf
 * page-data-build-entry). Every framework build phase and gate of the
 * website lane invokes this script and nothing else.
 *
 * Usage:
 *   bun build-entry.ts --project <project-root>
 *     --writer-content <writer-deliverables-dir>
 *     --compositions <composition-maps-dir>
 *     [--spec-root <spec-dir>] [--component-map <path>] [--meta-lookup <path>]
 *     [--analytics <path>] [--forms <path>] [--embed <note.json>]...
 *     [--design-system <dir-or-design-system.md>] [--offer-slug <slug>]
 *
 * Strict chain, each step aborting the whole entry non-zero on failure:
 *
 *   1. Media publish: site-media-publisher.ts publish copies derivative
 *      bytes into public/media/ and rewrites identities in src/data/, after
 *      refusing a stale committed map (SITE_MEDIA_MAP_STALE). Skipped only
 *      when --offer-slug is bound (the offer lane owns its own media flow).
 *      --spec-root defaults to the nearest ancestor of --project holding a
 *      .spec directory; the site media map is
 *      <project>/public/site-media-map.json.
 *   2. Derivation: derive-page-data.ts rewrites every resolved unit's page
 *      data from the writer census and compositions, sweeping removed
 *      units' files. Skipped only when --offer-slug is bound. Derivation
 *      failure stops the entry before any build runs.
 *   3. CSP compile: _shared/libraries/csp/scripts/write-policy.ts owns the
 *      marked region of public/_headers. --analytics/--forms/--embed pass
 *      through only when bound.
 *   4. Build: `npm run build` with cwd <project>. Non-zero exits the entry
 *      non-zero with the build output attached.
 *
 * No state files, no caching, no skip detection beyond what publish and
 * extraction already implement: the entry is a chain, not a planner. Every
 * build pays publish recompute and full derivation because writer pages,
 * compositions and media assignments are the source of truth and nothing
 * writes page data after derivation any more.
 */
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const PUBLISHER: string = join(import.meta.dir, 'site-media-publisher.ts');
const DERIVE: string = join(import.meta.dir, 'derive-page-data.ts');
const WRITE_POLICY: string = resolve(import.meta.dir, '../../_shared/libraries/csp/scripts/write-policy.ts');

function halt(code: string, detail: string): never {
  console.error(`HALT: ${code}: ${detail}`);
  process.exit(1);
}

interface CliArgs {
  project: string;
  writerContent?: string;
  compositions?: string;
  specRoot?: string;
  componentMap?: string;
  metaLookup?: string;
  analytics?: string;
  forms?: string;
  embeds: string[];
  designSystem?: string;
  offerSlug?: string;
}

function parseArgs(argv: string[]): CliArgs {
  const singles: Record<string, string> = {};
  const embeds: string[] = [];
  for (let i = 0; i < argv.length; i += 1) {
    const key = argv[i];
    if (!key.startsWith('--')) halt('INVALID_INPUT', `expected --flag, got "${key}"`);
    const value = argv[i + 1];
    if (value === undefined || value.startsWith('--')) {
      halt('INVALID_INPUT', `expected --flag value pairs, got "${argv.slice(i).join(' ')}"`);
    }
    if (key === '--embed') {
      embeds.push(value);
    } else {
      singles[key.slice(2)] = value;
    }
    i += 1;
  }
  if (!singles.project) halt('INVALID_INPUT', 'missing required --project');
  return {
    project: singles.project,
    writerContent: singles['writer-content'],
    compositions: singles.compositions,
    specRoot: singles['spec-root'],
    componentMap: singles['component-map'],
    metaLookup: singles['meta-lookup'],
    analytics: singles.analytics,
    forms: singles.forms,
    embeds,
    designSystem: singles['design-system'],
    offerSlug: singles['offer-slug'],
  };
}

function findSpecRoot(project: string): string | undefined {
  let dir: string = resolve(project);
  for (;;) {
    if (existsSync(join(dir, '.spec'))) return join(dir, '.spec');
    const parent: string = resolve(dir, '..');
    if (parent === dir) return undefined;
    dir = parent;
  }
}

interface Step {
  name: string;
  args: string[];
  cwd: string;
}

function runStep(step: Step): void {
  const proc = spawnSync('bun', step.args, {
    cwd: step.cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: 600000,
  });
  if (proc.stdout !== undefined && proc.stdout !== null && proc.stdout !== '') process.stdout.write(proc.stdout);
  if (proc.stderr !== undefined && proc.stderr !== null && proc.stderr !== '') process.stderr.write(proc.stderr);
  if (proc.status !== 0) {
    console.error(`BUILD_ENTRY_FAILED step=${step.name} exit=${proc.status ?? 'signal'}`);
    process.exit(1);
  }
  console.log(`BUILD_ENTRY_STEP_OK ${step.name}`);
}

function main(): void {
  const args = parseArgs(process.argv.slice(2));
  if (!existsSync(args.project)) halt('INVALID_INPUT', `project root not found: ${args.project}`);
  const offerLane: boolean = args.offerSlug !== undefined;

  if (!offerLane) {
    for (const [flag, value] of [['--writer-content', args.writerContent], ['--compositions', args.compositions]] as const) {
      if (value === undefined) halt('INVALID_INPUT', `missing required ${flag} (website-lane build)`);
    }
  }

  // 1. Media publish. The offer lane binds its own publish inside its
  // reservation flow, so the entry skips it there.
  if (!offerLane) {
    const specRoot: string | undefined = args.specRoot ?? findSpecRoot(args.project);
    if (specRoot === undefined) {
      halt('INVALID_INPUT', `no --spec-root given and no ancestor of ${args.project} holds a .spec directory`);
    }
    const publishArgs: string[] = [
      PUBLISHER, 'publish',
      '--project-path', args.project,
      '--spec-root', specRoot,
    ];
    if (args.compositions !== undefined) publishArgs.push('--compositions', args.compositions);
    if (args.designSystem !== undefined) publishArgs.push('--design-system', args.designSystem);
    runStep({ name: 'media-publish', args: publishArgs, cwd: args.project });
  }

  // 2. Derivation: page data rewrites from source inputs, then the sweep
  // removes what no unit writes any more.
  if (!offerLane) {
    const deriveArgs: string[] = [
      DERIVE,
      '--project', args.project,
      '--writer-content', args.writerContent!,
      '--compositions', args.compositions!,
    ];
    if (args.componentMap !== undefined) deriveArgs.push('--component-map', args.componentMap);
    if (args.metaLookup !== undefined) deriveArgs.push('--meta-lookup', args.metaLookup);
    runStep({ name: 'page-data-derivation', args: deriveArgs, cwd: args.project });
  }

  // 3. CSP compile: owns the marked region of public/_headers before the
  // build copies public/ into dist.
  const cspArgs: string[] = [WRITE_POLICY, '--project', args.project];
  if (args.analytics !== undefined) cspArgs.push('--analytics', args.analytics);
  if (args.forms !== undefined) cspArgs.push('--forms', args.forms);
  for (const embed of args.embeds) cspArgs.push('--embed', embed);
  runStep({ name: 'csp-compile', args: cspArgs, cwd: args.project });

  // 4. The project's own build. `npm run build` stays plain astro build on
  // the site; the framework never replaces the package script.
  const build = spawnSync('npm', ['run', 'build'], {
    cwd: args.project,
    encoding: 'utf8',
    timeout: 600000,
  });
  if (build.stdout !== undefined && build.stdout !== null && build.stdout !== '') process.stdout.write(build.stdout);
  if (build.stderr !== undefined && build.stderr !== null && build.stderr !== '') process.stderr.write(build.stderr);
  if (build.status !== 0) {
    console.error(`BUILD_ENTRY_FAILED step=astro-build exit=${build.status ?? 'signal'}`);
    process.exit(1);
  }
  console.log('BUILD_ENTRY_STEP_OK astro-build');
  console.log('BUILD_ENTRY_OK');
}

if (import.meta.main) main();
