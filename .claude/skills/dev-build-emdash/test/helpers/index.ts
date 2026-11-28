import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { cp, mkdtemp } from 'node:fs/promises';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(new URL(import.meta.url)));
const TEST_DIR = path.resolve(HERE, '..');

function assertOutsideGitRepo(dest: string): void {
  let cur: string = dest;
  while (true) {
    if (existsSync(path.join(cur, '.git'))) {
      throw new Error('copyFixture: scratch dir inside git repo: ' + dest);
    }
    const parent: string = path.dirname(cur);
    if (parent === cur) {
      break;
    }
    cur = parent;
  }
}

export async function copyFixture(name: string, scratchRoot: string): Promise<string> {
  const source: string = path.join(TEST_DIR, name);
  if (!existsSync(source)) {
    throw new Error('copyFixture: unknown fixture ' + name);
  }
  const prefix: string = path.join(scratchRoot, name + '-');
  const root: string = await mkdtemp(prefix);
  const dest: string = path.join(root, name);
  await cp(source, dest, {recursive: true});
  assertOutsideGitRepo(dest);
  return dest;
}

/**
 * Insert application/ld+json blocks into a scratch static build before
 * write-profile runs. Keys are project-relative paths under dist/ (the
 * approved static output); each block's innerHTML is emitted as its own
 * script element ahead of </head>, in list order.
 */
export function stampJsonLd(projectDir: string, blocks: Readonly<Record<string, string[]>>): void {
  for (const [rel, entries] of Object.entries(blocks)) {
    const file: string = path.join(projectDir, 'dist', ...rel.split('/'));
    const html: string = readFileSync(file, 'utf8');
    const scripts: string = entries.map((block: string): string => '<script type="application/ld+json">' + block + '</script>').join('');
    if (!html.includes('</head>')) throw new Error('stampJsonLd: no </head> in ' + rel);
    writeFileSync(file, html.replace('</head>', scripts + '</head>'));
  }
}

/**
 * Append one service-location member to a fixture-root-routes copy: the
 * template composition's pages[] gains the unit id and .page-map.json gains
 * the route row bound to [...service_location].astro, sharing the bed-bugs
 * data file. Used by the bucket-naming and convert-fit slug findings tests.
 */
export function addServiceLocationRoute(projectDir: string, input: { route: string; unitId: string }): void {
  const mapsDir: string = path.join(projectDir, 'inputs', 'composition-maps');
  const templatePath: string = path.join(mapsDir, 'templates', 'service-location.json');
  const template: { pages?: string[] } = JSON.parse(readFileSync(templatePath, 'utf8')) as { pages?: string[] };
  (template.pages as string[]).push(input.unitId);
  writeFileSync(templatePath, JSON.stringify(template, null, 2) + '\n');
  const mapPath: string = path.join(projectDir, '.page-map.json');
  const pageMap: Array<Record<string, unknown>> = JSON.parse(readFileSync(mapPath, 'utf8')) as Array<Record<string, unknown>>;
  pageMap.push({
    route: input.route,
    unit_id: input.unitId,
    data_file: 'src/data/service_locations/bed-bugs-town.json',
    template: 'src/layouts/BaseLayout.astro',
    sources: ['src/data/service_locations/bed-bugs-town.json', 'src/layouts/BaseLayout.astro', 'src/pages/[...service_location].astro'],
  });
  writeFileSync(mapPath, JSON.stringify(pageMap, null, 2) + '\n');
}

/**
 * Point every service-location member of a fixture-root-routes copy at one
 * route parent: .page-map.json rows whose unit id the service-location
 * template composition lists move under `parent` with their unit id as the
 * slug. Used by the single-bucket convert-fit slug findings tests.
 */
export function rewriteServiceLocationRoutes(projectDir: string, parent: string): void {
  const templatePath: string = path.join(projectDir, 'inputs', 'composition-maps', 'templates', 'service-location.json');
  const template: { pages?: string[] } = JSON.parse(readFileSync(templatePath, 'utf8')) as { pages?: string[] };
  const unitIds: Set<string> = new Set(template.pages as string[]);
  const mapPath: string = path.join(projectDir, '.page-map.json');
  const pageMap: Array<Record<string, unknown>> = JSON.parse(readFileSync(mapPath, 'utf8')) as Array<Record<string, unknown>>;
  for (const row of pageMap) {
    if (!unitIds.has(row.unit_id as string)) continue;
    row.route = '/' + parent + '/' + (row.unit_id as string);
  }
  writeFileSync(mapPath, JSON.stringify(pageMap, null, 2) + '\n');
}

/**
 * Overwrite the templateType the service-location template composition of a
 * fixture-root-routes copy declares, keeping its pages membership.
 */
export function setServiceLocationTemplateType(projectDir: string, templateType: string): void {
  const templatePath: string = path.join(projectDir, 'inputs', 'composition-maps', 'templates', 'service-location.json');
  const template: Record<string, unknown> = JSON.parse(readFileSync(templatePath, 'utf8')) as Record<string, unknown>;
  template.templateType = templateType;
  writeFileSync(templatePath, JSON.stringify(template, null, 2) + '\n');
}

export function freePort(): Promise<number> {
  return new Promise<number>((resolve, reject) => {
    const probe = net.createServer();
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const address = probe.address();
      if (address === null || typeof address === 'string') {
        probe.close(() => reject(new Error('freePort: listen(0) returned no port')));
        return;
      }
      const port: number = address.port;
      probe.close(() => resolve(port));
    });
  });
}
