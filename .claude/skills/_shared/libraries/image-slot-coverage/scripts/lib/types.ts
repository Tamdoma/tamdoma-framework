export type CoverageStatus = 'PASS' | 'FAIL';
export type MediaKind = 'image' | 'video';
export type VideoBinding = 'poster' | 'src' | 'source';
export type SlotClassification = 'RESOLVED' | 'EMPTY' | 'BROKEN_SRC' | 'KNOWN_EXTERNAL' | 'STAND_IN_SRC' | 'UNAPPROVED_SRC';
export type HaltCode = 'IMAGE_COVERAGE_NO_DIST' | 'MISSING_INPUT' | 'INVALID_HANDOFF';
export type EvidenceSource = 'render-report-data-files' | 'component-map-requires-image' | 'satellite-image-manifest' | 'rendered-markup-data-slot';
export type ApprovedAuthority = 'present' | 'absent';

export const FAIL_CLASSIFICATIONS = ['EMPTY', 'BROKEN_SRC', 'UNAPPROVED_SRC'] as const satisfies readonly SlotClassification[];

const failClassificationSet: ReadonlySet<SlotClassification> = new Set(FAIL_CLASSIFICATIONS);

export function isFailClassification(classification: SlotClassification): boolean {
  return failClassificationSet.has(classification);
}

export interface KnownExternalAllowlistEntry {
  type: 'host' | 'prefix';
  value: string;
}

export interface ApprovedImageSource {
  src: string;
  normalized_src: string;
}

export interface LocalProvenanceException {
  src: string;
  normalized_src: string;
}

export interface HtmlPage {
  route: string;
  file_path: string;
}

export interface ImageSlot {
  page_route: string;
  component_or_section_id: string;
  slot_id: string;
  expected_src: string;
  source: EvidenceSource;
}

export interface RenderedImage {
  page_route: string;
  page_file: string;
  index: number;
  src: string;
  alt: string;
  component_id: string;
  slot_id: string;
  media_kind: MediaKind;
  binding?: VideoBinding;
}

export interface RenderedMarkupSlot {
  page_route: string;
  page_file: string;
  index: number;
  src: string;
  component_id: string;
  slot_id: string;
  media_kind: MediaKind;
}

export interface Citation {
  text: string;
}

export interface ImageCoverageFinding {
  page_route: string;
  component_or_section_id: string;
  slot_id: string;
  observed_src: string;
  classification: SlotClassification;
  remediation_hint: string;
  source: EvidenceSource;
  citation: string;
  media_kind: MediaKind;
  binding?: VideoBinding;
}

export interface PageCoverage {
  route: string;
  html_file: string;
  slots_checked: number;
  images_checked: number;
  media_checked: number;
  findings: ImageCoverageFinding[];
  classifications: ImageCoverageFinding[];
}

export interface ImageCoverageHalt {
  code: 'IMAGE_COVERAGE_NO_DIST';
  message: string;
}

export interface ImageCoverageReport {
  verdict: CoverageStatus;
  fail_code?: 'IMAGE_COVERAGE_NO_DIST';
  dist_path: string;
  project_path: string;
  approved_authority: ApprovedAuthority;
  known_external_allowlist: KnownExternalAllowlistEntry[];
  pages: PageCoverage[];
  citations: string[];
  halt?: ImageCoverageHalt;
}

export type DistResolution = { dist_path: string; dist_error?: never } | { dist_path: ''; dist_error: string };

export type CoverageContext = CoverageInputs & DistResolution;

interface CoverageInputs {
  test_verify_handoff_path: string;
  phase_handoff_path: string;
  previous_phase_handoff_path: string;
  log_path: string;
  project_path: string;
  component_map_paths: string[];
  composition_maps_path: string;
  render_coverage_report_path: string;
  image_slots_path: string;
  known_external_allowlist: KnownExternalAllowlistEntry[];
  approved_image_sources: ApprovedImageSource[];
  local_provenance_exceptions: LocalProvenanceException[];
}

export class ImageCoverageError extends Error {
  code: HaltCode;

  constructor(code: HaltCode, message: string) {
    super(message);
    this.name = 'ImageCoverageError';
    this.code = code;
  }
}
