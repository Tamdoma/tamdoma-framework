import { readFileSync } from "fs";

export function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, "utf8")) as T;
}

export function splitMarkdownRow(line: string): string[] {
  const trimmed = line.trim();
  const body = trimmed.slice(1, trimmed.endsWith("|") ? -1 : undefined);
  const cells: string[] = [];
  let current = "";
  let escaped = false;

  for (const character of body) {
    if (escaped) {
      current += character;
      escaped = false;
      continue;
    }

    if (character === "\\") {
      escaped = true;
      continue;
    }

    if (character === "|") {
      cells.push(current.trim());
      current = "";
      continue;
    }

    current += character;
  }

  cells.push(current.trim());
  return cells;
}

export function uniqueInOrder(values: string[]): string[] {
  return values.filter((value, index) => values.indexOf(value) === index);
}

export function assertArrayEquals<T>(label: string, actual: T[], expected: T[]): void {
  const actualJson = JSON.stringify(actual);
  const expectedJson = JSON.stringify(expected);
  if (actualJson !== expectedJson) {
    throw new Error(`${label} mismatch\nexpected: ${expectedJson}\nactual:   ${actualJson}`);
  }
}
