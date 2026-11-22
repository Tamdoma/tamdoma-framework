import { marked } from 'marked';

/** Inline markdown -> HTML. Refuses block markdown (blockquote, list, heading, code, table, hr). */
export function inlineMarkdown(input: string): string {
  for (const token of marked.lexer(input)) {
    if (['blockquote', 'list', 'heading', 'code', 'table', 'hr'].includes(token.type)) {
      throw new Error(`inlineMarkdown received block markdown (${token.type}): ${input}`);
    }
  }
  return marked.parseInline(input, { async: false });
}
