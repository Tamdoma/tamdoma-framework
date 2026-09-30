import { marked } from "marked";

/** Block-level Markdown -> HTML for fixture block content. */
export function md(input: string): string {
	return marked.parse(input, { async: false }) as string;
}
