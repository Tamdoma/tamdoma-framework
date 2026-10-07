import { expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runCoverage } from '../../../_shared/libraries/image-slot-coverage/scripts/lib/coverage-core';
import type { ImageCoverageReport } from '../../../_shared/libraries/image-slot-coverage/scripts/lib/types';

test('image build failures emit the existing fail report with the dist error', () => {
  const scratch: string = mkdtempSync(join(tmpdir(), 'image-dist-report-'));
  const producer: string = join(scratch, 'producer.json');
  const handoff: string = join(scratch, 'handoff.json');
  const log: string = join(scratch, 'coverage.json');
  try {
    writeFileSync(producer, JSON.stringify({ inputs: {}, outputs: {} }));
    mkdirSync(join(scratch, 'empty'));
    for (const [dist, code] of [
      ['', 'DIST_ROOT_MISSING'],
      [join(scratch, 'gone'), 'DIST_ROOT_NOT_FOUND'],
      [join(scratch, 'empty'), 'DIST_ROOT_EMPTY'],
    ]) {
      writeFileSync(handoff, JSON.stringify({ inputs: { phase_handoff_path: producer, project_path: scratch, dist_root: dist }, outputs: { log_path: log } }));
      const report: ImageCoverageReport = runCoverage(handoff);
      expect(report.verdict).toBe('FAIL');
      expect(report.fail_code).toBe('IMAGE_COVERAGE_NO_DIST');
      expect(report.halt!.message).toContain(code);
      expect(report.pages).toEqual([]);
      expect(JSON.parse(readFileSync(log + '.image-coverage.json', 'utf8'))).toEqual(report);
    }
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
});
