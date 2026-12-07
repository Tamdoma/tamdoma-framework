#!/usr/bin/env bun
/**
 * build-entry.ts — the one framework build command (leaf
 * page-data-build-entry). Every framework build phase and gate of the
 * website lane invokes this script and nothing else.
 *
 * Usage:
 *   bun build-entry.ts --project <project-root>
 *     [--writer-content <writer-deliverables-dir>
 *     --compositions <composition-maps-dir>]
 *     [--spec-root <repo-root>] [--component-map <path>] [--meta-mapping <path>]
 *     [--page-plan <path>]
 *     [--bundle-root <dir>] [--map-path <file>]
 *     [--analytics <path>] [--forms <path>]
 *     [--design-system <dir-or-design-system.md>] [--offer-slug <slug>]
 *
 * Embed notes carry no flag: they are discovered as
 * <project>/csp-embed-<provider>.json by the CSP compile.
 * The removed --embed flag halts INVALID_INPUT at parse time.
 *
 * Strict chain, each step aborting the whole entry non-zero on failure:
 *
 *   1. Media publish: the publisher's map command refreshes the committed
 *      site media map from the producer inputs, then publish copies
 *      derivative bytes into public/media/ and rewrites identities in
 *      src/data/. Skipped only when --offer-slug is bound (the offer lane
 *      owns its own media flow). --spec-root is the repository root (the
 *      directory containing .spec) and defaults to the nearest ancestor
 *      of --project holding a .spec directory, falling back to the project
 *      root itself when none exists (an absent pool plans and publishes
 *      nothing). --bundle-root/--map-path/--design-system forward to both
 *      media invocations exactly as bound.
 *   2. Derivation: derive-page-data.ts rewrites every resolved unit's page
 *      data from the writer census and compositions, sweeping removed
 *      units' files. Runs only on the website lane (both --writer-content
 *      and --compositions bound); the legacy lane (neither bound) skips it,
 *      exactly one bound halts INVALID_INPUT, and --offer-slug skips it as
 *      before. A bound --map-path forwards as --site-media-map so derivation
 *      reads the configured destination. Derivation failure stops the entry
 *      before any build runs.
 *   3. CSP compile: _shared/libraries/csp/scripts/write-policy.ts owns the
 *      marked region of public/_headers. --analytics/--forms pass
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
  metaMapping?: string;
  pagePlan?: string;
  bundleRoot?: string;
  mapPath?: string;
  analytics?: string;
  forms?: string;
  designSystem?: string;
  offerSlug?: string;
}

function parseArgs(argv: string[]): CliArgs {
  const singles: Record<string, string> = {};
  for (let i = 0; i < argv.length; i += 1) {
    const key = argv[i];
    if (!key.startsWith('--')) halt('INVALID_INPUT', `expected --flag, got "${key}"`);
    if (key === '--embed') {
      halt('INVALID_INPUT', 'removed flag --embed (embed notes are discovered as <project>/csp-embed-<provider>.json)');
    }
    const value = argv[i + 1];
    if (value === undefined || value.startsWith('--')) {
      halt('INVALID_INPUT', `expected --flag value pairs, got "${argv.slice(i).join(' ')}"`);
    }
    singles[key.slice(2)] = value;
    i += 1;
  }
  if (!singles.project) halt('INVALID_INPUT', 'missing required --project');
  return {
    project: singles.project,
    writerContent: singles['writer-content'],
    compositions: singles.compositions,
    specRoot: singles['spec-root'],
    componentMap: singles['component-map'],
    metaMapping: singles['meta-mapping'],
    pagePlan: singles['page-plan'],
    bundleRoot: singles['bundle-root'],
    mapPath: singles['map-path'],
    analytics: singles.analytics,
    forms: singles.forms,
    designSystem: singles['design-system'],
    offerSlug: singles['offer-slug'],
  };
}

// The publisher treats --spec-root as the repository root and resolves
// .spec/shared/... beneath it, so the default resolution hands over the
// directory holding .spec, never the .spec directory itself.
function findSpecRoot(project: string): string | undefined {
  let dir: string = resolve(project);
  for (;;) {
    if (existsSync(join(dir, '.spec'))) return dir;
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

  // K1 refusal: under a test run the whole entry refuses before any side
  // effect (verify-scoped-collapse). The entry's steps end in `astro build`;
  // nothing it spawns belongs inside a test run.
  if (process.env.TAMDOMA_REFUSE_BUILD_BOOT_BROWSER === '1') {
    console.error('BUILD_ENTRY_FAILED step=entry exit=refused (TAMDOMA_REFUSE_BUILD_BOOT_BROWSER)');
    process.exit(1);
  }

  // The website lane binds both derivation inputs, the legacy lane binds
  // neither; exactly one is a malformed invocation.
  const websiteLane: boolean = !offerLane && args.writerContent !== undefined && args.compositions !== undefined;
  if (!offerLane && !websiteLane
    && (args.writerContent !== undefined || args.compositions !== undefined)) {
    const missing: string = args.writerContent === undefined ? '--writer-content' : '--compositions';
    halt('INVALID_INPUT', `missing required ${missing} (website-lane build)`);
  }

  // 1. Media publish. The offer lane binds its own publish inside its
  // reservation flow, so the entry skips it there. The committed map is
  // refreshed from the same producer inputs immediately before publish so
  // a changed assignment reaches the build instead of dying on
  // SITE_MEDIA_MAP_STALE; derivation consumes what publish committed.
  if (!offerLane) {
    // An unresolved spec root means no pool exists; the project root still
    // satisfies the publisher's required flag and plans nothing.
    const specRoot: string = args.specRoot ?? findSpecRoot(args.project) ?? resolve(args.project);
    const mediaArgs = (command: 'map' | 'publish'): string[] => {
      const commandArgs: string[] = [
        PUBLISHER, command,
        '--project-path', args.project,
        '--spec-root', specRoot,
      ];
      if (args.compositions !== undefined) commandArgs.push('--compositions', args.compositions);
      if (args.bundleRoot !== undefined) commandArgs.push('--bundle-root', args.bundleRoot);
      if (args.mapPath !== undefined) commandArgs.push('--map-path', args.mapPath);
      if (args.designSystem !== undefined) commandArgs.push('--design-system', args.designSystem);
      return commandArgs;
    };
    runStep({ name: 'media-map', args: mediaArgs('map'), cwd: args.project });
    runStep({ name: 'media-publish', args: mediaArgs('publish'), cwd: args.project });
  }

  // 2. Derivation: page data rewrites from source inputs, then the sweep
  // removes what no unit writes any more. The legacy lane has no writer
  // census and skips it.
  if (websiteLane) {
    const deriveArgs: string[] = [
      DERIVE,
      '--project', args.project,
      '--writer-content', args.writerContent!,
      '--compositions', args.compositions!,
    ];
    if (args.componentMap !== undefined) deriveArgs.push('--component-map', args.componentMap);
    if (args.metaMapping !== undefined) deriveArgs.push('--meta-mapping', args.metaMapping);
    if (args.mapPath !== undefined) deriveArgs.push('--site-media-map', args.mapPath);
    // Resolve against the entry's invocation directory: the derivation spawns
    // with the Astro project as cwd, so a relative path would look for a
    // different file down the chain.
    if (args.pagePlan !== undefined) deriveArgs.push('--page-plan', resolve(args.pagePlan));
    runStep({ name: 'page-data-derivation', args: deriveArgs, cwd: args.project });
  } else if (!offerLane) {
    console.log('BUILD_ENTRY_STEP_SKIP page-data-derivation (legacy lane: no writer/composition inputs)');
  }

  // 3. CSP compile: owns the marked region of public/_headers before the
  // build copies public/ into dist.
  const cspArgs: string[] = [WRITE_POLICY, '--project', args.project];
  if (args.analytics !== undefined) cspArgs.push('--analytics', args.analytics);
  if (args.forms !== undefined) cspArgs.push('--forms', args.forms);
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
