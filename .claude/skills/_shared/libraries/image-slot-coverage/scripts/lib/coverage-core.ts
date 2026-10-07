import { writeJsonReport } from '../../../report-emitter';
import { classifyCoverage } from './classifier';
import { enumerateHtmlPages } from './html-files';
import { readCoverageContext } from './handoff';
import { buildNoDistReport, buildReport } from './report-emitter';
import { extractRenderedPageImages } from './rendered-images';
import { discoverImageSlots } from './slot-discovery';
import type { ImageCoverageReport } from './types';

export function runCoverage(handoffPath: string): ImageCoverageReport {
  const context = readCoverageContext(handoffPath);
  if (context.dist_error !== undefined) {
    const report = buildNoDistReport(context);
    writeJsonReport(report, `${context.log_path}.image-coverage.json`, context.log_path);
    return report;
  }

  const pages = enumerateHtmlPages(context.dist_path);
  const renderedPages = extractRenderedPageImages(pages);
  const slots = discoverImageSlots(context);
  const pageCoverage = classifyCoverage(context, slots, renderedPages);
  const report = buildReport(context, pageCoverage);
  writeJsonReport(report, `${context.log_path}.image-coverage.json`, context.log_path);
  return report;
}
