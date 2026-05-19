import type { ExtractedBody } from './types';

export function extractMarkdownBody(markdown: string): ExtractedBody {
  const normalized = markdown.replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');
  const bodyStartIndex = frontmatterEndIndex(lines);
  const metadataIndex = lines.findIndex((line, index) => index >= bodyStartIndex && line.trim() === '<!-- METADATA -->');
  const bodyEndIndex = metadataIndex === -1 ? lines.length : metadataIndex;
  return {
    body: lines.slice(bodyStartIndex, bodyEndIndex).join('\n'),
    line_offset: bodyStartIndex + 1
  };
}

function frontmatterEndIndex(lines: string[]): number {
  if (lines[0]?.trim() !== '---') return 0;
  const closingIndex = lines.slice(1).findIndex((line) => line.trim() === '---');
  return closingIndex === -1 ? 0 : closingIndex + 2;
}
