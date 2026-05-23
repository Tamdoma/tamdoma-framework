export type CoverageStatus = 'pass' | 'fail';
export type MockupMode = 'variant-fan-out' | 'per-page-mockup';
export type ParagraphStatus = 'MATCHED' | 'MISSING' | 'SKIPPED:BELOW_MIN_PROSE_CHARS' | 'SKIPPED:MOCKUP_SKIP';
export type HaltCode = 'MARKER_EMPTY_REASON' | 'MARKER_NO_TARGET' | 'PAIRING_UNMATCHED_FILE' | 'MANIFEST_SHAPE_MISMATCH' | 'MISSING_INPUT';

export interface SkipMarker {
  line: number;
  reason: string;
}

export interface WriterParagraph {
  id: string;
  file: string;
  line: number;
  text: string;
  normalized: string;
  skip?: SkipMarker;
}

export interface WriterFile {
  page_id: string;
  file: string;
  paragraphs: WriterParagraph[];
}

export interface MockupCorpus {
  file: string;
  normalized_text: string;
}

export interface MatchVerdict {
  status: ParagraphStatus;
  matched_file?: string;
  reason?: string;
}

export interface ParagraphReport {
  writer_file: string;
  line: number;
  text: string;
  status: ParagraphStatus;
  matched_file?: string;
  reason?: string;
}

export interface MockupFileReport {
  mockup_file: string;
  status: CoverageStatus;
  paragraphs: ParagraphReport[];
}

export interface CoverageReport {
  status: CoverageStatus;
  mode: MockupMode;
  checked_files: string[];
  failed_files: string[];
  skipped: ParagraphReport[];
  reports: MockupFileReport[];
}

export interface CoveragePair {
  mockup_file: string;
  writer_files: WriterFile[];
}

export interface TestVerifyHandoff {
  inputs: {
    phase_handoff_path: string;
  };
  outputs: {
    log_path: string;
  };
}

export interface DesignMockupHandoff {
  subroutines?: string[];
  inputs: {
    content_path: string;
    output_path: string;
    chosen_variant_path?: string;
    composition_maps_path?: string;
  };
  outputs: {
    deliverable_dir: string;
    log_path?: string;
  };
}

export class CoverageHalt extends Error {
  code: HaltCode;

  constructor(code: HaltCode, message: string) {
    super(message);
    this.name = 'CoverageHalt';
    this.code = code;
  }
}
