import type { CoverageContext, ImageCoverageReport, PageCoverage } from './types';

export function buildReport(context: CoverageContext, pages: PageCoverage[]): ImageCoverageReport {
  const findings = pages.flatMap((page) => page.findings);
  const citations = pages.flatMap((page) => page.classifications.map((classification) => classification.citation)).sort();
  return {
    verdict: findings.length === 0 ? 'PASS' : 'FAIL',
    dist_path: context.dist_path,
    project_path: context.project_path,
    approved_authority: context.approved_image_sources.length === 0 ? 'absent' : 'present',
    known_external_allowlist: context.known_external_allowlist,
    pages,
    citations,
  };
}

export function buildNoDistReport(context: CoverageContext & { dist_error: string }): ImageCoverageReport {
  const message = context.dist_error;
  return {
    verdict: 'FAIL',
    fail_code: 'IMAGE_COVERAGE_NO_DIST',
    dist_path: '',
    project_path: context.project_path,
    approved_authority: context.approved_image_sources.length === 0 ? 'absent' : 'present',
    known_external_allowlist: context.known_external_allowlist,
    pages: [],
    citations: [`FAIL: IMAGE_COVERAGE_NO_DIST: ${message}`],
    halt: {
      code: 'IMAGE_COVERAGE_NO_DIST',
      message,
    },
  };
}
