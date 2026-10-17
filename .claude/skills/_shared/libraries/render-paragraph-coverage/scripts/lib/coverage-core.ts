import { writeJsonReport } from '../../../report-emitter';
import { extractMockupCorpus } from '../../../mockup-paragraph-coverage/scripts/lib/mockup-extractor';
import { matchSentence, sentenceReport } from '../../../mockup-paragraph-coverage/scripts/lib/matcher';
import { extractDataFiles } from './data-extractor';
import { readCoverageContext } from './handoff';
import { enumerateHtmlPages } from './html-files';
import { pairDataFilesToRoutes } from './route-pairing';
import type { ParagraphReport, RenderCoverageReport, RouteReport } from './types';

export function runCoverage(testVerifyHandoffPath: string): RenderCoverageReport {
  const context = readCoverageContext(testVerifyHandoffPath);
  const pages = enumerateHtmlPages(context.dist_path);
  const { dataFiles, skippedFiles } = extractDataFiles(context.project_path, context.composition_maps_path);
  const pairs = pairDataFilesToRoutes(dataFiles, pages, context.project_path);

  const corpora = new Map(pages.map((page) => [page.file_path, extractMockupCorpus(page.file_path)]));
  const reports: RouteReport[] = dataFiles.map((dataFile) => {
    const page = pairs.get(dataFile) as (typeof pages)[number];
    const corpus = corpora.get(page.file_path);
    if (corpus === undefined) {
      throw new Error(`no corpus extracted for ${page.file_path}`);
    }
    const paragraphs: ParagraphReport[] = dataFile.paragraphs.map((paragraph) =>
      sentenceReport(paragraph, matchSentence(paragraph, corpus)),
    );
    const missingCount = paragraphs.filter((paragraph) => paragraph.status === 'MISSING').length;
    const unclassified = dataFile.unclassified;
    return {
      route: page.route,
      data_file: dataFile.file,
      status: missingCount > 0 || unclassified.length > 0 ? 'fail' : 'pass',
      missing_count: missingCount,
      paragraphs,
      unclassified,
    };
  });

  const failedRoutes = reports.filter((report) => report.status === 'fail').map((report) => report.route);
  const report: RenderCoverageReport = {
    status: failedRoutes.length === 0 ? 'pass' : 'fail',
    checked_routes: reports.map((routeReport) => routeReport.route),
    failed_routes: failedRoutes,
    skipped_files: skippedFiles,
    skipped: reports.flatMap((routeReport) => routeReport.paragraphs.filter((paragraph) => paragraph.status.startsWith('SKIPPED:'))),
    unclassified: reports.flatMap((routeReport) => routeReport.unclassified),
    reports,
  };
  writeJsonReport(report, `${context.log_path}.render-coverage.json`, context.log_path);
  return report;
}
