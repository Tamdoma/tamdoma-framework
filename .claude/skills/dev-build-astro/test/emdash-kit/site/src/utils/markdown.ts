import { marked } from "marked";

/**
 * Block-level Markdown -> HTML for fixture block content.
 * ponytail: marked is transitively hoisted via @emdash-cms/admin (pinned in
 * this site's committed bun.lock); the dependency fixture test pins
 * package.json, so it is imported here rather than declared.
 */
export function md(input: string): string {
	return marked.parse(input, { async: false }) as string;
}
