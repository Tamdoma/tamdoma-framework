import { classifyCoverage } from './classifier';
import { enumerateHtmlPages } from './html-files';
import { readCoverageContext } from './handoff';
import { buildNoDistReport, buildReport, writeCoverageReport } from './report-emitter';
import { extractRenderedPageImages } from './rendered-images';
import { discoverImageSlots } from './slot-discovery';
import type { ImageCoverageReport } from './types';

export function runCoverage(handoffPath: string): ImageCoverageReport {
  const context = readCoverageContext(handoffPath);
  if (context.dist_path.length === 0) {
    const report = buildNoDistReport(context);
    writeCoverageReport(report, context.log_path);
    return report;
  }

  const pages = enumerateHtmlPages(context.dist_path);
  const renderedPages = extractRenderedPageImages(pages);
  const slots = discoverImageSlots(context);
  const pageCoverage = classifyCoverage(context, slots, renderedPages);
  const report = buildReport(context, pageCoverage);
  writeCoverageReport(report, context.log_path);
  return report;
}
