import { readFileSync } from 'node:fs';
import { parse } from 'node-html-parser';
import { normalizeText } from './normalizer';
import type { MockupCorpus } from './types';

export function extractMockupCorpus(file: string): MockupCorpus {
  const withoutComments = readFileSync(file, 'utf8').replace(/<!--[\s\S]*?-->/g, ' ');
  const root = parse(withoutComments);
  for (const node of root.querySelectorAll('script, style, noscript, template')) node.remove();
  const text = decodeHtml(root.text);
  return {
    file,
    normalized_text: normalizeText(text),
  };
}

function decodeHtml(text: string): string {
  return text
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#(\d+);/g, (_match: string, codePoint: string) => String.fromCodePoint(Number(codePoint)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_match: string, codePoint: string) => String.fromCodePoint(Number.parseInt(codePoint, 16)));
}
