import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

export function writeJsonReport<T>(report: T, reportPath: string, logPath: string): void {
  if (resolve(reportPath) === resolve(logPath)) {
    throw new Error(`report path ${reportPath} must not equal log path ${logPath}`);
  }
  mkdirSync(dirname(reportPath), { recursive: true });
  writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
}
