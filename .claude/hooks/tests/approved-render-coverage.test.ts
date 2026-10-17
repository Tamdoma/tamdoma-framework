import { expect, test } from 'bun:test';
import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { extractDataFiles, type DataExtraction } from '../../skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor';
import { pairDataFilesToRoutes } from '../../skills/_shared/libraries/render-paragraph-coverage/scripts/lib/route-pairing';
import type { DataFile, HtmlPage } from '../../skills/_shared/libraries/render-paragraph-coverage/scripts/lib/types';

test('render coverage pairs the saved revision while working files remain', () => {
  const root: string = mkdtempSync(join(tmpdir(), 'approved-render-'));
  try {
    const dataRoot: string = join(root, 'src/data');
    mkdirSync(join(dataRoot, 'pages'), { recursive: true });
    writeFileSync(join(dataRoot, 'pages/home.json'), JSON.stringify({ stats: [{ value: 'Licensed' }] }));
    const result: SpawnSyncReturns<string> = spawnSync('bun', [
      resolve(import.meta.dir, '../../skills/dev-build-astro/scripts/approved-page-data.js'),
      'save', '--root', dataRoot,
    ], { encoding: 'utf8' });
    expect(result.status).toBe(0);
    writeFileSync(join(root, '.page-map.json'), JSON.stringify([{
      route: '/', data_file: 'src/data/_approved/pages/home.json', template: null,
      sources: ['src/data/_approved/pages/home.json'],
    }]));
    const data: DataExtraction = extractDataFiles(root);
    const pages: HtmlPage[] = [{ route: '/', file_path: join(root, 'dist/index.html') }];
    const paired: Map<DataFile, HtmlPage> = pairDataFilesToRoutes(data.dataFiles, pages, root);
    expect(paired.size).toBe(1);
    expect(data.dataFiles[0].file).toBe(join(dataRoot, '_approved/pages/home.json'));
    expect(data.dataFiles[0].paragraphs.map((paragraph) => paragraph.text)).toEqual(['Licensed']);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
