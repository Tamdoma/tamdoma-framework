export const MIN_PROSE_CHARS = 12;

export function normalizeText(text: string): string {
  return stripOuterPunctuation(text.replace(/\s+/g, ' ').trim().toLowerCase());
}

function stripOuterPunctuation(text: string): string {
  return text.replace(/^[\s"'`.,;:!?()[\]{}<>-]+/, '').replace(/[\s"'`.,;:!?()[\]{}<>-]+$/, '');
}
