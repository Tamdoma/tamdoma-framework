import { expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import * as yaml from 'js-yaml';
import { extractDataFiles, type DataExtraction } from '../../skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor';
import { pairDataFilesToRoutes } from '../../skills/_shared/libraries/render-paragraph-coverage/scripts/lib/route-pairing';
import { RenderCoverageHalt, type HtmlPage } from '../../skills/_shared/libraries/render-paragraph-coverage/scripts/lib/types';

const SINK_SCHEMA: string = '.claude/skills/arch-create-analytics-config/kit/config-schema.yaml';
const HOME_DATA: string = '{"meta":{"title":"Home"},"sections":{}}';
const SINK_DATA: string = '{"gtm_container_id":"GTM-EXAMPLE1"}';
const PAGE_MAP: string = JSON.stringify([{
  route: '/',
  unit_id: 'home',
  data_file: 'src/data/pages/home.json',
  template: null,
  sources: ['src/data/pages/home.json'],
}]);

function makeProject(files: Record<string, string>): { root: string; compositionMaps: string } {
  const root: string = mkdtempSync(join(tmpdir(), 'analytics-sink-'));
  for (const [rel, content] of Object.entries(files)) {
    const target: string = join(root, 'src/data', rel);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, content);
  }
  mkdirSync(join(root, 'composition-maps'), { recursive: true });
  writeFileSync(join(root, '.page-map.json'), PAGE_MAP);
  return { root, compositionMaps: join(root, 'composition-maps') };
}

function repoRelative(root: string, file: string): string {
  return relative(root, file).replace(/\\/g, '/');
}

function pairingError(data: DataExtraction, root: string): RenderCoverageHalt | null {
  const pages: HtmlPage[] = [{ route: '/', file_path: join(root, 'dist/index.html') }];
  try {
    pairDataFilesToRoutes(data.dataFiles, pages, root);
    return null;
  } catch (error) {
    return error instanceof RenderCoverageHalt ? error : null;
  }
}

test('the analytics public-ID sink at the schema-pinned path is skipped with an analytics reason', () => {
  const schema = yaml.load(readFileSync(join(process.cwd(), SINK_SCHEMA), 'utf8')) as {
    container: { public_id_sink: { path: { const: string } } };
  };
  const sinkRel: string = schema.container.public_id_sink.path.const;
  expect(sinkRel).toBe('src/data/analytics.public.json');
  const { root, compositionMaps } = makeProject({
    'pages/home.json': HOME_DATA,
    'analytics.public.json': SINK_DATA,
  });
  try {
    const data: DataExtraction = extractDataFiles(root, compositionMaps);
    expect(data.dataFiles.map((file) => repoRelative(root, file.file))).toEqual(['src/data/pages/home.json']);
    expect(data.skippedFiles.length).toBe(1);
    expect(repoRelative(root, data.skippedFiles[0].file)).toBe(sinkRel);
    expect(data.skippedFiles[0].reason).toContain('analytics');
    expect(pairingError(data, root)).toBeNull();
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('an unmapped page JSON still halts PAIRING_UNMATCHED_FILE naming that file', () => {
  const { root, compositionMaps } = makeProject({
    'pages/home.json': HOME_DATA,
    'analytics.public.json': SINK_DATA,
    'a-unmapped.json': HOME_DATA,
  });
  try {
    const data: DataExtraction = extractDataFiles(root, compositionMaps);
    expect(data.dataFiles.map((file) => repoRelative(root, file.file))).toContain('src/data/a-unmapped.json');
    const error: RenderCoverageHalt | null = pairingError(data, root);
    expect(error).not.toBeNull();
    expect(error?.code).toBe('PAIRING_UNMATCHED_FILE');
    expect(error?.message).toContain('a-unmapped.json');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('a same-named file at another census path is not skipped and still needs a page-map entry', () => {
  const { root, compositionMaps } = makeProject({
    'pages/home.json': HOME_DATA,
    'analytics.public.json': SINK_DATA,
    'pages/analytics.public.json': HOME_DATA,
  });
  try {
    const data: DataExtraction = extractDataFiles(root, compositionMaps);
    const skippedPaths: string[] = data.skippedFiles.map((file) => repoRelative(root, file.file));
    expect(skippedPaths).not.toContain('src/data/pages/analytics.public.json');
    expect(data.dataFiles.map((file) => repoRelative(root, file.file))).toContain('src/data/pages/analytics.public.json');
    const error: RenderCoverageHalt | null = pairingError(data, root);
    expect(error?.code).toBe('PAIRING_UNMATCHED_FILE');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
