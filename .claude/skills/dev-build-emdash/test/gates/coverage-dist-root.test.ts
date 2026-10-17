import { expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readCoverageContext as readRender } from '../../../_shared/libraries/render-paragraph-coverage/scripts/lib/handoff';
import { readCoverageContext as readImage } from '../../../_shared/libraries/image-slot-coverage/scripts/lib/handoff';

test('coverage rejects the current missing or nonexistent root despite producer roots', () => {
  const scratch: string = mkdtempSync(join(tmpdir(), 'coverage-dist-binding-'));
  const project: string = join(scratch, 'project');
  const dist: string = join(project, 'published-output');
  const producer: string = join(scratch, 'producer.json');
  const handoff: string = join(scratch, 'handoff.json');
  try {
    mkdirSync(dist, { recursive: true });
    const record: string = JSON.stringify({ built_root: dist, build_id: 'published', routes: ['/'] });
    writeFileSync(join(project, '.build-published.json'), record);
    writeFileSync(join(dist, '.build-origin.json'), record);
    writeFileSync(join(dist, 'index.html'), '<html><body>published</body></html>');
    writeFileSync(producer, JSON.stringify({ inputs: { project_path: project }, outputs: { dist_root: dist } }));
    for (const current of ['', join(scratch, 'gone')]) {
      writeFileSync(handoff, JSON.stringify({ inputs: {
        phase_handoff_path: producer, previous_phase_handoff_path: producer, project_path: project, dist_root: current,
      }, outputs: { log_path: join(scratch, 'report.json') } }));
      const code: string = current === '' ? 'DIST_ROOT_MISSING' : 'DIST_ROOT_NOT_FOUND';
      expect(() => readRender(handoff)).toThrow(code);
      expect(readImage(handoff).dist_error).toContain(code);
    }
    mkdirSync(join(project, 'composition-maps'), { recursive: true });
    writeFileSync(handoff, JSON.stringify({ inputs: { phase_handoff_path: producer, project_path: project, dist_root: dist, composition_maps_path: join(project, 'composition-maps') }, outputs: { log_path: join(scratch, 'report.json') } }));
    expect(readRender(handoff).dist_path).toBe(dist);
    expect(readImage(handoff).dist_path).toBe(dist);
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
});
