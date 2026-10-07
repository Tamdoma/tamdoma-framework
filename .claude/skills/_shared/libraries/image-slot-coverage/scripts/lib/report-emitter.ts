import type { CoverageContext, ImageCoverageReport, PageCoverage } from './types';

export function buildReport(context: CoverageContext, pages: PageCoverage[]): ImageCoverageReport {
  const citations = pages.flatMap((page) => page.findings.map((finding) => finding.citation)).sort();
  return {
    verdict: citations.length === 0 ? 'PASS' : 'FAIL',
    dist_path: context.dist_path,
    project_path: context.project_path,
    approved_authority: context.approved_image_sources.length === 0 ? 'absent' : 'present',
    known_external_allowlist: context.known_external_allowlist,
    pages,
    citations,
  };
}

export function buildNoDistReport(context: CoverageContext): ImageCoverageReport {
  const message = 'No dist_root was present in the verifier or producer handoff, and no built output could be resolved.';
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
