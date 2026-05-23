import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import type { CoverageReport } from './types';

export function writeCoverageReport(report: CoverageReport, logPath: string): void {
  mkdirSync(dirname(logPath), { recursive: true });
  writeFileSync(logPath, JSON.stringify(report, null, 2));
}
