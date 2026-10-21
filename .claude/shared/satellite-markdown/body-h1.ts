/**
 * Body-h1 detector for satellite pages. The renderer already prints the
 * planned title as the hero h1, so any h1 markdown-it renders from a page
 * body — ATX, setext, or nested in a list or blockquote — means a second
 * title channel (Tamdoma/tamdoma-framework#343). Code fences and indented
 * code do not produce heading tokens. `line` is 1-based and relative to the
 * markdown argument, so callers pass a body without frontmatter.
 *
 * The module reads no file at import and imports nothing outside
 * markdown-it, so the frozen renderer bundle and assemble-page.ts can both
 * import it.
 */

import MarkdownIt from "markdown-it";

/** The options the satellite renderer's `createMarkdown` uses. */
export const SATELLITE_MARKDOWN_OPTIONS = { html: false, linkify: false } as const;

export type BodyH1 = { line: number; text: string };

const md = new MarkdownIt(SATELLITE_MARKDOWN_OPTIONS);

export function findBodyH1s(markdown: string): BodyH1[] {
	const tokens = md.parse(markdown, {});
	const h1s: BodyH1[] = [];
	for (const [index, token] of tokens.entries()) {
		if (token.type !== "heading_open" || token.tag !== "h1") continue;
		h1s.push({ line: token.map![0] + 1, text: tokens[index + 1].content });
	}
	return h1s;
}
