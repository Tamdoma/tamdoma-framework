import type { SentenceReport, SentenceStatus, WriterSentence } from '../../../mockup-paragraph-coverage/scripts/lib/types';

// The render census keeps paragraph granularity (design lock) while reusing
// the upstream sentence-level matcher and report shapes.
type ParagraphReport = SentenceReport;
type ParagraphStatus = SentenceStatus;

// A markdown table data row (render census only): matched as one unit by
// its own rule, never by the sentence matcher's floor or label-value pair.
interface WriterParagraph extends WriterSentence {
  tableRow?: boolean;
}

export type CoverageStatus = 'pass' | 'fail';
export type HaltCode = 'MISSING_INPUT' | 'MISSING_DIST' | 'MISSING_PAGE_MAP' | 'PAIRING_UNMATCHED_FILE' | 'PAIRING_AMBIGUOUS_ROUTE' | 'MANIFEST_SHAPE_MISMATCH';

export interface HtmlPage {
  route: string;
  file_path: string;
}

export interface DataFile {
  file: string;
  paragraphs: WriterParagraph[];
  unclassified: string[];
}

export interface SkippedFile {
  file: string;
  reason: string;
}

export interface RouteReport {
  route: string;
  data_file: string;
  status: CoverageStatus;
  missing_count: number;
  paragraphs: ParagraphReport[];
  unclassified: string[];
}

export interface RenderCoverageReport {
  status: CoverageStatus;
  checked_routes: string[];
  failed_routes: string[];
  skipped_files: SkippedFile[];
  skipped: ParagraphReport[];
  unclassified: string[];
  reports: RouteReport[];
}

export interface CoverageContext {
  test_verify_handoff_path: string;
  phase_handoff_path: string;
  log_path: string;
  project_path: string;
  dist_path: string;
  composition_maps_path: string;
}

export class RenderCoverageHalt extends Error {
  code: HaltCode;

  constructor(code: HaltCode, message: string) {
    super(message);
    this.name = 'RenderCoverageHalt';
    this.code = code;
  }
}

export type { ParagraphReport, ParagraphStatus, WriterParagraph };
