/**
 * Body-heading detectors for satellite pages. The renderer already prints
 * the planned title as the hero h1, so any h1 markdown-it renders from a
 * page body — ATX, setext, or nested in a list or blockquote — means a
 * second title channel (Tamdoma/tamdoma-framework#343); findBodyHeadings
 * returns every heading tag for heading-text checks like the part-label
 * refusal. Code fences and indented code do not produce heading tokens.
 * `line` is 1-based and relative to the markdown argument, so callers pass
 * a body without frontmatter.
 *
 * The module reads no file at import and imports nothing outside
 * markdown-it, so the frozen renderer bundle and assemble-page.ts can both
 * import it.
 */

import MarkdownIt from "markdown-it";

/** The options the satellite renderer's `createMarkdown` uses. */
export const SATELLITE_MARKDOWN_OPTIONS = { html: false, linkify: false } as const;

export type BodyH1 = { line: number; text: string };
export type BodyHeading = { line: number; text: string; tag: string };

const md = new MarkdownIt(SATELLITE_MARKDOWN_OPTIONS);

export function findBodyHeadings(markdown: string): BodyHeading[] {
	const tokens = md.parse(markdown, {});
	const headings: BodyHeading[] = [];
	for (const [index, token] of tokens.entries()) {
		if (token.type !== "heading_open") continue;
		headings.push({ line: token.map![0] + 1, text: tokens[index + 1].content, tag: token.tag });
	}
	return headings;
}

export function findBodyH1s(markdown: string): BodyH1[] {
	return findBodyHeadings(markdown)
		.filter((heading) => heading.tag === "h1")
		.map((heading) => ({ line: heading.line, text: heading.text }));
}

// The body's prose with every heading removed: inline token content outside
// heading blocks, so ATX and setext headings of any length never leak their
// text, and code fences and HTML blocks contribute nothing.
export function nonHeadingText(markdown: string): string {
	const tokens = md.parse(markdown, {});
	const prose: string[] = [];
	let inHeading = false;
	for (const token of tokens) {
		if (token.type === "heading_open") {
			inHeading = true;
			continue;
		}
		if (token.type === "heading_close") {
			inHeading = false;
			continue;
		}
		if (!inHeading && token.type === "inline") prose.push(token.content);
	}
	return prose.join("\n");
}
