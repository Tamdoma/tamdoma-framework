import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export type PageSection = { id: string; body: string };

const CONSTANTS_DIR: string = join(import.meta.dir, '..', '..', 'constants');
const SECTION_START: RegExp = new RegExp(
  (JSON.parse(readFileSync(join(CONSTANTS_DIR, 'section-markers.json'), 'utf8')) as { pattern_regex: string }).pattern_regex,
);
const METADATA_DELIMITER: string = (
  JSON.parse(readFileSync(join(CONSTANTS_DIR, 'metadata-boundary.json'), 'utf8')) as { delimiter: string }
).delimiter;

const HEADING: RegExp = /^#{1,6}\s/;
const COMMENT_OPEN: string = '<!--';
const COMMENT_CLOSE: string = '-->';

// One entry per section-start marker, in page order. Body is the raw text up to
// the next section-start marker or the exact <!-- METADATA --> delimiter line,
// whichever comes first; <!-- /section --> end markers stay inside the body.
export function splitSections(text: string): PageSection[] {
  const lines: string[] = text.split('\n');
  const sections: PageSection[] = [];
  let current: PageSection | null = null;
  for (const line of lines) {
    const marker = SECTION_START.exec(line);
    if (marker !== null) {
      current = { id: marker[1], body: '' };
      sections.push(current);
      continue;
    }
    if (line === METADATA_DELIMITER) current = null;
    if (current !== null) current.body = current.body === '' ? line : `${current.body}\n${line}`;
  }
  return sections;
}

// Anything that is not a heading, a --- line, blank, or inside an HTML comment
// (multi-line spans included) counts as body. A heading-only section is false.
export function hasSectionBody(body: string): boolean {
  let inComment = false;
  for (const line of body.split('\n')) {
    let rest = line;
    let piece: string = '';
    while (rest !== '') {
      const at = rest.indexOf(inComment ? COMMENT_CLOSE : COMMENT_OPEN);
      if (at === -1) {
        piece += inComment ? '' : rest;
        rest = '';
      } else if (inComment) {
        inComment = false;
        rest = rest.slice(at + COMMENT_CLOSE.length);
      } else {
        piece += rest.slice(0, at);
        inComment = true;
        rest = rest.slice(at + COMMENT_OPEN.length);
      }
    }
    const text = piece.trim();
    if (text !== '' && text !== '---' && !HEADING.test(text)) return true;
  }
  return false;
}
