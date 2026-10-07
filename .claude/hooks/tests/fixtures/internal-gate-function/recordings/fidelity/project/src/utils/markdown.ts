import { marked } from 'marked';
import sanitizeHtml from 'sanitize-html';

/** Block-level markdown -> sanitized HTML. Produces <p>, <ul>, <h3>, etc. */
export function md(input: string): string {
  const raw = marked.parse(input, { async: false }) as string;
  return sanitizeHtml(raw, {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat(['img']),
    allowedAttributes: {
      ...sanitizeHtml.defaults.allowedAttributes,
      img: ['src', 'alt', 'width', 'height'],
    },
  });
}

/** Inline markdown -> sanitized HTML. No wrapping <p>. Use inside <li>, <span>, <td>. */
export function mdInline(input: string): string {
  const raw = marked.parseInline(input, { async: false }) as string;
  return sanitizeHtml(raw, {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat(['img']),
    allowedAttributes: {
      ...sanitizeHtml.defaults.allowedAttributes,
      img: ['src', 'alt', 'width', 'height'],
    },
  });
}
