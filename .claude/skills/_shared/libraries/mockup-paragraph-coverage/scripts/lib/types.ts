export type CoverageStatus = 'pass' | 'fail';
export type MockupMode = 'variant-fan-out' | 'per-page-mockup' | 'mockup-refine';
export type SentenceStatus = 'MATCHED' | 'MISSING' | 'SKIPPED:BELOW_MIN_PROSE_CHARS' | 'SKIPPED:MOCKUP_SKIP';
export type HaltCode = 'MARKER_EMPTY_REASON' | 'MARKER_NO_TARGET' | 'PAIRING_UNMATCHED_FILE' | 'MANIFEST_SHAPE_MISMATCH' | 'MISSING_INPUT';

export interface SkipMarker {
  line: number;
  reason: string;
}

export interface WriterSentence {
  id: string;
  file: string;
  line: number;
  text: string;
  normalized: string;
  skip?: SkipMarker;
  // Typed payload (render census only): short structured values such as
  // prices and stats are matched even below MIN_PROSE_CHARS.
  typed?: boolean;
  // Render census only: the two raw sides of a "label: body" typed value,
  // re-normalized at match time so both sides must render.
  pair?: [string, string];
}

export interface WriterFile {
  page_id: string;
  file: string;
  sentences: WriterSentence[];
  normalized_text: string;
}

export interface MockupCorpus {
  file: string;
  normalized_text: string;
  sentences: string[];
}

export interface MatchVerdict {
  status: SentenceStatus;
  matched_file?: string;
  reason?: string;
}

export interface SentenceReport {
  writer_file: string;
  line: number;
  text: string;
  status: SentenceStatus;
  matched_file?: string;
  reason?: string;
}

export interface MockupFileReport {
  mockup_file: string;
  status: CoverageStatus;
  sentences: SentenceReport[];
  invented: string[];
}

export interface CoverageReport {
  status: CoverageStatus;
  mode: MockupMode;
  checked_files: string[];
  failed_files: string[];
  matched_count: number;
  missing_count: number;
  skipped: SentenceReport[];
  reports: MockupFileReport[];
}

export interface CoveragePair {
  mockup_file: string;
  writer_files: WriterFile[];
}

export interface TestVerifyHandoff {
  inputs: {
    phase_handoff_path: string;
    assignments_path?: string;
    state_path?: string;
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
    annotations_path?: string;
    pages?: string[];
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
