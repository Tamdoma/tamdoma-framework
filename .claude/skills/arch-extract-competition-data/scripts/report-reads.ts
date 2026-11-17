// Writes <run>/report.yaml from the reads plan, the saved reads of its planned ids, the CAPTCHA stop and the build time.
//
// Usage: bun report-reads.ts --run <dir>
// Prints the counts, one `skipped <page>: <n>` line per page and `stop: <read> page <n>` or `stop: none`.
// Exit 1 `report-reads: <CODE>: <detail>` (READ_INVALID, PLAN_INVALID, STOP_INVALID) when a file does not parse. Exit 2 on bad usage.
import { existsSync } from 'fs';
import { resolveRepoPathField } from '../../_shared/libraries/repo-paths';
import { toYaml, writeAtomic } from '../../arch-research-keywords/scripts/keyword-research';
import { buildReport, readPlan, readStop, reportFile, runReadsCli, savedReads, stopFile } from './competition-reads';

if (import.meta.main) {
  runReadsCli('report-reads', ['run'] as const, (args) => {
    const run = resolveRepoPathField(args.run);
    const plan = readPlan(run);
    const report = buildReport(plan, savedReads(run, plan), existsSync(stopFile(run)) ? readStop(run) : null, new Date().toISOString());
    writeAtomic(reportFile(run), toYaml(report));
    return [
      `planned ${report.planned} ok ${report.ok} failed ${report.failed} skipped ${report.skipped} unread ${report.unread}`,
      ...Object.entries(report.skipped_pages).map(([page, count]: [string, number]) => `skipped ${page}: ${count}`),
      `stop: ${report.stop === null ? 'none' : `${report.stop.read} page ${report.stop.page}`}`
    ];
  });
}
