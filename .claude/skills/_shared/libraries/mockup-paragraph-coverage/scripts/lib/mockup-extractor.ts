import { readFileSync } from 'node:fs';
import { parse } from 'node-html-parser';
import { decodeHtml } from '../../../../../../../shared/html-entities';
import { normalizeText, splitSentences } from './normalizer';
import type { MockupCorpus } from './types';

// The rendered-side text path: tags drop, non-content elements and their
// payloads are removed, entities decode once. Shared by the mockup corpus and
// the render census's data side so both compare the same text.
export function extractHtmlText(raw: string): string {
  const root = parse(raw);
  for (const node of root.querySelectorAll('script, style, noscript, template')) node.remove();
  return decodeHtml(root.structuredText);
}

export function extractMockupCorpus(file: string): MockupCorpus {
  const withoutComments = readFileSync(file, 'utf8').replace(/<!--[\s\S]*?-->/g, ' ');
  const normalized = normalizeText(extractHtmlText(withoutComments));
  return {
    file,
    normalized_text: normalized,
    sentences: splitSentences(normalized),
  };
}
