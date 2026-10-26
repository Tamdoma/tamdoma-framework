#!/usr/bin/env bun
/**
 * Restyle served-style check for connectors/restyle (D5). Compares the
 * fetched served gallery HTML against the just-prepared local index.html:
 * the served copy must carry the index's <title>, every ./-href card link
 * and every --gallery-* declaration line. A mismatch is a non-zero exit
 * naming each missing item; a script tag appended at serve time passes.
 */
import { readFileSync } from 'node:fs';

const USAGE = 'Usage: bun restyle-verify-served.ts --served <path> --index <path>';

function parseArgs(argv: string[]): Record<string, string> {
  const args: Record<string, string> = {};
  for (let index = 0; index < argv.length; index += 2) {
    const key = argv[index];
    const value = argv[index + 1];
    if (!key.startsWith('--') || value === undefined) {
      throw new Error(`Invalid argument pair: ${key} ${value ?? ''}`);
    }
    args[key.slice(2)] = value;
  }
  return args;
}

if (import.meta.main) {
  let args: Record<string, string>;
  try {
    args = parseArgs(process.argv.slice(2));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    console.error(USAGE);
    process.exit(2);
  }
  if (!args.served || !args.index) {
    console.error(USAGE);
    process.exit(2);
  }
  const served = readFileSync(args.served, 'utf8');
  const index = readFileSync(args.index, 'utf8');

  const expected: string[] = [];
  const title = /<title>[^<]*<\/title>/i.exec(index);
  if (title !== null) expected.push(title[0]);
  for (const match of index.matchAll(/href="(\\.\/[^"]+)"/g)) expected.push(`href="${match[1]}"`);
  for (const line of index.split('\n')) {
    if (line.trimStart().startsWith('--gallery-')) expected.push(line.trim());
  }
  const missing = expected.filter((item) => !served.includes(item));
  if (missing.length > 0) {
    for (const item of missing) console.error(`restyle-verify-served: missing in served copy: ${item}`);
    process.exit(1);
  }
  console.log(JSON.stringify({ ok: true, checked: expected.length }, null, 2));
}
