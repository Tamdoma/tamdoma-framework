export type WritingPageCheck = 'authoring-label-leak' | 'structure' | 'section-missing' | 'proper-noun-source';
export type WritingPageFinding = { page: string; unit_id: string; check: WritingPageCheck; kind: 'missing_sections' | 'violations'; detail: string };
export type WritingPagesInput = { contentRoot: string; manifestPath: string; properNounEvidencePath: string };

export function readWritingPagesInput(gateHandoffPath: string): WritingPagesInput {
  throw new Error(`not implemented: ${gateHandoffPath}`);
}

export function checkWritingPages(_input: WritingPagesInput): WritingPageFinding[] {
  return [];
}
