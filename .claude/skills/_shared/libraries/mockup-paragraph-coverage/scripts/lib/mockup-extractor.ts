import { readFileSync } from 'node:fs';
import { parse } from 'node-html-parser';
import { decodeHtml } from '../../../../../../../shared/html-entities';
import { normalizeText, splitSentences } from './normalizer';
import type { MockupCorpus } from './types';

export function extractMockupCorpus(file: string): MockupCorpus {
  const withoutComments = readFileSync(file, 'utf8').replace(/<!--[\s\S]*?-->/g, ' ');
  const root = parse(withoutComments);
  for (const node of root.querySelectorAll('script, style, noscript, template')) node.remove();
  const text = decodeHtml(root.structuredText);
  const normalized = normalizeText(text);
  return {
    file,
    normalized_text: normalized,
    sentences: splitSentences(normalized),
  };
}
