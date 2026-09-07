export function markdownCells(line: string): readonly string[] | undefined {
  const trimmed: string = line.trim();
  return trimmed.startsWith('|') && trimmed.endsWith('|') && trimmed.length > 1
    ? markdownCellBodies(trimmed.slice(1, -1)).map((cell: string): string => cell.trim().replace(/[ \t]+/g, ' '))
    : undefined;
}

function markdownCellBodies(body: string): readonly string[] {
  const cells: string[] = [];
  let start: number = 0;
  for (const token of body.matchAll(/\\.|(?<!`)(`+)(?!`)[\s\S]*?\1(?!`)|\|/g)) {
    if (token[0] !== '|') continue;
    cells.push(body.slice(start, token.index));
    start = token.index + 1;
  }
  return [...cells, body.slice(start)];
}

export function markdownTableHeader(header: string, separator: string, expected: readonly string[]): boolean {
  const cells: readonly string[] | undefined = markdownCells(header);
  const dashes: readonly string[] | undefined = markdownCells(separator);
  return (
    cells !== undefined &&
    dashes !== undefined &&
    cells.length === expected.length &&
    dashes.length === expected.length &&
    cells.every((cell: string, index: number): boolean => cell === expected[index]) &&
    dashes.every((cell: string): boolean => /^:?-{3,}:?$/.test(cell))
  );
}

export interface Section {
  readonly heading: string;
  readonly body: string;
}

export function sectionsOf(markdown: string, level: number): readonly Section[] {
  const sections: { heading: string; body: string[] }[] = [];
  let current: { heading: string; body: string[] } | undefined;
  for (const line of markdown.split(/\r?\n/)) {
    const hashes = countHashes(line);
    if (hashes > 0 && hashes <= level) {
      current = hashes === level ? { heading: line.trim(), body: [] } : undefined;
      if (current !== undefined) sections.push(current);
    } else current?.body.push(line);
  }
  return sections.map((section) => ({ heading: section.heading, body: section.body.join('\n') }));
}

function countHashes(line: string): number {
  const match = /^(#{1,6}) /.exec(line);
  return match === null ? 0 : match[1].length;
}

export function sectionBody(markdown: string, heading: string): string | undefined {
  const level = countHashes(heading);
  return sectionsOf(markdown, level).find((section) => section.heading === heading)?.body;
}
