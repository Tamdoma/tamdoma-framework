import { writeJsonReport } from '../../../report-emitter';
import { classifyCoverage } from './classifier';
import { enumerateHtmlPages } from './html-files';
import { readCoverageContext } from './handoff';
import { readRenderedBackgrounds, sectionNameForComponent, type BackgroundsByPage, type PageSectionRequest } from './rendered-backgrounds';
import { buildNoDistReport, buildReport } from './report-emitter';
import { extractRenderedPageImages } from './rendered-images';
import { discoverImageSlots } from './slot-discovery';
import type { CoverageContext, ImageCoverageReport, PageCoverage } from './types';

export async function runCoverage(handoffPath: string): Promise<ImageCoverageReport> {
  const context = readCoverageContext(handoffPath);
  if (context.dist_error !== undefined) {
    const report = buildNoDistReport(context);
    writeJsonReport(report, `${context.log_path}.image-coverage.json`, context.log_path);
    return report;
  }

  const pages = enumerateHtmlPages(context.dist_path);
  const renderedPages = extractRenderedPageImages(pages);
  const slots = discoverImageSlots(context);
  const initial = classifyCoverage(context, slots, renderedPages);
  const backgrounds = await backgroundsForMissingPictures(context, initial, renderedPages);
  const pageCoverage = backgrounds.size === 0 ? initial : classifyCoverage(context, slots, renderedPages, backgrounds);
  const report = buildReport(context, pageCoverage);
  writeJsonReport(report, `${context.log_path}.image-coverage.json`, context.log_path);
  return report;
}

async function backgroundsForMissingPictures(
  context: CoverageContext,
  initial: PageCoverage[],
  renderedPages: ReturnType<typeof extractRenderedPageImages>,
): Promise<BackgroundsByPage> {
  const requests: PageSectionRequest[] = initial.flatMap((page) => {
    const renderedPage = renderedPages.find((entry) => entry.page.route === page.route);
    if (renderedPage === undefined) return [];
    const componentIds = new Set(page.findings
      .filter((finding) => finding.classification === 'EMPTY' && finding.binding === undefined)
      .map((finding) => finding.component_or_section_id));
    const posterIndexes = renderedPage.images
      .filter((media) => media.binding === 'poster')
      .map((media) => media.src === '' ? media.index : null);
    if (componentIds.size === 0 && !posterIndexes.some((index) => index !== null)) return [];
    return [{
      page: renderedPage.page,
      posterIndexes,
      sections: [...componentIds].map((componentId) => ({
        componentId,
        sectionName: sectionNameForComponent(componentId),
      })),
    }];
  });
  if (requests.length === 0) return new Map();
  return readRenderedBackgrounds(context.dist_path, requests);
}
