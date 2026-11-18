import { expect, spyOn, test } from 'bun:test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import * as fs from 'node:fs';
import { extractDataFiles, type DataExtraction } from '../../skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor';
import { pairDataFilesToRoutes } from '../../skills/_shared/libraries/render-paragraph-coverage/scripts/lib/route-pairing';
import { RenderCoverageHalt, type HtmlPage } from '../../skills/_shared/libraries/render-paragraph-coverage/scripts/lib/types';

const HOME_DATA: string = '{"meta":{"title":"Home"},"sections":{}}';
const SINK_DATA: string = '{"gtm_container_id":"GTM-EXAMPLE1"}';

interface MapEntry {
  route: string;
  unit_id: string | null;
  data_file: string | null;
}

function entry(route: string, dataFile: string | null, unitId: string | null = 'home'): MapEntry {
  return { route, unit_id: unitId, data_file: dataFile };
}

function makeProject(files: Record<string, string>, entries: MapEntry[]): { root: string; compositionMaps: string } {
  const root: string = mkdtempSync(join(tmpdir(), 'page-map-pairing-'));
  for (const [rel, content] of Object.entries(files)) {
    const target: string = join(root, 'src/data', rel);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, content);
  }
  mkdirSync(join(root, 'composition-maps'), { recursive: true });
  writeFileSync(
    join(root, '.page-map.json'),
    JSON.stringify(entries.map((item) => ({ ...item, template: null, sources: [] }))),
  );
  return { root, compositionMaps: join(root, 'composition-maps') };
}

function repoRelative(root: string, file: string): string {
  return relative(root, file).replace(/\\/g, '/');
}

function extractError(root: string, compositionMaps: string): RenderCoverageHalt | null {
  try {
    extractDataFiles(root, compositionMaps);
    return null;
  } catch (error) {
    return error instanceof RenderCoverageHalt ? error : null;
  }
}

function pairingError(data: DataExtraction, root: string, routes: string[] = ['/']): RenderCoverageHalt | null {
  const pages: HtmlPage[] = routes.map((route) => ({ route, file_path: join(root, 'dist', route, 'index.html') }));
  try {
    pairDataFilesToRoutes(data.dataFiles, pages, root);
    return null;
  } catch (error) {
    return error instanceof RenderCoverageHalt ? error : null;
  }
}

