// Writes <run>/report.yaml from the reads plan, every saved read and the CAPTCHA stop.
//
// Usage: bun report-reads.ts --run <dir>
// Prints the counts, one `skipped <page>: <n>` line per page and `stop: <read> page <n>` or `stop: none`.
// Exit 1 `report-reads: READ_INVALID: <detail>` when a saved read does not parse. Exit 2 on bad usage.
import { existsSync } from 'fs';
import * as path from 'path';
import { resolveRepoPathField } from '../../_shared/libraries/repo-paths';
import { toYaml, writeAtomic } from '../../arch-research-keywords/scripts/keyword-research';
import { buildReport, readPlan, readStop, runReadsCli, savedReads, stopFile } from './competition-reads';

if (import.meta.main) {
  runReadsCli('report-reads', ['run'] as const, (args) => {
    const run = resolveRepoPathField(args.run);
    const report = buildReport(readPlan(run), savedReads(run), existsSync(stopFile(run)) ? readStop(run) : null);
    writeAtomic(path.join(run, 'report.yaml'), toYaml(report));
    return [
      `planned ${report.planned} ok ${report.ok} failed ${report.failed} skipped ${report.skipped} unread ${report.unread}`,
      ...Object.entries(report.skipped_pages).map(([page, count]: [string, number]) => `skipped ${page}: ${count}`),
      `stop: ${report.stop === null ? 'none' : `${report.stop.read} page ${report.stop.page}`}`
    ];
  });
}
