/**
 * Markdown <-> Portable Text round trip (build-seed C5).
 * Wraps markdownToPortableText/portableTextToMarkdown from root emdash/client
 * so build-seed has one import site and one loss rule.
 *
 * normalizeMarkdown: CRLF to LF, strip trailing spaces per line, drop blank
 * lines, trim, one trailing newline. Blank lines are dropped because the
 * converter emits one block per source line: single-vs-double newlines do
 * not survive (table rows come back separated by blank lines), so keeping
 * them would flag faithful tables as lossy.
 * assertMarkdownRoundTrip throws LOSSY_MARKDOWN when the normalized
 * back-conversion differs from the normalized source. Empty values pass.
 */

import {
  markdownToPortableText as emdashToPortableText,
  portableTextToMarkdown as emdashToMarkdown,
  type PortableTextBlock,
} from "emdash/client";

export type { PortableTextBlock };

export function markdownToPortableText(markdown: string): PortableTextBlock[] {
  return emdashToPortableText(markdown);
}

export function portableTextToMarkdown(blocks: PortableTextBlock[]): string {
  return emdashToMarkdown(blocks);
}

export function normalizeMarkdown(source: string): string {
  const lines = source
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line: string): string => line.replace(/[ \t]+$/, ""));
  const kept = lines.filter((line: string): boolean => line.trim() !== "");
  if (kept.length === 0) return "";
  return kept.join("\n").trim() + "\n";
}

export function assertMarkdownRoundTrip(value: string, where: string): void {
  if (value.trim() === "") return;
  const back = portableTextToMarkdown(markdownToPortableText(value));
  if (normalizeMarkdown(back) !== normalizeMarkdown(value)) {
    throw new Error(
      "LOSSY_MARKDOWN: " + where + " differs after Portable Text round trip: " +
        JSON.stringify(value.slice(0, 120)) + " -> " + JSON.stringify(back.slice(0, 120)),
    );
  }
}
