export const MIN_PROSE_CHARS = 12;
export const TRAILING_PUNCTUATION: RegExp = /[\s"'`.,;:!?()[\]{}<>-]+$/;

// Titles whose period never ends a sentence.
export const TITLES = 'dr|mr|mrs|ms|prof';

export function normalizeText(text: string): string {
  return stripOuterPunctuation(stripMarkdown(text).replace(/\s+/g, ' ').trim().toLowerCase());
}

export function splitSentences(normalized: string): string[] {
  return normalized.split(/(?<=[.!?])\s+/).filter((sentence) => sentence.length > 0);
}

function stripMarkdown(text: string): string {
  return text
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[`*_]/g, '')
    .replace(/\|/g, ' ')
    .replace(/^[\s>|]+/, '');
}

function stripOuterPunctuation(text: string): string {
  return text.replace(/^[\s"'`.,;:!?()[\]{}<>-]+/, '').replace(TRAILING_PUNCTUATION, '');
}