test('a mapped data_file that does not exist halts PAIRING_UNMATCHED_FILE naming the file', () => {
  const { root, compositionMaps } = makeProject(
    { 'pages/home.json': HOME_DATA },
    [entry('/', 'src/data/pages/home.json'), entry('/missing', 'src/data/pages/ghost.json', 'ghost')],
  );
  try {
    const error: RenderCoverageHalt | null = extractError(root, compositionMaps);
    expect(error).not.toBeNull();
    expect(error?.code).toBe('PAIRING_UNMATCHED_FILE');
    expect(error?.message).toContain('ghost.json');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('a mapped data_file whose route has no built page halts PAIRING_UNMATCHED_FILE', () => {
  const { root, compositionMaps } = makeProject(
    { 'pages/home.json': HOME_DATA, 'pages/ghost.json': HOME_DATA },
    [entry('/', 'src/data/pages/home.json'), entry('/ghost', 'src/data/pages/ghost.json', 'ghost')],
  );
  try {
    const data: DataExtraction = extractDataFiles(root, compositionMaps);
    const error: RenderCoverageHalt | null = pairingError(data, root, ['/']);
    expect(error).not.toBeNull();
    expect(error?.code).toBe('PAIRING_UNMATCHED_FILE');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('a data_file without the _approved segment resolves through an existing mirror', () => {
  const { root, compositionMaps } = makeProject(
    { '_approved/pages/home.json': HOME_DATA },
    [entry('/', 'src/data/pages/home.json')],
  );
  try {
    const data: DataExtraction = extractDataFiles(root, compositionMaps);
    expect(data.dataFiles.length).toBe(1);
    expect(repoRelative(root, data.dataFiles[0].file)).toBe('src/data/_approved/pages/home.json');
    expect(pairingError(data, root)).toBeNull();
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('a mirrored data_file missing under _approved halts PAIRING_UNMATCHED_FILE with no plain fallback', () => {
  const { root, compositionMaps } = makeProject(
    { '_approved/pages/about.json': HOME_DATA, 'pages/home.json': HOME_DATA },
    [entry('/', 'src/data/pages/home.json'), entry('/about', 'src/data/pages/about.json', 'about')],
  );
  try {
    const error: RenderCoverageHalt | null = extractError(root, compositionMaps);
    expect(error).not.toBeNull();
    expect(error?.code).toBe('PAIRING_UNMATCHED_FILE');
    expect(error?.message).toContain('_approved/pages/about.json');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('two spellings resolving to the same file claimed by two routes halt PAIRING_AMBIGUOUS_ROUTE', () => {
  const { root, compositionMaps } = makeProject(
    { '_approved/pages/home.json': HOME_DATA },
    [entry('/', 'src/data/pages/home.json'), entry('/alt', 'src/data/_approved/pages/home.json', 'alt')],
  );
  try {
    const error: RenderCoverageHalt | null = extractError(root, compositionMaps);
    expect(error).not.toBeNull();
    expect(error?.code).toBe('PAIRING_AMBIGUOUS_ROUTE');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('a data_file null entry stays skipped and a mapped .ts file stays in skippedFiles', () => {
  const { root, compositionMaps } = makeProject(
    { 'pages/home.json': HOME_DATA, 'tools/draft.ts': 'export const draft = {};\n' },
    [entry('/', 'src/data/pages/home.json'), entry('/thank-you', null, null), entry('/tool', 'src/data/tools/draft.ts', 'tool')],
  );
  try {
    const data: DataExtraction = extractDataFiles(root, compositionMaps);
    expect(data.dataFiles.map((file) => repoRelative(root, file.file))).toEqual(['src/data/pages/home.json']);
    expect(data.skippedFiles.length).toBe(1);
    expect(repoRelative(root, data.skippedFiles[0].file)).toBe('src/data/tools/draft.ts');
    expect(data.skippedFiles[0].reason).toContain('typescript');
    expect(pairingError(data, root)).toBeNull();
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('a mapped .ts data_file that does not exist still skips', () => {
  const { root, compositionMaps } = makeProject(
    { 'pages/home.json': HOME_DATA },
    [entry('/', 'src/data/pages/home.json'), entry('/tool', 'src/data/tools/draft.ts', 'tool')],
  );
  try {
    const data: DataExtraction = extractDataFiles(root, compositionMaps);
    expect(data.dataFiles.map((file) => repoRelative(root, file.file))).toEqual(['src/data/pages/home.json']);
    expect(data.skippedFiles.map((file) => repoRelative(root, file.file))).toEqual(['src/data/tools/draft.ts']);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('a JSON file under src/data that no page-map entry names is never read', () => {
  const { root, compositionMaps } = makeProject(
    {
      'pages/home.json': HOME_DATA,
      'analytics.public.json': SINK_DATA,
      'ui/menu.json': '{"items":[]}',
      'a-unmapped.json': HOME_DATA,
    },
    [entry('/', 'src/data/pages/home.json')],
  );
  const spy = spyOn(fs, 'readFileSync');
  try {
    const data: DataExtraction = extractDataFiles(root, compositionMaps);
    expect(data.dataFiles.map((file) => repoRelative(root, file.file))).toEqual(['src/data/pages/home.json']);
    expect(data.skippedFiles).toEqual([]);
    const readPaths: string[] = spy.mock.calls.map((call) => String(call[0]).replace(/\\/g, '/'));
    for (const unmapped of ['analytics.public.json', 'ui/menu.json', 'a-unmapped.json']) {
      expect(readPaths.filter((path) => path.endsWith(unmapped))).toEqual([]);
    }
    expect(pairingError(data, root)).toBeNull();
  } finally {
    spy.mockRestore();
    rmSync(root, { recursive: true, force: true });
  }
});
