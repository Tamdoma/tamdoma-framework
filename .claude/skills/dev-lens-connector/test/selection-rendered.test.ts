import { expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { spawnSync } from 'node:child_process';
import { stageImport, type ImportResult } from '../../../workflow/scripts/lib/mockup-import';

const repo: string = process.cwd();

test('rendered review loads an imported nested operator artifact and its mapped root stylesheet', (): void => {
  const root: string = mkdtempSync(join(tmpdir(), 'selection-rendered-'));
  try {
    const source: string = join(root, 'outside');
    const variants: string = join(root, 'mockups');
    mkdirSync(join(source, 'assets'), { recursive: true });
    mkdirSync(variants);
    writeFileSync(join(source, 'index.html'), '<!doctype html><html><head><title>Operator</title><link rel="stylesheet" href="/assets/style.css?v=1#theme"></head><body><section id="hero"><p>Approved homepage content.</p></section></body></html>');
    writeFileSync(join(source, 'assets/style.css'), 'body{margin:0;background:white;color:black}');
    const imported: ImportResult = stageImport(join(source, 'index.html'), source, variants);
    const artifact: string = relative(variants, imported.artifactAbs);
    const state: string = join(root, 'state.md');
    const plan: string = join(root, 'plan.yaml');
    const out: string = join(root, 'review');
    writeFileSync(state, `---\nselected_artifact_path: ${artifact}\nselection_log: [{source: imported}]\n---\n`);
    writeFileSync(plan, 'variants: []\nsection_ids: [hero]\nhard_requirements: [{id: hero, text: Keep the approved homepage content.}]\n');
    const result: ReturnType<typeof spawnSync> = spawnSync('bun', [join(repo, '.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs'), '--variants-dir', variants, '--plan', plan, '--state', state, '--out', out], { encoding: 'utf8', timeout: 600000 });
    expect(result.status).toBe(0);
    expect(result.stderr.split('\n').filter((line) => line !== '' && !line.startsWith('page-measure: '))).toEqual([]);
    const measured: { failed_requests: string[]; section_ids: string[]; files: Array<{ path: string }> } = JSON.parse(readFileSync(join(out, 'index.json'), 'utf8')) as { failed_requests: string[]; section_ids: string[]; files: Array<{ path: string }> };
    expect(measured.failed_requests).toEqual([]);
    expect(measured.section_ids).toEqual(['hero']);
    expect(measured.files.map((file): string => file.path)).toEqual([artifact, relative(variants, join(imported.snapshotDir, 'assets/style.css'))]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 620000);
